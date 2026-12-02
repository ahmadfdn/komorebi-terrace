// KOMOREBI TERRACE — Core Garden World Simulation & Deterministic Scene Staging
// Manages 12 raised cedar beds, gardener movement & interaction, planting, harvesting,
// day transitions, camera framing, and deterministic PRNG.

import { computeGrowthStage, getCropById, isCropInSeason } from './cropCatalog.js';
import { createInventory, getSellUnitPrice } from './inventoryMarket.js';
import { createPollinatorState, evaluateBeeSynergy, updatePollinators } from './pollinatorAI.js';
import {
  advanceCalendarDay,
  createSeasonCalendar,
  getCurrentSeason,
  getWeatherForDay,
  recordHarvestGold,
} from './seasonCalendar.js';
import { createVfxState, seedAmbientParticles, spawnFloatingBanner, spawnHarvestBurst, updateVfx } from './vfxParticles.js';
import { createWateringState, refillWateringCan, updateWateringSystem, waterBed } from './wateringSystem.js';

export const WORLD_WIDTH = 1040;
export const WORLD_HEIGHT = 640;

export function createRng(seed = 20261202) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 12 lush raised cedar beds in 3 terraced rows flanking a central cobblestone garden path
const BED_LAYOUT = [
  // Row 0 — Upper Terrace
  { id: 0, row: 0, col: 0, x: 225, y: 242, w: 104, h: 66 },
  { id: 1, row: 0, col: 1, x: 355, y: 242, w: 104, h: 66 },
  { id: 2, row: 0, col: 2, x: 515, y: 242, w: 104, h: 66 },
  { id: 3, row: 0, col: 3, x: 645, y: 242, w: 104, h: 66 },
  // Row 1 — Heart Terrace
  { id: 4, row: 1, col: 0, x: 225, y: 334, w: 104, h: 66 },
  { id: 5, row: 1, col: 1, x: 355, y: 334, w: 104, h: 66 },
  { id: 6, row: 1, col: 2, x: 515, y: 334, w: 104, h: 66 },
  { id: 7, row: 1, col: 3, x: 645, y: 334, w: 104, h: 66 },
  // Row 2 — Lower Terrace
  { id: 8, row: 2, col: 0, x: 225, y: 426, w: 104, h: 66 },
  { id: 9, row: 2, col: 1, x: 355, y: 426, w: 104, h: 66 },
  { id: 10, row: 2, col: 2, x: 515, y: 426, w: 104, h: 66 },
  { id: 11, row: 2, col: 3, x: 645, y: 426, w: 104, h: 66 },
];

export const LANTERN_POSTS = [
  { x: 435, y: 192 },
  { x: 435, y: 454 },
  { x: 580, y: 175 },
  { x: 735, y: 225 },
  { x: 150, y: 300 },
  { x: 720, y: 455 },
];

export const GLASSHOUSE_POS = { x: 392, y: 122 };
export const BRIDGE_POS = { x: 648, y: 156 };
export const BEE_SKEP_POS = { x: 146, y: 215 };
export const WATER_WELL_POS = { x: 742, y: 334 };

export function createBed(spec) {
  return {
    ...spec,
    cropId: null,
    growthProgress: 0,
    stage: 0,
    moisture: 0.2,
    soilRichness: 0.25,
    wateredToday: false,
    beeBoosted: false,
    qualityStars: 1,
    plantedDay: 1,
    flashTimer: 0,
  };
}

export function seedBedCrop(bed, cropId, stage, moisture = 0.9, beeBoosted = false, soilRichness = 0.25) {
  const crop = getCropById(cropId);
  const stageRatios = [0.08, 0.42, 0.76, 1.0];
  bed.cropId = cropId;
  bed.growthProgress = crop.growthDays * (stageRatios[stage] ?? 0);
  bed.stage = stage;
  bed.moisture = moisture;
  bed.soilRichness = soilRichness;
  bed.wateredToday = moisture >= 0.75;
  bed.beeBoosted = beeBoosted;
  bed.qualityStars = beeBoosted ? 3 : stage >= 3 ? 2 : 1;
}

export function createGardenWorld(seed = 20261202) {
  const rng = createRng(seed);
  const calendar = createSeasonCalendar(0, 6);
  const inventory = createInventory(1480);
  const watering = createWateringState();
  const vfx = createVfxState();
  const pollinators = createPollinatorState(rng);
  const beds = BED_LAYOUT.map(createBed);

  // Starting Spring Terrace showcasing all 4 growth stages right away!
  seedBedCrop(beds[0], 'sun_turnip', 3, 0.96, false);
  seedBedCrop(beds[1], 'ruby_berry', 2, 0.92, true);
  seedBedCrop(beds[2], 'star_lavender', 3, 0.95, true);
  seedBedCrop(beds[3], 'moon_lotus', 2, 0.94, true);

  seedBedCrop(beds[4], 'ruby_berry', 3, 0.98, false);
  seedBedCrop(beds[5], 'sun_turnip', 1, 0.18, false); // Dry soil waiting for watering can!
  seedBedCrop(beds[6], 'moon_lotus', 3, 0.95, true);
  seedBedCrop(beds[7], 'ruby_berry', 1, 0.85, false);

  seedBedCrop(beds[8], 'sun_turnip', 0, 0.88, false);
  seedBedCrop(beds[9], 'star_lavender', 2, 0.92, true);
  seedBedCrop(beds[10], 'sun_turnip', 0, 0.22, false);
  seedBedCrop(beds[11], 'ruby_berry', 3, 0.96, false);

  calendar.dailyHarvestGold = [85, 110, 195, 240, 310, 385, 0, 0, 0, 0, 0, 0, 0, 0];
  calendar.totalWaters = 14;
  calendar.totalHarvests = 11;

  const world = {
    rng,
    time: 0,
    calendar,
    inventory,
    watering,
    vfx,
    pollinators,
    beds,
    gardener: {
      x: 434,
      y: 334,
      vx: 0,
      vy: 0,
      facing: -1,
      walkPhase: 0,
      actionTimer: 0,
      actionKind: 'IDLE',
      targetX: null,
      targetY: null,
    },
    camera: {
      x: 465,
      y: 326,
      zoom: 1.35,
      targetX: 465,
      targetY: 326,
      targetZoom: 1.35,
    },
    ui: {
      marketOpen: false,
      calendarOpen: false,
      hoveredBedId: null,
      selectedBedId: 5,
      mouseX: 0,
      mouseY: 0,
      plantPreviewBedId: null,
      statusMessage: 'Welcome to Komorebi Terrace! Tend beds, water dry soil, and harvest ripe crops.',
    },
  };

  seedAmbientParticles(world.vfx, getCurrentSeason(world.calendar).leafDriftKind, 42, world.rng);
  evaluateBeeSynergy(world);
  return world;
}

export function screenToWorld(world, sx, sy, viewW = 1280, viewH = 720) {
  const { x, y, zoom } = world.camera;
  return {
    wx: (sx - viewW * 0.5) / zoom + x,
    wy: (sy - viewH * 0.5) / zoom + y,
  };
}

export function worldToScreen(world, wx, wy, viewW = 1280, viewH = 720) {
  const { x, y, zoom } = world.camera;
  return {
    sx: (wx - x) * zoom + viewW * 0.5,
    sy: (wy - y) * zoom + viewH * 0.5,
  };
}

export function findBedAt(world, wx, wy) {
  for (const bed of world.beds) {
    if (
      wx >= bed.x - bed.w * 0.5 &&
      wx <= bed.x + bed.w * 0.5 &&
      wy >= bed.y - bed.h * 0.5 - 10 &&
      wy <= bed.y + bed.h * 0.5 + 6
    ) {
      return bed;
    }
  }
  return null;
}

export function findNearestBed(world, maxDist = 115) {
  let best = null;
  let bestDist = maxDist;
  for (const bed of world.beds) {
    const d = Math.hypot(bed.x - world.gardener.x, bed.y - world.gardener.y);
    if (d < bestDist) {
      bestDist = d;
      best = bed;
    }
  }
  return best;
}

export function plantSeedInBed(world, bed, cropId, audio = null) {
  if (!bed || bed.cropId) return false;
  const count = world.inventory.seeds[cropId] ?? 0;
  if (count <= 0) return false;

  world.inventory.seeds[cropId] = count - 1;
  bed.cropId = cropId;
  bed.growthProgress = 0.05;
  bed.stage = 0;
  bed.plantedDay = world.calendar.day;
  bed.qualityStars = 1;
  bed.flashTimer = 0.4;

  const crop = getCropById(cropId);
  world.gardener.facing = bed.x >= world.gardener.x ? 1 : -1;
  world.gardener.actionTimer = 0.35;
  world.gardener.actionKind = 'PLANT';

  spawnFloatingBanner(world.vfx, bed.x, bed.y - 42, `PLANTED ${crop.name.toUpperCase()}`, `${crop.growthDays} DAYS TO RIPE`, crop.colors.leafLight);
  evaluateBeeSynergy(world);
  audio?.playPlantSeed();
  return true;
}

export function harvestBed(world, bed, audio = null) {
  if (!bed || !bed.cropId || bed.stage < 3) return null;
  const crop = getCropById(bed.cropId);
  const season = getCurrentSeason(world.calendar);
  const [minY, maxY] = crop.yieldRange;
  let qty = minY + Math.floor(world.rng() * (maxY - minY + 1));
  if (bed.beeBoosted) qty += 1;

  const stars = bed.beeBoosted ? 3 : bed.moisture >= 0.85 ? 2 : 1;
  const entry = world.inventory.harvest[crop.id] ?? { count: 0, bestStars: 1 };
  entry.count += qty;
  entry.bestStars = Math.max(entry.bestStars, stars);
  world.inventory.harvest[crop.id] = entry;

  const estValue = qty * getSellUnitPrice(crop.id, stars, season.id);
  recordHarvestGold(world.calendar, Math.round(estValue * 0.45));
  world.calendar.totalHarvests += qty;

  world.gardener.facing = bed.x >= world.gardener.x ? 1 : -1;
  world.gardener.actionTimer = 0.45;
  world.gardener.actionKind = 'HARVEST';

  spawnHarvestBurst(world.vfx, bed.x, bed.y - 12, crop.colors.primary, crop.colors.leafLight, world.rng);
  spawnFloatingBanner(
    world.vfx,
    bed.x,
    bed.y - 52,
    `HARVEST +${qty} ${crop.name.toUpperCase()} · +${estValue}G!`,
    bed.beeBoosted ? 'BEE SYNERGY ×2! · ★★★' : `${'★'.repeat(stars)} QUALITY`,
    '#ffe57f',
  );

  bed.cropId = null;
  bed.growthProgress = 0;
  bed.stage = 0;
  bed.beeBoosted = false;
  bed.flashTimer = 0.5;

  evaluateBeeSynergy(world);
  audio?.playHarvestChime(stars >= 3);
  return { cropId: crop.id, qty, stars, estValue };
}

export function interactWithBed(world, bed, audio = null) {
  if (!bed) return false;
  const slot = world.inventory.selectedSlot;

  // Smart convenience: ripe crop harvests cleanly on Trowel or Watering Can click if already wet
  if (slot === 'trowel') {
    if (bed.cropId && bed.stage >= 3) return !!harvestBed(world, bed, audio);
    return false;
  }

  if (slot === 'watering_can') {
    if (bed.cropId && bed.stage >= 3 && bed.moisture >= 0.85) {
      return !!harvestBed(world, bed, audio);
    }
    return waterBed(world, bed, audio);
  }

  // A seed packet is selected
  if (!bed.cropId) {
    return plantSeedInBed(world, bed, slot, audio);
  }
  if (bed.stage >= 3) {
    return !!harvestBed(world, bed, audio);
  }
  return waterBed(world, bed, audio);
}

export function advanceGardenDay(world, audio = null) {
  const prevSeason = getCurrentSeason(world.calendar);
  const { seasonChanged, weather } = advanceCalendarDay(world.calendar);
  const season = getCurrentSeason(world.calendar);

  for (const bed of world.beds) {
    if (bed.cropId) {
      const crop = getCropById(bed.cropId);
      const inSeasonMul = isCropInSeason(crop, season.id) ? 1.15 : 0.78;
      const moistureMul = bed.moisture >= 0.7 ? 1.18 : 0.45;
      const richnessMul = 1 + (bed.soilRichness ?? 0.2) * 0.5;
      const beeMul = bed.beeBoosted ? 1.25 : 1.0;
      bed.growthProgress += 1.0 * inSeasonMul * moistureMul * richnessMul * beeMul * weather.growthBonus;
      bed.stage = computeGrowthStage(bed.growthProgress, crop.growthDays);
      if (bed.beeBoosted && bed.stage >= 2) {
        bed.qualityStars = 3;
      }
    }
    if (weather.rainAutoWater) {
      bed.moisture = 1.0;
      bed.wateredToday = true;
    } else {
      bed.moisture = Math.max(0.16, bed.moisture - 0.48);
      bed.wateredToday = false;
    }
  }

  if (seasonChanged || prevSeason.id !== season.id) {
    seedAmbientParticles(world.vfx, season.leafDriftKind, 42, world.rng);
  }

  evaluateBeeSynergy(world);
  world.watering.waterLevel = Math.min(world.watering.maxWater, world.watering.waterLevel + 35);

  spawnFloatingBanner(
    world.vfx,
    world.gardener.x,
    world.gardener.y - 54,
    `${season.label} · DAY ${String(world.calendar.day).padStart(2, '0')}`,
    weather.rainAutoWater ? 'GENTLE RAIN WATERED ALL BEDS!' : weather.label,
    '#ffe57f',
  );
  audio?.playDayChime();
}

export function updateGardenWorld(world, dt, inputKeys) {
  world.time += dt;

  // Smooth camera tracking based on open right-hand drawer
  if (world.ui.calendarOpen) {
    world.camera.targetX = 612;
    world.camera.targetY = 308;
    world.camera.targetZoom = 1.16;
  } else if (world.ui.marketOpen) {
    world.camera.targetX = 568;
    world.camera.targetY = 326;
    world.camera.targetZoom = 1.26;
  } else {
    world.camera.targetX = 465;
    world.camera.targetY = 326;
    world.camera.targetZoom = 1.35;
  }

  const camLerp = 1 - Math.pow(0.002, dt);
  world.camera.x += (world.camera.targetX - world.camera.x) * camLerp;
  world.camera.y += (world.camera.targetY - world.camera.y) * camLerp;
  world.camera.zoom += (world.camera.targetZoom - world.camera.zoom) * camLerp;

  // Gardener WASD / Arrow movement
  let mx = 0;
  let my = 0;
  if (inputKeys.has('KeyW') || inputKeys.has('ArrowUp')) my -= 1;
  if (inputKeys.has('KeyS') || inputKeys.has('ArrowDown')) my += 1;
  if (inputKeys.has('KeyA') || inputKeys.has('ArrowLeft')) mx -= 1;
  if (inputKeys.has('KeyD') || inputKeys.has('ArrowRight')) mx += 1;

  const g = world.gardener;
  if (mx !== 0 || my !== 0) {
    const len = Math.hypot(mx, my);
    g.vx = (mx / len) * 168;
    g.vy = (my / len) * 168;
    g.targetX = null;
    g.targetY = null;
    if (mx !== 0) g.facing = mx > 0 ? 1 : -1;
    g.walkPhase += dt * 10;
  } else if (g.targetX !== null && g.targetY !== null) {
    const dx = g.targetX - g.x;
    const dy = g.targetY - g.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 6) {
      g.vx = (dx / dist) * 175;
      g.vy = (dy / dist) * 175;
      if (Math.abs(dx) > 2) g.facing = dx > 0 ? 1 : -1;
      g.walkPhase += dt * 10;
    } else {
      g.vx = 0;
      g.vy = 0;
      g.targetX = null;
      g.targetY = null;
    }
  } else {
    g.vx *= Math.pow(0.001, dt);
    g.vy *= Math.pow(0.001, dt);
  }

  g.x = Math.max(138, Math.min(752, g.x + g.vx * dt));
  g.y = Math.max(165, Math.min(485, g.y + g.vy * dt));
  if (g.actionTimer > 0) {
    g.actionTimer = Math.max(0, g.actionTimer - dt);
    if (g.actionTimer === 0) g.actionKind = 'IDLE';
  }

  for (const bed of world.beds) {
    if (bed.flashTimer > 0) bed.flashTimer = Math.max(0, bed.flashTimer - dt);
  }

  updateWateringSystem(world, dt);
  updatePollinators(world, dt);

  const season = getCurrentSeason(world.calendar);
  const weather = getWeatherForDay(world.calendar);
  updateVfx(world.vfx, dt, season.leafDriftKind, weather.id, world.rng);
}

// Deterministic stage presets for the 4 signature storytelling scenes using real engine simulation
export function applyStoryShotPreset(world, shotId) {
  world.vfx.droplets.length = 0;
  world.vfx.splashes.length = 0;
  world.vfx.bursts.length = 0;
  world.vfx.banners.length = 0;
  world.ui.marketOpen = false;
  world.ui.calendarOpen = false;
  world.ui.plantPreviewBedId = null;

  if (shotId === '1') {
    // HERO SHOT: Spring Day 06 — Gardener holding gleaming Copper Watering Can pouring onto bed,
    // surrounded by all 4 growth stages, drifting sakura petals, koi stream & sunlit glasshouse.
    world.calendar.seasonIndex = 0;
    world.calendar.day = 6;
    world.calendar.timeOfDay = 'DAY';
    world.calendar.totalWaters = 18;
    world.calendar.dailyHarvestGold = [95, 130, 185, 240, 320, 415, 0, 0, 0, 0, 0, 0, 0, 0];
    world.inventory.gold = 1480;
    world.inventory.selectedSlot = 'watering_can';
    world.inventory.seeds = { sun_turnip: 6, ruby_berry: 5, moon_lotus: 3, amber_pumpkin: 4, star_lavender: 4, jade_melon: 2 };
    world.inventory.harvest = {
      sun_turnip: { count: 4, bestStars: 3 },
      ruby_berry: { count: 3, bestStars: 3 },
      moon_lotus: { count: 2, bestStars: 3 },
      amber_pumpkin: { count: 0, bestStars: 2 },
      star_lavender: { count: 2, bestStars: 3 },
      jade_melon: { count: 0, bestStars: 2 },
    };

    seedBedCrop(world.beds[0], 'sun_turnip', 3, 0.96, false);    // Ripe Sun-Turnip
    seedBedCrop(world.beds[1], 'ruby_berry', 2, 0.94, true);     // Flowering Bud
    seedBedCrop(world.beds[2], 'star_lavender', 3, 0.96, true);  // Ripe Star-Lavender
    seedBedCrop(world.beds[3], 'moon_lotus', 2, 0.94, true);     // Flowering Moon-Lotus

    seedBedCrop(world.beds[4], 'ruby_berry', 3, 0.98, false);    // Ripe Ruby Berry
    seedBedCrop(world.beds[5], 'sun_turnip', 1, 0.24, false);    // Actively being watered!
    seedBedCrop(world.beds[6], 'moon_lotus', 3, 0.98, true);     // Ripe Moon-Lotus
    seedBedCrop(world.beds[7], 'ruby_berry', 1, 0.22, false);    // Dry Leafy Sprout (clear contrast!)

    seedBedCrop(world.beds[8], 'sun_turnip', 0, 0.92, false);    // Stage 1 Seedling
    seedBedCrop(world.beds[9], 'star_lavender', 2, 0.94, true);  // Stage 3 Flowering Bud
    seedBedCrop(world.beds[10], 'ruby_berry', 0, 0.20, false);   // Dry Seedling
    seedBedCrop(world.beds[11], 'sun_turnip', 3, 0.96, false);   // Ripe Sun-Turnip

    world.gardener.x = 424;
    world.gardener.y = 336;
    world.gardener.facing = -1;
    world.watering.waterLevel = 88;
    world.camera.x = world.camera.targetX = 465;
    world.camera.y = world.camera.targetY = 326;
    world.camera.zoom = world.camera.targetZoom = 1.35;

    seedAmbientParticles(world.vfx, 'sakura', 48, world.rng);
    evaluateBeeSynergy(world);
    waterBed(world, world.beds[5], null);
    world.watering.pourTimer = 0.58;
    world.beds[5].moisture = 1.0;
    world.beds[5].soilRichness = 0.25;
    world.ui.selectedBedId = 5;
    world.vfx.banners[0].x = world.beds[5].x - 24;
    world.vfx.banners[0].y = world.beds[5].y - 54;
    return;
  }

  if (shotId === '2') {
    // GOLDEN HOUR HARVEST & POLLINATION VFX: Summer Day 11 Golden Hour
    world.calendar.seasonIndex = 1;
    world.calendar.day = 11;
    world.calendar.timeOfDay = 'GOLDEN';
    world.calendar.totalWaters = 36;
    world.calendar.dailyHarvestGold = [140, 210, 260, 340, 290, 410, 480, 520, 460, 610, 840, 0, 0, 0];
    world.inventory.gold = 3640;
    world.inventory.selectedSlot = 'trowel';
    world.inventory.seeds = { sun_turnip: 3, ruby_berry: 4, moon_lotus: 3, amber_pumpkin: 5, star_lavender: 4, jade_melon: 4 };
    world.inventory.harvest = {
      sun_turnip: { count: 0, bestStars: 3 },
      ruby_berry: { count: 5, bestStars: 3 },
      moon_lotus: { count: 2, bestStars: 3 },
      amber_pumpkin: { count: 4, bestStars: 3 },
      star_lavender: { count: 3, bestStars: 3 },
      jade_melon: { count: 3, bestStars: 3 },
    };

    seedBedCrop(world.beds[0], 'amber_pumpkin', 3, 0.98, true);
    seedBedCrop(world.beds[1], 'star_lavender', 3, 0.98, true);
    seedBedCrop(world.beds[2], 'jade_melon', 3, 0.98, true);
    seedBedCrop(world.beds[3], 'moon_lotus', 3, 0.95, true);

    seedBedCrop(world.beds[4], 'jade_melon', 2, 0.92, true, 0.30);
    seedBedCrop(world.beds[5], 'amber_pumpkin', 3, 1.0, true, 0.35);
    seedBedCrop(world.beds[6], 'star_lavender', 3, 1.0, true, 0.35);
    seedBedCrop(world.beds[7], 'amber_pumpkin', 3, 0.96, true, 0.30);

    seedBedCrop(world.beds[8], 'ruby_berry', 3, 0.94, false, 0.25);
    seedBedCrop(world.beds[9], 'jade_melon', 3, 0.98, true, 0.30);
    seedBedCrop(world.beds[10], 'amber_pumpkin', 2, 0.24, true, 0.20);
    seedBedCrop(world.beds[11], 'star_lavender', 2, 0.95, true, 0.30);

    world.ui.selectedBedId = 5;

    world.gardener.x = 434;
    world.gardener.y = 338;
    world.gardener.facing = -1;
    world.gardener.actionKind = 'HARVEST';
    world.gardener.actionTimer = 0.4;
    world.watering.waterLevel = 76;
    world.watering.pourTimer = 0;
    world.camera.x = world.camera.targetX = 465;
    world.camera.y = world.camera.targetY = 326;
    world.camera.zoom = world.camera.targetZoom = 1.35;

    seedAmbientParticles(world.vfx, 'pollen', 54, world.rng);
    evaluateBeeSynergy(world);

    // Cluster glowing honeybees around Star-Lavender & Amber Pumpkin beds
    const beeAnchors = [
      [510, 316], [472, 324], [372, 316], [356, 226], [520, 232], [634, 320],
    ];
    world.pollinators.bees.forEach((bee, idx) => {
      const [bx, by] = beeAnchors[idx % beeAnchors.length];
      bee.x = bx;
      bee.y = by;
    });

    spawnHarvestBurst(world.vfx, world.beds[5].x, world.beds[5].y - 10, '#ee7c22', '#82bc56', world.rng);
    spawnHarvestBurst(world.vfx, world.beds[5].x - 10, world.beds[5].y - 18, '#ffe57f', '#ffb85c', world.rng);
    spawnHarvestBurst(world.vfx, world.beds[2].x, world.beds[2].y - 10, '#36b574', '#ffe57f', world.rng);
    spawnFloatingBanner(world.vfx, 322, 276, 'HARVEST +3 AMBER PUMPKIN · +420G!', '★★★ HEIRLOOM BONUS', '#ffe57f');
    spawnFloatingBanner(world.vfx, 566, 286, 'BEE SYNERGY ×2!', 'STAR-LAVENDER POLLINATION', '#d9b8ff');
    return;
  }

  if (shotId === '3') {
    // LIVE SEED SHOP & HARVEST SATCHEL SPLIT: Autumn Day 04
    world.calendar.seasonIndex = 2;
    world.calendar.day = 4;
    world.calendar.timeOfDay = 'DAY';
    world.calendar.totalWaters = 22;
    world.calendar.dailyHarvestGold = [180, 290, 410, 520, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    world.inventory.gold = 2280;
    world.inventory.selectedSlot = 'amber_pumpkin';
    world.inventory.seeds = { sun_turnip: 5, ruby_berry: 2, moon_lotus: 3, amber_pumpkin: 6, star_lavender: 4, jade_melon: 3 };
    world.inventory.harvest = {
      sun_turnip: { count: 3, bestStars: 3 },
      ruby_berry: { count: 0, bestStars: 2 },
      moon_lotus: { count: 2, bestStars: 3 },
      amber_pumpkin: { count: 5, bestStars: 3 },
      star_lavender: { count: 2, bestStars: 3 },
      jade_melon: { count: 2, bestStars: 2 },
    };

    seedBedCrop(world.beds[0], 'amber_pumpkin', 3, 0.96, false);
    seedBedCrop(world.beds[1], 'sun_turnip', 2, 0.94, true);
    seedBedCrop(world.beds[2], 'star_lavender', 3, 0.95, true);
    seedBedCrop(world.beds[3], 'jade_melon', 2, 0.92, true);

    seedBedCrop(world.beds[4], 'sun_turnip', 3, 0.96, false);
    // Bed 5 is empty & hovered with green snap-grid planting preview!
    world.beds[5].cropId = null;
    world.beds[5].moisture = 0.92;
    seedBedCrop(world.beds[6], 'amber_pumpkin', 2, 0.94, true);
    seedBedCrop(world.beds[7], 'moon_lotus', 3, 0.95, true);

    seedBedCrop(world.beds[8], 'amber_pumpkin', 1, 0.88, false);
    seedBedCrop(world.beds[9], 'jade_melon', 3, 0.96, false);
    seedBedCrop(world.beds[10], 'sun_turnip', 0, 0.85, false);
    seedBedCrop(world.beds[11], 'star_lavender', 2, 0.92, true);

    world.ui.marketOpen = true;
    world.ui.plantPreviewBedId = 5;
    world.ui.hoveredBedId = 5;
    world.gardener.x = 434;
    world.gardener.y = 342;
    world.gardener.facing = -1;
    world.watering.waterLevel = 92;
    world.watering.pourTimer = 0;
    world.camera.x = world.camera.targetX = 568;
    world.camera.y = world.camera.targetY = 326;
    world.camera.zoom = world.camera.targetZoom = 1.26;

    seedAmbientParticles(world.vfx, 'maple', 46, world.rng);
    evaluateBeeSynergy(world);
    spawnFloatingBanner(world.vfx, world.beds[5].x, world.beds[5].y - 44, 'PLANT AMBER PUMPKIN?', 'AUTUMN FAVORITE · 5 DAYS', '#9ef2b8');
    return;
  }

  if (shotId === '4') {
    // LIVE BLOSSOM FESTIVAL + COMPACT SEASON CALENDAR & HARVEST CHRONICLE CARD
    world.calendar.seasonIndex = 0;
    world.calendar.day = 14;
    world.calendar.timeOfDay = 'TWILIGHT';
    world.calendar.totalWaters = 52;
    world.calendar.totalHarvests = 44;
    world.calendar.dailyHarvestGold = [90, 145, 220, 285, 340, 420, 390, 510, 580, 660, 740, 820, 910, 1180];
    world.inventory.gold = 5420;
    world.inventory.selectedSlot = 'watering_can';
    world.inventory.seeds = { sun_turnip: 4, ruby_berry: 6, moon_lotus: 5, amber_pumpkin: 4, star_lavender: 5, jade_melon: 3 };
    world.inventory.harvest = {
      sun_turnip: { count: 6, bestStars: 3 },
      ruby_berry: { count: 6, bestStars: 3 },
      moon_lotus: { count: 4, bestStars: 3 },
      amber_pumpkin: { count: 2, bestStars: 3 },
      star_lavender: { count: 4, bestStars: 3 },
      jade_melon: { count: 0, bestStars: 3 },
    };

    seedBedCrop(world.beds[0], 'moon_lotus', 3, 1.0, true);
    seedBedCrop(world.beds[1], 'ruby_berry', 3, 0.98, true);
    seedBedCrop(world.beds[2], 'star_lavender', 3, 1.0, true);
    seedBedCrop(world.beds[3], 'moon_lotus', 3, 1.0, true);

    seedBedCrop(world.beds[4], 'sun_turnip', 3, 0.98, false);
    seedBedCrop(world.beds[5], 'star_lavender', 3, 1.0, true);
    seedBedCrop(world.beds[6], 'moon_lotus', 3, 1.0, true);
    seedBedCrop(world.beds[7], 'ruby_berry', 2, 0.95, true);

    seedBedCrop(world.beds[8], 'ruby_berry', 3, 0.96, false);
    seedBedCrop(world.beds[9], 'moon_lotus', 3, 1.0, true);
    seedBedCrop(world.beds[10], 'star_lavender', 2, 0.95, true);
    seedBedCrop(world.beds[11], 'sun_turnip', 3, 0.96, false);

    world.ui.calendarOpen = true;
    world.gardener.x = 434;
    world.gardener.y = 334;
    world.gardener.facing = 1;
    world.watering.waterLevel = 100;
    world.watering.pourTimer = 0;
    world.camera.x = world.camera.targetX = 612;
    world.camera.y = world.camera.targetY = 308;
    world.camera.zoom = world.camera.targetZoom = 1.16;

    seedAmbientParticles(world.vfx, 'sakura', 44, world.rng);
    evaluateBeeSynergy(world);
    spawnFloatingBanner(world.vfx, 338, 272, 'BLOSSOM FESTIVAL NIGHT!', 'ALL TERRACE LANTERNS LIT', '#ffd68a');
  }
}

export function tryRefillNearWater(world, audio = null) {
  const distWell = Math.hypot(world.gardener.x - WATER_WELL_POS.x, world.gardener.y - WATER_WELL_POS.y);
  const nearCanal = world.gardener.x >= 690;
  if (distWell < 78 || nearCanal) {
    refillWateringCan(world, audio);
    return true;
  }
  return false;
}
