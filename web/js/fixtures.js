// Fictional exercise data only. No real people.
export function createInitialSurvivors() {
  // A new array and new objects are built on every call,
  // so changing one result never changes another.
  return [
    {
      id: "echo",
      callsign: "ECHO",
      sector: "A1",
      infected: false,
      inventory: { water: 5, food: 2, medication: 1, vaccine: 0 },
    },
    {
      id: "rook",
      callsign: "ROOK",
      sector: "A2",
      infected: false,
      inventory: { water: 1, food: 4, medication: 0, vaccine: 1 },
    },
    {
      id: "wren",
      callsign: "WREN",
      sector: "B1",
      infected: true,
      inventory: { water: 0, food: 2, medication: 1, vaccine: 0 },
    },
  ];
}
