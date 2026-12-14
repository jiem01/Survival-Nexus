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

// ===== Activity 09: Supply transfers =====
export const INVENTORY_ITEMS = ["water", "food", "medication", "vaccine"];
export const MAX_STOCK = 1000000;

function reject(code, error) {
  return { ok: false, code, error };
}

export function transferSupplies(survivors, { fromId, toId, item, quantity } = {}) {
  // 1. INVALID_INPUT: bad item, bad quantity, or same survivor
  if (!INVENTORY_ITEMS.includes(item)) {
    return reject("INVALID_INPUT", "Item must be water, food, medication or vaccine.");
  }
  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > MAX_STOCK) {
    return reject("INVALID_INPUT", "Quantity must be a whole number from 1 to 1,000,000.");
  }
  if (fromId === toId) {
    return reject("INVALID_INPUT", "Source and destination must be different survivors.");
  }
  // 2. NOT_FOUND: both survivors must exist
  const source = findSurvivor(survivors, fromId);
  const destination = findSurvivor(survivors, toId);
  if (source === null) {
    return reject("NOT_FOUND", "Source survivor not found.");
  }
  if (destination === null) {
    return reject("NOT_FOUND", "Destination survivor not found.");
  }
  // 3. CONFLICT: infection, not enough stock, or overflow
  if (source.infected) {
    return reject("CONFLICT", source.callsign + " is infected and cannot send supplies.");
  }
  if (destination.infected) {
    return reject("CONFLICT", destination.callsign + " is infected and cannot receive supplies.");
  }
  if (source.inventory[item] < quantity) {
    return reject("CONFLICT", source.callsign + " has only " + source.inventory[item] + " " + item + ".");
  }
  if (destination.inventory[item] + quantity > MAX_STOCK) {
    return reject("CONFLICT", destination.callsign + " cannot hold more than 1,000,000 " + item + ".");
  }
  // All checks passed: change both survivors together
  source.inventory[item] -= quantity;
  destination.inventory[item] += quantity;
  return { ok: true };
}
