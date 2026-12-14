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

// ===== Activity 08: Survivor registration =====
const CALLSIGN_PATTERN = /^[A-Z][A-Z0-9-]{1,11}$/;

export function isValidCallsign(callsign) {
  return typeof callsign === "string" && CALLSIGN_PATTERN.test(callsign);
}

export function registerSurvivor(survivors, input, makeId = () => crypto.randomUUID()) {
  const callsign = input?.callsign;
  const sector = input?.sector;
  if (!isValidCallsign(callsign)) {
    return { ok: false, error: "Callsign must be 2-12 characters: capital letters, digits or hyphens, starting with a letter (example: HAWK-2)." };
  }
  if (!isValidSector(sector)) {
    return { ok: false, error: "Sector must be one capital letter followed by 1-99 (example: C2)." };
  }
  if (survivors.some((survivor) => survivor.callsign === callsign)) {
    return { ok: false, error: "Callsign " + callsign + " is already registered." };
  }
  const survivor = {
    id: makeId(),
    callsign,
    sector,
    infected: false,
    inventory: { water: 0, food: 0, medication: 0, vaccine: 0 },
  };
  survivors.push(survivor);
  return { ok: true, survivor };
}
