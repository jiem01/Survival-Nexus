# Activity 08: Open Survivor Registration

## What I implemented
- `registerSurvivor(survivors, input)` in `web/js/domain.js`:
  - validates the callsign (2-12 capital letters, digits or hyphens, starting with a letter) and the sector (`^[A-Z][1-9][0-9]?$`);
  - rejects duplicate callsigns;
  - gives each new survivor a unique ID from `crypto.randomUUID()`, `infected: false`, and an inventory of zero for each of the four items.

  Rejected input returns `{ ok: false, error }` with no state change. User input is never trimmed or changed to uppercase silently.
- `web/js/registry.js` (page logic only):
  - renders the survivor list with `textContent` and shows the status in words ("Infected" / "Not infected");
  - shows "No survivors registered." when the list is empty;
  - adds the registration form and an "Update Sector" form that uses the Activity 07 `moveSurvivor`.
- `web/index.html`: new "Survivor Registry" section with labelled inputs, hint text linked by `aria-describedby`, and `role="status"` / `aria-live="polite"` messages.
- `web/styles.css`: registry styles and a visible keyboard focus outline.
- `README.md`: run instructions and a note that data resets on reload until Activity 11.

## Automated tests (`tests/registration.test.js`)
- A valid registration adds exactly one complete record with a string ID.
- Two registrations get different UUIDs.
- Registering into an empty registry works.
- A duplicate callsign (`ECHO`) is rejected; the whole state is compared with a `structuredClone` snapshot.
- Invalid callsigns (`""`, `E`, `echo`, leading/trailing spaces, `1ECHO`, `EC HO`, too long, number, `null`, `undefined`) are rejected with no state change.
- Invalid sectors are rejected with no state change.
- A missing input object is rejected.

## Command and result
`npm test` → `# tests 21`, `# pass 21`, `# fail 0`

## Manual browser checks (`npm run web`, http://127.0.0.1:5500)
- The list shows ECHO, ROOK and WREN. WREN shows "Status: Infected" in words.
- Keyboard only: Tab to Callsign, type `HAWK-2`, Tab, type `C2`, press Enter → "Registered HAWK-2 in sector C2." Focus returns to Callsign.
- `ECHO` + `C2` → "Callsign ECHO is already registered."
- `hawk` → callsign error (not changed to uppercase).
- Sector `0` → sector error.
- Empty form → error message.
- Update Sector: ROOK → `C2` succeeds; `Z0` is rejected and ROOK stays in C2.
- Reload → back to the three fictional records (expected until Activity 11).

## Known limitations
- Data resets on reload (Activity 11 adds saving).
- The empty-registry case is tested in the domain tests; the page cannot reach an empty list until saved data exists (Activity 11).

## Link
PR:https://github.com/jiem01/Survival-Nexus/pull/10
