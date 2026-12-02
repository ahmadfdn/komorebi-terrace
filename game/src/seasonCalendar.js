// KOMOREBI TERRACE — Four-Season Calendar, Weather Schedule & Botanical Ribbons
// 4 Seasons × 14 Days with deterministic weather forecasts, festival nights,
// daily harvest gold sparkline history, and earnable ribbons.

export const DAYS_PER_SEASON = 14;

export const SEASONS = [
  {
    id: 'SPRING',
    label: 'SPRING',
    festivalName: 'BLOSSOM FESTIVAL',
    skyTint: 'rgba(255, 241, 214, 0.14)',
    sunAngle: 0.56,
    sunColor: '#fff4c8',
    foliagePalette: ['#f7b7cd', '#f28eb0', '#d9628b', '#fde2ec'],
    leafDriftKind: 'sakura',
    grassBase: '#65a856',
    grassShade: '#4a8543',
    grassLight: '#91c96b',
    accent: '#f48fb1',
  },
  {
    id: 'SUMMER',
    label: 'SUMMER',
    festivalName: 'SOLSTICE FAIR',
    skyTint: 'rgba(255, 200, 96, 0.20)',
    sunAngle: 0.42,
    sunColor: '#ffe082',
    foliagePalette: ['#4ca657', '#358545', '#246635', '#8ad472'],
    leafDriftKind: 'pollen',
    grassBase: '#5da649',
    grassShade: '#3e7d37',
    grassLight: '#98cf63',
    accent: '#ffb74d',
  },
  {
    id: 'AUTUMN',
    label: 'AUTUMN',
    festivalName: 'MAPLE HARVEST',
    skyTint: 'rgba(235, 145, 76, 0.16)',
    sunAngle: 0.68,
    sunColor: '#ffd299',
    foliagePalette: ['#e85a2c', '#c93a1e', '#8f2218', '#f79c3b'],
    leafDriftKind: 'maple',
    grassBase: '#7c9944',
    grassShade: '#5d7330',
    grassLight: '#b3bd5b',
    accent: '#ef6c35',
  },
  {
    id: 'WINTER',
    label: 'WINTER',
    festivalName: 'LANTERN FROST',
    skyTint: 'rgba(155, 205, 245, 0.18)',
    sunAngle: 0.72,
    sunColor: '#d9eeff',
    foliagePalette: ['#7ba8b8', '#5c899c', '#3d6275', '#dceef7'],
    leafDriftKind: 'snow',
    grassBase: '#648f7b',
    grassShade: '#466e5e',
    grassLight: '#9bc4b0',
    accent: '#7ec8e3',
  },
];

export const WEATHER_KINDS = {
  SUNNY: { id: 'SUNNY', label: 'SUNLIT KOMOREBI', short: 'SUN', rainAutoWater: false, growthBonus: 1.0 },
  DEW: { id: 'DEW', label: 'MORNING DEW', short: 'DEW', rainAutoWater: false, growthBonus: 1.08 },
  RAIN: { id: 'RAIN', label: 'GENTLE RAIN', short: 'RAIN', rainAutoWater: true, growthBonus: 1.15 },
  GOLDEN: { id: 'GOLDEN', label: 'GOLDEN HOUR', short: 'GOLD', rainAutoWater: false, growthBonus: 1.2 },
  BREEZE: { id: 'BREEZE', label: 'CRISP BREEZE', short: 'WIND', rainAutoWater: false, growthBonus: 1.05 },
  FESTIVAL: { id: 'FESTIVAL', label: 'BLOSSOM FESTIVAL', short: 'FEST', rainAutoWater: false, growthBonus: 1.25 },
};

const SEASON_SCHEDULES = {
  SPRING: [
    'SUNNY', 'DEW', 'SUNNY', 'RAIN', 'SUNNY', 'SUNNY', 'DEW',
    'RAIN', 'SUNNY', 'GOLDEN', 'SUNNY', 'RAIN', 'DEW', 'FESTIVAL',
  ],
  SUMMER: [
    'SUNNY', 'GOLDEN', 'SUNNY', 'SUNNY', 'RAIN', 'SUNNY', 'GOLDEN',
    'DEW', 'SUNNY', 'RAIN', 'GOLDEN', 'SUNNY', 'GOLDEN', 'FESTIVAL',
  ],
  AUTUMN: [
    'BREEZE', 'SUNNY', 'RAIN', 'BREEZE', 'GOLDEN', 'SUNNY', 'BREEZE',
    'RAIN', 'GOLDEN', 'SUNNY', 'BREEZE', 'GOLDEN', 'DEW', 'FESTIVAL',
  ],
  WINTER: [
    'DEW', 'BREEZE', 'SUNNY', 'RAIN', 'DEW', 'SUNNY', 'BREEZE',
    'DEW', 'SUNNY', 'GOLDEN', 'BREEZE', 'RAIN', 'DEW', 'FESTIVAL',
  ],
};

export function createSeasonCalendar(seasonIndex = 0, day = 1) {
  const safeSeason = ((seasonIndex % SEASONS.length) + SEASONS.length) % SEASONS.length;
  const safeDay = Math.max(1, Math.min(DAYS_PER_SEASON, day));
  const dailyHarvestGold = Array.from({ length: DAYS_PER_SEASON }, () => 0);

  return {
    year: 1,
    seasonIndex: safeSeason,
    day: safeDay,
    timeOfDay: 'DAY', // 'DAY' | 'GOLDEN' | 'TWILIGHT'
    dailyHarvestGold,
    totalWaters: 0,
    totalHarvests: 0,
    totalGoldEarned: 0,
    festivalClaimed: false,
  };
}

export function getCurrentSeason(calendar) {
  return SEASONS[calendar.seasonIndex % SEASONS.length];
}

export function getSeasonSchedule(seasonId) {
  return SEASON_SCHEDULES[seasonId] ?? SEASON_SCHEDULES.SPRING;
}

export function getWeatherForDay(calendar, dayNum = calendar.day) {
  const season = getCurrentSeason(calendar);
  const schedule = getSeasonSchedule(season.id);
  const idx = Math.max(0, Math.min(DAYS_PER_SEASON - 1, dayNum - 1));
  const key = schedule[idx] ?? 'SUNNY';
  if (key === 'FESTIVAL') {
    return { ...WEATHER_KINDS.FESTIVAL, label: season.festivalName };
  }
  return WEATHER_KINDS[key] ?? WEATHER_KINDS.SUNNY;
}

export function advanceCalendarDay(calendar) {
  let seasonChanged = false;
  if (calendar.day < DAYS_PER_SEASON) {
    calendar.day += 1;
  } else {
    calendar.day = 1;
    calendar.seasonIndex = (calendar.seasonIndex + 1) % SEASONS.length;
    if (calendar.seasonIndex === 0) {
      calendar.year += 1;
    }
    calendar.dailyHarvestGold = Array.from({ length: DAYS_PER_SEASON }, () => 0);
    calendar.festivalClaimed = false;
    seasonChanged = true;
  }

  const weather = getWeatherForDay(calendar, calendar.day);
  if (weather.id === 'FESTIVAL') {
    calendar.timeOfDay = 'TWILIGHT';
  } else if (weather.id === 'GOLDEN') {
    calendar.timeOfDay = 'GOLDEN';
  } else {
    calendar.timeOfDay = 'DAY';
  }

  return { seasonChanged, weather };
}

export function recordHarvestGold(calendar, amount) {
  if (amount <= 0) return;
  const idx = Math.max(0, Math.min(DAYS_PER_SEASON - 1, calendar.day - 1));
  calendar.dailyHarvestGold[idx] += amount;
  calendar.totalGoldEarned += amount;
}

const FESTIVAL_ORDERS = {
  SPRING: {
    label: 'D14 FESTIVAL (×2)',
    items: [
      { cropId: 'sun_turnip', short: 'Turnip', target: 6 },
      { cropId: 'ruby_berry', short: 'Ruby', target: 4 },
    ],
  },
  SUMMER: {
    label: 'D14 SOLSTICE (×2)',
    items: [
      { cropId: 'amber_pumpkin', short: 'Pumpkin', target: 4 },
      { cropId: 'jade_melon', short: 'Melon', target: 3 },
    ],
  },
  AUTUMN: {
    label: 'D14 MAPLE (×2)',
    items: [
      { cropId: 'amber_pumpkin', short: 'Pumpkin', target: 6 },
      { cropId: 'moon_lotus', short: 'Lotus', target: 3 },
    ],
  },
  WINTER: {
    label: 'D14 FROST (×2)',
    items: [
      { cropId: 'sun_turnip', short: 'Turnip', target: 5 },
      { cropId: 'star_lavender', short: 'Lavender', target: 4 },
    ],
  },
};

export function getFestivalOrderStatus(calendar, inventory) {
  const season = getCurrentSeason(calendar);
  const spec = FESTIVAL_ORDERS[season.id] ?? FESTIVAL_ORDERS.SPRING;
  const items = spec.items.map((req) => {
    const have = inventory?.harvest?.[req.cropId]?.count ?? 0;
    return {
      ...req,
      have,
      ratio: Math.max(0, Math.min(1, have / req.target)),
      done: have >= req.target,
    };
  });
  return {
    label: spec.label,
    items,
    completed: items.every((it) => it.done),
  };
}

export function computeSeasonRank(calendar, beds, inventory) {
  const seasonGold = calendar.dailyHarvestGold.reduce((a, b) => a + b, 0);
  const ribbons = evaluateBotanicalRibbons(calendar, beds);
  const earnedRibbons = ribbons.filter((r) => r.earned).length;
  const order = getFestivalOrderStatus(calendar, inventory);
  const score = Math.round(
    seasonGold * 0.4 +
    calendar.totalWaters * 16 +
    calendar.totalHarvests * 14 +
    earnedRibbons * 120 +
    (order.completed ? 96 : 0),
  );
  const rank = score >= 4000 ? 'S' : score >= 2600 ? 'A' : score >= 1400 ? 'B' : 'C';
  return { score, rank, orderCompleted: order.completed };
}

export function evaluateBotanicalRibbons(calendar, beds) {
  const wateredCount = beds.filter((b) => b.moisture >= 0.7).length;
  const bloomOrRipe = beds.filter((b) => b.cropId && b.stage >= 2).length;
  const seasonGold = calendar.dailyHarvestGold.reduce((a, b) => a + b, 0);

  return [
    {
      id: 'master_waterer',
      title: 'MASTER WATERER',
      subtitle: `${Math.max(calendar.totalWaters, wateredCount)} beds hydrated`,
      earned: calendar.totalWaters >= 6 || wateredCount >= 6,
      color: '#4fd1e0',
    },
    {
      id: 'full_bloom',
      title: 'FULL BLOOM',
      subtitle: `${bloomOrRipe}/12 vibrant beds`,
      earned: bloomOrRipe >= 6,
      color: '#f5a9c4',
    },
    {
      id: 'festival_prize',
      title: 'FESTIVAL PRIZE',
      subtitle: `${seasonGold.toLocaleString('en-US')}G season value`,
      earned: calendar.day >= DAYS_PER_SEASON || seasonGold >= 900,
      color: '#f6c343',
    },
  ];
}
