// KOMOREBI TERRACE — Seed Satchel, Harvest Basket & Seasonal Market
// Single source of truth for equipped tools, seed counts, star-rated harvested produce,
// gold treasury, and live market buy/sell operations so HUD and Market stay 100% synced.

import { CROP_CATALOG, getCropById, isCropInSeason, starMultiplier } from './cropCatalog.js';
import { getCurrentSeason, recordHarvestGold } from './seasonCalendar.js';
import { spawnFloatingBanner } from './vfxParticles.js';

export const TOOL_SLOTS = [
  { id: 'watering_can', slotKey: '1', name: 'Copper Can', shortName: 'Water Can' },
  { id: 'trowel', slotKey: '2', name: 'Harvest Trowel', shortName: 'Trowel' },
];

export function createInventory(initialGold = 420) {
  return {
    gold: initialGold,
    selectedSlot: 'watering_can', // 'watering_can' | 'trowel' | cropId
    seeds: {
      sun_turnip: 6,
      ruby_berry: 5,
      moon_lotus: 3,
      amber_pumpkin: 4,
      star_lavender: 4,
      jade_melon: 2,
    },
    harvest: {
      sun_turnip: { count: 4, bestStars: 3 },
      ruby_berry: { count: 3, bestStars: 2 },
      moon_lotus: { count: 1, bestStars: 3 },
      amber_pumpkin: { count: 0, bestStars: 2 },
      star_lavender: { count: 2, bestStars: 3 },
      jade_melon: { count: 0, bestStars: 2 },
    },
  };
}

export function getSeedPrice(cropId, seasonName) {
  const crop = getCropById(cropId);
  return isCropInSeason(crop, seasonName) ? crop.seedCost : Math.round(crop.seedCost * 1.15);
}

export function getSellUnitPrice(cropId, stars, seasonName) {
  const crop = getCropById(cropId);
  const seasonBoost = isCropInSeason(crop, seasonName) ? 1.12 : 1.0;
  return Math.round(crop.baseValue * starMultiplier(stars) * seasonBoost);
}

export function getHarvestLineValue(inventory, cropId, seasonName) {
  const item = inventory.harvest[cropId];
  if (!item || item.count <= 0) return 0;
  return item.count * getSellUnitPrice(cropId, item.bestStars, seasonName);
}

export function getTotalHarvestValue(inventory, seasonName) {
  let total = 0;
  for (const crop of CROP_CATALOG) {
    total += getHarvestLineValue(inventory, crop.id, seasonName);
  }
  return total;
}

export function getNonEmptyHarvestItems(inventory, seasonName) {
  return CROP_CATALOG
    .map((crop) => {
      const entry = inventory.harvest[crop.id] ?? { count: 0, bestStars: 1 };
      return {
        crop,
        count: entry.count,
        stars: entry.bestStars,
        unitPrice: getSellUnitPrice(crop.id, entry.bestStars, seasonName),
        totalValue: entry.count * getSellUnitPrice(crop.id, entry.bestStars, seasonName),
      };
    })
    .filter((row) => row.count > 0);
}

export function buySeed(world, cropId, qty = 1, audio = null) {
  const season = getCurrentSeason(world.calendar);
  const unitCost = getSeedPrice(cropId, season.id);
  const totalCost = unitCost * qty;
  if (world.inventory.gold < totalCost) return false;
  world.inventory.gold -= totalCost;
  world.inventory.seeds[cropId] = (world.inventory.seeds[cropId] ?? 0) + qty;
  const crop = getCropById(cropId);
  spawnFloatingBanner(
    world.vfx,
    world.gardener.x,
    world.gardener.y - 44,
    `+${qty} ${crop.name.toUpperCase()} SEEDS`,
    `-${totalCost}G`,
    '#ffe082',
  );
  audio?.playCoinTrade();
  return true;
}

export function sellHarvestCrop(world, cropId, audio = null) {
  const entry = world.inventory.harvest[cropId];
  if (!entry || entry.count <= 0) return 0;
  const season = getCurrentSeason(world.calendar);
  const earned = getHarvestLineValue(world.inventory, cropId, season.id);
  const qty = entry.count;
  entry.count = 0;
  world.inventory.gold += earned;
  recordHarvestGold(world.calendar, earned);
  const crop = getCropById(cropId);
  spawnFloatingBanner(
    world.vfx,
    world.gardener.x,
    world.gardener.y - 48,
    `SOLD ×${qty} ${crop.name.toUpperCase()}`,
    `+${earned}G`,
    '#ffe57f',
  );
  audio?.playCoinTrade();
  return earned;
}

export function sellAllHarvest(world, audio = null) {
  const season = getCurrentSeason(world.calendar);
  let total = 0;
  let totalItems = 0;
  for (const crop of CROP_CATALOG) {
    const entry = world.inventory.harvest[crop.id];
    if (entry && entry.count > 0) {
      total += getHarvestLineValue(world.inventory, crop.id, season.id);
      totalItems += entry.count;
      entry.count = 0;
    }
  }
  if (total <= 0) return 0;
  world.inventory.gold += total;
  recordHarvestGold(world.calendar, total);
  spawnFloatingBanner(
    world.vfx,
    world.gardener.x,
    world.gardener.y - 52,
    `MARKET SALE · ×${totalItems} PRODUCE`,
    `+${total}G EARNED!`,
    '#ffe57f',
  );
  audio?.playCoinTrade();
  return total;
}

export function selectSlotByKey(world, key) {
  if (key === '1') {
    world.inventory.selectedSlot = 'watering_can';
    return true;
  }
  if (key === '2') {
    world.inventory.selectedSlot = 'trowel';
    return true;
  }
  const crop = CROP_CATALOG.find((c) => c.slotKey === key);
  if (crop) {
    world.inventory.selectedSlot = crop.id;
    return true;
  }
  return false;
}
