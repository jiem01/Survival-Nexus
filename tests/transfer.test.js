import test from "node:test";
import assert from "node:assert/strict";
import { createInitialSurvivors } from "../web/js/fixtures.js";
import { transferSupplies, INVENTORY_ITEMS } from "../web/js/domain.js";

function totalOf(survivors) {
  let total = 0;
  for (const survivor of survivors) {
    for (const item of INVENTORY_ITEMS) total += survivor.inventory[item];
  }
  return total;
}

function expectRejected(survivors, request, code) {
  const snapshot = structuredClone(survivors);
  const result = transferSupplies(survivors, request);
  assert.equal(result.ok, false);
  assert.equal(result.code, code);
  assert.equal(typeof result.error, "string");
  assert.deepEqual(survivors, snapshot);
}

test("valid transfer moves stock and keeps the combined total", () => {
  const survivors = createInitialSurvivors();
  const before = totalOf(survivors);
  const result = transferSupplies(survivors, { fromId: "echo", toId: "rook", item: "water", quantity: 2 });
  assert.deepEqual(result, { ok: true });
  assert.equal(survivors[0].inventory.water, 3);
  assert.equal(survivors[1].inventory.water, 3);
  assert.equal(totalOf(survivors), before);
});

test("transferring the whole stock is allowed", () => {
  const survivors = createInitialSurvivors();
  const result = transferSupplies(survivors, { fromId: "rook", toId: "echo", item: "food", quantity: 4 });
  assert.equal(result.ok, true);
  assert.equal(survivors[1].inventory.food, 0);
  assert.equal(survivors[0].inventory.food, 6);
});

test("unsupported item is INVALID_INPUT", () => {
  for (const item of ["ammo", "Water", "", undefined]) {
    expectRejected(createInitialSurvivors(), { fromId: "echo", toId: "rook", item, quantity: 1 }, "INVALID_INPUT");
  }
});

test("bad quantities are INVALID_INPUT", () => {
  for (const quantity of [0, -1, 1.5, "2", NaN, Infinity, 1000001, null, undefined]) {
    expectRejected(createInitialSurvivors(), { fromId: "echo", toId: "rook", item: "water", quantity }, "INVALID_INPUT");
  }
});

test("same source and destination is INVALID_INPUT", () => {
  expectRejected(createInitialSurvivors(), { fromId: "echo", toId: "echo", item: "water", quantity: 1 }, "INVALID_INPUT");
});

test("unknown survivors are NOT_FOUND", () => {
  expectRejected(createInitialSurvivors(), { fromId: "ghost", toId: "rook", item: "water", quantity: 1 }, "NOT_FOUND");
  expectRejected(createInitialSurvivors(), { fromId: "echo", toId: "ghost", item: "water", quantity: 1 }, "NOT_FOUND");
});

test("infected source or destination is CONFLICT", () => {
  expectRejected(createInitialSurvivors(), { fromId: "wren", toId: "echo", item: "food", quantity: 1 }, "CONFLICT");
  expectRejected(createInitialSurvivors(), { fromId: "echo", toId: "wren", item: "water", quantity: 1 }, "CONFLICT");
});

test("insufficient stock is CONFLICT", () => {
  expectRejected(createInitialSurvivors(), { fromId: "rook", toId: "echo", item: "water", quantity: 2 }, "CONFLICT");
});

test("destination overflow above 1,000,000 is CONFLICT", () => {
  const survivors = createInitialSurvivors();
  survivors[1].inventory.water = 999999;
  expectRejected(survivors, { fromId: "echo", toId: "rook", item: "water", quantity: 2 }, "CONFLICT");
  const ok = transferSupplies(survivors, { fromId: "echo", toId: "rook", item: "water", quantity: 1 });
  assert.equal(ok.ok, true);
  assert.equal(survivors[1].inventory.water, 1000000);
});
