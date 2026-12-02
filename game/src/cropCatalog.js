// KOMOREBI TERRACE — Original Botanical Crop Catalog
// 6 original heirloom crops, each with 4 unmistakable growth stages, seasonal affinities,
// pollination synergies, and hand-inked palette tokens.

export const GROWTH_STAGES = [
  { id: 0, key: 'seedling', label: 'Seedling', shortLabel: 'STG 1' },
  { id: 1, key: 'sprout', label: 'Leafy Sprout', shortLabel: 'STG 2' },
  { id: 2, key: 'bud', label: 'Flowering Bud', shortLabel: 'STG 3' },
  { id: 3, key: 'ripe', label: 'Radiant Ripe', shortLabel: 'RIPE!' },
];

export const CROP_CATALOG = [
  {
    id: 'sun_turnip',
    slotKey: '3',
    name: 'Sun-Turnip',
    shortName: 'Turnip',
    seasons: ['SPRING', 'AUTUMN'],
    growthDays: 3,
    seedCost: 25,
    baseValue: 68,
    yieldRange: [2, 3],
    beeAttractor: false,
    colors: {
      primary: '#f6c343',
      secondary: '#fff2c2',
      accent: '#d96b27',
      leaf: '#4d9b52',
      leafLight: '#8bd16c',
      blossom: '#fff4b8',
    },
    description: 'Sweet golden-ivory root crowned in sunlit leaves.',
  },
  {
    id: 'ruby_berry',
    slotKey: '4',
    name: 'Ruby Berry',
    shortName: 'Ruby',
    seasons: ['SPRING', 'SUMMER'],
    growthDays: 4,
    seedCost: 40,
    baseValue: 96,
    yieldRange: [2, 4],
    beeAttractor: false,
    colors: {
      primary: '#e03555',
      secondary: '#ff7b93',
      accent: '#8a142d',
      leaf: '#3b874b',
      leafLight: '#76c46d',
      blossom: '#ffd9e3',
    },
    description: 'Jewel-red clusters glistening on low cedar brambles.',
  },
  {
    id: 'moon_lotus',
    slotKey: '5',
    name: 'Moon-Lotus',
    shortName: 'Lotus',
    seasons: ['SPRING', 'SUMMER', 'AUTUMN'],
    growthDays: 5,
    seedCost: 65,
    baseValue: 145,
    yieldRange: [1, 2],
    beeAttractor: true,
    colors: {
      primary: '#87e8e0',
      secondary: '#e6fffb',
      accent: '#2c9aa0',
      leaf: '#2d7d6e',
      leafLight: '#5ec7ad',
      blossom: '#c8fff8',
    },
    description: 'Iridescent riverside petals that glow at dusk.',
  },
  {
    id: 'amber_pumpkin',
    slotKey: '6',
    name: 'Amber Pumpkin',
    shortName: 'Pumpkin',
    seasons: ['SUMMER', 'AUTUMN'],
    growthDays: 5,
    seedCost: 70,
    baseValue: 140,
    yieldRange: [2, 3],
    beeAttractor: false,
    colors: {
      primary: '#ee7c22',
      secondary: '#ffb85c',
      accent: '#a3400f',
      leaf: '#478038',
      leafLight: '#82bc56',
      blossom: '#ffd452',
    },
    description: 'Heirloom ribbed terrace gourd prized at market.',
  },
  {
    id: 'star_lavender',
    slotKey: '7',
    name: 'Star-Lavender',
    shortName: 'Lavender',
    seasons: ['SPRING', 'SUMMER', 'AUTUMN'],
    growthDays: 4,
    seedCost: 55,
    baseValue: 118,
    yieldRange: [2, 3],
    beeAttractor: true,
    colors: {
      primary: '#9e6bff',
      secondary: '#e0c6ff',
      accent: '#5932a8',
      leaf: '#4e8a6b',
      leafLight: '#82c29d',
      blossom: '#d4b3ff',
    },
    description: 'Luminous violet spires that summon golden honeybees (×2 synergy!).',
  },
  {
    id: 'jade_melon',
    slotKey: '8',
    name: 'Jade Melon',
    shortName: 'Melon',
    seasons: ['SUMMER', 'AUTUMN'],
    growthDays: 6,
    seedCost: 85,
    baseValue: 185,
    yieldRange: [1, 2],
    beeAttractor: false,
    colors: {
      primary: '#36b574',
      secondary: '#9ef2b8',
      accent: '#1a6b44',
      leaf: '#37824a',
      leafLight: '#76cc7c',
      blossom: '#fff08a',
    },
    description: 'Dew-striped emerald melon bursting with nectar.',
  },
];

export const CROP_BY_ID = Object.fromEntries(CROP_CATALOG.map((c) => [c.id, c]));

export function getCropById(cropId) {
  return CROP_BY_ID[cropId] ?? CROP_CATALOG[0];
}

export function computeGrowthStage(progress, growthDays) {
  const ratio = Math.max(0, Math.min(1, progress / Math.max(1, growthDays)));
  if (ratio >= 1) return 3;
  if (ratio >= 0.62) return 2;
  if (ratio >= 0.28) return 1;
  return 0;
}

export function isCropInSeason(crop, seasonName) {
  return crop.seasons.includes(seasonName);
}

export function starMultiplier(stars) {
  if (stars >= 3) return 1.5;
  if (stars === 2) return 1.25;
  return 1.0;
}
