# Activity 07: Reconstruct Survivor Records

## What I implemented
- `web/js/fixtures.js`: `createInitialSurvivors()` builds new ECHO, ROOK and WREN records on every call (fictional data only).
- `web/js/domain.js`:
  - `isValidSector(sector)` checks `^[A-Z][1-9][0-9]?$`.
  - `findSurvivor(survivors, id)` returns the matching record or `null`, never a substitute record.
  - `moveSurvivor(survivors, id, sector)` returns `{ ok: true }` and changes only that survivor's sector. Invalid sectors and unknown IDs return `{ ok: false, error }` with no state change.
- `web/js/main.js` imports the factory, loops over the records with `for...of`, and reads nested values such as `survivor.inventory.water`.
- No registration form yet; that comes in Activity 08.

## Objects and references
After `secondReference.online = false`, `radio.online` is also `false`. Both variables point to the same object. `structuredClone` makes an independent copy.

## Tests (`tests/survivors.test.js`)
- The fixture matches the exact dataset.
- Two factory calls are independent: changing one does not change the other.
- Finding `rook` returns the ROOK record.
- An unknown ID returns `null`.
- A valid move of `rook` to `C2` changes only ROOK's sector.
- Invalid sector `"0"` is rejected. A `structuredClone` snapshot is compared to the whole state with `assert.deepEqual`.
- Other invalid sectors (`0`, `""`, `c2`, `C0`, `C100`, `CC2`, spaces, `null`, `undefined`) are rejected with no state change.
- An unknown survivor is rejected with no state change (whole-state comparison).

## Command and result
`npm test` → `# tests 14`, `# pass 14`, `# fail 0` (6 Activity 06 tests and 8 new tests).

## Browser check
`npm run web`, then open http://127.0.0.1:5500 and check the Console: it prints ECHO/ROOK/WREN with their sectors and water, then `ROOK food: 4`. No errors.

## Link
PR: https://github.com/jiem01/Survival-Nexus/pull/9
