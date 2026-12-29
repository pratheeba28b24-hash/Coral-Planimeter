/**
 * Coral Planimeter - Level Definitions & Loader
 * Phase 1: Initial level structure scaffold.
 */

export const LEVELS = [
  {
    id: 1,
    name: "Shallow Reef",
    targetArea: 12000,
    tolerance: 0.08,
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
