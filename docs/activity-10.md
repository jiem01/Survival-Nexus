# Activity 10: Detect the Outbreak

## What I implemented
- `setInfectionStatus(survivors, id, infected)` in `web/js/domain.js`:
  - accepts only a real Boolean; anything else → `INVALID_INPUT`;
  - an unknown ID → `NOT_FOUND`;
  - success returns `{ ok: true }`, and rejections change nothing.
- Infected survivors cannot send or receive supplies. `transferSupplies` from Activity 09 returns `CONFLICT` for them.
- `buildReports(survivors)` returns:
  - `survivorCount`, `infectedCount`, `nonInfectedCount`;
  - `infectedPercent`, `nonInfectedPercent`;
  - `totalResources` and `averageResources` for water, food, medication and vaccine.

  All registered survivors are counted, including infected ones. Values keep full precision. An empty registry gives `0`, never `NaN` or `Infinity`.
- Page (`web/index.html`, `web/js/registry.js`):
  - an "Infection Status" form with a labelled survivor select and a status select ("Not infected" / "Infected");
  - an "Outbreak Report" that shows percentages and averages with `toFixed(2)`;
  - "No survivors registered." when the registry is empty;
  - the status shown in words in the list, the selects and the messages, not only by color.

## Automated tests (`tests/outbreak.test.js`)
- Setting `true` and `false` works.
- Non-Boolean values (`"true"`, `"false"`, `1`, `0`, `null`, `undefined`, `"yes"`) are rejected with no state change.
- An unknown survivor → `NOT_FOUND`, no state change.
- A newly infected ROOK can neither send nor receive (`CONFLICT`).
- Fixture report: 3 survivors, 1 infected (33.33…%), 2 not infected (66.66…%), totals water 6, food 8, medication 2, vaccine 1; average food 8/3 kept at full precision and shown as `2.67`.
- **Empty** registry → all zeros, no NaN or Infinity.
- **All-infected** → 100% infected; infected survivors are still counted in the averages.
- **All-non-infected** → 0% infected, 100% not infected.
- A transfer does not change total or average resources.

## Command and result
`npm test` → `# tests 39`, `# pass 39`, `# fail 0`

## Manual browser checks
- Report on load: 3 survivors, Infected 1 (33.33%), Not infected 2 (66.67%), averages 2.00 / 2.67 / 0.67 / 0.33.
- Transfer 3 water from ECHO to ROOK → totals and averages are unchanged.
- Mark ROOK as Infected → "ROOK is now marked: Infected."; the report shows 2 infected (66.67%).
- Transfer to ROOK → `CONFLICT` (infected).

## Known limitations
Data still resets on reload until Activity 11. The empty report message is visible in the page once saved empty data exists (Activity 11).

## Link
PR: https://github.com/jiem01/Survival-Nexus/pull/12
