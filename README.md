# Survival Nexus

A fictional survivor coordination system. All survivor records are fictional exercise data. No real people.

## Project Progress

**Current Activity:** Activity 11 – Survive a Power Failure

## How to Run

1. Install the tools once: `npm install`
2. Start the local server: `npm run web`
3. Open **http://127.0.0.1:5500** in your browser.
4. Run the tests: `npm test`

Do not open `index.html` by double-clicking it. The JavaScript modules and `crypto.randomUUID()` need the local server.

## Saved Data

- **Origin:** `http://127.0.0.1:5500`. Browser storage belongs to one origin, so `http://localhost:5500` or another port will show separate data.
- **Storage key:** `survival-nexus-v1` in `localStorage`.
- **Format:** `{ "version": 1, "survivors": [...] }`
- The first visit with no saved data starts with the fictional ECHO, ROOK and WREN records and saves them.
- Data is saved only after a successful action (register, move, transfer, infection status) or a reset.
- If the saved data is damaged (invalid JSON, unsupported version, invalid records), the app shows an error. It **does not** replace or overwrite the saved text.
- If saving fails, the page shows **"Unsaved changes"**.

## Reset Instructions

Click **"Reset fictional exercise data"** in the Survivor Registry and confirm the dialog. This replaces only the `survival-nexus-v1` entry with fresh ECHO, ROOK and WREN records. Cancel leaves everything unchanged. The app never calls `localStorage.clear()`.

## Limitations

- Data is stored only in this browser on this computer, and is not shared or backed up.
- Private/incognito windows, clearing site data, or a different origin or port will not show the saved data.
- If browser storage is blocked or full, changes stay only on the open page until it is reloaded.
