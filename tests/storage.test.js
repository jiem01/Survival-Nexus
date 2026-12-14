import test from "node:test";
import assert from "node:assert/strict";
import { createInitialSurvivors } from "../web/js/fixtures.js";
import { validateSurvivors, transferSupplies } from "../web/js/domain.js";
import { loadSurvivors, saveSurvivors, STORAGE_KEY } from "../web/js/storage.js";

// Fake storage: same getItem/setItem shape as localStorage, plus a write counter.
function createFakeStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    writes: 0,
    getItem(key) { return data.has(key) ? data.get(key) : null; },
    setItem(key, value) { this.writes++; data.set(key, String(value)); },
    removeItem(key) { data.delete(key); },
  };
}

function envelope(survivors, version = 1) {
  return JSON.stringify({ version, survivors });
}

test("storage key is exactly survival-nexus-v1", () => {
  assert.equal(STORAGE_KEY, "survival-nexus-v1");
});

test("missing key returns fresh fixtures and does not write by itself", () => {
  const storage = createFakeStorage();
  const result = loadSurvivors(storage, createInitialSurvivors);
  assert.equal(result.status, "missing");
  assert.deepEqual(result.survivors, createInitialSurvivors());
  assert.equal(storage.writes, 0);
});

test("persistence: a saved change is restored after reload", () => {
  const storage = createFakeStorage();
  const survivors = createInitialSurvivors();
  transferSupplies(survivors, { fromId: "echo", toId: "rook", item: "water", quantity: 2 });
  assert.deepEqual(saveSurvivors(storage, survivors), { ok: true });
  assert.deepEqual(JSON.parse(storage.getItem(STORAGE_KEY)), { version: 1, survivors });
  const reloaded = loadSurvivors(storage, createInitialSurvivors);
  assert.equal(reloaded.status, "ok");
  assert.deepEqual(reloaded.survivors, survivors);
});

test("valid empty survivor array is kept, not reseeded", () => {
  const storage = createFakeStorage({ [STORAGE_KEY]: envelope([]) });
  const result = loadSurvivors(storage, createInitialSurvivors);
  assert.equal(result.status, "ok");
  assert.deepEqual(result.survivors, []);
  assert.equal(storage.writes, 0);
});

function expectInvalid(rawText) {
  const storage = createFakeStorage({ [STORAGE_KEY]: rawText });
  const result = loadSurvivors(storage, createInitialSurvivors);
  assert.equal(result.status, "invalid");
  assert.equal(typeof result.error, "string");
  assert.equal(result.raw, rawText);
  assert.equal(storage.getItem(STORAGE_KEY), rawText); // damaged text preserved
  assert.equal(storage.writes, 0);                      // never overwritten
}

test("malformed JSON is rejected and preserved", () => {
  expectInvalid("{not json");
});

test("unsupported version 2 is rejected and preserved", () => {
  expectInvalid(envelope(createInitialSurvivors(), 2));
});

test("wrong envelope shapes are rejected", () => {
  expectInvalid("[]");
  expectInvalid("null");
  expectInvalid(JSON.stringify({ version: 1 }));
});

test("duplicate IDs are rejected", () => {
  const survivors = createInitialSurvivors();
  survivors[1].id = "echo";
  expectInvalid(envelope(survivors));
});

test("missing inventory key is rejected", () => {
  const survivors = createInitialSurvivors();
  delete survivors[0].inventory.vaccine;
  expectInvalid(envelope(survivors));
});

test("string quantity is rejected", () => {
  const survivors = createInitialSurvivors();
  survivors[0].inventory.water = "5";
  expectInvalid(envelope(survivors));
});

test("storage write failure is reported, not thrown", () => {
  const storage = createFakeStorage();
  storage.setItem = () => { throw new Error("QuotaExceededError"); };
  const result = saveSurvivors(storage, createInitialSurvivors());
  assert.equal(result.ok, false);
  assert.equal(typeof result.error, "string");
});

test("storage read failure is reported, not thrown", () => {
  const storage = { getItem() { throw new Error("SecurityError"); }, setItem() {} };
  const result = loadSurvivors(storage, createInitialSurvivors);
  assert.equal(result.status, "unavailable");
});

test("validateSurvivors accepts the fixtures and an empty array", () => {
  assert.deepEqual(validateSurvivors(createInitialSurvivors()), { ok: true });
  assert.deepEqual(validateSurvivors([]), { ok: true });
});

test("validateSurvivors rejects each broken rule", () => {
  const cases = [
    (s) => { s[0].extra = 1; },                       // extra key
    (s) => { delete s[0].sector; },                    // missing key
    (s) => { s[0].id = ""; },                          // empty id
    (s) => { s[0].id = 7; },                           // non-string id
    (s) => { s[1].callsign = "ECHO"; },                // duplicate callsign
    (s) => { s[0].callsign = "echo"; },                // invalid callsign
    (s) => { s[0].sector = "A0"; },                    // invalid sector
    (s) => { s[0].infected = "false"; },               // non-Boolean
    (s) => { s[0].inventory.ammo = 1; },               // extra inventory key
    (s) => { s[0].inventory.food = 1.5; },             // not an integer
    (s) => { s[0].inventory.food = -1; },              // negative
    (s) => { s[0].inventory.food = 1000001; },         // too large
    (s) => { s[0] = null; },                           // not an object
  ];
  for (const breakIt of cases) {
    const survivors = createInitialSurvivors();
    breakIt(survivors);
    assert.equal(validateSurvivors(survivors).ok, false);
  }
  assert.equal(validateSurvivors("nope").ok, false);
});
