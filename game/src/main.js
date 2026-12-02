// KOMOREBI TERRACE — Main Desktop Browser Boot, 60Hz Loop & Input Controller
// 100% static & offline ES module entry point. Handles keyboard (WASD/Arrows, 1–8, Space,
// M, C, N, Enter, Escape), mouse hover/click on beds & HUD, Web Audio SFX, and deterministic
// ?shot=1..4 story staging using the exact real simulation & renderer.

import { AudioSynth } from './audioSynth.js';
import { renderGardenHud } from './gardenHud.js';
import {
  advanceGardenDay,
  applyStoryShotPreset,
  createGardenWorld,
  findBedAt,
  findNearestBed,
  interactWithBed,
  screenToWorld,
  tryRefillNearWater,
  updateGardenWorld,
} from './gardenWorld.js';
import { buySeed, selectSlotByKey, sellAllHarvest, sellHarvestCrop } from './inventoryMarket.js';
import { renderGardenScene } from './renderer.js';

const CANVAS_W = 1280;
const CANVAS_H = 720;

const canvas = document.getElementById('garden-canvas');
const ctx = canvas.getContext('2d');
const audio = new AudioSynth();
const world = createGardenWorld(20261202);
const pressedKeys = new Set();
let activeHitboxes = [];
let frozenForShot = false;

function resizeCanvas() {
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
}

function getCanvasPoint(evt) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((evt.clientX - rect.left) / rect.width) * CANVAS_W,
    y: ((evt.clientY - rect.top) / rect.height) * CANVAS_H,
  };
}

function handleHudAction(actionId) {
  if (actionId === 'toggle_market') {
    world.ui.marketOpen = !world.ui.marketOpen;
    if (world.ui.marketOpen) world.ui.calendarOpen = false;
    return true;
  }
  if (actionId === 'toggle_calendar') {
    world.ui.calendarOpen = !world.ui.calendarOpen;
    if (world.ui.calendarOpen) world.ui.marketOpen = false;
    return true;
  }
  if (actionId === 'close_drawers') {
    world.ui.marketOpen = false;
    world.ui.calendarOpen = false;
    return true;
  }
  if (actionId === 'next_day') {
    advanceGardenDay(world, audio);
    return true;
  }
  if (actionId === 'next_season') {
    world.calendar.day = 14;
    advanceGardenDay(world, audio);
    world.ui.calendarOpen = false;
    return true;
  }
  if (actionId === 'sell_all') {
    sellAllHarvest(world, audio);
    return true;
  }
  if (actionId.startsWith('slot:')) {
    world.inventory.selectedSlot = actionId.slice(5);
    return true;
  }
  if (actionId.startsWith('buy:')) {
    buySeed(world, actionId.slice(4), 1, audio);
    return true;
  }
  if (actionId.startsWith('sell:')) {
    sellHarvestCrop(world, actionId.slice(5), audio);
    return true;
  }
  return false;
}

canvas.addEventListener('mousemove', (evt) => {
  const pt = getCanvasPoint(evt);
  world.ui.mouseX = pt.x;
  world.ui.mouseY = pt.y;
  const { wx, wy } = screenToWorld(world, pt.x, pt.y, CANVAS_W, CANVAS_H);
  const bed = findBedAt(world, wx, wy);
  world.ui.hoveredBedId = bed ? bed.id : null;
  world.ui.plantPreviewBedId =
    bed && !bed.cropId && world.inventory.selectedSlot !== 'watering_can' && world.inventory.selectedSlot !== 'trowel'
      ? bed.id
      : null;

  const overHud = activeHitboxes.some((h) => pt.x >= h.x && pt.x <= h.x + h.w && pt.y >= h.y && pt.y <= h.y + h.h);
  canvas.style.cursor = overHud || bed ? 'pointer' : 'default';
});

canvas.addEventListener('mousedown', (evt) => {
  if (evt.button !== 0) return;
  audio.ensureContext();
  const pt = getCanvasPoint(evt);

  // Check HUD hitboxes in reverse order (topmost panels first)
  for (let i = activeHitboxes.length - 1; i >= 0; i--) {
    const h = activeHitboxes[i];
    if (pt.x >= h.x && pt.x <= h.x + h.w && pt.y >= h.y && pt.y <= h.y + h.h) {
      handleHudAction(h.id);
      return;
    }
  }

  // Click in garden world
  const { wx, wy } = screenToWorld(world, pt.x, pt.y, CANVAS_W, CANVAS_H);
  const bed = findBedAt(world, wx, wy);
  if (bed) {
    world.ui.selectedBedId = bed.id;
    // Step right beside bed cleanly if far away, then interact immediately
    if (Math.hypot(bed.x - world.gardener.x, bed.y - world.gardener.y) > 105) {
      world.gardener.x = bed.x + (world.gardener.x >= bed.x ? 56 : -56);
      world.gardener.y = bed.y + 4;
    }
    interactWithBed(world, bed, audio);
    return;
  }

  // Walk to clicked stone path or refill at canal/well
  world.gardener.targetX = wx;
  world.gardener.targetY = wy;
  if (wx > 685) {
    tryRefillNearWater(world, audio);
  }
});

window.addEventListener('keydown', (evt) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(evt.code)) {
    evt.preventDefault();
  }
  pressedKeys.add(evt.code);
  audio.ensureContext();

  if (evt.key >= '1' && evt.key <= '8') {
    selectSlotByKey(world, evt.key);
    return;
  }
  if (evt.code === 'Space') {
    const nearest = findNearestBed(world, 130);
    if (nearest) interactWithBed(world, nearest, audio);
    else tryRefillNearWater(world, audio);
    return;
  }
  if (evt.code === 'KeyM') {
    handleHudAction('toggle_market');
    return;
  }
  if (evt.code === 'KeyC') {
    handleHudAction('toggle_calendar');
    return;
  }
  if (evt.code === 'KeyN') {
    handleHudAction('next_day');
    return;
  }
  if (evt.code === 'Enter' && world.ui.calendarOpen) {
    handleHudAction('next_season');
    return;
  }
  if (evt.code === 'Escape') {
    handleHudAction('close_drawers');
  }
});

window.addEventListener('keyup', (evt) => {
  pressedKeys.delete(evt.code);
});

function renderFrame() {
  renderGardenScene(ctx, world, CANVAS_W, CANVAS_H);
  activeHitboxes = renderGardenHud(ctx, world, CANVAS_W, CANVAS_H);
}

// Check URL query parameter for deterministic story shot staging (?shot=1..4)
const params = new URLSearchParams(window.location.search);
const shotParam = params.get('shot');
resizeCanvas();

if (shotParam && ['1', '2', '3', '4'].includes(shotParam)) {
  applyStoryShotPreset(world, shotParam);
  // Advance 2 tiny deterministic frames for natural water arc & particle drift
  updateGardenWorld(world, 0.016, pressedKeys);
  updateGardenWorld(world, 0.016, pressedKeys);
  frozenForShot = true;
  renderFrame();
}

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now;
  if (!frozenForShot) {
    updateGardenWorld(world, dt, pressedKeys);
    renderFrame();
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// Inspection & playtest handle for deterministic automated testing
window.__KOMOREBI__ = {
  world,
  step(dt = 1 / 60) {
    updateGardenWorld(world, dt, pressedKeys);
    renderFrame();
  },
  applyShot(id) {
    applyStoryShotPreset(world, String(id));
    updateGardenWorld(world, 0.016, pressedKeys);
    frozenForShot = true;
    renderFrame();
  },
  resume() {
    frozenForShot = false;
  },
  interactNearest() {
    const b = findNearestBed(world, 150);
    return b ? interactWithBed(world, b, audio) : false;
  },
  advanceDay() {
    advanceGardenDay(world, audio);
    renderFrame();
  },
  buySeed(cropId) {
    const ok = buySeed(world, cropId, 1, audio);
    renderFrame();
    return ok;
  },
  sellAll() {
    const earned = sellAllHarvest(world, audio);
    renderFrame();
    return earned;
  },
};
