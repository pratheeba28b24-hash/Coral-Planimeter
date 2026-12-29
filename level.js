/**
 * Coral Planimeter - Level Definitions & Grid Layouts
 * Phase 3: Defines playable vs. decorative tile maps for each reef level.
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
    subtitle: "Gentle currents & broad coral beds",
    targetArea: 12,
    tolerance: 0.09,
    accent: "#2ef2e2",
    coralNodes: [],
    targetShape: [
      { col: 4, row: 2 },
      { col: 8, row: 2 },
      { col: 8, row: 5 },
      { col: 4, row: 5 },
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
    subtitle: "Bioluminescent arches & tighter bounds",
    targetArea: 16,
    tolerance: 0.06,
    accent: "#ff6f61",
    coralNodes: [],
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
    subtitle: "Deep trench glow & precision tracing",
    targetArea: 20,
    tolerance: 0.05,
    accent: "#a855f7",
    coralNodes: [],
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
