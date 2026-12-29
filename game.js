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
import { GRID_CONFIG, LEVELS, getLevel, isPlayableCell, getCurrentAt } from "./level.js";

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const hudOverlay = document.getElementById("hud-overlay");
const hudLevel = document.getElementById("hud-level");
const hudLevelName = document.getElementById("hud-level-name");
const hudCell = document.getElementById("hud-cell");
const hudArea = document.getElementById("hud-area");
const hudTarget = document.getElementById("hud-target");
const hudRegions = document.getElementById("hud-regions");
const hudAccuracy = document.getElementById("hud-accuracy");
const hudMoves = document.getElementById("hud-moves");
const btnWheelToggle = document.getElementById("btn-wheel-toggle");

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
const btnResetTrace = document.getElementById("btn-reset-trace");
const completeScreen = document.getElementById("complete-screen");
const completeTitle = document.getElementById("complete-title");
const completeStats = document.getElementById("complete-stats");
const btnNextLevel = document.getElementById("btn-next-level");
const btnReplayLevel = document.getElementById("btn-replay-level");
const btnCompleteLevels = document.getElementById("btn-complete-levels");
const btnCompleteMenu = document.getElementById("btn-complete-menu");
const failScreen = document.getElementById("fail-screen");
const failReason = document.getElementById("fail-reason");
const btnRetryLevel = document.getElementById("btn-retry-level");
const btnFailMenu = document.getElementById("btn-fail-menu");

const gridBounds = computeGridBounds(GRID_CONFIG, canvas.width, canvas.height);

function createWheelNode(id, col, row, color) {
  return {
    id,
    col,
    row,
    renderX: 0,
    renderY: 0,
    facingX: 1,
    facingY: 0,
    moving: false,
    wheelAngle: 0,
    bumpTimer: 0,
    bumpDirX: 0,
    bumpDirY: 0,
    moveSpeed: 10,
    color,
  };
}

const state = {
  screen: "menu", // "menu" | "instructions" | "levels" | "playing" | "complete"
  currentLevel: getLevel(1),
  elapsedTime: 0,
  lastTimestamp: 0,
  hoveredCell: null,
  selectedCell: null,
  tracePoints: [], // array of { col, row } for closed-boundary tracing
  traceClosed: false,
  enclosedArea: 0,
  lastAccuracy: null, // latest loop accuracy percentage
  feedbackMsg: "",
  feedbackColor: "#2ef2e2",
  feedbackTimer: 0,
  movesUsed: 0,
  moveBudget: 28,
  unstableStates: [], // { id, duration, timeLeft, active, collapsed, regenTimer, cells }
  totalScore: 0,
  completedRegions: [], // IDs of completed regions in current level
  activeWheel: "A", // "A" | "B"
  wheels: {
    A: createWheelNode("A", 2, 3, "#ff7b6b"),
    B: createWheelNode("B", 4, 3, "#2ef2e2"),
  },
  ripples: [], // visual feedback rings spawned when a wheel moves
  celebrationParticles: [], // victory sparkles/confetti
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
  completeScreen?.classList.toggle("hidden", nextScreen !== "complete");
  failScreen?.classList.toggle("hidden", nextScreen !== "fail");
  hudOverlay.classList.toggle("hidden", nextScreen !== "playing");
  updateHud();
}

function triggerFailure(reason) {
  if (state.screen !== "playing") return;
  if (failReason) failReason.textContent = reason;
  setScreen("fail");
}

function findSpawnPair(level) {
  // Prefer two nearby playable cells on row 3
  const preferredPairs = [
    [{ col: 2, row: 3 }, { col: 5, row: 3 }],
    [{ col: 3, row: 3 }, { col: 6, row: 3 }],
    [{ col: 1, row: 3 }, { col: 4, row: 3 }],
  ];
  for (const [a, b] of preferredPairs) {
    if (isPlayableCell(level, a.col, a.row) && isPlayableCell(level, b.col, b.row)) {
      return [a, b];
    }
  }
  const found = [];
  for (let row = 0; row < GRID_CONFIG.rows && found.length < 2; row += 1) {
    for (let col = 0; col < GRID_CONFIG.cols && found.length < 2; col += 1) {
      if (isPlayableCell(level, col, row)) found.push({ col, row });
    }
  }
  return found.length === 2 ? found : [{ col: 0, row: 0 }, { col: 1, row: 0 }];
}

function resetWheelsToSpawn() {
  const [spawnA, spawnB] = findSpawnPair(state.currentLevel);
  const centerA = gridCellToCenter(spawnA.col, spawnA.row, gridBounds);
  const centerB = gridCellToCenter(spawnB.col, spawnB.row, gridBounds);

  Object.assign(state.wheels.A, {
    col: spawnA.col,
    row: spawnA.row,
    renderX: centerA.x,
    renderY: centerA.y,
    facingX: 1,
    facingY: 0,
    moving: false,
    wheelAngle: 0,
    bumpTimer: 0,
  });

  Object.assign(state.wheels.B, {
    col: spawnB.col,
    row: spawnB.row,
    renderX: centerB.x,
    renderY: centerB.y,
    facingX: -1,
    facingY: 0,
    moving: false,
    wheelAngle: 0,
    bumpTimer: 0,
  });

  state.activeWheel = "A";
  state.ripples = [];
}

function showFeedback(message, color = "#2ef2e2", duration = 2.2) {
  state.feedbackMsg = message;
  state.feedbackColor = color;
  state.feedbackTimer = duration;
}

function resetTrace() {
  const w = state.wheels[state.activeWheel];
  state.tracePoints = [{ col: w.col, row: w.row }];
  state.traceClosed = false;
  state.enclosedArea = 0;
  updateHud();
}

function getCurrentRegion() {
  const regions = state.currentLevel.regions || [];
  return regions.find((r) => !state.completedRegions.includes(r.id)) || regions[0] || null;
}

function initUnstableGroups(level) {
  const groups = level.unstableGroups || [];
  state.unstableStates = groups.map((g) => ({
    id: g.id,
    duration: g.duration,
    timeLeft: g.duration,
    active: false,
    collapsed: false,
    regenTimer: 0,
    cells: g.cells,
  }));
}

function getUnstableGroupAt(col, row) {
  return state.unstableStates.find((g) =>
    g.cells.some((c) => c.col === col && c.row === row)
  ) || null;
}

function startLevel(levelNumber) {
  state.currentLevel = getLevel(levelNumber);
  state.selectedCell = null;
  state.completedRegions = [];
  state.movesUsed = 0;
  state.moveBudget = state.currentLevel.moveBudget || 30;
  state.totalScore = 0;
  initUnstableGroups(state.currentLevel);
  resetWheelsToSpawn();
  resetTrace();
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

function computeGridPolygonArea(cells) {
  if (!cells || cells.length < 3) return 0;
  const pts = cells.map((c) => ({ x: c.col, y: c.row }));
  return computePolygonArea(pts);
}

function updateHud() {
  const currentArea = state.traceClosed
    ? state.enclosedArea
    : computeGridPolygonArea(state.tracePoints);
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
  const currentRegion = getCurrentRegion();
  const targetValue = currentRegion ? currentRegion.targetArea : state.currentLevel.targetArea;
  const totalRegions = (state.currentLevel.regions || []).length || 1;
  if (hudArea) hudArea.textContent = `${currentArea.toFixed(1)}`;
  if (hudTarget) hudTarget.textContent = `${targetValue.toFixed(1)}`;
  if (hudRegions) hudRegions.textContent = `${state.completedRegions.length}/${totalRegions}`;
  if (hudAccuracy) {
    hudAccuracy.textContent = state.lastAccuracy !== null ? `${state.lastAccuracy}%` : "--";
  }
  if (hudMoves) {
    const remaining = Math.max(0, state.moveBudget - state.movesUsed);
    hudMoves.textContent = `${remaining}`;
    hudMoves.style.color = remaining <= 5 ? "#ff7b6b" : "";
  }
  if (btnWheelToggle) {
    btnWheelToggle.textContent = `Wheel: ${state.activeWheel}`;
  }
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
        const pattern = level.pattern || "checker";
        if (pattern === "diagonal") {
          ctx.fillStyle = isHovered
            ? "rgba(46, 242, 226, 0.2)"
            : (row - col + 12) % 3 === 0
              ? "rgba(255, 123, 107, 0.14)"
              : "rgba(6, 40, 62, 0.36)";
        } else if (pattern === "dots") {
          ctx.fillStyle = isHovered ? "rgba(192, 132, 252, 0.2)" : "rgba(8, 34, 58, 0.42)";
        } else if (pattern === "concentric") {
          const distCenter = Math.abs(col - 5.5) + Math.abs(row - 3);
          ctx.fillStyle = isHovered
            ? "rgba(255, 209, 102, 0.2)"
            : distCenter % 2 < 1
              ? "rgba(14, 54, 82, 0.4)"
              : "rgba(6, 30, 50, 0.4)";
        } else {
          ctx.fillStyle = isHovered
            ? "rgba(46, 242, 226, 0.18)"
            : (row + col) % 2 === 0
              ? "rgba(10, 56, 84, 0.34)"
              : "rgba(6, 40, 62, 0.34)";
        }
        ctx.fillRect(x, y, cellSize, cellSize);

        if (pattern === "dots") {
          ctx.fillStyle = "rgba(192, 132, 252, 0.28)";
          ctx.beginPath();
          ctx.arc(x + cellSize / 2, y + cellSize / 2, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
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

function spawnRipple(x, y, color) {
  state.ripples.push({ x, y, radius: 14, maxRadius: 42, alpha: 0.75, color });
}

function toggleActiveWheel() {
  state.activeWheel = state.activeWheel === "A" ? "B" : "A";
  const w = state.wheels[state.activeWheel];
  spawnRipple(w.renderX, w.renderY, w.color);
  updateHud();
}

function getAnimatedBarrier(b, time) {
  const speed = b.speed || 0;
  const range = b.range || 0;
  const offset = range > 0 && speed > 0 ? Math.sin(time * speed) * range : 0;
  const colFloat = b.axis === "h" ? b.col + offset : b.col;
  const rowFloat = b.axis === "v" ? b.row + offset : b.row;

  // Timed safe opening cycle
  let isOpen = false;
  if (b.cycle && b.openTime) {
    const phase = time % b.cycle;
    isOpen = phase >= b.cycle - b.openTime;
  }

  return {
    colFloat,
    rowFloat,
    col: Math.round(colFloat),
    row: Math.round(rowFloat),
    side: b.side,
    isOpen,
  };
}

function isBlockedByBarrier(fromCol, fromRow, toCol, toRow) {
  const barriers = state.currentLevel.barriers || [];
  if (barriers.length === 0) return false;

  const dx = toCol - fromCol;
  const dy = toRow - fromRow;

  return barriers.some((raw) => {
    const b = getAnimatedBarrier(raw, state.elapsedTime);
    if (b.isOpen) return false; // temporary safe opening
    if (b.side === "right" && dy === 0) {
      if (dx === 1 && fromCol === b.col && fromRow === b.row) return true;
      if (dx === -1 && toCol === b.col && toRow === b.row) return true;
    }
    if (b.side === "bottom" && dx === 0) {
      if (dy === 1 && fromCol === b.col && fromRow === b.row) return true;
      if (dy === -1 && toCol === b.col && toRow === b.row) return true;
    }
    return false;
  });
}

function tryMoveActiveWheel(dx, dy) {
  if (state.screen !== "playing") return;

  if (state.movesUsed >= state.moveBudget) {
    showFeedback("Out of moves! Press Reset or Replay.", "#ff7b6b", 2.0);
    return;
  }

  const w = state.wheels[state.activeWheel];
  const other = state.wheels[state.activeWheel === "A" ? "B" : "A"];
  const targetCol = w.col + dx;
  const targetRow = w.row + dy;

  w.facingX = dx;
  w.facingY = dy;

  const inBounds =
    targetCol >= 0 &&
    targetCol < GRID_CONFIG.cols &&
    targetRow >= 0 &&
    targetRow < GRID_CONFIG.rows;

  const occupiedByOther = targetCol === other.col && targetRow === other.row;
  const unstableTarget = getUnstableGroupAt(targetCol, targetRow);
  const blockedByCollapse = unstableTarget && unstableTarget.collapsed;
  const blockedByBarrier = isBlockedByBarrier(w.col, w.row, targetCol, targetRow);

  if (
    inBounds &&
    !occupiedByOther &&
    !blockedByCollapse &&
    !blockedByBarrier &&
    isPlayableCell(state.currentLevel, targetCol, targetRow)
  ) {
    w.col = targetCol;
    w.row = targetRow;
    w.moving = true;
    w.bumpTimer = 0;
    state.movesUsed += 1;

    if (unstableTarget && !unstableTarget.active && !unstableTarget.collapsed) {
      unstableTarget.active = true;
      showFeedback(`Unstable reef ${unstableTarget.id} crumbling!`, "#f59e0b", 1.8);
    }

    const dest = gridCellToCenter(targetCol, targetRow, gridBounds);
    spawnRipple(dest.x, dest.y, w.color);

    // Record closed-boundary trace step
    recordTraceStep(targetCol, targetRow);

    // Apply directional underwater current effect after a brief beat
    const current = getCurrentAt(state.currentLevel, targetCol, targetRow);
    if (current) {
      const dirMap = {
        right: { dx: 1, dy: 0 },
        left: { dx: -1, dy: 0 },
        up: { dx: 0, dy: -1 },
        down: { dx: 0, dy: 1 },
      };
      const vec = dirMap[current.dir];
      if (vec) {
        const pushCol = targetCol + vec.dx;
        const pushRow = targetRow + vec.dy;
        const canPush =
          pushCol >= 0 &&
          pushCol < GRID_CONFIG.cols &&
          pushRow >= 0 &&
          pushRow < GRID_CONFIG.rows &&
          !(pushCol === other.col && pushRow === other.row) &&
          isPlayableCell(state.currentLevel, pushCol, pushRow);

        if (canPush) {
          window.setTimeout(() => {
            if (state.screen !== "playing") return;
            if (w.col === targetCol && w.row === targetRow) {
              w.col = pushCol;
              w.row = pushRow;
              w.moving = true;
              const pushDest = gridCellToCenter(pushCol, pushRow, gridBounds);
              spawnRipple(pushDest.x, pushDest.y, "#38bdf8");
              recordTraceStep(pushCol, pushRow);
            }
          }, 180);
        }
      }
    }
  } else {
    w.bumpTimer = 0.14;
    w.bumpDirX = dx;
    w.bumpDirY = dy;
  }
}

function recordTraceStep(col, row) {
  if (state.traceClosed) {
    state.tracePoints = [{ col, row }];
    state.traceClosed = false;
    state.enclosedArea = 0;
  } else if (state.tracePoints.length === 0) {
    state.tracePoints.push({ col, row });
  } else {
    const last = state.tracePoints[state.tracePoints.length - 1];
    // Prevent duplicate consecutive nodes
    if (last.col === col && last.row === row) return;

    const first = state.tracePoints[0];
    if (
      state.tracePoints.length >= 4 &&
      col === first.col &&
      row === first.row
    ) {
      state.traceClosed = true;
      state.enclosedArea = computeGridPolygonArea(state.tracePoints);
      checkLevelCompletion();
    } else {
      state.tracePoints.push({ col, row });
    }
  }
}

function updateWheels(dt) {
  if (state.screen !== "playing") return;

  ["A", "B"].forEach((id) => {
    const w = state.wheels[id];
    const target = gridCellToCenter(w.col, w.row, gridBounds);
    const lerp = 1 - Math.exp(-w.moveSpeed * dt);

    const prevX = w.renderX;
    const prevY = w.renderY;

    w.renderX += (target.x - w.renderX) * lerp;
    w.renderY += (target.y - w.renderY) * lerp;

    const stepDist = Math.hypot(w.renderX - prevX, w.renderY - prevY);
    // Rotate wheel proportionally to distance rolled
    w.wheelAngle += stepDist * 0.095;

    const remaining = Math.hypot(target.x - w.renderX, target.y - w.renderY);
    if (remaining < 0.75) {
      w.renderX = target.x;
      w.renderY = target.y;
      w.moving = false;
    } else {
      w.moving = true;
    }

    if (w.bumpTimer > 0) {
      w.bumpTimer = Math.max(0, w.bumpTimer - dt);
    }
  });

  // Update visual feedback ripples
  for (let i = state.ripples.length - 1; i >= 0; i -= 1) {
    const r = state.ripples[i];
    r.radius += 75 * dt;
    r.alpha -= 1.8 * dt;
    if (r.alpha <= 0 || r.radius >= r.maxRadius) {
      state.ripples.splice(i, 1);
    }
  }

  if (state.feedbackTimer > 0) {
    state.feedbackTimer = Math.max(0, state.feedbackTimer - dt);
  }

  // Tick independent unstable reef tile countdown timers
  state.unstableStates.forEach((g) => {
    if (g.collapsed) {
      g.regenTimer -= dt;
      if (g.regenTimer <= 0) {
        g.collapsed = false;
        g.active = false;
        g.timeLeft = g.duration;
      }
    } else if (g.active) {
      g.timeLeft -= dt;
      if (g.timeLeft <= 0) {
        g.timeLeft = 0;
        g.collapsed = true;
        g.active = false;
        g.regenTimer = 3.0;
        // Collision failure if either wheel is still standing on the collapsing group
        const trapped = ["A", "B"].some((id) => {
          const w = state.wheels[id];
          return g.cells.some((c) => c.col === w.col && c.row === w.row);
        });
        if (trapped) {
          triggerFailure(`Node trapped on collapsed unstable reef (${g.id}).`);
          return;
        }
        showFeedback(`Reef ${g.id} collapsed! Regenerating...`, "#ff7b6b", 2.0);
      }
    }
  });

  // Collision check: moving calcifying barrier striking the planimeter arm
  const barriers = state.currentLevel.barriers || [];
  if (barriers.length > 0 && state.screen === "playing") {
    const a = state.wheels.A;
    const bNode = state.wheels.B;
    for (const raw of barriers) {
      const b = getAnimatedBarrier(raw, state.elapsedTime);
      if (b.isOpen) continue;
      if (
        (a.col === b.col && a.row === b.row && bNode.col === b.col + (b.side === "right" ? 1 : 0) && bNode.row === b.row + (b.side === "bottom" ? 1 : 0)) ||
        (bNode.col === b.col && bNode.row === b.row && a.col === b.col + (b.side === "right" ? 1 : 0) && a.row === b.row + (b.side === "bottom" ? 1 : 0))
      ) {
        triggerFailure("Active tide barrier severed the planimeter arm.");
        return;
      }
    }
  }
}

function drawRipples() {
  state.ripples.forEach((r) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
    ctx.strokeStyle = r.color;
    ctx.globalAlpha = Math.max(0, r.alpha);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  });
}

function drawPlanimeterArm(time) {
  const a = state.wheels.A;
  const b = state.wheels.B;
  const distPx = Math.hypot(b.renderX - a.renderX, b.renderY - a.renderY);
  const distCells = distPx / gridBounds.cellSize;

  ctx.save();
  // Outer glow beam connecting the two wheels
  ctx.beginPath();
  ctx.moveTo(a.renderX, a.renderY);
  ctx.lineTo(b.renderX, b.renderY);
  ctx.strokeStyle = "rgba(46, 242, 226, 0.3)";
  ctx.lineWidth = 8;
  ctx.lineCap = "round";
  ctx.stroke();

  // Solid planimeter rod
  ctx.beginPath();
  ctx.moveTo(a.renderX, a.renderY);
  ctx.lineTo(b.renderX, b.renderY);
  ctx.strokeStyle = "#eef9fc";
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Subtle animated energy dash along the arm
  ctx.setLineDash([6, 8]);
  ctx.lineDashOffset = -time * 24;
  ctx.strokeStyle = "#2ef2e2";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.setLineDash([]);

  // Midpoint span badge
  const midX = (a.renderX + b.renderX) / 2;
  const midY = (a.renderY + b.renderY) / 2;
  ctx.fillStyle = "rgba(3, 22, 38, 0.85)";
  ctx.strokeStyle = "rgba(46, 242, 226, 0.5)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(midX - 28, midY - 11, 56, 22, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#eef9fc";
  ctx.font = "600 10px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(`${distCells.toFixed(1)} u`, midX, midY + 0.5);
  ctx.restore();
}

function drawWheelNode(w, isActive, time) {
  const bob = Math.sin(time * (w.moving ? 12 : 3) + (w.id === "B" ? 1.4 : 0)) * (w.moving ? 1.2 : 2);
  const bumpOffset = w.bumpTimer > 0 ? Math.sin((w.bumpTimer / 0.14) * Math.PI) * 6 : 0;
  const x = w.renderX + w.bumpDirX * bumpOffset;
  const y = w.renderY + w.bumpDirY * bumpOffset + bob;

  ctx.save();
  ctx.translate(x, y);

  // Active selection halo
  if (isActive) {
    const pulse = 22 + Math.sin(time * 6) * 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, pulse, 0, Math.PI * 2);
    ctx.strokeStyle = w.bumpTimer > 0 ? "#ff5252" : w.color;
    ctx.lineWidth = 2.2;
    ctx.shadowColor = w.color;
    ctx.shadowBlur = 14;
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  // Rotating boundary wheel with spokes
  ctx.save();
  ctx.rotate(w.wheelAngle);

  ctx.fillStyle = "rgba(4, 24, 42, 0.92)";
  ctx.strokeStyle = w.color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Wheel spokes (6 radial lines that visibly rotate as the wheel moves)
  ctx.strokeStyle = "rgba(238, 249, 252, 0.65)";
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 6; i += 1) {
    const a = (i * Math.PI) / 3;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 5, Math.sin(a) * 5);
    ctx.lineTo(Math.cos(a) * 14, Math.sin(a) * 14);
    ctx.stroke();
  }
  ctx.restore();

  // Center hub with node label ("A" or "B")
  ctx.fillStyle = w.color;
  ctx.beginPath();
  ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#02101d";
  ctx.font = "800 9px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(w.id, 0, 0.5);

  ctx.restore();
}

function spawnCelebrationBurst() {
  const colors = ["#2ef2e2", "#ff7b6b", "#ffd166", "#c084fc", "#38bdf8"];
  state.celebrationParticles = [];
  for (let i = 0; i < 65; i += 1) {
    const angle = (Math.PI * 2 * i) / 65 + Math.random() * 0.2;
    const speed = 90 + Math.random() * 210;
    state.celebrationParticles.push({
      x: canvas.width / 2,
      y: canvas.height / 2,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      r: 3 + Math.random() * 4,
      color: colors[i % colors.length],
      life: 1.8 + Math.random() * 1.2,
      maxLife: 3.0,
    });
  }
}

function updateAndDrawCelebration(dt) {
  for (let i = state.celebrationParticles.length - 1; i >= 0; i -= 1) {
    const p = state.celebrationParticles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 180 * dt; // gentle underwater drift down
    p.life -= dt;
    if (p.life <= 0) {
      state.celebrationParticles.splice(i, 1);
      continue;
    }
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function checkLevelCompletion() {
  const region = getCurrentRegion();
  const target = region ? region.targetArea : state.currentLevel.targetArea;
  const tol = state.currentLevel.tolerance === 0
    ? 0.01
    : Math.max(0.5, target * state.currentLevel.tolerance);
  const diff = state.enclosedArea - target;
  const absDiff = Math.abs(diff);
  const accuracy = target > 0 ? Math.max(0, Math.round((1 - absDiff / target) * 100)) : 0;
  state.lastAccuracy = accuracy;

  if (absDiff <= tol && state.enclosedArea > 0) {
    if (region && !state.completedRegions.includes(region.id)) {
      state.completedRegions.push(region.id);
    }

    const totalRegions = (state.currentLevel.regions || []).length;
    if (totalRegions > 0 && state.completedRegions.length < totalRegions) {
      const activeW = state.wheels[state.activeWheel];
      spawnRipple(activeW.renderX, activeW.renderY, "#2ef2e2");
      showFeedback(`Region Captured! ${accuracy}% accuracy`, "#2ef2e2", 2.4);
      resetTrace();
      return;
    }

    const isFinalLevel = state.currentLevel.id >= LEVELS.length;
    if (completeTitle) {
      completeTitle.textContent = isFinalLevel
        ? "Game Complete! Sanctuary Restored"
        : `Level ${state.currentLevel.id} Complete!`;
    }
    if (btnNextLevel) {
      btnNextLevel.textContent = isFinalLevel ? "Play Again" : "Next Level";
    }
    const movesLeft = Math.max(0, state.moveBudget - state.movesUsed);
    const efficiency = state.moveBudget > 0 ? Math.round((movesLeft / state.moveBudget) * 100) : 0;
    const rating = efficiency >= 40 ? "★★★" : efficiency >= 15 ? "★★" : "★";
    const accuracyScore = accuracy * 10;
    const moveBonus = movesLeft * 10;
    const unstableBonus = state.unstableStates.length * 100;
    state.totalScore = accuracyScore + moveBonus + unstableBonus;
    if (completeStats) {
      completeStats.textContent =
        `${rating} · Score: ${state.totalScore} (Acc ${accuracy}% + Moves ${moveBonus} + Reef ${unstableBonus})`;
    }
    spawnCelebrationBurst();
    setScreen("complete");
  } else {
    const hint = diff < 0
      ? `Area too small (${state.enclosedArea.toFixed(1)} / ${target.toFixed(1)})`
      : `Area too large (${state.enclosedArea.toFixed(1)} / ${target.toFixed(1)})`;
    showFeedback(`${hint} · ${accuracy}% accuracy`, "#ff7b6b", 2.5);
  }
}

function drawFeedbackToast() {
  if (state.screen !== "playing" || state.feedbackTimer <= 0 || !state.feedbackMsg) return;

  const alpha = Math.min(1, state.feedbackTimer * 1.4);
  const cx = canvas.width / 2;
  const cy = canvas.height - 34;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = "600 13px system-ui, -apple-system, sans-serif";
  const textW = ctx.measureText(state.feedbackMsg).width;
  const padX = 16;

  ctx.fillStyle = "rgba(3, 22, 38, 0.9)";
  ctx.strokeStyle = state.feedbackColor;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(cx - textW / 2 - padX, cy - 16, textW + padX * 2, 32, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#eef9fc";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(state.feedbackMsg, cx, cy + 0.5);
  ctx.restore();
}

function drawTargetOutline(time) {
  if (state.screen !== "playing") return;
  const regions = state.currentLevel.regions || [];

  regions.forEach((region) => {
    const shape = region.targetShape;
    if (!shape || shape.length < 3) return;
    const isDone = state.completedRegions.includes(region.id);

    ctx.save();
    ctx.beginPath();
    shape.forEach((pt, idx) => {
      const c = gridCellToCenter(pt.col, pt.row, gridBounds);
      if (idx === 0) ctx.moveTo(c.x, c.y);
      else ctx.lineTo(c.x, c.y);
    });
    ctx.closePath();

    ctx.fillStyle = isDone
      ? "rgba(46, 242, 226, 0.18)"
      : "rgba(46, 242, 226, 0.05)";
    ctx.fill();

    if (!isDone) {
      ctx.setLineDash([7, 6]);
      ctx.lineDashOffset = -time * 16;
    }
    ctx.strokeStyle = isDone ? "#2ef2e2" : region.color || "rgba(46, 242, 226, 0.45)";
    ctx.lineWidth = isDone ? 2.6 : 2;
    ctx.stroke();
    ctx.setLineDash([]);

    // Glowing boundary connection points (vertices) on irregular shapes
    if (!isDone) {
      ctx.fillStyle = region.color || "#2ef2e2";
      shape.forEach((pt) => {
        const c = gridCellToCenter(pt.col, pt.row, gridBounds);
        ctx.beginPath();
        ctx.arc(c.x, c.y, 4, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    ctx.restore();
  });
}

function drawTracePath() {
  if (state.screen !== "playing" || state.tracePoints.length === 0) return;

  ctx.save();
  ctx.beginPath();
  state.tracePoints.forEach((cell, idx) => {
    const c = gridCellToCenter(cell.col, cell.row, gridBounds);
    if (idx === 0) ctx.moveTo(c.x, c.y);
    else ctx.lineTo(c.x, c.y);
  });

  if (state.traceClosed) {
    ctx.closePath();
    ctx.fillStyle = "rgba(46, 242, 226, 0.24)";
    ctx.fill();
  }

  ctx.strokeStyle = state.traceClosed ? "#2ef2e2" : "#ffd166";
  ctx.lineWidth = 3.2;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.shadowColor = state.traceClosed ? "#2ef2e2" : "#ffd166";
  ctx.shadowBlur = 10;
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Mark start vertex so players clearly see where to close the loop
  const start = gridCellToCenter(state.tracePoints[0].col, state.tracePoints[0].row, gridBounds);
  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.arc(start.x, start.y, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCurrents(time) {
  if (state.screen !== "playing") return;
  const currents = state.currentLevel.currents || [];
  const angleMap = {
    right: 0,
    down: Math.PI / 2,
    left: Math.PI,
    up: -Math.PI / 2,
  };

  currents.forEach((c) => {
    const center = gridCellToCenter(c.col, c.row, gridBounds);
    const angle = angleMap[c.dir] ?? 0;

    ctx.save();
    ctx.translate(center.x, center.y);
    ctx.rotate(angle);

    // Subtle glowing current lane tint
    ctx.fillStyle = "rgba(56, 189, 248, 0.14)";
    ctx.fillRect(-gridBounds.cellSize / 2 + 2, -gridBounds.cellSize / 2 + 2, gridBounds.cellSize - 4, gridBounds.cellSize - 4);

    // Animated flowing chevron arrows
    for (let i = -1; i <= 1; i += 1) {
      const flow = ((time * 28 + i * 14) % 34) - 17;
      const alpha = 0.25 + 0.55 * (1 - Math.abs(flow) / 18);
      ctx.strokeStyle = `rgba(56, 189, 248, ${Math.max(0.15, alpha)})`;
      ctx.lineWidth = 2.2;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(flow - 5, -7);
      ctx.lineTo(flow + 4, 0);
      ctx.lineTo(flow - 5, 7);
      ctx.stroke();
    }

    ctx.restore();
  });
}

function drawUnstableTiles(time) {
  if (state.screen !== "playing") return;
  const s = gridBounds.cellSize;

  state.unstableStates.forEach((g) => {
    g.cells.forEach((cell) => {
      const x = gridBounds.originX + cell.col * s;
      const y = gridBounds.originY + cell.row * s;

      ctx.save();
      if (g.collapsed) {
        ctx.fillStyle = "rgba(15, 10, 20, 0.85)";
        ctx.fillRect(x + 2, y + 2, s - 4, s - 4);
        ctx.strokeStyle = "rgba(255, 123, 107, 0.45)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(x + 3, y + 3, s - 6, s - 6);
        ctx.setLineDash([]);
      } else {
        const urgency = g.active ? 1 - g.timeLeft / g.duration : 0;
        const pulse = g.active ? 0.22 + Math.sin(time * (6 + urgency * 10)) * 0.12 : 0.16;
        ctx.fillStyle = g.active
          ? `rgba(255, ${Math.round(180 - urgency * 120)}, 60, ${pulse})`
          : "rgba(245, 158, 11, 0.14)";
        ctx.fillRect(x + 2, y + 2, s - 4, s - 4);

        ctx.strokeStyle = g.active ? "#ff7b6b" : "rgba(245, 158, 11, 0.65)";
        ctx.lineWidth = g.active ? 2 : 1.4;
        ctx.strokeRect(x + 2, y + 2, s - 4, s - 4);

        // Countdown label
        ctx.fillStyle = g.active ? "#fff5eb" : "rgba(253, 230, 138, 0.85)";
        ctx.font = "700 11px system-ui, -apple-system, sans-serif";
        ctx.textAlign = "right";
        ctx.textBaseline = "bottom";
        const label = g.active ? `${g.timeLeft.toFixed(1)}s` : g.id;
        ctx.fillText(label, x + s - 4, y + s - 3);
      }
      ctx.restore();
    });
  });
}

function drawTideBarriers(time) {
  if (state.screen !== "playing") return;
  const barriers = state.currentLevel.barriers || [];
  const s = gridBounds.cellSize;

  barriers.forEach((raw, i) => {
    const b = getAnimatedBarrier(raw, time);
    const x = gridBounds.originX + b.colFloat * s;
    const y = gridBounds.originY + b.rowFloat * s;
    const pulse = 0.78 + Math.sin(time * 3.2 + i * 1.1) * 0.22;

    // Subtle track line showing predefined horizontal/vertical path
    if (raw.range > 0 && raw.axis) {
      ctx.save();
      ctx.strokeStyle = "rgba(255, 111, 97, 0.22)";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 5]);
      const baseX = gridBounds.originX + raw.col * s;
      const baseY = gridBounds.originY + raw.row * s;
      ctx.beginPath();
      if (raw.axis === "h") {
        const ty = b.side === "bottom" ? baseY + s : baseY + s / 2;
        ctx.moveTo(baseX - raw.range * s + s / 2, ty);
        ctx.lineTo(baseX + raw.range * s + s / 2, ty);
      } else {
        const tx = b.side === "right" ? baseX + s : baseX + s / 2;
        ctx.moveTo(tx, baseY - raw.range * s + s / 2);
        ctx.lineTo(tx, baseY + raw.range * s + s / 2);
      }
      ctx.stroke();
      ctx.restore();
    }

    let x1;
    let y1;
    let x2;
    let y2;
    if (b.side === "right") {
      x1 = x + s;
      y1 = y + 4;
      x2 = x + s;
      y2 = y + s - 4;
    } else {
      x1 = x + 4;
      y1 = y + s;
      x2 = x + s - 4;
      y2 = y + s;
    }

    ctx.save();
    if (b.isOpen) {
      // Temporary safe opening visual
      ctx.strokeStyle = "rgba(46, 242, 226, 0.38)";
      ctx.setLineDash([4, 6]);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.strokeStyle = `rgba(255, 111, 97, ${pulse})`;
      ctx.shadowColor = "rgba(255, 111, 97, 0.8)";
      ctx.shadowBlur = 12;
      ctx.lineWidth = 7;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // Inner calcified coral core line
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "#fff1ed";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // Glowing coral nodes at both barrier tips
      ctx.fillStyle = "#ffd166";
      ctx.beginPath();
      ctx.arc(x1, y1, 3.2, 0, Math.PI * 2);
      ctx.arc(x2, y2, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });
}

function drawBoundaryWheels(time) {
  if (state.screen !== "playing") return;
  drawUnstableTiles(time);
  drawCurrents(time);
  drawTideBarriers(time);
  drawTargetOutline(time);
  drawTracePath();
  drawRipples();
  drawPlanimeterArm(time);
  drawWheelNode(state.wheels.A, state.activeWheel === "A", time);
  drawWheelNode(state.wheels.B, state.activeWheel === "B", time);
  drawFeedbackToast();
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
  drawBoundaryWheels(time);
}

function gameLoop(timestamp) {
  const dt = state.lastTimestamp
    ? Math.min((timestamp - state.lastTimestamp) / 1000, 0.05)
    : 0;
  state.lastTimestamp = timestamp;

  stepPhysics(state, dt);
  updateWheels(dt);
  renderScene(state.elapsedTime);
  updateAndDrawCelebration(dt);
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
  btnWheelToggle?.addEventListener("click", toggleActiveWheel);
  btnResetTrace?.addEventListener("click", resetTrace);
  btnNextLevel?.addEventListener("click", () => {
    const nextId = state.currentLevel.id < LEVELS.length ? state.currentLevel.id + 1 : 1;
    startLevel(nextId);
  });
  btnReplayLevel?.addEventListener("click", () => startLevel(state.currentLevel.id));
  btnCompleteLevels?.addEventListener("click", () => setScreen("levels"));
  btnCompleteMenu?.addEventListener("click", () => setScreen("menu"));
  btnRetryLevel?.addEventListener("click", () => startLevel(state.currentLevel.id));
  btnFailMenu?.addEventListener("click", () => setScreen("menu"));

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
      if (cell.col === state.wheels.A.col && cell.row === state.wheels.A.row) {
        state.activeWheel = "A";
        spawnRipple(state.wheels.A.renderX, state.wheels.A.renderY, state.wheels.A.color);
      } else if (cell.col === state.wheels.B.col && cell.row === state.wheels.B.row) {
        state.activeWheel = "B";
        spawnRipple(state.wheels.B.renderX, state.wheels.B.renderY, state.wheels.B.color);
      } else {
        // Click-to-step if adjacent to active wheel
        const active = state.wheels[state.activeWheel];
        const dx = cell.col - active.col;
        const dy = cell.row - active.row;
        if (Math.abs(dx) + Math.abs(dy) === 1) {
          tryMoveActiveWheel(dx, dy);
        } else {
          state.selectedCell = cell;
        }
      }
    }
  });

  window.addEventListener("keydown", (event) => {
    if (state.screen !== "playing") return;

    const key = event.key.toLowerCase();
    if (key === "tab") {
      event.preventDefault();
      toggleActiveWheel();
      return;
    }

    if (key === "r" || key === " ") {
      event.preventDefault();
      resetTrace();
      return;
    }

    let dx = 0;
    let dy = 0;

    if (key === "arrowup" || key === "w") dy = -1;
    else if (key === "arrowdown" || key === "s") dy = 1;
    else if (key === "arrowleft" || key === "a") dx = -1;
    else if (key === "arrowright" || key === "d") dx = 1;
    else return;

    event.preventDefault();
    tryMoveActiveWheel(dx, dy);
  });
}

function init() {
  buildLevelCards();
  bindEvents();
  setScreen("menu");
  window.requestAnimationFrame(gameLoop);
}

init();
