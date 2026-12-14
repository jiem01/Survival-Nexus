# Activity 09: Coordinate Supply Transfers

## What I implemented
`transferSupplies(survivors, { fromId, toId, item, quantity })` in `web/js/domain.js`. It runs all checks first and changes nothing until every check passes:

| Code | When |
|---|---|
| `INVALID_INPUT` | The item is not water/food/medication/vaccine, the quantity is not a safe integer from 1 to 1,000,000, or the source and destination are the same |
| `NOT_FOUND` | The source or destination ID does not exist |
| `CONFLICT` | The source or destination is infected, the source does not have enough stock, or the destination would go above 1,000,000 |

- Success returns `{ ok: true }`. It subtracts from the source and adds to the destination, so the combined total stays the same.
- Rejection returns `{ ok: false, code, error }` with no state change.

The "Transfer Supplies" form in `web/index.html` and `web/js/registry.js` has labelled Source, Destination, Item and Quantity controls and a `role="status"` message. The quantity is read with `Number(...)`, **not `parseInt`**, so `1.5` stays `1.5` and is rejected instead of being cut to `1`.

## Automated tests (`tests/transfer.test.js`)
- A valid ECHO → ROOK transfer of 2 water: the stock moves and the combined total is unchanged.
- Transferring a survivor's whole stock is allowed.
- Unsupported items (`ammo`, `Water`, `""`, `undefined`) → `INVALID_INPUT`.
- Bad quantities (`0`, `-1`, `1.5`, `"2"`, `NaN`, `Infinity`, `1000001`, `null`, `undefined`) → `INVALID_INPUT`.
- Same source and destination → `INVALID_INPUT`.
- Unknown source or destination → `NOT_FOUND`.
- Infected source (WREN) or infected destination → `CONFLICT`.
- Insufficient stock → `CONFLICT`.
- Destination overflow (999,999 + 2) → `CONFLICT`. Exactly 1,000,000 is allowed.

Every rejection compares the whole state with a `structuredClone` snapshot using `assert.deepEqual`.

## Command and result
`npm test` → `# tests 30`, `# pass 30`, `# fail 0`

## Manual browser checks
- ECHO → ROOK, water, 2 → "Transferred 2 water from ECHO to ROOK."; the list shows water 3 and 3.
- Quantity `1.5`, empty, or `0` → `INVALID_INPUT` message, nothing changes.
- ECHO → ECHO → `INVALID_INPUT`.
- WREN → ECHO and ECHO → WREN → `CONFLICT` (infected).
- ROOK → ECHO, vaccine, 5 → `CONFLICT` (only 1 vaccine).

## Known limitations
Data still resets on reload until Activity 11.

## Link
PR: https://github.com/jiem01/Survival-Nexus/pull/11
