/**
 * Coral Planimeter - Physics, Geometry & Grid Detection Module
 * Phase 3: Grid coordinate conversion, bounds detection, and positioning helpers.
 */

export const PHYSICS_CONFIG = {
  gravity: 0,
  damping: 0.98,
  fixedStep: 1 / 60,
};

/**
 * Computes the layout geometry for centering a grid inside the canvas.
 * @param {object} gridConfig - { cols, rows, cellSize }
 * @param {number} canvasWidth
 * @param {number} canvasHeight
 * @returns {{ cols: number, rows: number, cellSize: number, originX: number, originY: number, width: number, height: number }}
 */
export function computeGridBounds(gridConfig, canvasWidth, canvasHeight) {
  const { cols, rows, cellSize } = gridConfig;
  const width = cols * cellSize;
  const height = rows * cellSize;
  const originX = Math.round((canvasWidth - width) / 2);
  // Slight downward offset to leave breathing room for the HUD bar
  const originY = Math.round((canvasHeight - height) / 2) + 8;

  return { cols, rows, cellSize, originX, originY, width, height };
}

/**
 * Converts a 0-based (col, row) index into a human-readable coordinate like "A1".
 * @param {number} col
 * @param {number} row
 * @returns {string}
 */
export function formatCellCoord(col, row) {
  const colLabel = String.fromCharCode(65 + col);
  return `${colLabel}${row + 1}`;
}

/**
 * Converts canvas pixel coordinates into a grid cell { col, row }, or null if outside.
 * @param {number} px
 * @param {number} py
 * @param {object} bounds - Result from computeGridBounds()
 * @returns {{ col: number, row: number, coord: string } | null}
 */
export function pixelToGridCell(px, py, bounds) {
  const localX = px - bounds.originX;
  const localY = py - bounds.originY;

  if (
    localX < 0 ||
    localY < 0 ||
    localX >= bounds.width ||
    localY >= bounds.height
  ) {
    return null;
  }

  const col = Math.floor(localX / bounds.cellSize);
  const row = Math.floor(localY / bounds.cellSize);
  return { col, row, coord: formatCellCoord(col, row) };
}

/**
 * Returns the canvas pixel center of a given grid cell.
 * @param {number} col
 * @param {number} row
 * @param {object} bounds
 * @returns {{ x: number, y: number }}
 */
export function gridCellToCenter(col, row, bounds) {
  return {
    x: bounds.originX + col * bounds.cellSize + bounds.cellSize * 0.5,
    y: bounds.originY + row * bounds.cellSize + bounds.cellSize * 0.5,
  };
}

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
