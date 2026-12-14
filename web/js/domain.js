// Reusable logic: no console, no page elements.
export function daysOfSupplies(units, dailyUse) {
  if (!Number.isSafeInteger(units) || units < 0 || units > 1000000) {
    throw new RangeError("units must be a safe integer from 0 to 1,000,000.");
  }
  if (!Number.isSafeInteger(dailyUse) || dailyUse < 1 || dailyUse > 1000000) {
    throw new RangeError("dailyUse must be a safe integer from 1 to 1,000,000.");
  }
  return Math.floor(units / dailyUse);
}
// ===== Activity 07: Survivor records =====
const SECTOR_PATTERN = /^[A-Z][1-9][0-9]?$/;

export function isValidSector(sector) {
  return typeof sector === "string" && SECTOR_PATTERN.test(sector);
}

export function findSurvivor(survivors, id) {
  const match = survivors.find((survivor) => survivor.id === id);
  return match ?? null;
}

export function moveSurvivor(survivors, id, sector) {
  if (!isValidSector(sector)) {
    return { ok: false, error: "Sector must be one capital letter followed by 1-99 (example: C2)." };
  }
  const survivor = findSurvivor(survivors, id);
  if (survivor === null) {
    return { ok: false, error: "No survivor found with that ID." };
  }
  survivor.sector = sector;
  return { ok: true };
}
