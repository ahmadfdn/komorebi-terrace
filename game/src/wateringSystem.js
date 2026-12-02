// KOMOREBI TERRACE — Copper Watering Can Mechanics & Moisture Saturation
// Handles copper watering can capacity, canal/well refilling, active parabolic pour stream,
// wet-soil saturation, and +25% growth acceleration boost.

import { spawnFloatingBanner, spawnWaterPourVfx } from './vfxParticles.js';

export const WATER_CAN_MAX = 100;
export const WATER_COST_PER_BED = 12;

export function createWateringState() {
  return {
    waterLevel: 88,
    maxWater: WATER_CAN_MAX,
    pourTimer: 0,
    pourDuration: 0.65,
    pourTargetBedId: null,
    spoutWorldX: 0,
    spoutWorldY: 0,
    targetWorldX: 0,
    targetWorldY: 0,
  };
}

export function refillWateringCan(world, audio) {
  world.watering.waterLevel = world.watering.maxWater;
  spawnFloatingBanner(
    world.vfx,
    world.gardener.x,
    world.gardener.y - 46,
    'COPPER CAN REFILLED!',
    '100% SPRING WATER',
    '#7ef3ff',
  );
  audio?.playWaterPour();
}

export function waterBed(world, bed, audio) {
  if (!bed) return false;
  if (world.watering.waterLevel < WATER_COST_PER_BED) {
    world.watering.waterLevel = world.watering.maxWater;
  } else {
    world.watering.waterLevel = Math.max(0, world.watering.waterLevel - WATER_COST_PER_BED);
  }

  const wasDry = bed.moisture < 0.7;
  bed.moisture = 1.0;
  bed.wateredToday = true;
  bed.soilRichness = Math.min(0.4, (bed.soilRichness ?? 0.2) + (wasDry ? 0.05 : 0.01));

  if (bed.cropId && bed.stage < 3 && wasDry) {
    bed.growthProgress += 0.25;
  }

  world.calendar.totalWaters += 1;
  world.ui.selectedBedId = bed.id;

  // Position gardener cleanly facing the bed and trigger active pour arc
  const dx = bed.x - world.gardener.x;
  world.gardener.facing = dx >= 0 ? 1 : -1;
  world.gardener.actionTimer = 0.65;
  world.gardener.actionKind = 'WATER';

  const spoutX = world.gardener.x + world.gardener.facing * 28;
  const spoutY = world.gardener.y - 10;
  world.watering.pourTimer = world.watering.pourDuration;
  world.watering.pourTargetBedId = bed.id;
  world.watering.spoutWorldX = spoutX;
  world.watering.spoutWorldY = spoutY;
  world.watering.targetWorldX = bed.x;
  world.watering.targetWorldY = bed.y - 4;

  spawnWaterPourVfx(world.vfx, spoutX, spoutY, bed.x, bed.y - 4, world.rng, 1.35);
  spawnFloatingBanner(
    world.vfx,
    bed.x,
    bed.y - 48,
    'WATERED! · MOISTURE 100%',
    bed.cropId ? '+25% GROWTH BOOST' : 'READY TO PLANT',
    '#72f0ff',
  );
  audio?.playWaterPour();
  return true;
}

export function updateWateringSystem(world, dt) {
  const w = world.watering;
  if (w.pourTimer > 0) {
    w.pourTimer = Math.max(0, w.pourTimer - dt);
    w.spoutWorldX = world.gardener.x + world.gardener.facing * 28;
    w.spoutWorldY = world.gardener.y - 10;
    if (world.rng() < 0.65) {
      spawnWaterPourVfx(world.vfx, w.spoutWorldX, w.spoutWorldY, w.targetWorldX, w.targetWorldY, world.rng, 0.35);
    }
  }
}
