// Small storage adapter. It works with window.localStorage in the browser
// and with a fake object in tests (anything with getItem and setItem).
import { validateSurvivors } from "./domain.js";

export const STORAGE_KEY = "survival-nexus-v1";
export const STORAGE_VERSION = 1;

// Returns one of:
//   { status: "missing", survivors }        no saved data; fresh fixtures (not saved yet)
//   { status: "ok", survivors }             valid version-1 data
//   { status: "invalid", error, raw }       damaged data; raw text is left untouched
//   { status: "unavailable", error }        storage could not be read
export function loadSurvivors(storage, createDefaults) {
  let raw;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch (error) {
    return { status: "unavailable", error: "Browser storage could not be read." };
  }

  if (raw === null) {
    return { status: "missing", survivors: createDefaults() };
  }

  let data;
  try {
    data = JSON.parse(raw);
  } catch (error) {
    return { status: "invalid", error: "Saved data is not valid JSON.", raw };
  }

  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    return { status: "invalid", error: "Saved data must be an object with version and survivors.", raw };
  }
  if (data.version !== STORAGE_VERSION) {
    return { status: "invalid", error: "Unsupported saved data version: " + String(data.version) + ".", raw };
  }
  const check = validateSurvivors(data.survivors);
  if (!check.ok) {
    return { status: "invalid", error: "Saved survivors are invalid. " + check.error, raw };
  }
  return { status: "ok", survivors: data.survivors };
}

// Returns { ok: true } or { ok: false, error }.
export function saveSurvivors(storage, survivors) {
  try {
    const envelope = { version: STORAGE_VERSION, survivors };
    storage.setItem(STORAGE_KEY, JSON.stringify(envelope));
    return { ok: true };
  } catch (error) {
    return { ok: false, error: "Browser storage could not be written." };
  }
}
