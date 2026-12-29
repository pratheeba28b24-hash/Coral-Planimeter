/**
 * Coral Planimeter - Level Definitions & Advanced Grid Layouts
 * Phase 7: Complex layouts, multiple territory regions, and grid patterns.
 *
 * Legend for layout strings:
 *   "." = Playable survey tile
 *   "D" = Decorative reef tile (non-playable coral/rock obstacle)
 */

export const GRID_CONFIG = {
  cols: 12,
  rows: 7,
  cellSize: 54,
};

export const LEVELS = [
  {
    id: 1,
    name: "Shallow Reef",
    subtitle: "Gentle currents & single broad bed",
    targetArea: 12,
    moveBudget: 28,
    tolerance: 0.09,
    accent: "#2ef2e2",
    pattern: "checker",
    coralNodes: [],
    currents: [
      { col: 2, row: 2, dir: "right" },
      { col: 3, row: 2, dir: "right" },
      { col: 9, row: 4, dir: "left" },
    ],
    regions: [
      {
        id: "R1",
        name: "Central Bed",
        targetArea: 12,
        color: "#2ef2e2",
        targetShape: [
          { col: 4, row: 2 },
          { col: 8, row: 2 },
          { col: 8, row: 5 },
          { col: 4, row: 5 },
        ],
      },
    ],
    layout: [
      "DD........DD",
      "D..........D",
      "............",
      "............",
      "............",
      "D..........D",
      "DD........DD",
    ],
  },
  {
    id: 2,
    name: "Twilight Shelf",
    subtitle: "Twin glowing basins around a ridge",
    targetArea: 12,
    moveBudget: 36,
    tolerance: 0.08,
    accent: "#ff6f61",
    pattern: "diagonal",
    coralNodes: [],
    currents: [
      { col: 2, row: 1, dir: "right" },
      { col: 5, row: 3, dir: "right" },
      { col: 6, row: 3, dir: "right" },
      { col: 9, row: 5, dir: "left" },
      { col: 2, row: 5, dir: "up" },
    ],
    barriers: [
      { col: 3, row: 2, side: "right", axis: "v", range: 1, speed: 0.7, cycle: 5.0, openTime: 1.8 },
      { col: 7, row: 3, side: "bottom", axis: "h", range: 1, speed: 0.6, cycle: 4.5, openTime: 1.6 },
    ],
    regions: [
      {
        id: "R1",
        name: "West L-Basin",
        targetArea: 5,
        color: "#2ef2e2",
        // Irregular L-shape (exact area = 5)
        targetShape: [
          { col: 1, row: 1 },
          { col: 2, row: 1 },
          { col: 2, row: 3 },
          { col: 4, row: 3 },
          { col: 4, row: 4 },
          { col: 1, row: 4 },
        ],
      },
      {
        id: "R2",
        name: "East Notch",
        targetArea: 6,
        color: "#ff7b6b",
        targetShape: [
          { col: 7, row: 2 },
          { col: 10, row: 2 },
          { col: 10, row: 4 },
          { col: 7, row: 4 },
        ],
      },
    ],
    layout: [
      "DDD..DD..DDD",
      "D..........D",
      ".....DD.....",
      "............",
      ".....DD.....",
      "D..........D",
      "DDD..DD..DDD",
    ],
  },
  {
    id: 3,
    name: "Abyssal Garden",
    subtitle: "Dual trenches & narrow reef arches",
    targetArea: 14,
    moveBudget: 40,
    tolerance: 0.07,
    accent: "#a855f7",
    pattern: "dots",
    coralNodes: [],
    currents: [
      { col: 3, row: 3, dir: "up" },
      { col: 8, row: 3, dir: "down" },
      { col: 5, row: 0, dir: "right" },
      { col: 6, row: 6, dir: "left" },
    ],
    unstableGroups: [
      {
        id: "U1",
        duration: 2.0,
        cells: [
          { col: 4, row: 2 },
          { col: 5, row: 2 },
        ],
      },
      {
        id: "U2",
        duration: 2.0,
        cells: [
          { col: 6, row: 4 },
          { col: 7, row: 4 },
        ],
      },
      {
        id: "U3",
        duration: 2.0,
        cells: [
          { col: 5, row: 5 },
          { col: 6, row: 5 },
        ],
      },
    ],
    barriers: [
      { col: 5, row: 1, side: "bottom", axis: "h", range: 2, speed: 0.75, cycle: 4.6, openTime: 1.6 },
      { col: 5, row: 3, side: "right", axis: "v", range: 1, speed: 0.8, cycle: 4.2, openTime: 1.5 },
    ],
    regions: [
      {
        id: "R1",
        name: "North Step",
        targetArea: 5,
        color: "#c084fc",
        // Stepped irregular shape (exact area = 5)
        targetShape: [
          { col: 4, row: 1 },
          { col: 7, row: 1 },
          { col: 7, row: 2 },
          { col: 6, row: 2 },
          { col: 6, row: 3 },
          { col: 4, row: 3 },
        ],
      },
      {
        id: "R2",
        name: "South Trench",
        targetArea: 7,
        color: "#2ef2e2",
        // Wide-to-narrow irregular trench (exact area = 7)
        targetShape: [
          { col: 4, row: 4 },
          { col: 8, row: 4 },
          { col: 8, row: 5 },
          { col: 7, row: 5 },
          { col: 7, row: 6 },
          { col: 4, row: 6 },
        ],
      },
    ],
    layout: [
      "DDDD....DDDD",
      "DD........DD",
      "...DD..DD...",
      "............",
      "...DD..DD...",
      "DD........DD",
      "DDDD....DDDD",
    ],
  },
  {
    id: 4,
    name: "Coral Labyrinth",
    subtitle: "Complex routing across three sanctuaries",
    targetArea: 18,
    moveBudget: 50,
    tolerance: 0.08,
    accent: "#ffd166",
    pattern: "concentric",
    coralNodes: [],
    currents: [
      { col: 1, row: 3, dir: "right" },
      { col: 6, row: 1, dir: "down" },
      { col: 5, row: 6, dir: "right" },
      { col: 10, row: 3, dir: "left" },
    ],
    unstableGroups: [
      {
        id: "U1",
        duration: 2.0,
        cells: [
          { col: 3, row: 2 },
          { col: 3, row: 3 },
        ],
      },
      {
        id: "U2",
        duration: 2.0,
        cells: [
          { col: 8, row: 2 },
          { col: 8, row: 3 },
        ],
      },
    ],
    barriers: [
      { col: 4, row: 1, side: "right", axis: "v", range: 2, speed: 0.85, cycle: 4.4, openTime: 1.5 },
      { col: 6, row: 2, side: "bottom", axis: "h", range: 1, speed: 0.7, cycle: 5.0, openTime: 1.8 },
      { col: 6, row: 4, side: "right", axis: "v", range: 1, speed: 0.9, cycle: 4.0, openTime: 1.4 },
    ],
    regions: [
      {
        id: "R1",
        name: "Upper Cove",
        targetArea: 5,
        color: "#ffd166",
        // Irregular L-cove (exact area = 5)
        targetShape: [
          { col: 2, row: 1 },
          { col: 5, row: 1 },
          { col: 5, row: 2 },
          { col: 3, row: 2 },
          { col: 3, row: 3 },
          { col: 2, row: 3 },
        ],
      },
      {
        id: "R2",
        name: "East Gate",
        targetArea: 6,
        color: "#2ef2e2",
        targetShape: [
          { col: 7, row: 1 },
          { col: 10, row: 1 },
          { col: 10, row: 3 },
          { col: 7, row: 3 },
        ],
      },
      {
        id: "R3",
        name: "Deep Vault",
        targetArea: 6,
        color: "#ff7b6b",
        targetShape: [
          { col: 4, row: 4 },
          { col: 7, row: 4 },
          { col: 7, row: 6 },
          { col: 4, row: 6 },
        ],
      },
    ],
    layout: [
      "DD..D..D..DD",
      "D..........D",
      "....D..D....",
      "............",
      "..D......D..",
      "D...D..D...D",
      "DD........DD",
    ],
  },
  {
    id: 5,
    name: "Bioluminescent Sanctuary",
    subtitle: "Final trial: currents, unstable reefs & timed barriers",
    targetArea: 17,
    moveBudget: 56,
    tolerance: 0.06,
    accent: "#38bdf8",
    pattern: "concentric",
    coralNodes: [],
    regions: [
      {
        id: "R1",
        name: "Glow Spire",
        targetArea: 5,
        color: "#38bdf8",
        targetShape: [
          { col: 1, row: 1 },
          { col: 4, row: 1 },
          { col: 4, row: 2 },
          { col: 2, row: 2 },
          { col: 2, row: 3 },
          { col: 1, row: 3 },
        ],
      },
      {
        id: "R2",
        name: "Tide Hollow",
        targetArea: 6,
        color: "#c084fc",
        targetShape: [
          { col: 5, row: 2 },
          { col: 8, row: 2 },
          { col: 8, row: 4 },
          { col: 5, row: 4 },
        ],
      },
      {
        id: "R3",
        name: "Pearl Basin",
        targetArea: 6,
        color: "#2ef2e2",
        targetShape: [
          { col: 8, row: 4 },
          { col: 11, row: 4 },
          { col: 11, row: 6 },
          { col: 8, row: 6 },
        ],
      },
    ],
    currents: [
      { col: 3, row: 3, dir: "right" },
      { col: 6, row: 1, dir: "down" },
      { col: 9, row: 3, dir: "down" },
      { col: 6, row: 6, dir: "left" },
    ],
    unstableGroups: [
      {
        id: "U1",
        duration: 2.0,
        cells: [
          { col: 4, row: 3 },
          { col: 4, row: 4 },
        ],
      },
      {
        id: "U2",
        duration: 2.0,
        cells: [
          { col: 7, row: 2 },
          { col: 7, row: 3 },
        ],
      },
    ],
    barriers: [
      { col: 4, row: 1, side: "right", axis: "v", range: 2, speed: 0.9, cycle: 4.2, openTime: 1.5 },
      { col: 6, row: 3, side: "bottom", axis: "h", range: 1, speed: 0.85, cycle: 4.0, openTime: 1.4 },
      { col: 9, row: 4, side: "right", axis: "v", range: 1, speed: 0.95, cycle: 4.5, openTime: 1.6 },
    ],
    layout: [
      "DD..D..D..DD",
      "............",
      "...D...D....",
      "............",
      "..D......D..",
      "....D..D....",
      "DD........DD",
    ],
  },
];

/**
 * Returns a level definition by 1-based level number.
 * @param {number} levelNumber
 * @returns {object}
 */
export function getLevel(levelNumber) {
  return LEVELS.find((level) => level.id === levelNumber) || LEVELS[0];
}

/**
 * Returns the tile type at (col, row): "playable" or "decorative".
 * @param {object} level
 * @param {number} col
 * @param {number} row
 * @returns {"playable" | "decorative"}
 */
export function getTileType(level, col, row) {
  const rowStr = level?.layout?.[row];
  if (!rowStr || col < 0 || col >= rowStr.length) return "decorative";
  return rowStr[col] === "." ? "playable" : "decorative";
}

/**
 * Checks whether a cell at (col, row) is playable.
 * @param {object} level
 * @param {number} col
 * @param {number} row
 * @returns {boolean}
 */
export function isPlayableCell(level, col, row) {
  return getTileType(level, col, row) === "playable";
}

/**
 * Returns the directional current object at (col, row), or null if none.
 * @param {object} level
 * @param {number} col
 * @param {number} row
 * @returns {{ col: number, row: number, dir: "up"|"down"|"left"|"right" } | null}
 */
export function getCurrentAt(level, col, row) {
  const currents = level?.currents;
  if (!currents) return null;
  return currents.find((c) => c.col === col && c.row === row) || null;
}
