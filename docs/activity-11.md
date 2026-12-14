# Activity 11: Survive a Power Failure

## What I implemented
- `validateSurvivors(value)` in `web/js/domain.js` (pure: no storage, no JSON). It checks:
  - the value is an array;
  - each record has exactly `id`, `callsign`, `sector`, `infected` and `inventory`;
  - IDs are non-empty strings and unique; callsigns are valid and unique;
  - sectors match `^[A-Z][1-9][0-9]?$`; `infected` is a Boolean;
  - the inventory has exactly water, food, medication and vaccine, each a safe integer from 0 to 1,000,000.
- `web/js/storage.js`, a small adapter that takes any object with `getItem` and `setItem`, so tests can pass a fake storage:
  - `STORAGE_KEY = "survival-nexus-v1"`; the envelope is `{ "version": 1, "survivors": [...] }`;
  - `loadSurvivors(storage, createDefaults)` returns `missing` (fresh fixtures), `ok`, `invalid` (with the untouched raw text) or `unavailable`;
  - `saveSurvivors(storage, survivors)` catches write errors and returns `{ ok: false, error }`.
- `web/js/registry.js`:
  - loads data on start; with no key, uses fresh Activity 07 fixtures and saves once (explicit initialization);
  - saves only after a successful action;
  - shows "Unsaved changes" when a save fails;
  - on damaged or unreadable data, hides the registry, shows the error, and **does not reseed or overwrite**;
  - a "Reset fictional exercise data" button asks for confirmation first. It never uses `localStorage.clear()`.
- README: origin, storage key, reset instructions, and limitations.

## Automated tests (`tests/storage.test.js`)
- The key is exactly `survival-nexus-v1`.
- A missing key returns fresh fixtures and writes nothing by itself.
- Persistence: save after a transfer, then load returns the same data in the version-1 envelope.
- A valid empty array `[]` is kept (not reseeded, no write).
- Malformed JSON → invalid; the raw text is preserved and there are 0 writes.
- Unsupported version 2 → invalid, preserved.
- Wrong envelope shapes (`[]`, `null`, missing survivors) → invalid.
- Duplicate IDs → invalid.
- A missing inventory key → invalid.
- A string quantity (`"5"`) → invalid.
- A simulated write failure → `{ ok: false }`, not a crash.
- A simulated read failure → `unavailable`, not a crash.
- `validateSurvivors` accepts the fixtures and `[]`, and rejects 14 broken cases.

## Command and result
`npm test` → `# tests 53`, `# pass 53`, `# fail 0`

## Manual browser checks (http://127.0.0.1:5500)
1. First load (no key) → "All changes saved in this browser."; DevTools > Application > Local Storage shows `survival-nexus-v1`.
2. Transfer 2 water from ECHO to ROOK, then reload → "Loaded 3 saved survivor record(s).", and ROOK still has water 3.
3. In the Console, run `localStorage.setItem("survival-nexus-v1", "{broken")`, then reload → error shown, the registry is hidden, and the stored text is still `{broken`.
4. Reset → Cancel → "Reset cancelled. Nothing was changed."
5. Reset → OK → the ECHO, ROOK and WREN fixtures are back and saved.
6. Version 2 data → "Unsupported saved data version: 2."
7. `{"version":1,"survivors":[]}` → the list and the report show "No survivors registered.", the report shows 0.00%, and the empty array is not reseeded.
8. Simulated write failure → "Unsaved changes: Browser storage could not be written."

## Known limitations
Data lives only in this browser and origin (see README).

## Link
PR: https://github.com/jiem01/Survival-Nexus/pull/13
