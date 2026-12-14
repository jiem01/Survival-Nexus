import test from "node:test";
import assert from "node:assert/strict";
import { createInitialSurvivors } from "../web/js/fixtures.js";
import { setInfectionStatus, buildReports, transferSupplies } from "../web/js/domain.js";

test("sets infection status with a Boolean", () => {
  const survivors = createInitialSurvivors();
  assert.deepEqual(setInfectionStatus(survivors, "echo", true), { ok: true });
  assert.equal(survivors[0].infected, true);
  assert.deepEqual(setInfectionStatus(survivors, "wren", false), { ok: true });
  assert.equal(survivors[2].infected, false);
});

test("non-Boolean infection values are rejected with no state change", () => {
  for (const bad of ["true", "false", 1, 0, null, undefined, "yes"]) {
    const survivors = createInitialSurvivors();
    const snapshot = structuredClone(survivors);
    const result = setInfectionStatus(survivors, "echo", bad);
    assert.equal(result.ok, false);
    assert.equal(result.code, "INVALID_INPUT");
    assert.deepEqual(survivors, snapshot);
  }
});

test("unknown survivor is rejected with no state change", () => {
  const survivors = createInitialSurvivors();
  const snapshot = structuredClone(survivors);
  const result = setInfectionStatus(survivors, "ghost", true);
  assert.equal(result.code, "NOT_FOUND");
  assert.deepEqual(survivors, snapshot);
});

test("newly infected survivor cannot send or receive supplies", () => {
  const survivors = createInitialSurvivors();
  setInfectionStatus(survivors, "rook", true);
  assert.equal(transferSupplies(survivors, { fromId: "rook", toId: "echo", item: "food", quantity: 1 }).code, "CONFLICT");
  assert.equal(transferSupplies(survivors, { fromId: "echo", toId: "rook", item: "water", quantity: 1 }).code, "CONFLICT");
});

test("report for the fixture dataset keeps full precision", () => {
  const report = buildReports(createInitialSurvivors());
  assert.equal(report.survivorCount, 3);
  assert.equal(report.infectedCount, 1);
  assert.equal(report.nonInfectedCount, 2);
  assert.equal(report.infectedPercent, (1 / 3) * 100);
  assert.equal(report.nonInfectedPercent, (2 / 3) * 100);
  assert.deepEqual(report.totalResources, { water: 6, food: 8, medication: 2, vaccine: 1 });
  assert.deepEqual(report.averageResources, { water: 2, food: 8 / 3, medication: 2 / 3, vaccine: 1 / 3 });
  assert.equal(report.infectedPercent.toFixed(2), "33.33");
  assert.equal(report.averageResources.food.toFixed(2), "2.67");
});

test("empty registry gives zeros, never NaN or Infinity", () => {
  const report = buildReports([]);
  assert.deepEqual(report, {
    survivorCount: 0,
    infectedCount: 0,
    nonInfectedCount: 0,
    infectedPercent: 0,
    nonInfectedPercent: 0,
    totalResources: { water: 0, food: 0, medication: 0, vaccine: 0 },
    averageResources: { water: 0, food: 0, medication: 0, vaccine: 0 },
  });
});

test("all-infected registry", () => {
  const survivors = createInitialSurvivors();
  for (const s of survivors) setInfectionStatus(survivors, s.id, true);
  const report = buildReports(survivors);
  assert.equal(report.infectedCount, 3);
  assert.equal(report.nonInfectedCount, 0);
  assert.equal(report.infectedPercent, 100);
  assert.equal(report.nonInfectedPercent, 0);
  assert.equal(report.averageResources.water, 2); // infected survivors still counted
});

test("all-non-infected registry", () => {
  const survivors = createInitialSurvivors();
  setInfectionStatus(survivors, "wren", false);
  const report = buildReports(survivors);
  assert.equal(report.infectedCount, 0);
  assert.equal(report.nonInfectedCount, 3);
  assert.equal(report.infectedPercent, 0);
  assert.equal(report.nonInfectedPercent, 100);
});

test("a transfer does not change total or average resources", () => {
  const survivors = createInitialSurvivors();
  const before = buildReports(survivors);
  assert.equal(transferSupplies(survivors, { fromId: "echo", toId: "rook", item: "water", quantity: 3 }).ok, true);
  const after = buildReports(survivors);
  assert.deepEqual(after.totalResources, before.totalResources);
  assert.deepEqual(after.averageResources, before.averageResources);
});
