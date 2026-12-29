/**
 * Coral Planimeter - Physics & Geometry Module
 * Phase 1: Base physics/geometry helpers scaffold.
 */

export const PHYSICS_CONFIG = {
  gravity: 0,
  damping: 0.98,
  fixedStep: 1 / 60,
};

/**
 * Computes the signed area of a closed polygon using the shoelace formula.
 * @param {Array<{x: number, y: number}>} points
 * @returns {number}
 */
export function computePolygonArea(points) {
  if (!points || points.length < 3) return 0;

  let sum = 0;
  for (let i = 0; i < points.length; i += 1) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    sum += a.x * b.y - b.x * a.y;
  }

  return Math.abs(sum) * 0.5;
}

/**
 * Advances simulation state by delta time (seconds).
 * @param {object} state
 * @param {number} dt
 */
export function stepPhysics(state, dt) {
  if (!state) return;
  state.elapsedTime = (state.elapsedTime || 0) + dt;
}
