/**
 * Coral Planimeter - Main Game Entry Point
 * Phase 1: Canvas initialization, game container setup, and core loop.
 */

import { stepPhysics, computePolygonArea } from "./physics.js";
import { getLevel } from "./level.js";

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const hudLevel = document.getElementById("hud-level");
const hudArea = document.getElementById("hud-area");
const hudTarget = document.getElementById("hud-target");

const state = {
  currentLevel: getLevel(1),
  elapsedTime: 0,
  lastTimestamp: 0,
  tracePoints: [],
};

function updateHud() {
  const currentArea = computePolygonArea(state.tracePoints);
  if (hudLevel) hudLevel.textContent = String(state.currentLevel.id);
  if (hudArea) hudArea.textContent = currentArea.toFixed(2);
  if (hudTarget) hudTarget.textContent = state.currentLevel.targetArea.toFixed(2);
}

function renderBackground(time) {
  const { width, height } = canvas;

  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, "#0b4f6c");
  gradient.addColorStop(0.55, "#07344d");
  gradient.addColorStop(1, "#041b2b");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  // Subtle coordinate grid for the planimeter workspace
  ctx.strokeStyle = "rgba(46, 196, 182, 0.1)";
  ctx.lineWidth = 1;
  const gridSize = 40;

  ctx.beginPath();
  for (let x = gridSize; x < width; x += gridSize) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
  }
  for (let y = gridSize; y < height; y += gridSize) {
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
  }
  ctx.stroke();

  // Gentle ambient pulse in the center to confirm the loop is active
  const pulseRadius = 90 + Math.sin(time * 2) * 8;
  ctx.beginPath();
  ctx.arc(width / 2, height / 2, pulseRadius, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255, 111, 97, 0.35)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "rgba(238, 247, 250, 0.78)";
  ctx.font = "600 18px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(state.currentLevel.name, width / 2, height / 2 - 10);

  ctx.fillStyle = "rgba(155, 193, 209, 0.85)";
  ctx.font = "14px system-ui, -apple-system, sans-serif";
  ctx.fillText("Canvas ready — awaiting Phase 2 mechanics", width / 2, height / 2 + 16);
}

function gameLoop(timestamp) {
  const dt = state.lastTimestamp
    ? Math.min((timestamp - state.lastTimestamp) / 1000, 0.05)
    : 0;
  state.lastTimestamp = timestamp;

  stepPhysics(state, dt);
  renderBackground(state.elapsedTime);
  updateHud();

  window.requestAnimationFrame(gameLoop);
}

function init() {
  updateHud();
  window.requestAnimationFrame(gameLoop);
}

init();
