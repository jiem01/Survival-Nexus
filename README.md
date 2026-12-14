# Survival Nexus

A fictional survivor coordination system. All survivor records are fictional exercise data.

## Project Progress

**Current Activity:** Activity 09 – Coordinate Supply Transfers

## How to Run

1. Install the tools once: `npm install`
2. Start the local server: `npm run web`
3. Open http://127.0.0.1:5500 in your browser.
4. Run the tests: `npm test`

Do not open `index.html` by double-clicking it. The JavaScript modules and `crypto.randomUUID()` need the local server.

## Data Notice

Survivor data lives only in browser memory for now. **Reloading the page resets the registry** to the three fictional records (ECHO, ROOK, WREN). Saving data in the browser will be added in Activity 11.
