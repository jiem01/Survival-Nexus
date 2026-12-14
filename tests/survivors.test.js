import test from "node:test";
import assert from "node:assert/strict";
import { createInitialSurvivors } from "../web/js/fixtures.js";
import { findSurvivor, moveSurvivor } from "../web/js/domain.js";

test("fixture has the exact fictional dataset", () => {
  assert.deepEqual(createInitialSurvivors(), [
    { id: "echo", callsign: "ECHO", sector: "A1", infected: false,
      inventory: { water: 5, food: 2, medication: 1, vaccine: 0 } },
    { id: "rook", callsign: "ROOK", sector: "A2", infected: false,
      inventory: { water: 1, food: 4, medication: 0, vaccine: 1 } },
    { id: "wren", callsign: "WREN", sector: "B1", infected: true,
      inventory: { water: 0, food: 2, medication: 1, vaccine: 0 } },
  ]);
});

test("two fixture calls are independent", () => {
  const first = createInitialSurvivors();
  const second = createInitialSurvivors();
  assert.notEqual(first, second);
  assert.notEqual(first[0], second[0]);
  assert.notEqual(first[0].inventory, second[0].inventory);
  first[0].sector = "Z9";
  first[0].inventory.water = 999;
  assert.equal(second[0].sector, "A1");
  assert.equal(second[0].inventory.water, 5);
});

test("finds rook", () => {
  const survivors = createInitialSurvivors();
  const rook = findSurvivor(survivors, "rook");
  assert.equal(rook, survivors[1]);
  assert.equal(rook.callsign, "ROOK");
  assert.equal(rook.inventory.food, 4);
});

test("unknown ID returns null, not the first record", () => {
  const survivors = createInitialSurvivors();
  assert.equal(findSurvivor(survivors, "ghost"), null);
});

test("valid move to C2 changes only that survivor's sector", () => {
  const survivors = createInitialSurvivors();
  const expected = structuredClone(survivors);
  expected[1].sector = "C2";
  const result = moveSurvivor(survivors, "rook", "C2");
  assert.deepEqual(result, { ok: true });
  assert.deepEqual(survivors, expected);
});

test("invalid sector 0 is rejected with no state change", () => {
  const survivors = createInitialSurvivors();
  const snapshot = structuredClone(survivors);
  const result = moveSurvivor(survivors, "rook", "0");
  assert.equal(result.ok, false);
  assert.equal(typeof result.error, "string");
  assert.deepEqual(survivors, snapshot);
});

test("other invalid sectors are rejected with no state change", () => {
  const survivors = createInitialSurvivors();
  const snapshot = structuredClone(survivors);
  for (const bad of [0, "", "c2", "C0", "C100", "CC2", " C2", "C2 ", null, undefined]) {
    assert.equal(moveSurvivor(survivors, "echo", bad).ok, false);
  }
  assert.deepEqual(survivors, snapshot);
});

test("unknown survivor is rejected with no state change", () => {
  const survivors = createInitialSurvivors();
  const snapshot = structuredClone(survivors);
  const result = moveSurvivor(survivors, "ghost", "C2");
  assert.equal(result.ok, false);
  assert.equal(typeof result.error, "string");
  assert.deepEqual(survivors, snapshot);
});
