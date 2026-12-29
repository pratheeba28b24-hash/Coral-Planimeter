/**
 * Coral Planimeter - Level Definitions & Loader
 * Phase 2: Starter levels for Level Selection.
 */

export const LEVELS = [
  {
    id: 1,
    name: "Shallow Reef",
    subtitle: "Gentle currents & broad coral beds",
    targetArea: 12000,
    tolerance: 0.08,
    accent: "#2ec4b6",
    coralNodes: [],
  },
  {
    id: 2,
    name: "Twilight Shelf",
    subtitle: "Bioluminescent arches & tighter bounds",
    targetArea: 18500,
    tolerance: 0.06,
    accent: "#ff6f61",
    coralNodes: [],
  },
  {
    id: 3,
    name: "Abyssal Garden",
    subtitle: "Deep trench glow & precision tracing",
    targetArea: 24000,
    tolerance: 0.05,
    accent: "#a855f7",
    coralNodes: [],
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
