// KOMOREBI TERRACE — Hand-Inked Ghibli × Storybook Botanical 2D Renderer
import { getCropById } from './cropCatalog.js';
import { BEE_SKEP_POS, GLASSHOUSE_POS, LANTERN_POSTS, WATER_WELL_POS } from './gardenWorld.js';
import { getCurrentSeason, getWeatherForDay } from './seasonCalendar.js';

const INK = '#261d18';

// Cubic bezier canal spine from upper-center-right curving gracefully down the right meadow
const CANAL_PTS = [
  { x: 525, y: 12 },
  { x: 645, y: 120 },
  { x: 775, y: 245 },
  { x: 825, y: 395 },
  { x: 770, y: 585 },
];

function sampleCanal(t) {
  const segs = CANAL_PTS.length - 1;
  const scaled = Math.max(0, Math.min(segs - 0.0001, t * segs));
  const i = Math.floor(scaled);
  const u = scaled - i;
  const p0 = CANAL_PTS[Math.max(0, i - 1)];
  const p1 = CANAL_PTS[i];
  const p2 = CANAL_PTS[Math.min(segs, i + 1)];
  const p3 = CANAL_PTS[Math.min(segs, i + 2)];
  const u2 = u * u;
  const u3 = u2 * u;
  const x = 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * u + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * u2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * u3);
  const y = 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * u + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * u2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * u3);
  return { x, y };
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

// Reusable hand-inked icons for HUD & Market consistency
export function drawCopperCanIcon(ctx, cx, cy, size = 24) {
  ctx.save();
  ctx.translate(cx, cy);
  const s = size / 24;
  ctx.scale(s, s);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Arched handle
  ctx.strokeStyle = '#9c4c26';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(-2, -3, 8.5, Math.PI * 0.85, Math.PI * 1.95);
  ctx.stroke();

  // Long copper spout + brass sprinkler rose
  ctx.fillStyle = '#d9783e';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(4, 2);
  ctx.lineTo(13, -7);
  ctx.lineTo(14.5, -5);
  ctx.lineTo(6, 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f6c35a';
  ctx.beginPath();
  ctx.ellipse(14.2, -6.5, 3.2, 2.0, -0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Gleaming copper body
  const grad = ctx.createLinearGradient(-9, -6, 8, 8);
  grad.addColorStop(0, '#f3a466');
  grad.addColorStop(0.45, '#d46d34');
  grad.addColorStop(1, '#8c3b18');
  ctx.fillStyle = grad;
  roundRectPath(ctx, -9.5, -4, 15, 13, 3.5);
  ctx.fill();
  ctx.stroke();

  // Specular highlight & water rim
  ctx.fillStyle = 'rgba(255,244,218,0.65)';
  ctx.fillRect(-6.8, -1.5, 3.2, 8.2);
  ctx.fillStyle = '#6fe6f5';
  ctx.beginPath();
  ctx.ellipse(-2, -4, 5.5, 1.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawTrowelIcon(ctx, cx, cy, size = 24) {
  ctx.save();
  ctx.translate(cx, cy);
  const s = size / 24;
  ctx.scale(s, s);
  ctx.rotate(-0.65);

  // Cedar handle
  ctx.fillStyle = '#a85f32';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  roundRectPath(ctx, -11, -2.6, 10, 5.2, 2.2);
  ctx.fill();
  ctx.stroke();

  // Brass collar
  ctx.fillStyle = '#e8b954';
  ctx.fillRect(-1.5, -2.5, 3, 5);
  ctx.strokeRect(-1.5, -2.5, 3, 5);

  // Curved steel spade blade
  const grad = ctx.createLinearGradient(1, -6, 12, 6);
  grad.addColorStop(0, '#edf5f7');
  grad.addColorStop(0.5, '#b8cbd4');
  grad.addColorStop(1, '#6f8794');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(1.5, -3.5);
  ctx.quadraticCurveTo(9, -6.5, 13.5, 0);
  ctx.quadraticCurveTo(9, 6.5, 1.5, 3.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawCropIcon(ctx, cropId, cx, cy, size = 22) {
  const crop = getCropById(cropId);
  const c = crop.colors;
  ctx.save();
  ctx.translate(cx, cy);
  const s = size / 22;
  ctx.scale(s, s);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.lineJoin = 'round';

  if (cropId === 'sun_turnip') {
    // Leafy crown
    ctx.fillStyle = c.leaf;
    for (const ang of [-0.45, 0, 0.45]) {
      ctx.save();
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.ellipse(0, -8, 3.2, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    const g = ctx.createRadialGradient(-2, 0, 1, 0, 2, 9);
    g.addColorStop(0, c.secondary);
    g.addColorStop(0.65, c.primary);
    g.addColorStop(1, c.accent);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 10.5);
    ctx.bezierCurveTo(8, 7, 9, -2, 0, -3.5);
    ctx.bezierCurveTo(-9, -2, -8, 7, 0, 10.5);
    ctx.fill();
    ctx.stroke();
  } else if (cropId === 'ruby_berry') {
    ctx.fillStyle = c.leaf;
    ctx.beginPath();
    ctx.ellipse(-5, -5, 5.5, 3.2, -0.4, 0, Math.PI * 2);
    ctx.ellipse(5, -5, 5.5, 3.2, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const berries = [[-4.5, 2], [4.5, 2], [0, 5.5], [0, -1.5]];
    for (const [bx, by] of berries) {
      ctx.fillStyle = c.primary;
      ctx.beginPath();
      ctx.arc(bx, by, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath();
      ctx.arc(bx - 1.3, by - 1.3, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (cropId === 'moon_lotus') {
    ctx.fillStyle = c.leaf;
    ctx.beginPath();
    ctx.ellipse(0, 6, 9.5, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    for (const ang of [-0.75, -0.35, 0, 0.35, 0.75]) {
      ctx.save();
      ctx.translate(0, 4);
      ctx.rotate(ang);
      ctx.fillStyle = ang === 0 ? c.secondary : c.primary;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(4.2, -7, 0, -12.5);
      ctx.quadraticCurveTo(-4.2, -7, 0, 0);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#ffe57f';
    ctx.beginPath();
    ctx.arc(0, 1, 2.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (cropId === 'amber_pumpkin') {
    ctx.fillStyle = c.leaf;
    ctx.beginPath();
    ctx.moveTo(-1.5, -5);
    ctx.quadraticCurveTo(0, -11, 3.5, -10.5);
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#3a6e2d';
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;

    const lobes = [[-5.2, 1.5, 4.8, 7.2], [5.2, 1.5, 4.8, 7.2], [0, 1.5, 5.5, 8.2]];
    for (const [lx, ly, rx, ry] of lobes) {
      ctx.fillStyle = lx === 0 ? c.secondary : c.primary;
      ctx.beginPath();
      ctx.ellipse(lx, ly, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (cropId === 'star_lavender') {
    ctx.strokeStyle = c.leaf;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.lineTo(0, -8);
    ctx.moveTo(-4, 9);
    ctx.lineTo(-5, -3);
    ctx.moveTo(4, 9);
    ctx.lineTo(5, -3);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    const buds = [[0, -9], [-2.5, -5], [2.5, -5], [0, -1], [-5.2, -3.5], [5.2, -3.5], [-4.5, 1], [4.5, 1]];
    for (const [bx, by] of buds) {
      ctx.fillStyle = by < -4 ? c.secondary : c.primary;
      ctx.beginPath();
      ctx.ellipse(bx, by, 2.7, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else {
    // Jade Melon
    const g = ctx.createRadialGradient(-3, -3, 1, 0, 0, 10);
    g.addColorStop(0, c.secondary);
    g.addColorStop(0.6, c.primary);
    g.addColorStop(1, c.accent);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 1, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 1.5;
    for (const ox of [-3.8, 0, 3.8]) {
      ctx.beginPath();
      ctx.moveTo(ox, -6.8);
      ctx.quadraticCurveTo(ox * 1.4, 1, ox, 8.8);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function renderGardenScene(ctx, world, width = 1280, height = 720) {
  const season = getCurrentSeason(world.calendar);
  const weather = getWeatherForDay(world.calendar);
  const isGolden = world.calendar.timeOfDay === 'GOLDEN';
  const isTwilight = world.calendar.timeOfDay === 'TWILIGHT';

  ctx.save();

  // 1. Rich painterly meadow backdrop gradient (NO flat uniform green!)
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  if (isTwilight) {
    bgGrad.addColorStop(0, '#1e2c42');
    bgGrad.addColorStop(0.55, '#243a40');
    bgGrad.addColorStop(1, '#1c2b2c');
  } else if (isGolden) {
    bgGrad.addColorStop(0, '#84b855');
    bgGrad.addColorStop(0.5, '#689e47');
    bgGrad.addColorStop(1, '#4d7c38');
  } else {
    bgGrad.addColorStop(0, season.grassLight);
    bgGrad.addColorStop(0.55, season.grassBase);
    bgGrad.addColorStop(1, season.grassShade);
  }
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Apply zoomed world camera transform (~1.35× zoom!)
  ctx.save();
  ctx.translate(width * 0.5, height * 0.5);
  ctx.scale(world.camera.zoom, world.camera.zoom);
  ctx.translate(-world.camera.x, -world.camera.y);

  drawTerraceGroundAndMeadow(ctx, world, season, isTwilight, isGolden);
  drawKoiCanalAndBridge(ctx, world, isTwilight, isGolden);
  drawCobblestoneWalkways(ctx, isTwilight);
  drawGlasshouseConservatory(ctx, world, isTwilight, isGolden);
  drawBeeSkepAndWell(ctx, world, isTwilight);

  // Draw all 12 raised cedar beds + crops + plant preview + watering splash rings
  for (const bed of world.beds) {
    drawRaisedCedarBed(ctx, world, bed, isTwilight, isGolden);
  }

  // Draw golden bee pollination synergy arcs connecting Star-Lavender / Moon-Lotus to neighbors
  drawBeeSynergyLinks(ctx, world);

  // Draw stone lantern posts (sorted softly behind/around beds)
  for (const post of LANTERN_POSTS) {
    drawStoneLantern(ctx, post.x, post.y, world.time, isTwilight, isGolden);
  }

  // Draw zoomed-in gardener with gleaming copper watering can in hand + pouring stream!
  drawGardenerWithCopperCan(ctx, world, isTwilight);

  // Draw active water droplets, splash rings, and harvest bursts in world space
  drawWorldVfx(ctx, world);

  // Draw fluttering butterflies, golden honeybees, and twilight fireflies
  drawPollinators(ctx, world, isTwilight);

  // Foreground / framing multi-tiered hand-inked sakura/maple trees (NO lollipop trees!)
  drawMultiTieredTrees(ctx, world, season, isTwilight, isGolden);

  // Floating botanical callout ribbons (WATERED!, HARVEST +3!, BEE SYNERGY ×2!)
  drawWorldBanners(ctx, world);

  ctx.restore(); // end camera space

  // 2. Screen-space atmospheric *Komorebi* diagonal sunbeams, drifting petals, & weather wash
  drawKomorebiAtmosphere(ctx, world, season, weather, isTwilight, isGolden, width, height);

  ctx.restore();
}

function drawTerraceGroundAndMeadow(ctx, world, season, isTwilight, isGolden) {
  // Painterly sunlit meadow patches (watercolor tonal depth)
  const patches = [
    [140, 210, 175, 110, 0.14],
    [450, 280, 250, 155, 0.12],
    [320, 445, 220, 120, 0.14],
    [620, 390, 195, 130, 0.11],
    [220, 135, 160, 95, 0.13],
  ];
  for (const [px, py, rx, ry, a] of patches) {
    ctx.fillStyle = isTwilight
      ? `rgba(56, 98, 92, ${a})`
      : isGolden
      ? `rgba(255, 224, 120, ${a * 1.15})`
      : `rgba(218, 247, 152, ${a})`;
    ctx.beginPath();
    ctx.ellipse(px, py, rx, ry, -0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  // Terraced stone retaining walls giving elevation depth to the botanical terrace
  ctx.fillStyle = isTwilight ? '#3a4a54' : '#a99e8b';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  roundRectPath(ctx, 132, 186, 594, 306, 22);
  ctx.fill();
  ctx.stroke();

  // Warm sandstone terrace floor inset
  const floorGrad = ctx.createLinearGradient(140, 192, 720, 486);
  if (isTwilight) {
    floorGrad.addColorStop(0, '#364d47');
    floorGrad.addColorStop(1, '#283b3a');
  } else if (isGolden) {
    floorGrad.addColorStop(0, '#8db85a');
    floorGrad.addColorStop(1, '#689242');
  } else {
    floorGrad.addColorStop(0, '#7eb964');
    floorGrad.addColorStop(1, '#5e964d');
  }
  ctx.fillStyle = floorGrad;
  roundRectPath(ctx, 140, 193, 578, 290, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,248,225,0.28)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Scattered hand-inked wildflowers & grass tufts around terrace borders
  const flowerColors = isTwilight ? ['#98f5eb', '#ffd98a', '#f7b2cc'] : ['#fff8d6', '#ff9eb8', '#9ee8ff', '#ffe066'];
  for (let i = 0; i < 48; i++) {
    const fx = 72 + ((i * 197) % 860);
    const fy = 82 + ((i * 131) % 480);
    if (fx > 155 && fx < 712 && fy > 200 && fy < 475) continue;
    if (fx > 720 && fy > 150) continue;
    // Grass blade tuft
    ctx.strokeStyle = isTwilight ? '#2b544c' : '#3a6e34';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx - 3, fy - 6);
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + 2, fy - 7);
    ctx.stroke();
    if (i % 2 === 0) {
      ctx.fillStyle = flowerColors[i % flowerColors.length];
      ctx.beginPath();
      ctx.arc(fx + 1, fy - 6, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawCobblestoneWalkways(ctx, isTwilight) {
  // Central vertical garden path + horizontal cross-walkway between bed terraces
  const drawStone = (x, y, rx, ry, rot, tint) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = tint;
    ctx.strokeStyle = isTwilight ? '#222d34' : '#6c6252';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,250,235,0.22)';
    ctx.beginPath();
    ctx.ellipse(-rx * 0.22, -ry * 0.25, rx * 0.45, ry * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const palette = isTwilight ? ['#5c6870', '#4f5a63', '#69747d'] : ['#e4d8be', '#d6c6a8', '#cbb998'];
  // Central north-south walkway from glasshouse down through terrace
  for (let i = 0; i < 16; i++) {
    const sy = 178 + i * 20;
    const ox = ((i % 3) - 1) * 8;
    drawStone(435 + ox, sy, 14 + (i % 3) * 2, 8.5, (i % 2 ? 0.1 : -0.1), palette[i % 3]);
    if (i % 2 === 0) {
      drawStone(435 - ox * 0.8 + 16, sy + 7, 10, 6.5, 0.15, palette[(i + 1) % 3]);
    }
  }
  const bridgePath = [
    [462, 196], [488, 195], [514, 194], [540, 193],
    [566, 191], [592, 189], [616, 186],
  ];
  bridgePath.forEach(([sx, sy], i) => {
    drawStone(sx, sy, 11, 7, -0.05, palette[i % 3]);
  });
  // Walkway between row 0/1 and row 1/2
  for (let col = 0; col < 15; col++) {
    const sx = 165 + col * 38;
    drawStone(sx, 288, 12, 6.5, 0.04, palette[col % 3]);
    drawStone(sx + 10, 380, 12, 6.5, -0.05, palette[(col + 1) % 3]);
  }
}

function drawKoiCanalAndBridge(ctx, world, isTwilight, isGolden) {
  const traceCanal = () => {
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const p = sampleCanal(i / 40);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
  };

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Mossy riverstone embankment outer rim
  traceCanal();
  ctx.strokeStyle = isTwilight ? '#3a4a50' : '#8b836f';
  ctx.lineWidth = 104;
  ctx.stroke();

  // Warm stone inner lip
  traceCanal();
  ctx.strokeStyle = isTwilight ? '#4c5f66' : '#c9be9f';
  ctx.lineWidth = 92;
  ctx.stroke();

  // Deep turquoise canal water
  traceCanal();
  ctx.strokeStyle = isTwilight ? '#174d61' : isGolden ? '#1d8a94' : '#1b99a6';
  ctx.lineWidth = 80;
  ctx.stroke();

  // Sunlit bright cyan water center stream
  traceCanal();
  ctx.strokeStyle = isTwilight ? '#236c82' : isGolden ? '#3bb5b8' : '#3ec7cf';
  ctx.lineWidth = 54;
  ctx.stroke();

  // Animated water caustic shimmer ribbons
  ctx.strokeStyle = isTwilight ? 'rgba(145, 232, 255, 0.24)' : 'rgba(225, 255, 255, 0.48)';
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 16; i++) {
    const baseT = ((i / 16) + world.time * 0.03) % 1;
    const p1 = sampleCanal(baseT);
    const p2 = sampleCanal(Math.min(0.999, baseT + 0.045));
    const wave = Math.sin(world.time * 3 + i * 1.7) * 9;
    ctx.beginPath();
    ctx.moveTo(p1.x + wave, p1.y);
    ctx.quadraticCurveTo((p1.x + p2.x) * 0.5 + wave * 1.3, (p1.y + p2.y) * 0.5, p2.x + wave, p2.y);
    ctx.stroke();
  }

  // Mossy riverstones & emerald moss tufts hugging the canal embankments
  for (let i = 1; i < 18; i++) {
    const pt = sampleCanal(i / 18);
    const pNext = sampleCanal(Math.min(0.999, i / 18 + 0.02));
    const ang = Math.atan2(pNext.y - pt.y, pNext.x - pt.x);
    const nx = -Math.sin(ang);
    const ny = Math.cos(ang);
    const side = i % 2 === 0 ? 1 : -1;
    const rx = pt.x + nx * side * 44;
    const ry = pt.y + ny * side * 44;
    ctx.fillStyle = isTwilight ? '#4c5b63' : i % 3 === 0 ? '#a89f8b' : '#c9be9e';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(rx, ry, 7 + (i % 3) * 2, 4.5 + (i % 2) * 1.5, ang, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (i % 3 !== 0) {
      ctx.fillStyle = isTwilight ? '#2e614e' : '#58a656';
      ctx.beginPath();
      ctx.ellipse(rx - side * 2, ry - 2, 4.5, 2.5, ang, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Blossom Festival Night: warm golden lantern reflections shimmering on the dark koi river
  if (isTwilight) {
    const reflTs = [0.09, 0.17, 0.26, 0.42, 0.62];
    reflTs.forEach((rt, idx) => {
      const rp = sampleCanal(rt);
      const shimmer = Math.sin(world.time * 3.2 + idx * 1.8) * 5;
      const rg = ctx.createRadialGradient(rp.x + shimmer, rp.y, 2, rp.x, rp.y, 38);
      rg.addColorStop(0, 'rgba(255, 228, 138, 0.78)');
      rg.addColorStop(0.5, 'rgba(255, 168, 76, 0.34)');
      rg.addColorStop(1, 'rgba(255, 140, 60, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.ellipse(rp.x + shimmer * 0.4, rp.y, 34, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 240, 178, 0.78)';
      ctx.lineWidth = 1.8;
      for (let s = -1; s <= 1; s++) {
        ctx.beginPath();
        ctx.moveTo(rp.x - 16 + shimmer * 0.5, rp.y + s * 6);
        ctx.lineTo(rp.x + 16 + shimmer * 0.5, rp.y + s * 6);
        ctx.stroke();
      }
    });
  }

  // Vibrant hand-inked Koi fish with calico markings, fins & trailing concentric water ripples!
  for (const fish of world.pollinators.koi) {
    const p = sampleCanal(fish.t);
    const pNext = sampleCanal((fish.t + 0.02) % 1);
    const angle = Math.atan2(pNext.y - p.y, pNext.x - p.x);
    const nx = -Math.sin(angle);
    const ny = Math.cos(angle);
    const fx = p.x + nx * fish.offset;
    const fy = p.y + ny * fish.offset;

    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(angle);
    ctx.scale(fish.size * 1.15, fish.size * 1.15);

    // Trailing water ripples gliding behind the swimming koi
    ctx.strokeStyle = isTwilight ? 'rgba(182, 240, 255, 0.38)' : 'rgba(235, 255, 255, 0.62)';
    ctx.lineWidth = 1.1;
    for (let r = 1; r <= 3; r++) {
      ctx.beginPath();
      ctx.arc(-8 - r * 5.5, 0, 4.5 + r * 3.2, -0.75, 0.75);
      ctx.stroke();
    }

    // Subtle underwater shadow
    ctx.fillStyle = 'rgba(8, 36, 48, 0.34)';
    ctx.beginPath();
    ctx.ellipse(-2, 4.2, 12, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Flowing pectoral fins
    ctx.fillStyle = 'rgba(255, 248, 232, 0.78)';
    ctx.beginPath();
    ctx.ellipse(2, -5.2, 4.2, 2.2, -0.5, 0, Math.PI * 2);
    ctx.ellipse(2, 5.2, 4.2, 2.2, 0.5, 0, Math.PI * 2);
    ctx.fill();

    // Swishing split tail fin
    const wag = Math.sin(fish.phase) * 3.8;
    ctx.fillStyle = fish.primary;
    ctx.strokeStyle = 'rgba(38, 29, 24, 0.55)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-8.5, 0);
    ctx.lineTo(-17.5, -4.6 + wag);
    ctx.lineTo(-14.5, wag * 0.45);
    ctx.lineTo(-17.5, 4.6 + wag);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Koi body + vibrant orange/white calico spots + ink contour
    ctx.fillStyle = fish.primary;
    ctx.beginPath();
    ctx.ellipse(0, 0, 10.8, 4.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = fish.spot;
    ctx.beginPath();
    ctx.ellipse(2.6, -0.7, 4.6, 2.6, 0.18, 0, Math.PI * 2);
    ctx.ellipse(-4.2, 0.8, 2.8, 1.9, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Floating lily-pad clusters with layered pink & ivory lotus blossoms
  const padTs = [0.15, 0.34, 0.58, 0.78];
  padTs.forEach((pt, idx) => {
    const p = sampleCanal(pt);
    const ox = idx % 2 === 0 ? -18 : 16;
    ctx.save();
    ctx.translate(p.x + ox, p.y);
    ctx.fillStyle = isTwilight ? '#2a6b55' : '#429e65';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, 10.5, 0.25, Math.PI * 1.9);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Companion smaller lily pad
    ctx.fillStyle = isTwilight ? '#245c49' : '#58b874';
    ctx.beginPath();
    ctx.arc(10, 6, 6, 0.5, Math.PI * 2.1);
    ctx.lineTo(10, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (idx % 2 === 1) {
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        ctx.fillStyle = k % 2 === 0 ? '#ffd4e5' : '#fff4f8';
        ctx.beginPath();
        ctx.ellipse(1 + Math.cos(a) * 3.5, -2 + Math.sin(a) * 2.5, 3.2, 1.9, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffe57f';
      ctx.beginPath();
      ctx.arc(1, -2, 2.0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });

  // Charming Turning Wooden Water-Wheel nestled along the turquoise koi stream!
  drawTurningWaterWheel(ctx, 818, 286, world.time, isTwilight);

  // Full bank-to-bank wooden footbridge oriented perpendicular to the koi stream
  const bT = 0.29;
  const bC = sampleCanal(bT);
  const bPrev = sampleCanal(bT - 0.015);
  const bNext = sampleCanal(bT + 0.015);
  const bridgeAngle = Math.atan2(bNext.y - bPrev.y, bNext.x - bPrev.x) - Math.PI * 0.5;
  const halfSpan = 60;

  ctx.save();
  ctx.translate(bC.x, bC.y);
  ctx.rotate(bridgeAngle);

  ctx.fillStyle = 'rgba(10, 32, 42, 0.34)';
  roundRectPath(ctx, -halfSpan + 8, -14, (halfSpan - 8) * 2, 36, 8);
  ctx.fill();

  ctx.fillStyle = isTwilight ? '#545e66' : '#afa38c';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  roundRectPath(ctx, -halfSpan - 5, -21, 15, 42, 5);
  ctx.fill();
  ctx.stroke();
  roundRectPath(ctx, halfSpan - 10, -21, 15, 42, 5);
  ctx.fill();
  ctx.stroke();

  const deckGrad = ctx.createLinearGradient(-halfSpan, 0, halfSpan, 0);
  deckGrad.addColorStop(0, isTwilight ? '#69442e' : '#b87646');
  deckGrad.addColorStop(0.5, isTwilight ? '#85583c' : '#dfa066');
  deckGrad.addColorStop(1, isTwilight ? '#613f2a' : '#ad6c3e');
  ctx.fillStyle = deckGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  roundRectPath(ctx, -halfSpan, -17, halfSpan * 2, 34, 6);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(42, 26, 16, 0.48)';
  ctx.lineWidth = 1.25;
  for (let sx = -halfSpan + 11; sx <= halfSpan - 11; sx += 11) {
    ctx.beginPath();
    ctx.moveTo(sx, -16);
    ctx.lineTo(sx, 16);
    ctx.stroke();
  }

  ctx.fillStyle = isTwilight ? '#573320' : '#8f4c26';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  roundRectPath(ctx, -halfSpan - 2, -21, halfSpan * 2 + 4, 6, 3);
  ctx.fill();
  ctx.stroke();
  roundRectPath(ctx, -halfSpan - 2, 15, halfSpan * 2 + 4, 6, 3);
  ctx.fill();
  ctx.stroke();

  for (const px of [-halfSpan, -halfSpan * 0.35, halfSpan * 0.35, halfSpan]) {
    for (const py of [-18, 18]) {
      ctx.fillStyle = '#f0be4a';
      ctx.beginPath();
      ctx.arc(px, py, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
  ctx.restore();
}

function drawTurningWaterWheel(ctx, x, y, time, isTwilight) {
  ctx.save();
  ctx.translate(x, y);

  // Churning white water-foam ripples & splash spray where paddles dip into the turquoise stream
  const splashPulse = Math.sin(time * 5.2) * 2.4;
  ctx.fillStyle = isTwilight ? 'rgba(205, 244, 255, 0.52)' : 'rgba(240, 254, 255, 0.78)';
  ctx.beginPath();
  ctx.ellipse(-18, 16, 18 + splashPulse * 0.6, 6.5, -0.25, 0, Math.PI * 2);
  ctx.ellipse(-10, 22, 12, 4.5, -0.15, 0, Math.PI * 2);
  ctx.fill();

  // Sparkling splash spray beads
  for (let i = 0; i < 6; i++) {
    const a = -0.3 + i * 0.45 + (time * 2.5) % 0.6;
    const sx = -16 + Math.cos(a) * (10 + (i % 3) * 5);
    const sy = 14 - Math.abs(Math.sin(a * 2 + time * 4)) * 12;
    ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#96f2ff';
    ctx.beginPath();
    ctx.arc(sx, sy, 1.8 + (i % 2) * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stone mill pier anchored on the right mossy bank
  ctx.fillStyle = isTwilight ? '#525e66' : '#b5aa94';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  roundRectPath(ctx, 4, -8, 22, 26, 4);
  ctx.fill();
  ctx.stroke();

  // Rotating wooden water-wheel (perspective-tilted ellipse along stream edge)
  ctx.save();
  ctx.translate(-2, 0);
  const rot = time * 1.15;

  // Outer cedar wheel rim
  ctx.strokeStyle = isTwilight ? '#69412b' : '#9c5b32';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(0, 0, 14, 24, -0.12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // 8 turning wooden paddles & spokes
  for (let i = 0; i < 8; i++) {
    const a = rot + (i / 8) * Math.PI * 2;
    const px = Math.cos(a) * 14;
    const py = Math.sin(a) * 24;
    ctx.strokeStyle = isTwilight ? '#5c3622' : '#854925';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(px, py);
    ctx.stroke();

    // Angled wooden paddle bucket
    ctx.fillStyle = isTwilight ? '#7a4b30' : '#c27944';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(px * 1.08, py * 1.08, 4.8, 2.6, a, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Brass axle hub & A-frame cedar strut
  ctx.fillStyle = '#e8b648';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}

function drawGlasshouseConservatory(ctx, world, isTwilight, isGolden) {
  const { x, y } = GLASSHOUSE_POS;
  ctx.save();
  ctx.translate(x, y);

  // Soft cast shadow
  ctx.fillStyle = 'rgba(20, 32, 24, 0.25)';
  ctx.beginPath();
  ctx.ellipse(6, 48, 96, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Stone foundation base
  ctx.fillStyle = isTwilight ? '#545f66' : '#c4b89f';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  roundRectPath(ctx, -84, 24, 168, 22, 5);
  ctx.fill();
  ctx.stroke();

  // Glowing glass panes (warm golden interior glow!)
  const glassGrad = ctx.createLinearGradient(0, -48, 0, 26);
  if (isTwilight) {
    glassGrad.addColorStop(0, '#ffd87a');
    glassGrad.addColorStop(0.55, '#f5a94c');
    glassGrad.addColorStop(1, '#c96f2d');
  } else if (isGolden) {
    glassGrad.addColorStop(0, '#fff7cc');
    glassGrad.addColorStop(0.6, '#ffe08c');
    glassGrad.addColorStop(1, '#bfe6c8');
  } else {
    glassGrad.addColorStop(0, '#e8fbff');
    glassGrad.addColorStop(0.55, '#c4f2e8');
    glassGrad.addColorStop(1, '#ffeec2');
  }
  ctx.fillStyle = glassGrad;
  ctx.beginPath();
  ctx.moveTo(-78, 24);
  ctx.lineTo(-78, -16);
  ctx.lineTo(0, -54);
  ctx.lineTo(78, -16);
  ctx.lineTo(78, 24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Interior silhouettes of lush conservatory palms, terracotta planters & tiny indoor blooms!
  ctx.fillStyle = isTwilight ? 'rgba(65, 96, 58, 0.68)' : 'rgba(52, 138, 76, 0.52)';
  for (const fx of [-56, -24, 28, 56]) {
    ctx.beginPath();
    ctx.arc(fx, 13, 12, Math.PI, 0);
    ctx.fill();
  }
  // Terracotta pots + tiny pink & golden potted indoor blooms visible through the glass!
  const indoorPots = [
    [-58, 16, '#ff85a8'],
    [-26, 16, '#ffd85c'],
    [28, 16, '#ff9eb8'],
    [56, 16, '#96f0e8'],
  ];
  for (const [px, py, bCol] of indoorPots) {
    ctx.fillStyle = '#b85d38';
    ctx.fillRect(px - 4.5, py, 9, 6);
    ctx.fillStyle = bCol;
    ctx.beginPath();
    ctx.arc(px - 3, py - 3, 2.5, 0, Math.PI * 2);
    ctx.arc(px + 2.5, py - 4, 2.4, 0, Math.PI * 2);
    ctx.arc(px, py - 6.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Hanging ivy baskets inside upper gable
  ctx.fillStyle = isTwilight ? '#3a6e4c' : '#4fa862';
  for (const hx of [-28, 28]) {
    ctx.beginPath();
    ctx.arc(hx, -20, 6, 0, Math.PI);
    ctx.fill();
  }

  // Delicate wooden lattice mullions, vertical ribs & skylight transom bars
  ctx.strokeStyle = '#734427';
  ctx.lineWidth = 2.6;
  for (const mx of [-54, -27, 0, 27, 54]) {
    ctx.beginPath();
    ctx.moveTo(mx, 24);
    const roofY = -54 + (Math.abs(mx) / 78) * 38;
    ctx.lineTo(mx, roofY);
    ctx.stroke();
  }
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-78, -16);
  ctx.lineTo(78, -16);
  ctx.moveTo(-78, 4);
  ctx.lineTo(78, 4);
  ctx.stroke();
  // Arched lattice fanlight tracery in the gable peak
  ctx.strokeStyle = 'rgba(115, 68, 39, 0.72)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, -16, 22, Math.PI, 0);
  ctx.stroke();

  // Arched wooden conservatory double door + doorstep flowerpots
  ctx.fillStyle = isTwilight ? '#ffdf8c' : '#965934';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-16, 44);
  ctx.lineTo(-16, 8);
  ctx.arc(0, 8, 16, Math.PI, 0);
  ctx.lineTo(16, 44);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Door center seam & brass handles
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(0, 44);
  ctx.stroke();
  ctx.fillStyle = '#f6c343';
  ctx.beginPath();
  ctx.arc(-3.2, 24, 1.8, 0, Math.PI * 2);
  ctx.arc(3.2, 24, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // Flanking doorstep terracotta planters
  for (const dx of [-26, 26]) {
    ctx.fillStyle = '#bd603a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    roundRectPath(ctx, dx - 5, 36, 10, 9, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#52a357';
    ctx.beginPath();
    ctx.arc(dx, 34, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = dx < 0 ? '#ff9eb8' : '#ffe066';
    ctx.beginPath();
    ctx.arc(dx - 2, 33, 2, 0, Math.PI * 2);
    ctx.arc(dx + 2, 32, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Warm golden rim-light along conservatory roof eaves in Golden Hour!
  if (isGolden) {
    ctx.strokeStyle = 'rgba(255, 232, 138, 0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-86, -15);
    ctx.lineTo(0, -61);
    ctx.lineTo(86, -15);
    ctx.stroke();
  }

  // Gabled cedar roof eaves & copper spire finial
  ctx.strokeStyle = '#8c4c27';
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-88, -12);
  ctx.lineTo(0, -58);
  ctx.lineTo(88, -12);
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Copper skylight crest finial
  ctx.fillStyle = '#e89b48';
  ctx.beginPath();
  ctx.arc(0, -61, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Specular sunlit streak across skylight glass
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-48, -22);
  ctx.lineTo(-22, -40);
  ctx.moveTo(16, -34);
  ctx.lineTo(44, -20);
  ctx.stroke();

  // Glowing festival paper lantern garland draped across glasshouse eaves on Twilight nights!
  if (isTwilight) {
    ctx.strokeStyle = '#3b2416';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-80, -10);
    ctx.quadraticCurveTo(0, 4, 80, -10);
    ctx.stroke();
    for (const lx of [-62, -32, 0, 32, 62]) {
      const ly = -8 + (1 - (lx / 80) * (lx / 80)) * 10;
      const lg = ctx.createRadialGradient(lx, ly + 5, 1, lx, ly + 5, 18);
      lg.addColorStop(0, 'rgba(255, 224, 128, 0.8)');
      lg.addColorStop(1, 'rgba(255, 140, 60, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(lx, ly + 5, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f25844';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(lx, ly + 5, 4.5, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffe994';
      ctx.beginPath();
      ctx.ellipse(lx, ly + 5, 2.1, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawBeeSkepAndWell(ctx, world, isTwilight) {
  // Woven golden straw Bee Skep Hive on wooden stand
  ctx.save();
  ctx.translate(BEE_SKEP_POS.x, BEE_SKEP_POS.y);
  ctx.fillStyle = 'rgba(20, 30, 20, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 18, 22, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#7d4c2c';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.fillRect(-14, 6, 28, 10);
  ctx.strokeRect(-14, 6, 28, 10);

  for (let i = 0; i < 4; i++) {
    const rw = 16 - i * 2.8;
    const ry = 4 - i * 6;
    ctx.fillStyle = i % 2 === 0 ? '#e6b856' : '#d49d3b';
    roundRectPath(ctx, -rw, ry - 4, rw * 2, 8, 4);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = '#2e1d12';
  ctx.beginPath();
  ctx.arc(0, 2, 3.6, Math.PI, 0);
  ctx.fill();
  ctx.restore();

  // Stone Garden Water Well / Refill Basin beside the canal
  ctx.save();
  ctx.translate(WATER_WELL_POS.x, WATER_WELL_POS.y);
  ctx.fillStyle = 'rgba(15, 28, 25, 0.28)';
  ctx.beginPath();
  ctx.ellipse(2, 16, 24, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = isTwilight ? '#5b6870' : '#bfb49c';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  roundRectPath(ctx, -20, -4, 40, 22, 8);
  ctx.fill();
  ctx.stroke();

  // Glistening turquoise basin water
  ctx.fillStyle = '#38c8d4';
  ctx.beginPath();
  ctx.ellipse(0, -4, 17, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Bamboo spout pouring into basin
  ctx.strokeStyle = '#6c9c4a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(16, -20);
  ctx.lineTo(4, -10);
  ctx.stroke();
  ctx.strokeStyle = '#9cf5ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(4, -10);
  ctx.lineTo(2, -4);
  ctx.stroke();
  ctx.restore();
}

function drawRaisedCedarBed(ctx, world, bed, isTwilight, isGolden) {
  const halfW = bed.w * 0.5;
  const halfH = bed.h * 0.5;
  const x = bed.x - halfW;
  const y = bed.y - halfH;
  const isHovered = world.ui.hoveredBedId === bed.id;
  const isPlantPreview = world.ui.plantPreviewBedId === bed.id && !bed.cropId;
  const isWet = bed.moisture >= 0.65;

  ctx.save();

  // Cast drop shadow beneath raised cedar frame
  ctx.fillStyle = 'rgba(18, 26, 18, 0.28)';
  roundRectPath(ctx, x + 3, y + 8, bed.w, bed.h, 8);
  ctx.fill();

  // Outer beveled raised cedar timber frame
  const woodGrad = ctx.createLinearGradient(x, y, x, y + bed.h);
  woodGrad.addColorStop(0, isTwilight ? '#7a4b32' : '#c98249');
  woodGrad.addColorStop(0.65, isTwilight ? '#5c3623' : '#9c5b2f');
  woodGrad.addColorStop(1, isTwilight ? '#422518' : '#733e1f');
  ctx.fillStyle = woodGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.0;
  roundRectPath(ctx, x, y, bed.w, bed.h, 7);
  ctx.fill();
  ctx.stroke();

  // Cedar plank bevel highlight on top rim
  ctx.strokeStyle = 'rgba(255, 224, 178, 0.42)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x + 6, y + 2.5);
  ctx.lineTo(x + bed.w - 6, y + 2.5);
  ctx.stroke();

  // Corner brass rivets
  ctx.fillStyle = '#e8b954';
  for (const [rx, ry] of [[x + 5, y + 5], [x + bed.w - 5, y + 5], [x + 5, y + bed.h - 5], [x + bed.w - 5, y + bed.h - 5]]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 1.9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Recessed soil bed — richly textured tilled soil furrows!
  // Unmistakable natural contrast: DARK GLISTENING WET LOAM vs WARM SUNLIT DRY EARTH (zero busy UI clutter!)
  const sx = x + 7;
  const sy = y + 7;
  const sw = bed.w - 14;
  const sh = bed.h - 14;

  const soilGrad = ctx.createLinearGradient(sx, sy, sx, sy + sh);
  if (isWet) {
    soilGrad.addColorStop(0, '#3a2315');
    soilGrad.addColorStop(0.5, '#2b180e');
    soilGrad.addColorStop(1, '#1f1109');
  } else {
    soilGrad.addColorStop(0, '#c29866');
    soilGrad.addColorStop(0.55, '#a67c4e');
    soilGrad.addColorStop(1, '#8a623c');
  }
  ctx.fillStyle = soilGrad;
  roundRectPath(ctx, sx, sy, sw, sh, 4);
  ctx.fill();
  ctx.strokeStyle = isWet ? '#170d07' : '#6b4d30';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Sculpted tilled soil ridges (3 rounded earthen rows with top sunlit crest & bottom shadow groove)
  for (let row = 0; row < 3; row++) {
    const ry = sy + 9 + row * 16;
    ctx.fillStyle = isWet ? 'rgba(72, 46, 28, 0.55)' : 'rgba(222, 186, 134, 0.45)';
    roundRectPath(ctx, sx + 5, ry - 4.5, sw - 10, 8.5, 4);
    ctx.fill();

    // Furrow shadow trough beneath ridge
    ctx.strokeStyle = isWet ? 'rgba(16, 8, 4, 0.65)' : 'rgba(92, 62, 34, 0.48)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(sx + 6, ry + 4.5);
    ctx.quadraticCurveTo(bed.x, ry + 5.8, sx + sw - 6, ry + 4.5);
    ctx.stroke();

    // Wet specular water sheen along wet furrow crests
    if (isWet) {
      ctx.strokeStyle = 'rgba(155, 240, 255, 0.30)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(sx + 10, ry - 2);
      ctx.lineTo(sx + 32, ry - 2);
      ctx.moveTo(sx + sw - 30, ry - 1.5);
      ctx.lineTo(sx + sw - 10, ry - 1.5);
      ctx.stroke();
    }
  }

  if (isWet) {
    ctx.fillStyle = 'rgba(185, 248, 255, 0.62)';
    for (const [dx, dy, dr] of [[sx + 15, sy + 10, 1.6], [sx + sw - 16, sy + 12, 1.5], [sx + sw - 22, sy + sh - 10, 1.8], [sx + 24, sy + sh - 12, 1.4]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, dr, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.strokeStyle = 'rgba(84, 54, 30, 0.56)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(sx + 18, sy + 14);
    ctx.lineTo(sx + 24, sy + 20);
    ctx.lineTo(sx + 20, sy + 27);
    ctx.moveTo(sx + sw - 23, sy + 16);
    ctx.lineTo(sx + sw - 16, sy + 23);
    ctx.stroke();
  }

  // Green snap-grid planting preview (used on hover/Shot 3!)
  if (isPlantPreview || (isHovered && !bed.cropId && world.inventory.selectedSlot !== 'watering_can' && world.inventory.selectedSlot !== 'trowel')) {
    const pulse = 0.65 + Math.sin(world.time * 5) * 0.25;
    ctx.fillStyle = `rgba(110, 240, 155, ${0.22 * pulse})`;
    roundRectPath(ctx, sx, sy, sw, sh, 4);
    ctx.fill();
    ctx.strokeStyle = '#7dff9e';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([6, 4]);
    roundRectPath(ctx, x - 3, y - 3, bed.w + 6, bed.h + 6, 9);
    ctx.stroke();
    ctx.setLineDash([]);

    // Ghost planting silhouette in bed center
    if (world.inventory.selectedSlot && world.inventory.selectedSlot !== 'watering_can' && world.inventory.selectedSlot !== 'trowel') {
      ctx.globalAlpha = 0.68;
      drawCropIcon(ctx, world.inventory.selectedSlot, bed.x, bed.y - 2, 26);
      ctx.globalAlpha = 1;
    }
  } else if (isHovered) {
    ctx.strokeStyle = 'rgba(255, 232, 148, 0.85)';
    ctx.lineWidth = 2.2;
    roundRectPath(ctx, x - 2, y - 2, bed.w + 4, bed.h + 4, 8);
    ctx.stroke();
  }

  // Draw the crop across its 4 unmistakably distinct illustrated stages!
  if (bed.cropId) {
    drawBedCropStages(ctx, world, bed, isTwilight, isGolden);
  }

  ctx.restore();
}

function drawBedCropStages(ctx, world, bed, isTwilight, isGolden) {
  const crop = getCropById(bed.cropId);
  const c = crop.colors;
  const sway = Math.sin(world.time * 2.2 + bed.id * 1.1) * 2.2;

  // 3 botanical clusters per raised bed so every stage looks lush and abundant
  const spots = [
    { x: bed.x - 24, y: bed.y + 4, s: 0.92 },
    { x: bed.x + 24, y: bed.y + 4, s: 0.92 },
    { x: bed.x, y: bed.y - 7, s: 1.08 },
  ];

  // Ripe aura glow behind Stage 3 harvestable beds
  if (bed.stage >= 3) {
    const aura = ctx.createRadialGradient(bed.x, bed.y - 4, 4, bed.x, bed.y - 4, 44);
    aura.addColorStop(0, isTwilight ? 'rgba(162, 255, 240, 0.34)' : 'rgba(255, 235, 130, 0.38)');
    aura.addColorStop(1, 'rgba(255, 235, 130, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(bed.x, bed.y - 4, 44, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const pt of spots) {
    ctx.save();
    ctx.translate(pt.x, pt.y);
    ctx.scale(pt.s, pt.s);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.45;
    ctx.lineJoin = 'round';

    if (bed.stage === 0) {
      // STAGE 0: SEEDLING — soil mound + crisp twin emerald cotyledon leaves
      ctx.fillStyle = '#4a2d1b';
      ctx.beginPath();
      ctx.ellipse(0, 4, 8, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#3d7d38';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 3);
      ctx.quadraticCurveTo(sway * 0.3, -3, sway * 0.4, -7);
      ctx.stroke();

      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.fillStyle = '#92e068';
      ctx.beginPath();
      ctx.ellipse(-4.5 + sway * 0.3, -7, 4.8, 2.6, -0.45, 0, Math.PI * 2);
      ctx.ellipse(4.5 + sway * 0.3, -7, 4.8, 2.6, 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (bed.stage === 1) {
      // STAGE 1: LEAFY SPROUT — lush multi-leaf rosette & arching tendrils
      const leaves = [
        [-9, -4, 7.5, 3.8, -0.55, c.leaf],
        [9, -4, 7.5, 3.8, 0.55, c.leaf],
        [-5, -11, 6.5, 3.6, -0.9, c.leafLight],
        [5, -11, 6.5, 3.6, 0.9, c.leafLight],
        [0, -13, 5.2, 8.2, 0, c.leafLight],
      ];
      for (const [lx, ly, rx, ry, rot, col] of leaves) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.ellipse(lx + sway * 0.5, ly, rx, ry, rot, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (bed.stage === 2) {
      // STAGE 2: FLOWERING BUD — dense foliage + vibrant colored blossom buds & nectar glints
      ctx.fillStyle = c.leaf;
      ctx.beginPath();
      ctx.ellipse(-9, -4, 9.5, 5.2, -0.35, 0, Math.PI * 2);
      ctx.ellipse(9, -4, 9.5, 5.2, 0.35, 0, Math.PI * 2);
      ctx.ellipse(0, -11, 8.5, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = c.leafLight;
      ctx.beginPath();
      ctx.ellipse(0, -8, 6, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Vibrant blossoms
      const flowers = [[-7, -14], [7, -13], [0, -19]];
      for (const [fx, fy] of flowers) {
        ctx.fillStyle = c.blossom;
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2 + world.time * 0.4;
          ctx.beginPath();
          ctx.arc(fx + sway * 0.7 + Math.cos(a) * 3.1, fy + Math.sin(a) * 3.1, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = c.primary;
        ctx.beginPath();
        ctx.arc(fx + sway * 0.7, fy, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else {
      // STAGE 3: RADIANT RIPE HARVEST — oversized jewel-like heirloom produce with dew & golden shimmer!
      // Rich layered foliage collar underneath
      ctx.fillStyle = c.leaf;
      ctx.beginPath();
      ctx.ellipse(-12, -2, 10.2, 5.8, -0.32, 0, Math.PI * 2);
      ctx.ellipse(12, -2, 10.2, 5.8, 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c.leafLight;
      ctx.beginPath();
      ctx.ellipse(-7, -5, 6.2, 3.4, -0.5, 0, Math.PI * 2);
      ctx.ellipse(7, -5, 6.2, 3.4, 0.5, 0, Math.PI * 2);
      ctx.fill();

      // Oversized ripe heirloom crop illustration
      drawCropIcon(ctx, bed.cropId, sway * 0.5, -12, 29);

      // Tiny sparkling dew drop on leaf + golden heirloom shimmer star on center cluster
      if (bed.moisture >= 0.65) {
        ctx.fillStyle = 'rgba(215, 252, 255, 0.88)';
        ctx.beginPath();
        ctx.arc(-11, -4, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      if (pt.s > 1.0) {
        const twinkle = 0.62 + Math.sin(world.time * 5 + bed.id) * 0.38;
        ctx.fillStyle = `rgba(255, 248, 178, ${twinkle})`;
        drawSparkleStar(ctx, 11, -24, 5.8);
        drawSparkleStar(ctx, -12, -19, 3.4);
      }
    }
    ctx.restore();
  }

  // Crisp subtle corner pill on ripe or bee-boosted beds (non-cluttering)
  if (bed.stage >= 3) {
    ctx.save();
    ctx.fillStyle = 'rgba(26, 20, 16, 0.82)';
    ctx.strokeStyle = '#f6c343';
    ctx.lineWidth = 1.2;
    roundRectPath(ctx, bed.x - 19, bed.y + 15, 38, 13, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffe57f';
    ctx.font = 'bold 8.5px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(bed.beeBoosted ? '★★★' : 'RIPE', bed.x, bed.y + 21.8);
    ctx.restore();
  }
}

function drawBeeSynergyLinks(ctx, world) {
  const links = world.pollinators.synergyLinks;
  if (!links || links.length === 0) return;
  ctx.save();
  for (const link of links) {
    const grad = ctx.createLinearGradient(link.x1, link.y1, link.x2, link.y2);
    grad.addColorStop(0, 'rgba(214, 176, 255, 0.52)');
    grad.addColorStop(0.5, 'rgba(255, 230, 128, 0.62)');
    grad.addColorStop(1, 'rgba(255, 212, 92, 0.25)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2.0;
    ctx.setLineDash([4, 5]);
    ctx.lineDashOffset = -world.time * 24;
    ctx.beginPath();
    ctx.moveTo(link.x1, link.y1);
    ctx.quadraticCurveTo((link.x1 + link.x2) * 0.5, Math.min(link.y1, link.y2) - 18, link.x2, link.y2);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();
}

function drawStoneLantern(ctx, x, y, time, isTwilight, isGolden) {
  ctx.save();
  ctx.translate(x, y);

  // Warm radial lantern light halo (dramatic at Twilight & Golden Hour!)
  if (isTwilight || isGolden) {
    const pulse = 0.9 + Math.sin(time * 3.5 + x) * 0.1;
    const r = (isTwilight ? 86 : 44) * pulse;
    const glow = ctx.createRadialGradient(0, -24, 3, 0, -24, r);
    glow.addColorStop(0, isTwilight ? 'rgba(255, 224, 128, 0.72)' : 'rgba(255, 220, 130, 0.32)');
    glow.addColorStop(0.45, isTwilight ? 'rgba(255, 168, 72, 0.28)' : 'rgba(255, 180, 90, 0.10)');
    glow.addColorStop(1, 'rgba(255, 150, 50, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -24, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stone pedestal & pillar (Toro Japanese garden lantern)
  ctx.fillStyle = isTwilight ? '#5c6670' : '#b8b09e';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, 2, 10, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillRect(-4, -18, 8, 20);
  ctx.strokeRect(-4, -18, 8, 20);

  // Lantern firebox
  ctx.fillStyle = isTwilight || isGolden ? '#ffe38a' : '#e6dcc5';
  roundRectPath(ctx, -7, -30, 14, 12, 2);
  ctx.fill();
  ctx.stroke();

  // Curved pagoda stone cap
  ctx.fillStyle = isTwilight ? '#4a545e' : '#968f7f';
  ctx.beginPath();
  ctx.moveTo(-12, -29);
  ctx.quadraticCurveTo(0, -39, 12, -29);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawGardenerWithCopperCan(ctx, world, isTwilight) {
  const g = world.gardener;
  const isWatering = world.watering.pourTimer > 0;
  const bob = Math.sin(g.walkPhase) * (Math.hypot(g.vx, g.vy) > 5 ? 2.5 : 0) + Math.sin(world.time * 2.5) * 0.9;

  ctx.save();
  ctx.translate(g.x, g.y);

  // Ground contact shadow
  ctx.fillStyle = 'rgba(18, 26, 18, 0.30)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 18, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.scale(g.facing, 1);
  ctx.translate(0, bob);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Boots
  const stride = Math.sin(g.walkPhase) * (Math.hypot(g.vx, g.vy) > 5 ? 4 : 0);
  ctx.fillStyle = '#5c3721';
  roundRectPath(ctx, -9 + stride, 5, 8, 9, 3);
  ctx.fill();
  ctx.stroke();
  roundRectPath(ctx, 1 - stride, 5, 8, 9, 3);
  ctx.fill();
  ctx.stroke();

  // Sage botanical tunic + warm terracotta gardening apron
  ctx.fillStyle = '#4c8260';
  roundRectPath(ctx, -12, -16, 24, 24, 7);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#c86842';
  roundRectPath(ctx, -9, -11, 18, 19, 4);
  ctx.fill();
  ctx.stroke();

  // Apron pocket with tiny sprig
  ctx.fillStyle = '#a85130';
  roundRectPath(ctx, -5, -2, 10, 6.5, 2);
  ctx.fill();
  ctx.stroke();

  // Warm storybook face & scarf
  ctx.fillStyle = '#f5d2b3';
  ctx.beginPath();
  ctx.arc(0, -24, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Expressive eyes & rosy cheek
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(4.2, -24, 1.6, 0, Math.PI * 2);
  ctx.arc(-1.2, -24, 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(235, 118, 118, 0.52)';
  ctx.beginPath();
  ctx.arc(6.2, -21.5, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Woven Straw Sunhat with botanical ribbon
  ctx.fillStyle = '#f2cf7e';
  ctx.beginPath();
  ctx.ellipse(0, -31, 19, 6.2, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -32, 11, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Ribbon band
  ctx.strokeStyle = '#d94c62';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-10.5, -32);
  ctx.quadraticCurveTo(0, -29.5, 10.5, -32);
  ctx.stroke();

  // Front arm holding the gleaming COPPER WATERING CAN IN HAND!
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.fillStyle = '#f5d2b3';
  ctx.beginPath();
  ctx.arc(12, -7, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Gleaming ~25% bolder Copper Watering Can in hand (tilts forward cleanly while pouring!)
  ctx.save();
  ctx.translate(21, -7);
  ctx.rotate(isWatering ? 0.56 : 0.14);
  const canGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, 20);
  canGlow.addColorStop(0, 'rgba(255, 224, 155, 0.42)');
  canGlow.addColorStop(1, 'rgba(255, 190, 110, 0)');
  ctx.fillStyle = canGlow;
  ctx.beginPath();
  ctx.arc(0, 0, 20, 0, Math.PI * 2);
  ctx.fill();
  drawCopperCanIcon(ctx, 0, 0, 36);
  ctx.restore();

  ctx.restore(); // end facing flip

  // Active shimmering turquoise pour stream arc + water-mist puff from copper spout to bed!
  if (isWatering) {
    const w = world.watering;
    const sx = w.spoutWorldX - g.x;
    const sy = w.spoutWorldY - g.y;
    const tx = w.targetWorldX - g.x;
    const ty = w.targetWorldY - g.y;
    const mx = (sx + tx) * 0.5;
    const my = Math.min(sy, ty) - 18;

    // Soft glowing turquoise mist cloud where water splashes into the tilled soil
    const mist = ctx.createRadialGradient(tx, ty, 2, tx, ty, 30);
    mist.addColorStop(0, 'rgba(215, 254, 255, 0.72)');
    mist.addColorStop(0.55, 'rgba(110, 238, 255, 0.32)');
    mist.addColorStop(1, 'rgba(110, 238, 255, 0)');
    ctx.fillStyle = mist;
    ctx.beginPath();
    ctx.ellipse(tx, ty, 30, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Triple sparkling spray filaments from copper rose sprinkler head
    ctx.lineCap = 'round';
    for (const spread of [-5, 0, 5]) {
      ctx.strokeStyle = spread === 0 ? 'rgba(128, 246, 255, 0.80)' : 'rgba(165, 250, 255, 0.52)';
      ctx.lineWidth = spread === 0 ? 5.2 : 2.6;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(mx + spread * 0.5, my - Math.abs(spread) * 0.4, tx + spread * 2.2, ty + spread * 0.6);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(240, 255, 255, 0.96)';
    ctx.lineWidth = 2.0;
    ctx.setLineDash([7, 5]);
    ctx.lineDashOffset = -world.time * 95;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(mx, my, tx, ty);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();
}

function drawWorldVfx(ctx, world) {
  const { droplets, splashes, bursts } = world.vfx;

  for (const s of splashes) {
    const alpha = Math.max(0, s.life / s.maxLife);
    ctx.strokeStyle = s.color;
    ctx.globalAlpha = alpha * 0.85;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, s.r, s.r * 0.48, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  for (const d of droplets) {
    const alpha = Math.max(0, d.life / d.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = d.hue;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  for (const b of bursts) {
    const alpha = Math.max(0, b.life / b.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);
    ctx.fillStyle = b.color;
    if (b.shape === 'star') {
      drawSparkleStar(ctx, 0, 0, b.size * 1.4);
    } else {
      ctx.beginPath();
      ctx.ellipse(0, 0, b.size * 1.2, b.size * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawPollinators(ctx, world, isTwilight) {
  const { bees, butterflies, fireflies } = world.pollinators;

  // Glowing golden honeybees
  for (const bee of bees) {
    ctx.save();
    ctx.translate(bee.x, bee.y);
    const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, 14);
    glow.addColorStop(0, 'rgba(255, 232, 128, 0.7)');
    glow.addColorStop(1, 'rgba(255, 210, 80, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();

    // Fluttering translucent wings
    const flap = Math.sin(bee.wingPhase) * 3.5;
    ctx.fillStyle = 'rgba(235, 250, 255, 0.85)';
    ctx.beginPath();
    ctx.ellipse(-1.5, -4 - flap * 0.3, 4.2, 2.3, -0.4, 0, Math.PI * 2);
    ctx.ellipse(1.5, -4 + flap * 0.3, 4.2, 2.3, 0.4, 0, Math.PI * 2);
    ctx.fill();

    // Striped body
    ctx.fillStyle = '#ffd54f';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 4.8, 3.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-1.2, -3);
    ctx.lineTo(-1.2, 3);
    ctx.moveTo(1.5, -3);
    ctx.lineTo(1.5, 3);
    ctx.stroke();
    ctx.restore();
  }

  // Fluttering pastel swallowtail butterflies (double-pair wings + delicate cream spots!)
  for (const bf of butterflies) {
    ctx.save();
    ctx.translate(bf.x, bf.y);
    const wing = Math.abs(Math.sin(bf.wingPhase)) * 0.82 + 0.25;
    ctx.fillStyle = bf.tint;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.05;
    // Upper forewings
    ctx.beginPath();
    ctx.ellipse(-5.2 * wing, -2.6, 6.2 * wing, 4.0, -0.35, 0, Math.PI * 2);
    ctx.ellipse(5.2 * wing, -2.6, 6.2 * wing, 4.0, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Lower hindwings
    ctx.beginPath();
    ctx.ellipse(-3.6 * wing, 2.2, 4.0 * wing, 3.0, 0.25, 0, Math.PI * 2);
    ctx.ellipse(3.6 * wing, 2.2, 4.0 * wing, 3.0, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Delicate cream wing dots & dark body
    ctx.fillStyle = 'rgba(255, 254, 244, 0.88)';
    ctx.beginPath();
    ctx.arc(-5.4 * wing, -2.8, 1.4 * wing, 0, Math.PI * 2);
    ctx.arc(5.4 * wing, -2.8, 1.4 * wing, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(0, 0, 1.2, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Luminous twilight fireflies during Festival Night
  if (isTwilight) {
    for (const f of fireflies) {
      const pulse = 0.45 + Math.sin(world.time * 4.5 + f.phase) * 0.55;
      const r = 10 + pulse * 8;
      const g = ctx.createRadialGradient(f.x, f.y, 1, f.x, f.y, r);
      g.addColorStop(0, `rgba(255, 245, 165, ${0.95 * pulse})`);
      g.addColorStop(0.4, `rgba(182, 255, 128, ${0.42 * pulse})`);
      g.addColorStop(1, 'rgba(182, 255, 128, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(f.x, f.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawMultiTieredTrees(ctx, world, season, isTwilight, isGolden) {
  const trees = [
    { x: 98, y: 175, scale: 1.08 },
    { x: 96, y: 458, scale: 0.98 },
    { x: 545, y: 98, scale: 0.90 },
    { x: 874, y: 162, scale: 1.10 },
    { x: 882, y: 468, scale: 1.02 },
  ];
  const pal = season.foliagePalette;

  const drawFoliagePuff = (cx, cy, r, col, swayX) => {
    ctx.fillStyle = isTwilight ? blendDark(col) : col;
    ctx.beginPath();
    const lobes = 7;
    for (let i = 0; i < lobes; i++) {
      const a = (i / lobes) * Math.PI * 2;
      const lx = cx + swayX + Math.cos(a) * r * 0.62;
      const ly = cy + Math.sin(a) * r * 0.42;
      ctx.moveTo(lx + r * 0.52, ly);
      ctx.arc(lx, ly, r * 0.52, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.strokeStyle = 'rgba(38, 29, 24, 0.48)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx + swayX, cy, r * 0.88, Math.PI * 1.12, Math.PI * 1.92);
    ctx.stroke();
  };

  for (const t of trees) {
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.scale(t.scale, t.scale);
    const sway = Math.sin(world.time * 1.4 + t.x * 0.02) * 3;

    // Ground dappled canopy shadow (*komorebi* shade pool)
    ctx.fillStyle = 'rgba(16, 30, 22, 0.24)';
    ctx.beginPath();
    ctx.ellipse(8, 22, 64, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    // Organic gnarled trunk with flared roots & curved boughs
    ctx.fillStyle = isTwilight ? '#3a2a26' : '#5e3f32';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-18, 22);
    ctx.quadraticCurveTo(-11, 8, -9, -12);
    ctx.quadraticCurveTo(-7, -28, -28, -48);
    ctx.lineTo(-22, -54);
    ctx.quadraticCurveTo(-6, -38, -2, -36);
    ctx.lineTo(0, -56);
    ctx.lineTo(7, -54);
    ctx.lineTo(6, -35);
    ctx.quadraticCurveTo(18, -44, 28, -52);
    ctx.lineTo(32, -46);
    ctx.quadraticCurveTo(13, -28, 10, -8);
    ctx.quadraticCurveTo(12, 10, 19, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bark grain linework
    ctx.strokeStyle = 'rgba(28, 18, 14, 0.42)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-3, 16);
    ctx.quadraticCurveTo(-2, -6, 0, -24);
    ctx.moveTo(4, 14);
    ctx.quadraticCurveTo(5, -4, 3, -18);
    ctx.stroke();

    // Multi-tiered scalloped botanical canopy puffs (shadow → mid → sunlit crown)
    drawFoliagePuff(-34, -50, 28, pal[2], sway * 0.45);
    drawFoliagePuff(34, -48, 27, pal[2], sway * 0.45);
    drawFoliagePuff(0, -60, 34, pal[1], sway * 0.55);
    drawFoliagePuff(-24, -68, 26, pal[0], sway * 0.65);
    drawFoliagePuff(25, -66, 25, pal[0], sway * 0.65);
    drawFoliagePuff(-2, -82, 26, pal[3], sway * 0.75);

    // Painterly blossom/leaf highlight flecks inside the canopy
    const fleckCol = isTwilight ? 'rgba(255, 226, 238, 0.35)' : isGolden ? 'rgba(255, 248, 185, 0.65)' : 'rgba(255, 255, 245, 0.55)';
    ctx.fillStyle = fleckCol;
    const flecks = [[-36, -58], [-18, -76], [-4, -88], [16, -74], [32, -58], [6, -64], [-22, -48]];
    for (const [fx, fy] of flecks) {
      ctx.beginPath();
      ctx.ellipse(fx + sway * 0.6, fy, 4.2, 2.4, -0.35, 0, Math.PI * 2);
      ctx.fill();
    }

    // Hanging glowing paper lantern under sakura boughs during Twilight Festival!
    if (isTwilight) {
      for (const lx of [-28, 28]) {
        const ly = -28;
        const lg = ctx.createRadialGradient(lx, ly, 1, lx, ly, 26);
        lg.addColorStop(0, 'rgba(255, 224, 128, 0.85)');
        lg.addColorStop(1, 'rgba(255, 140, 60, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(lx, ly, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#261d18';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(lx, -42);
        ctx.lineTo(lx, ly - 5);
        ctx.stroke();
        ctx.fillStyle = '#f25844';
        ctx.beginPath();
        ctx.ellipse(lx, ly, 4.5, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffe994';
        ctx.beginPath();
        ctx.ellipse(lx, ly, 2.1, 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

function blendDark(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * 0.62);
  const g = Math.round(((n >> 8) & 255) * 0.64);
  const b = Math.round((n & 255) * 0.78);
  return `rgb(${r},${g},${b})`;
}

function drawWorldBanners(ctx, world) {
  for (const bn of world.vfx.banners) {
    const alpha = Math.min(1, bn.life * 1.6);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '800 11.5px system-ui, -apple-system, sans-serif';
    const w1 = ctx.measureText(bn.text).width;
    ctx.font = '700 9.5px system-ui, -apple-system, sans-serif';
    const w2 = bn.subtext ? ctx.measureText(bn.subtext).width : 0;
    const boxW = Math.max(w1, w2) + 22;
    const boxH = bn.subtext ? 34 : 22;
    const bx = bn.x - boxW * 0.5;
    const by = bn.y - boxH * 0.5;

    ctx.fillStyle = 'rgba(20, 26, 22, 0.88)';
    ctx.strokeStyle = bn.accent;
    ctx.lineWidth = 1.6;
    roundRectPath(ctx, bx, by, boxW, boxH, 8);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fffdf5';
    ctx.font = '800 11px system-ui, -apple-system, sans-serif';
    ctx.fillText(bn.text, bn.x, bn.subtext ? by + 12 : by + boxH * 0.5);
    if (bn.subtext) {
      ctx.fillStyle = bn.accent;
      ctx.font = '700 9px system-ui, -apple-system, sans-serif';
      ctx.fillText(bn.subtext, bn.x, by + 24.5);
    }
    ctx.restore();
  }
}

function drawKomorebiAtmosphere(ctx, world, season, weather, isTwilight, isGolden, width, height) {
  ctx.save();

  // Dramatic 4-season *komorebi* diagonal sunbeams & atmospheric wash
  if (!isTwilight) {
    ctx.globalCompositeOperation = 'screen';
    const isAutumn = season.id === 'AUTUMN';
    const rayCount = isGolden ? 7 : 5;
    for (let i = 0; i < rayCount; i++) {
      const rx = 140 + i * 198 + Math.sin(world.time * 0.4 + i) * 14;
      const grad = ctx.createLinearGradient(rx, 0, rx - 210, height * 0.88);
      if (isGolden) {
        grad.addColorStop(0, 'rgba(255, 214, 96, 0.30)');
        grad.addColorStop(0.55, 'rgba(255, 188, 72, 0.12)');
        grad.addColorStop(1, 'rgba(255, 180, 64, 0)');
      } else if (isAutumn) {
        grad.addColorStop(0, 'rgba(255, 206, 134, 0.22)');
        grad.addColorStop(0.55, 'rgba(246, 168, 92, 0.08)');
        grad.addColorStop(1, 'rgba(246, 168, 92, 0)');
      } else {
        grad.addColorStop(0, 'rgba(255, 252, 212, 0.22)');
        grad.addColorStop(0.6, 'rgba(255, 246, 198, 0.08)');
        grad.addColorStop(1, 'rgba(255, 245, 196, 0)');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(rx - 44, 0);
      ctx.lineTo(rx + 74, 0);
      ctx.lineTo(rx - 135, height * 0.88);
      ctx.lineTo(rx - 265, height * 0.88);
      ctx.closePath();
      ctx.fill();
    }
    if (isGolden) {
      // Warm honey-gold late-afternoon rim glow from upper-left sun
      const sunHalo = ctx.createRadialGradient(260, 40, 20, 260, 40, 560);
      sunHalo.addColorStop(0, 'rgba(255, 224, 122, 0.22)');
      sunHalo.addColorStop(1, 'rgba(255, 186, 72, 0)');
      ctx.fillStyle = sunHalo;
      ctx.fillRect(0, 0, width, height);
    }
    ctx.globalCompositeOperation = 'source-over';
  } else {
    // Rich twilight indigo-plum festival atmosphere vignette
    const vig = ctx.createRadialGradient(width * 0.32, height * 0.45, 120, width * 0.5, height * 0.5, width * 0.72);
    vig.addColorStop(0, 'rgba(255, 202, 118, 0.08)');
    vig.addColorStop(1, 'rgba(10, 16, 32, 0.46)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);
  }

  // Drifting seasonal petals / autumn maple leaves / golden pollen motes
  for (const p of world.vfx.ambient) {
    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    if (p.kind === 'sakura') {
      ctx.fillStyle = '#ffd1e3';
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'maple') {
      ctx.fillStyle = p.phase % 2 > 1 ? '#f26b30' : '#ffb03b';
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.lineTo(p.size * 0.75, 0);
      ctx.lineTo(0, p.size * 0.75);
      ctx.lineTo(-p.size * 0.75, 0);
      ctx.closePath();
      ctx.fill();
    } else if (p.kind === 'pollen') {
      ctx.fillStyle = '#fff199';
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#eef8ff';
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Gentle rain streaks when raining
  if (weather.id === 'RAIN') {
    ctx.strokeStyle = 'rgba(186, 240, 255, 0.48)';
    ctx.lineWidth = 1.4;
    for (const r of world.vfx.rainDrops) {
      ctx.beginPath();
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x - r.len * 0.25, r.y + r.len);
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawSparkleStar(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
}
