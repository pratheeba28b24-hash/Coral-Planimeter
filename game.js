/**
 * Coral Planimeter - Main Game Entry Point
 * Phase 2: Bioluminescent underwater reef environment, title screen,
 *          menu navigation, instructions modal, and level selection.
 */

import {
  stepPhysics,
  computePolygonArea,
  computeGridBounds,
  pixelToGridCell,
  gridCellToCenter,
  formatCellCoord,
} from "./physics.js";
import { GRID_CONFIG, LEVELS, getLevel, isPlayableCell } from "./level.js";

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const hudOverlay = document.getElementById("hud-overlay");
const hudLevel = document.getElementById("hud-level");
const hudLevelName = document.getElementById("hud-level-name");
const hudCell = document.getElementById("hud-cell");
const hudArea = document.getElementById("hud-area");
const hudTarget = document.getElementById("hud-target");

const menuScreen = document.getElementById("menu-screen");
const instructionsScreen = document.getElementById("instructions-screen");
const levelScreen = document.getElementById("level-screen");
const levelGrid = document.getElementById("level-grid");

const btnStart = document.getElementById("btn-start");
const btnLevels = document.getElementById("btn-levels");
const btnInstructions = document.getElementById("btn-instructions");
const btnCloseInstructions = document.getElementById("btn-close-instructions");
const btnCloseLevels = document.getElementById("btn-close-levels");
const btnMenu = document.getElementById("btn-menu");

const gridBounds = computeGridBounds(GRID_CONFIG, canvas.width, canvas.height);

const state = {
  screen: "menu", // "menu" | "instructions" | "levels" | "playing"
  currentLevel: getLevel(1),
  elapsedTime: 0,
  lastTimestamp: 0,
  hoveredCell: null,
  selectedCell: null,
  tracePoints: [],
  player: {
    col: 2,
    row: 3,
    renderX: 0,
    renderY: 0,
    facingX: 1,
    facingY: 0,
    moving: false,
    moveProgress: 0,
    bumpTimer: 0,
    bumpDirX: 0,
    bumpDirY: 0,
    moveSpeed: 10, // higher = snappier interpolation between cells
  },
};

// Pre-generated bioluminescent particles (plankton / spores)
const particles = Array.from({ length: 58 }, (_, i) => ({
  x: (i * 197.3) % canvas.width,
  y: (i * 113.7) % canvas.height,
  r: 1.1 + (i % 4) * 0.75,
  speedY: 8 + (i % 7) * 3.2,
  driftAmp: 10 + (i % 5) * 6,
  driftSpeed: 0.5 + (i % 6) * 0.18,
  phase: i * 1.17,
  color: i % 3 === 0 ? "#2ef2e2" : i % 3 === 1 ? "#ff907e" : "#c09dff",
}));

// Pre-generated glowing bubbles
const bubbles = Array.from({ length: 16 }, (_, i) => ({
  x: 60 + ((i * 151) % (canvas.width - 120)),
  y: (i * 89) % canvas.height,
  r: 3 + (i % 4) * 2.1,
  speed: 18 + (i % 5) * 6,
  phase: i * 0.9,
}));

// Kelp / seaweed fronds along the seabed
const kelpFronds = [
  { x: 48, height: 155, segments: 6, color: "#158f8a" },
  { x: 86, height: 118, segments: 5, color: "#1bb2a9" },
  { x: 162, height: 92, segments: 4, color: "#147575" },
  { x: 805, height: 120, segments: 5, color: "#147575" },
  { x: 868, height: 170, segments: 6, color: "#158f8a" },
  { x: 912, height: 128, segments: 5, color: "#1bb2a9" },
];

// Glowing coral clusters anchored to the reef floor
const coralClusters = [
  { x: 125, y: 545, scale: 1.05, color: "#ff7b6b", glow: "rgba(255, 123, 107, 0.55)", type: "branch" },
  { x: 255, y: 562, scale: 0.8, color: "#2ef2e2", glow: "rgba(46, 242, 226, 0.5)", type: "fan" },
  { x: 375, y: 572, scale: 0.72, color: "#c084fc", glow: "rgba(192, 132, 252, 0.5)", type: "brain" },
  { x: 615, y: 568, scale: 0.85, color: "#ff9a8b", glow: "rgba(255, 154, 139, 0.5)", type: "brain" },
  { x: 735, y: 556, scale: 0.95, color: "#2ef2e2", glow: "rgba(46, 242, 226, 0.5)", type: "branch" },
  { x: 840, y: 548, scale: 0.9, color: "#b388ff", glow: "rgba(179, 136, 255, 0.52)", type: "fan" },
];

function setScreen(nextScreen) {
  state.screen = nextScreen;
  menuScreen.classList.toggle("hidden", nextScreen !== "menu");
  instructionsScreen.classList.toggle("hidden", nextScreen !== "instructions");
  levelScreen.classList.toggle("hidden", nextScreen !== "levels");
  hudOverlay.classList.toggle("hidden", nextScreen !== "playing");
  updateHud();
}

function findSpawnCell(level) {
  // Prefer a playable tile near the left-center of the grid
  const preferred = [
    { col: 2, row: 3 },
    { col: 3, row: 3 },
    { col: 1, row: 3 },
  ];
  for (const pos of preferred) {
    if (isPlayableCell(level, pos.col, pos.row)) return pos;
  }
  for (let row = 0; row < GRID_CONFIG.rows; row += 1) {
    for (let col = 0; col < GRID_CONFIG.cols; col += 1) {
      if (isPlayableCell(level, col, row)) return { col, row };
    }
  }
  return { col: 0, row: 0 };
}

function resetPlayerToSpawn() {
  const spawn = findSpawnCell(state.currentLevel);
  const center = gridCellToCenter(spawn.col, spawn.row, gridBounds);
  state.player.col = spawn.col;
  state.player.row = spawn.row;
  state.player.renderX = center.x;
  state.player.renderY = center.y;
  state.player.facingX = 1;
  state.player.facingY = 0;
  state.player.moving = false;
  state.player.moveProgress = 0;
  state.player.bumpTimer = 0;
}

function startLevel(levelNumber) {
  state.currentLevel = getLevel(levelNumber);
  state.tracePoints = [];
  state.selectedCell = null;
  resetPlayerToSpawn();
  setScreen("playing");
}

function buildLevelCards() {
  if (!levelGrid) return;
  levelGrid.innerHTML = "";

  LEVELS.forEach((level) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "level-card";
    card.style.setProperty("--card-accent", level.accent);
    card.innerHTML = `
      <span class="level-card-num">Level ${level.id}</span>
      <span class="level-card-name">${level.name}</span>
      <span class="level-card-sub">${level.subtitle}</span>
      <span class="level-card-target">Target Area: ${level.targetArea.toLocaleString()}</span>
    `;
    card.addEventListener("click", () => startLevel(level.id));
    levelGrid.appendChild(card);
  });
}

function updateHud() {
  const currentArea = computePolygonArea(state.tracePoints);
  if (hudLevel) hudLevel.textContent = String(state.currentLevel.id);
  if (hudLevelName) hudLevelName.textContent = state.currentLevel.name;
  if (hudCell) {
    if (state.hoveredCell) {
      const tag = isPlayableCell(state.currentLevel, state.hoveredCell.col, state.hoveredCell.row)
        ? ""
        : " (reef)";
      hudCell.textContent = `${state.hoveredCell.coord}${tag}`;
    } else {
      hudCell.textContent = "--";
    }
  }
  if (hudArea) hudArea.textContent = currentArea.toFixed(2);
  if (hudTarget) hudTarget.textContent = state.currentLevel.targetArea.toFixed(2);
}

function drawWaterBackdrop() {
  const { width, height } = canvas;
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, "#0b4f6e");
  grad.addColorStop(0.35, "#062c47");
  grad.addColorStop(0.75, "#03192b");
  grad.addColorStop(1, "#020e1a");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
}

function drawCausticRays(time) {
  const { width, height } = canvas;
  ctx.save();
  ctx.globalCompositeOperation = "screen";

  for (let i = 0; i < 6; i += 1) {
    const baseX = 110 + i * 155 + Math.sin(time * 0.4 + i) * 28;
    const spread = 55 + (i % 3) * 20;
    const grad = ctx.createLinearGradient(baseX, 0, baseX - 40, height * 0.85);
    grad.addColorStop(0, "rgba(46, 242, 226, 0.14)");
    grad.addColorStop(0.5, "rgba(46, 242, 226, 0.05)");
    grad.addColorStop(1, "rgba(46, 242, 226, 0)");

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(baseX - spread * 0.45, 0);
    ctx.lineTo(baseX + spread * 0.45, 0);
    ctx.lineTo(baseX + spread * 1.4, height * 0.88);
    ctx.lineTo(baseX - spread * 1.1, height * 0.88);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

function drawDistantReefSilhouettes() {
  const { width, height } = canvas;

  // Far ridge
  ctx.fillStyle = "rgba(4, 24, 42, 0.72)";
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, 445);
  ctx.quadraticCurveTo(160, 395, 310, 455);
  ctx.quadraticCurveTo(475, 515, 650, 430);
  ctx.quadraticCurveTo(820, 360, width, 435);
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  // Mid ridge
  ctx.fillStyle = "rgba(3, 18, 32, 0.9)";
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, 505);
  ctx.quadraticCurveTo(180, 465, 355, 520);
  ctx.quadraticCurveTo(540, 560, 740, 495);
  ctx.quadraticCurveTo(870, 465, width, 510);
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  // Foreground seabed glow rim
  const floorGrad = ctx.createLinearGradient(0, 525, 0, height);
  floorGrad.addColorStop(0, "#05253a");
  floorGrad.addColorStop(1, "#02101c");
  ctx.fillStyle = floorGrad;
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, 540);
  ctx.quadraticCurveTo(240, 565, 480, 548);
  ctx.quadraticCurveTo(720, 532, width, 550);
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();
}

function drawKelp(time) {
  kelpFronds.forEach((frond, idx) => {
    const segLen = frond.height / frond.segments;
    let x = frond.x;
    let y = canvas.height - 25;

    ctx.save();
    ctx.strokeStyle = frond.color;
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x, y);

    for (let s = 1; s <= frond.segments; s += 1) {
      const sway = Math.sin(time * 1.4 + idx + s * 0.65) * (s * 3.2);
      const nextX = frond.x + sway;
      const nextY = y - segLen;
      ctx.quadraticCurveTo(x + sway * 0.35, y - segLen * 0.5, nextX, nextY);
      x = nextX;
      y = nextY;
    }
    ctx.stroke();

    // Bioluminescent tip
    ctx.fillStyle = "#2ef2e2";
    ctx.shadowColor = "#2ef2e2";
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(x, y, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

function drawBranchCoral(scale, color) {
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  ctx.lineWidth = 8 * scale;

  const branches = [
    [0, 0, 0, -56 * scale],
    [0, -28 * scale, -24 * scale, -54 * scale],
    [0, -34 * scale, 26 * scale, -60 * scale],
    [-16 * scale, -44 * scale, -34 * scale, -68 * scale],
    [18 * scale, -46 * scale, 36 * scale, -74 * scale],
  ];

  branches.forEach(([x1, y1, x2, y2]) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  });

  // Glowing polyps at tips
  ctx.fillStyle = "#fff5f0";
  branches.slice(1).forEach(([, , x2, y2]) => {
    ctx.beginPath();
    ctx.arc(x2, y2, 3.2 * scale, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawFanCoral(scale, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.6 * scale;
  ctx.lineCap = "round";

  for (let i = -3; i <= 3; i += 1) {
    const angle = -Math.PI / 2 + i * 0.24;
    const len = (58 - Math.abs(i) * 5) * scale;
    const ex = Math.cos(angle) * len;
    const ey = Math.sin(angle) * len;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(ex * 0.55, ey * 0.35, ex, ey);
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(0, -14 * scale, 34 * scale, -Math.PI * 0.85, -Math.PI * 0.15);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
  ctx.lineWidth = 1.6 * scale;
  ctx.stroke();
}

function drawBrainCoral(scale, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -8 * scale, 36 * scale, 22 * scale, 0, Math.PI, 0, false);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "rgba(2, 16, 29, 0.35)";
  ctx.lineWidth = 2.2 * scale;
  ctx.beginPath();
  ctx.arc(-10 * scale, -14 * scale, 10 * scale, 0.2, Math.PI - 0.2);
  ctx.moveTo(2 * scale, -18 * scale);
  ctx.arc(10 * scale, -14 * scale, 10 * scale, Math.PI + 0.2, -0.2);
  ctx.stroke();
}

function drawCorals(time) {
  coralClusters.forEach((coral, i) => {
    const pulse = 1 + Math.sin(time * 1.8 + i * 1.2) * 0.12;
    ctx.save();
    ctx.translate(coral.x, coral.y);
    ctx.shadowColor = coral.glow;
    ctx.shadowBlur = 18 * pulse;

    if (coral.type === "branch") {
      drawBranchCoral(coral.scale, coral.color);
    } else if (coral.type === "fan") {
      drawFanCoral(coral.scale, coral.color);
    } else {
      drawBrainCoral(coral.scale, coral.color);
    }

    ctx.restore();
  });
}

function drawParticles(time) {
  const { width, height } = canvas;
  ctx.save();

  particles.forEach((p) => {
    const y = (p.y - time * p.speedY) % height;
    const wrappedY = y < 0 ? y + height : y;
    const x = p.x + Math.sin(time * p.driftSpeed + p.phase) * p.driftAmp;
    const alpha = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(time * 2 + p.phase));

    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc((x + width) % width, wrappedY, p.r, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.restore();
}

function drawBubbles(time) {
  const { height } = canvas;
  ctx.save();

  bubbles.forEach((b) => {
    const y = (b.y - time * b.speed) % height;
    const wrappedY = y < 0 ? y + height : y;
    const x = b.x + Math.sin(time * 1.1 + b.phase) * 9;

    ctx.strokeStyle = "rgba(180, 245, 255, 0.32)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(x, wrappedY, b.r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "rgba(255, 255, 255, 0.38)";
    ctx.beginPath();
    ctx.arc(x - b.r * 0.32, wrappedY - b.r * 0.32, b.r * 0.28, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.restore();
}

function drawGridSystem(time) {
  if (state.screen !== "playing") return;

  const { cols, rows, cellSize, originX, originY, width, height } = gridBounds;
  const level = state.currentLevel;

  ctx.save();

  // Outer glowing grid container backdrop
  ctx.fillStyle = "rgba(2, 18, 32, 0.56)";
  ctx.fillRect(originX, originY, width, height);

  // Render each cell differentiating playable vs. decorative areas
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const x = originX + col * cellSize;
      const y = originY + row * cellSize;
      const playable = isPlayableCell(level, col, row);
      const isHovered =
        state.hoveredCell &&
        state.hoveredCell.col === col &&
        state.hoveredCell.row === row;
      const isSelected =
        state.selectedCell &&
        state.selectedCell.col === col &&
        state.selectedCell.row === row;

      if (playable) {
        ctx.fillStyle = isHovered
          ? "rgba(46, 242, 226, 0.18)"
          : (row + col) % 2 === 0
            ? "rgba(10, 56, 84, 0.34)"
            : "rgba(6, 40, 62, 0.34)";
        ctx.fillRect(x, y, cellSize, cellSize);
      } else {
        // Decorative reef tile (darker with subtle diagonal hatching + coral dot)
        ctx.fillStyle = "rgba(18, 22, 42, 0.68)";
        ctx.fillRect(x, y, cellSize, cellSize);

        ctx.strokeStyle = "rgba(255, 123, 107, 0.16)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + 6, y + cellSize - 6);
        ctx.lineTo(x + cellSize - 6, y + 6);
        ctx.stroke();

        const center = gridCellToCenter(col, row, gridBounds);
        ctx.fillStyle = level.accent;
        ctx.globalAlpha = 0.32 + Math.sin(time * 2 + col + row) * 0.1;
        ctx.beginPath();
        ctx.arc(center.x, center.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // Inner cell border
      ctx.strokeStyle = playable
        ? "rgba(46, 242, 226, 0.2)"
        : "rgba(255, 123, 107, 0.18)";
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, cellSize, cellSize);

      // Highlight selected / hovered cell border
      if (isSelected) {
        ctx.strokeStyle = "#ff7b6b";
        ctx.lineWidth = 2.5;
        ctx.strokeRect(x + 1.5, y + 1.5, cellSize - 3, cellSize - 3);
      } else if (isHovered) {
        ctx.strokeStyle = playable ? "#2ef2e2" : "rgba(255, 123, 107, 0.75)";
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, cellSize - 2, cellSize - 2);
      }

      // Subtle cell coordinate label inside playable cells
      if (playable) {
        ctx.fillStyle = isHovered
          ? "rgba(238, 249, 252, 0.9)"
          : "rgba(154, 197, 216, 0.38)";
        ctx.font = "10px system-ui, -apple-system, sans-serif";
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillText(formatCellCoord(col, row), x + 4, y + 3);
      }
    }
  }

  // Visible outer grid boundary
  ctx.strokeStyle = "rgba(46, 242, 226, 0.65)";
  ctx.lineWidth = 2;
  ctx.shadowColor = "rgba(46, 242, 226, 0.35)";
  ctx.shadowBlur = 10;
  ctx.strokeRect(originX, originY, width, height);
  ctx.shadowBlur = 0;

  // Column labels (A–L) along top
  ctx.fillStyle = "rgba(154, 197, 216, 0.85)";
  ctx.font = "600 11px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "bottom";
  for (let col = 0; col < cols; col += 1) {
    const cx = originX + col * cellSize + cellSize / 2;
    ctx.fillText(String.fromCharCode(65 + col), cx, originY - 6);
  }

  // Row labels (1–7) along left
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  for (let row = 0; row < rows; row += 1) {
    const ry = originY + row * cellSize + cellSize / 2;
    ctx.fillText(String(row + 1), originX - 8, ry);
  }

  ctx.restore();
}

function tryMovePlayer(dx, dy) {
  if (state.screen !== "playing") return;

  const targetCol = state.player.col + dx;
  const targetRow = state.player.row + dy;

  state.player.facingX = dx;
  state.player.facingY = dy;

  const inBounds =
    targetCol >= 0 &&
    targetCol < GRID_CONFIG.cols &&
    targetRow >= 0 &&
    targetRow < GRID_CONFIG.rows;

  if (inBounds && isPlayableCell(state.currentLevel, targetCol, targetRow)) {
    state.player.col = targetCol;
    state.player.row = targetRow;
    state.player.moving = true;
    state.player.bumpTimer = 0;
  } else {
    // Subtle bump feedback when hitting a wall or decorative reef tile
    state.player.bumpTimer = 0.14;
    state.player.bumpDirX = dx;
    state.player.bumpDirY = dy;
  }
}

function updatePlayer(dt) {
  if (state.screen !== "playing") return;

  const p = state.player;
  const target = gridCellToCenter(p.col, p.row, gridBounds);
  const lerp = 1 - Math.exp(-p.moveSpeed * dt);

  p.renderX += (target.x - p.renderX) * lerp;
  p.renderY += (target.y - p.renderY) * lerp;

  const dist = Math.hypot(target.x - p.renderX, target.y - p.renderY);
  if (dist < 0.75) {
    p.renderX = target.x;
    p.renderY = target.y;
    p.moving = false;
  } else {
    p.moving = true;
  }

  if (p.bumpTimer > 0) {
    p.bumpTimer = Math.max(0, p.bumpTimer - dt);
  }
}

function drawPlayer(time) {
  if (state.screen !== "playing") return;

  const p = state.player;
  const bob = Math.sin(time * (p.moving ? 12 : 3.2)) * (p.moving ? 1.5 : 2.8);
  const bumpOffset = p.bumpTimer > 0 ? Math.sin((p.bumpTimer / 0.14) * Math.PI) * 6 : 0;
  const x = p.renderX + p.bumpDirX * bumpOffset;
  const y = p.renderY + p.bumpDirY * bumpOffset + bob;
  const angle = Math.atan2(p.facingY, p.facingX);

  ctx.save();
  ctx.translate(x, y);

  // Subtle floor ring under the player
  ctx.beginPath();
  ctx.arc(0, 0, 19 + (p.moving ? Math.sin(time * 16) * 2 : 0), 0, Math.PI * 2);
  ctx.strokeStyle = p.bumpTimer > 0
    ? "rgba(255, 123, 107, 0.75)"
    : "rgba(46, 242, 226, 0.45)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.rotate(angle);

  // Glowing thruster plume when moving
  if (p.moving) {
    ctx.fillStyle = "rgba(46, 242, 226, 0.55)";
    ctx.shadowColor = "#2ef2e2";
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-22 - Math.random() * 5, 0);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  // Submersible / planimeter drone body
  ctx.fillStyle = "#ff7b6b";
  ctx.strokeStyle = "#fff1ed";
  ctx.lineWidth = 2;
  ctx.shadowColor = "rgba(255, 123, 107, 0.6)";
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.moveTo(15, 0);
  ctx.quadraticCurveTo(6, -12, -10, -9);
  ctx.lineTo(-14, 0);
  ctx.lineTo(-10, 9);
  ctx.quadraticCurveTo(6, 12, 15, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Glowing cyan visor / sensor dome
  ctx.fillStyle = "#2ef2e2";
  ctx.shadowColor = "#2ef2e2";
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.arc(4, 0, 5.2, 0, Math.PI * 2);
  ctx.fill();

  // Visor specular highlight
  ctx.shadowBlur = 0;
  ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
  ctx.beginPath();
  ctx.arc(5.5, -1.6, 1.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function renderScene(time) {
  drawWaterBackdrop();
  drawCausticRays(time);
  drawDistantReefSilhouettes();
  drawKelp(time);
  drawCorals(time);
  drawBubbles(time);
  drawParticles(time);
  drawGridSystem(time);
  drawPlayer(time);
}

function gameLoop(timestamp) {
  const dt = state.lastTimestamp
    ? Math.min((timestamp - state.lastTimestamp) / 1000, 0.05)
    : 0;
  state.lastTimestamp = timestamp;

  stepPhysics(state, dt);
  updatePlayer(dt);
  renderScene(state.elapsedTime);
  if (state.screen === "playing") updateHud();

  window.requestAnimationFrame(gameLoop);
}

function getCanvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * canvas.width,
    y: ((event.clientY - rect.top) / rect.height) * canvas.height,
  };
}

function bindEvents() {
  btnStart?.addEventListener("click", () => startLevel(state.currentLevel.id));
  btnLevels?.addEventListener("click", () => setScreen("levels"));
  btnInstructions?.addEventListener("click", () => setScreen("instructions"));
  btnCloseInstructions?.addEventListener("click", () => setScreen("menu"));
  btnCloseLevels?.addEventListener("click", () => setScreen("menu"));
  btnMenu?.addEventListener("click", () => {
    state.hoveredCell = null;
    state.selectedCell = null;
    setScreen("menu");
  });

  canvas.addEventListener("mousemove", (event) => {
    if (state.screen !== "playing") return;
    const pt = getCanvasPoint(event);
    state.hoveredCell = pixelToGridCell(pt.x, pt.y, gridBounds);
  });

  canvas.addEventListener("mouseleave", () => {
    state.hoveredCell = null;
  });

  canvas.addEventListener("click", (event) => {
    if (state.screen !== "playing") return;
    const pt = getCanvasPoint(event);
    const cell = pixelToGridCell(pt.x, pt.y, gridBounds);
    if (cell && isPlayableCell(state.currentLevel, cell.col, cell.row)) {
      state.selectedCell = cell;
    }
  });

  window.addEventListener("keydown", (event) => {
    if (state.screen !== "playing") return;

    const key = event.key.toLowerCase();
    let dx = 0;
    let dy = 0;

    if (key === "arrowup" || key === "w") dy = -1;
    else if (key === "arrowdown" || key === "s") dy = 1;
    else if (key === "arrowleft" || key === "a") dx = -1;
    else if (key === "arrowright" || key === "d") dx = 1;
    else return;

    event.preventDefault();
    tryMovePlayer(dx, dy);
  });
}

function init() {
  buildLevelCards();
  bindEvents();
  setScreen("menu");
  window.requestAnimationFrame(gameLoop);
}

init();
