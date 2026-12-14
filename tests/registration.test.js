import test from "node:test";
import assert from "node:assert/strict";
import { createInitialSurvivors } from "../web/js/fixtures.js";
import { registerSurvivor, findSurvivor, isValidCallsign } from "../web/js/domain.js";

test("registers a valid survivor with a new unique ID", () => {
  const survivors = createInitialSurvivors();
  const result = registerSurvivor(survivors, { callsign: "HAWK", sector: "C2" });
  assert.equal(result.ok, true);
  assert.equal(survivors.length, 4);
  assert.deepEqual(survivors[3], {
    id: result.survivor.id,
    callsign: "HAWK",
    sector: "C2",
    infected: false,
    inventory: { water: 0, food: 0, medication: 0, vaccine: 0 },
  });
  assert.equal(typeof result.survivor.id, "string");
  assert.equal(findSurvivor(survivors, result.survivor.id), survivors[3]);
});

test("two registrations get different IDs from crypto.randomUUID", () => {
  const survivors = [];
  const a = registerSurvivor(survivors, { callsign: "HAWK", sector: "C2" });
  const b = registerSurvivor(survivors, { callsign: "LYNX", sector: "D4" });
  assert.notEqual(a.survivor.id, b.survivor.id);
  assert.match(a.survivor.id, /^[0-9a-f-]{36}$/);
});

test("registers into an empty registry", () => {
  const survivors = [];
  const result = registerSurvivor(survivors, { callsign: "HAWK", sector: "A1" }, () => "id-1");
  assert.equal(result.ok, true);
  assert.deepEqual(survivors.map((s) => s.id), ["id-1"]);
});

test("duplicate callsign is rejected with no state change", () => {
  const survivors = createInitialSurvivors();
  const snapshot = structuredClone(survivors);
  const result = registerSurvivor(survivors, { callsign: "ECHO", sector: "C2" });
  assert.equal(result.ok, false);
  assert.match(result.error, /already registered/);
  assert.deepEqual(survivors, snapshot);
});

test("invalid callsigns are rejected without changing the input", () => {
  for (const bad of ["", "E", "echo", " ECHO", "ECHO ", "1ECHO", "EC HO", "TOOLONGCALLSIGN", 42, null, undefined]) {
    const survivors = createInitialSurvivors();
    const snapshot = structuredClone(survivors);
    assert.equal(isValidCallsign(bad), false);
    assert.equal(registerSurvivor(survivors, { callsign: bad, sector: "C2" }).ok, false);
    assert.deepEqual(survivors, snapshot);
  }
});

test("invalid sectors are rejected with no state change", () => {
  for (const bad of ["", "0", "c2", "C0", "C100", null]) {
    const survivors = createInitialSurvivors();
    const snapshot = structuredClone(survivors);
    assert.equal(registerSurvivor(survivors, { callsign: "HAWK", sector: bad }).ok, false);
    assert.deepEqual(survivors, snapshot);
  }
});

test("missing input object is rejected", () => {
  const survivors = createInitialSurvivors();
  assert.equal(registerSurvivor(survivors, undefined).ok, false);
  assert.equal(survivors.length, 3);
});
