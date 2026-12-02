// KOMOREBI TERRACE — Minimal Peripheral Botanical HUD, Market Drawer & Season Chronicle
// Zero overlap, crisp typography, 100% synced seed/harvest inventory,
// top-left 14-day Season Calendar widget, right-docked Seed & Harvest Market,
// and right-docked Season Calendar & Harvest Chronicle Card.

import { CROP_CATALOG, getCropById, GROWTH_STAGES, isCropInSeason } from './cropCatalog.js';
import {
  getNonEmptyHarvestItems,
  getSeedPrice,
  getTotalHarvestValue,
  TOOL_SLOTS,
} from './inventoryMarket.js';
import { drawCopperCanIcon, drawCropIcon, drawTrowelIcon } from './renderer.js';
import {
  computeSeasonRank,
  DAYS_PER_SEASON,
  evaluateBotanicalRibbons,
  getCurrentSeason,
  getFestivalOrderStatus,
  getSeasonSchedule,
  getWeatherForDay,
} from './seasonCalendar.js';

function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawPanel(ctx, x, y, w, h, r = 12, alpha = 0.88) {
  ctx.fillStyle = `rgba(18, 25, 22, ${alpha})`;
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.strokeStyle = 'rgba(232, 194, 112, 0.58)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function drawWeatherGlyph(ctx, kind, cx, cy, size = 12) {
  ctx.save();
  ctx.translate(cx, cy);
  const s = size / 12;
  ctx.scale(s, s);
  if (kind === 'SUNNY' || kind === 'GOLDEN') {
    ctx.fillStyle = kind === 'GOLDEN' ? '#ffb732' : '#ffe066';
    ctx.beginPath();
    ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = kind === 'GOLDEN' ? '#ffd56b' : '#fff099';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 5.6, Math.sin(a) * 5.6);
      ctx.lineTo(Math.cos(a) * 7.8, Math.sin(a) * 7.8);
      ctx.stroke();
    }
  } else if (kind === 'RAIN') {
    ctx.fillStyle = '#a8d6e8';
    ctx.beginPath();
    ctx.arc(-2.5, -1.5, 3.2, 0, Math.PI * 2);
    ctx.arc(2.5, -1.5, 3.2, 0, Math.PI * 2);
    ctx.arc(0, -3.5, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6fe6ff';
    ctx.lineWidth = 1.4;
    for (const rx of [-3, 0, 3]) {
      ctx.beginPath();
      ctx.moveTo(rx, 2.5);
      ctx.lineTo(rx - 1.2, 6.2);
      ctx.stroke();
    }
  } else if (kind === 'DEW') {
    ctx.fillStyle = '#79e8f5';
    ctx.beginPath();
    ctx.moveTo(0, -6.5);
    ctx.quadraticCurveTo(5.2, 0, 0, 6);
    ctx.quadraticCurveTo(-5.2, 0, 0, -6.5);
    ctx.fill();
    ctx.fillStyle = '#e8fdff';
    ctx.beginPath();
    ctx.arc(-1.5, 0.5, 1.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'FESTIVAL') {
    // Glowing festival paper lantern!
    ctx.fillStyle = '#f25244';
    ctx.beginPath();
    ctx.ellipse(0, 0.5, 4.8, 5.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe57f';
    ctx.beginPath();
    ctx.ellipse(0, 0.5, 2.4, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2b1e16';
    ctx.fillRect(-3.2, -6.2, 6.4, 1.8);
    ctx.fillRect(-2.6, 5.5, 5.2, 1.6);
  } else {
    // Crisp breeze swirl
    ctx.strokeStyle = '#b4e8d4';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -2);
    ctx.quadraticCurveTo(0, -5, 5, -2);
    ctx.moveTo(-5, 2.5);
    ctx.quadraticCurveTo(1, 0, 6, 2.5);
    ctx.stroke();
  }
  ctx.restore();
}

export function renderGardenHud(ctx, world, width = 1280, height = 720) {
  const hitboxes = [];
  const season = getCurrentSeason(world.calendar);
  const weather = getWeatherForDay(world.calendar);
  const schedule = getSeasonSchedule(season.id);

  ctx.save();
  ctx.textBaseline = 'middle';

  // =========================================================================
  // 1. TOP-LEFT CRISPER SEASON CALENDAR + ACTIVE FESTIVAL ORDER STRIP
  // =========================================================================
  const calX = 14;
  const calY = 12;
  const calW = 296;
  const calH = 142;
  drawPanel(ctx, calX, calY, calW, calH, 12, 0.90);
  hitboxes.push({ id: 'toggle_calendar', x: calX, y: calY, w: calW, h: calH });

  // Season pill + Day counter
  ctx.fillStyle = season.accent;
  roundRect(ctx, calX + 10, calY + 9, 68, 20, 6);
  ctx.fill();
  ctx.fillStyle = '#181410';
  ctx.font = '800 10.5px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(season.label, calX + 44, calY + 19.5);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 13px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  const dayStr = String(world.calendar.day).padStart(2, '0');
  ctx.fillText(`DAY ${dayStr} / ${DAYS_PER_SEASON}`, calX + 86, calY + 19.5);

  // Weather icon + compact label on right
  drawWeatherGlyph(ctx, weather.id, calX + calW - 76, calY + 19, 11);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '800 10px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(weather.short === 'FEST' ? 'FESTIVAL' : weather.short === 'GOLD' ? 'GOLDEN' : weather.short, calX + calW - 12, calY + 19.5);

  // Brighter, razor-sharp 14-day mini calendar grid (2 rows × 7 days)
  const gridX = calX + 11;
  const gridY = calY + 36;
  const cellW = 36;
  const cellH = 32;
  const cellGap = 3.6;

  for (let d = 1; d <= DAYS_PER_SEASON; d++) {
    const col = (d - 1) % 7;
    const row = Math.floor((d - 1) / 7);
    const cx = gridX + col * (cellW + cellGap);
    const cy = gridY + row * (cellH + cellGap);
    const isToday = d === world.calendar.day;
    const isPast = d < world.calendar.day;
    const wKind = schedule[d - 1] ?? 'SUNNY';

    ctx.fillStyle = isToday
      ? 'rgba(246, 195, 67, 0.36)'
      : wKind === 'FESTIVAL'
      ? 'rgba(242, 92, 76, 0.24)'
      : isPast
      ? 'rgba(255, 248, 226, 0.10)'
      : 'rgba(255, 250, 232, 0.16)';
    roundRect(ctx, cx, cy, cellW, cellH, 5.5);
    ctx.fill();
    ctx.strokeStyle = isToday
      ? '#ffe066'
      : wKind === 'FESTIVAL'
      ? '#ff8a7a'
      : 'rgba(255, 248, 224, 0.28)';
    ctx.lineWidth = isToday ? 2.0 : 1.1;
    ctx.stroke();

    ctx.fillStyle = isToday ? '#fff5b8' : isPast ? 'rgba(235, 240, 230, 0.78)' : '#ffffff';
    ctx.font = '800 8.8px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(String(d).padStart(2, '0'), cx + 4, cy + 8.5);
    drawWeatherGlyph(ctx, wKind, cx + cellW - 11.5, cy + 20.5, 9.2);
  }

  // Sleek 1-line Active Festival Order bar inside bottom of Calendar card
  const order = getFestivalOrderStatus(world.calendar, world.inventory);
  const ordX = calX + 10;
  const ordY = calY + 109;
  const ordW = calW - 20;
  const ordH = 25;
  ctx.fillStyle = order.completed ? 'rgba(72, 196, 120, 0.22)' : 'rgba(246, 195, 67, 0.13)';
  roundRect(ctx, ordX, ordY, ordW, ordH, 6);
  ctx.fill();
  ctx.strokeStyle = order.completed ? 'rgba(126, 240, 168, 0.62)' : 'rgba(246, 195, 67, 0.45)';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  ctx.fillStyle = order.completed ? '#9ef7be' : '#ffe57f';
  ctx.font = '800 8.8px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(order.label, ordX + 7, ordY + 12.5);

  let ox = ordX + 102;
  for (const it of order.items) {
    const slotW = 84;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    roundRect(ctx, ox, ordY + 17.5, slotW - 6, 3.5, 1.8);
    ctx.fill();
    ctx.fillStyle = it.done ? '#7ef2a6' : '#f6c343';
    roundRect(ctx, ox, ordY + 17.5, Math.max(4, (slotW - 6) * it.ratio), 3.5, 1.8);
    ctx.fill();

    ctx.fillStyle = it.done ? '#b8ffd0' : '#fff7e6';
    ctx.font = '800 8.8px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${it.short} ${it.have}/${it.target}${it.done ? ' ✓' : ''}`, ox, ordY + 9.5);
    ox += slotW;
  }

  // =========================================================================
  // 2. TOP-RIGHT TREASURY, WATER CAN GAUGE & QUICK ACTION PILLS
  // =========================================================================
  const topW = 472;
  const topX = width - topW - 14;
  const topY = 12;
  const topH = 52;
  drawPanel(ctx, topX, topY, topW, topH, 12, 0.88);

  // Gold coin icon + treasury count
  ctx.fillStyle = '#f6c343';
  ctx.beginPath();
  ctx.arc(topX + 24, topY + 26, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8c5a14';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#5c3708';
  ctx.font = '900 10px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('G', topX + 24, topY + 26.5);

  ctx.fillStyle = '#ffe57f';
  ctx.font = '800 15.5px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${world.inventory.gold.toLocaleString('en-US')}G`, topX + 39, topY + 26.5);

  // Copper Watering Can moisture gauge
  const canX = topX + 124;
  drawCopperCanIcon(ctx, canX + 12, topY + 26, 20);
  const barX = canX + 28;
  const barW = 64;
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, barX, topY + 23, barW, 8, 4);
  ctx.fill();
  const fillPct = Math.max(0, Math.min(1, world.watering.waterLevel / world.watering.maxWater));
  ctx.fillStyle = '#5ee6f5';
  roundRect(ctx, barX, topY + 23, Math.max(6, barW * fillPct), 8, 4);
  ctx.fill();
  ctx.fillStyle = '#cdeff5';
  ctx.font = '700 9.5px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`CAN ${Math.round(fillPct * 100)}%`, barX, topY + 14);

  // Quick toggle buttons: [M] MARKET, [C] CALENDAR, [N] NEXT DAY
  const pills = [
    { id: 'toggle_market', label: 'M MARKET', active: world.ui.marketOpen, accent: '#f6c343', x: topX + 226, w: 76 },
    { id: 'toggle_calendar', label: 'C CAL', active: world.ui.calendarOpen, accent: '#f5a9c4', x: topX + 308, w: 66 },
    { id: 'next_day', label: 'N NEXT DAY', active: false, accent: '#8ee8a4', x: topX + 380, w: 82 },
  ];
  for (const pill of pills) {
    ctx.fillStyle = pill.active ? 'rgba(246, 195, 67, 0.25)' : 'rgba(255, 255, 255, 0.08)';
    roundRect(ctx, pill.x, topY + 11, pill.w, 30, 8);
    ctx.fill();
    ctx.strokeStyle = pill.active ? pill.accent : 'rgba(232, 194, 112, 0.45)';
    ctx.lineWidth = pill.active ? 1.8 : 1.1;
    ctx.stroke();
    ctx.fillStyle = pill.active ? '#fff9eb' : '#e8e4d5';
    ctx.font = '800 10.5px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(pill.label, pill.x + pill.w * 0.5, topY + 26.5);
    hitboxes.push({ id: pill.id, x: pill.x, y: topY + 11, w: pill.w, h: 30 });
  }

  // =========================================================================
  // 3. BOTTOM-CENTER SEED & HARVEST INVENTORY BAR
  // =========================================================================
  const dockW = 1148;
  const dockH = 82;
  const dockX = (width - dockW) * 0.5;
  const dockY = height - dockH - 32;
  drawPanel(ctx, dockX, dockY, dockW, dockH, 14, 0.90);

  // Equipped Tools [1] Copper Can, [2] Trowel
  let curX = dockX + 12;
  for (const tool of TOOL_SLOTS) {
    const selected = world.inventory.selectedSlot === tool.id;
    const sw = 64;
    const sh = 64;
    const sy = dockY + 9;
    ctx.fillStyle = selected ? 'rgba(232, 148, 72, 0.30)' : 'rgba(255, 255, 255, 0.07)';
    roundRect(ctx, curX, sy, sw, sh, 9);
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffb85c' : 'rgba(232, 194, 112, 0.30)';
    ctx.lineWidth = selected ? 2.2 : 1.1;
    ctx.stroke();

    ctx.fillStyle = selected ? '#ffe57f' : '#b8c4bc';
    ctx.font = '800 9.5px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(tool.slotKey, curX + 6, sy + 11);

    if (tool.id === 'watering_can') {
      drawCopperCanIcon(ctx, curX + sw * 0.5, sy + 30, 24);
    } else {
      drawTrowelIcon(ctx, curX + sw * 0.5, sy + 30, 23);
    }

    ctx.fillStyle = '#f5f0e1';
    ctx.font = '700 9.5px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(tool.shortName, curX + sw * 0.5, sy + 54);

    hitboxes.push({ id: `slot:${tool.id}`, x: curX, y: sy, w: sw, h: sh });
    curX += sw + 6;
  }

  // Thin vertical divider between Tools and Seeds
  ctx.strokeStyle = 'rgba(232, 194, 112, 0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(curX + 2, dockY + 12);
  ctx.lineTo(curX + 2, dockY + dockH - 12);
  ctx.stroke();
  curX += 10;

  // 6 Illustrated Seed Packet Slots [3..8]
  for (const crop of CROP_CATALOG) {
    const selected = world.inventory.selectedSlot === crop.id;
    const count = world.inventory.seeds[crop.id] ?? 0;
    const sw = 64;
    const sh = 64;
    const sy = dockY + 9;
    ctx.fillStyle = selected ? 'rgba(126, 235, 152, 0.25)' : 'rgba(255, 255, 255, 0.06)';
    roundRect(ctx, curX, sy, sw, sh, 9);
    ctx.fill();
    ctx.strokeStyle = selected ? '#86f2a2' : 'rgba(232, 194, 112, 0.28)';
    ctx.lineWidth = selected ? 2.2 : 1.1;
    ctx.stroke();

    ctx.fillStyle = '#c4ccc0';
    ctx.font = '800 9px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(crop.slotKey, curX + 5, sy + 10);

    // Seed count pill top-right
    ctx.fillStyle = count > 0 ? 'rgba(246, 195, 67, 0.22)' : 'rgba(255, 100, 100, 0.22)';
    roundRect(ctx, curX + sw - 26, sy + 4, 22, 13, 5);
    ctx.fill();
    ctx.fillStyle = count > 0 ? '#ffe57f' : '#ff9999';
    ctx.font = '800 9px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`×${count}`, curX + sw - 15, sy + 11);

    drawCropIcon(ctx, crop.id, curX + sw * 0.5, sy + 32, 22);

    ctx.fillStyle = '#f2ede0';
    ctx.font = '700 9.5px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(crop.shortName, curX + sw * 0.5, sy + 54);

    hitboxes.push({ id: `slot:${crop.id}`, x: curX, y: sy, w: sw, h: sh });
    curX += sw + 5;
  }

  // Bold Gold Divider between Seeds & Harvest Satchel
  ctx.strokeStyle = 'rgba(246, 195, 67, 0.62)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(curX + 5, dockY + 10);
  ctx.lineTo(curX + 5, dockY + dockH - 10);
  ctx.stroke();
  curX += 15;

  // Harvest Satchel Section (right half of bottom dock!)
  const harvestItems = getNonEmptyHarvestItems(world.inventory, season.id);
  const totalBasket = getTotalHarvestValue(world.inventory, season.id);
  const harvestW = dockX + dockW - curX - 12;

  ctx.fillStyle = '#e8d7a8';
  ctx.font = '800 9.5px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('HARVEST SATCHEL', curX, dockY + 15);

  ctx.fillStyle = '#ffe57f';
  ctx.font = '800 10.5px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`VALUE ${totalBasket.toLocaleString('en-US')}G`, curX + harvestW, dockY + 15);

  if (harvestItems.length === 0) {
    ctx.fillStyle = 'rgba(220, 226, 216, 0.6)';
    ctx.font = '600 11px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Harvest ripe crops to fill your satchel', curX + harvestW * 0.5, dockY + 48);
  } else {
    const shown = harvestItems.slice(0, 5);
    const cardGap = 6;
    const cardW = Math.min(108, Math.floor((harvestW - cardGap * (Math.max(shown.length, 4) - 1)) / Math.max(shown.length, 4)));
    let hx = curX;
    for (const item of shown) {
      const hy = dockY + 25;
      const hh = 48;
      ctx.fillStyle = 'rgba(255, 248, 220, 0.08)';
      roundRect(ctx, hx, hy, cardW, hh, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(246, 195, 67, 0.35)';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      drawCropIcon(ctx, item.crop.id, hx + 18, hy + 24, 21);

      ctx.fillStyle = '#fff9eb';
      ctx.font = '800 10.5px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`×${item.count}`, hx + 35, hy + 14);

      ctx.fillStyle = '#ffd54f';
      ctx.font = '700 8.5px system-ui, -apple-system, sans-serif';
      ctx.fillText('★'.repeat(item.stars), hx + 58, hy + 14);

      ctx.fillStyle = '#a5e8b6';
      ctx.font = '800 9.5px system-ui, -apple-system, sans-serif';
      ctx.fillText(`+${item.totalValue}G`, hx + 35, hy + 33);

      hitboxes.push({ id: `sell:${item.crop.id}`, x: hx, y: hy, w: cardW, h: hh });
      hx += cardW + cardGap;
    }
  }

  // =========================================================================
  // 4. RAZOR-THIN 1-LINE CONTROL BAR AT BOTTOM EDGE
  // =========================================================================
  ctx.fillStyle = 'rgba(14, 20, 18, 0.86)';
  ctx.fillRect(0, height - 24, width, 24);
  ctx.strokeStyle = 'rgba(232, 194, 112, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, height - 24);
  ctx.lineTo(width, height - 24);
  ctx.stroke();

  ctx.fillStyle = '#dfd9c6';
  ctx.font = '700 10.5px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    'WASD MOVE  ·  CLICK WATER / PLANT / HARVEST  ·  1-8 SEEDS & TOOLS  ·  M MARKET  ·  C CALENDAR  ·  N NEXT DAY',
    width * 0.5,
    height - 11.5,
  );

  // =========================================================================
  // 2B. COMPACT SELECTED BED INSPECTOR (Shots 1 & 2 ONLY, clear of river & beds!)
  // =========================================================================
  if (!world.ui.marketOpen && !world.ui.calendarOpen) {
    renderSelectedBedInspector(ctx, world, width);
  }

  // =========================================================================
  // 5. RIGHT-DOCKED SEED & HARVEST MARKET DRAWER (~36% WIDTH, SHOT 3)
  // =========================================================================
  if (world.ui.marketOpen) {
    renderMarketDrawer(ctx, world, season, hitboxes, width);
  }

  // =========================================================================
  // 6. RIGHT-DOCKED SEASON CALENDAR & HARVEST CHRONICLE CARD (~42% WIDTH, SHOT 4)
  // =========================================================================
  if (world.ui.calendarOpen) {
    renderSeasonChronicleCard(ctx, world, season, schedule, hitboxes, width);
  }

  ctx.restore();
  return hitboxes;
}

function renderMarketDrawer(ctx, world, season, hitboxes, width) {
  const mw = 460;
  const mh = 514;
  const mx = width - mw - 14;
  const my = 74;
  drawPanel(ctx, mx, my, mw, mh, 14, 0.92);

  // Header
  ctx.fillStyle = '#ffe57f';
  ctx.font = '800 15px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SEED & HARVEST MARKET', mx + 18, my + 24);

  ctx.fillStyle = season.accent;
  roundRect(ctx, mx + 228, my + 14, 72, 20, 6);
  ctx.fill();
  ctx.fillStyle = '#181410';
  ctx.font = '800 10px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(season.label, mx + 264, my + 24.5);

  ctx.fillStyle = '#fff9eb';
  ctx.font = '800 13px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${world.inventory.gold.toLocaleString('en-US')}G`, mx + mw - 46, my + 24);

  // Close pill
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  roundRect(ctx, mx + mw - 34, my + 12, 22, 22, 6);
  ctx.fill();
  ctx.fillStyle = '#e8e0cf';
  ctx.font = '800 12px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('×', mx + mw - 23, my + 23.5);
  hitboxes.push({ id: 'close_drawers', x: mx + mw - 34, y: my + 12, w: 22, h: 22 });

  // Divider
  ctx.strokeStyle = 'rgba(232, 194, 112, 0.32)';
  ctx.beginPath();
  ctx.moveTo(mx + 14, my + 44);
  ctx.lineTo(mx + mw - 14, my + 44);
  ctx.stroke();

  // Section 1: Seed Catalog (6 compact rows, 100% synced with bottom bar!)
  ctx.fillStyle = '#d8ccb0';
  ctx.font = '800 10px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('HEIRLOOM SEEDS  ·  CLICK BUY TO STOCK SATCHEL', mx + 18, my + 58);

  let ry = my + 70;
  for (const crop of CROP_CATALOG) {
    const inSeason = isCropInSeason(crop, season.id);
    const price = getSeedPrice(crop.id, season.id);
    const owned = world.inventory.seeds[crop.id] ?? 0;
    const canAfford = world.inventory.gold >= price;

    ctx.fillStyle = inSeason ? 'rgba(130, 210, 140, 0.09)' : 'rgba(255, 255, 255, 0.04)';
    roundRect(ctx, mx + 14, ry, mw - 28, 38, 8);
    ctx.fill();
    ctx.strokeStyle = inSeason ? 'rgba(148, 224, 162, 0.34)' : 'rgba(255, 255, 255, 0.10)';
    ctx.lineWidth = 1;
    ctx.stroke();

    drawCropIcon(ctx, crop.id, mx + 34, ry + 19, 21);

    ctx.fillStyle = '#fff9eb';
    ctx.font = '800 12px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(crop.name, mx + 54, ry + 13);

    ctx.fillStyle = inSeason ? '#98ebac' : '#c2beb2';
    ctx.font = '700 9.5px system-ui, -apple-system, sans-serif';
    ctx.fillText(`${crop.growthDays}d  ·  ${inSeason ? 'IN SEASON' : crop.seasons.join('/')}`, mx + 54, ry + 27);

    // Owned badge (exact match to bottom bar!)
    ctx.fillStyle = 'rgba(246, 195, 67, 0.18)';
    roundRect(ctx, mx + mw - 166, ry + 9, 54, 20, 6);
    ctx.fill();
    ctx.fillStyle = '#ffe57f';
    ctx.font = '800 10.5px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`OWN ×${owned}`, mx + mw - 139, ry + 19.5);

    // BUY button
    const bx = mx + mw - 104;
    const by = ry + 6;
    const bw = 82;
    const bh = 26;
    ctx.fillStyle = canAfford ? '#e6b23e' : 'rgba(120, 120, 120, 0.3)';
    roundRect(ctx, bx, by, bw, bh, 7);
    ctx.fill();
    ctx.fillStyle = canAfford ? '#1c140a' : '#888';
    ctx.font = '800 11px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`BUY ${price}G`, bx + bw * 0.5, by + 13.5);
    hitboxes.push({ id: `buy:${crop.id}`, x: bx, y: by, w: bw, h: bh });

    ry += 42;
  }

  // Section 2: Harvest Satchel Sell Panel (exact match to bottom bar!)
  const hyStart = ry + 6;
  ctx.fillStyle = '#d8ccb0';
  ctx.font = '800 10px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('HARVEST SATCHEL  ·  FRESH PRODUCE READY TO SELL', mx + 18, hyStart);

  const harvestItems = getNonEmptyHarvestItems(world.inventory, season.id);
  const totalValue = getTotalHarvestValue(world.inventory, season.id);

  let itemY = hyStart + 14;
  for (let i = 0; i < Math.min(6, harvestItems.length); i++) {
    const row = harvestItems[i];
    const col = i % 2;
    const r = Math.floor(i / 2);
    const cw = 210;
    const ch = 36;
    const cx = mx + 14 + col * (cw + 12);
    const cy = itemY + r * (ch + 6);

    ctx.fillStyle = 'rgba(255, 245, 215, 0.07)';
    roundRect(ctx, cx, cy, cw, ch, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(246, 195, 67, 0.30)';
    ctx.lineWidth = 1;
    ctx.stroke();

    drawCropIcon(ctx, row.crop.id, cx + 18, cy + 18, 19);
    ctx.fillStyle = '#fff9eb';
    ctx.font = '700 10.5px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${row.crop.shortName} ×${row.count}`, cx + 34, cy + 12);
    ctx.fillStyle = '#ffd54f';
    ctx.font = '700 9px system-ui, -apple-system, sans-serif';
    ctx.fillText('★'.repeat(row.stars), cx + 34, cy + 26);

    ctx.fillStyle = '#9ef2b8';
    ctx.font = '800 11px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`+${row.totalValue}G`, cx + cw - 10, cy + 18.5);
    hitboxes.push({ id: `sell:${row.crop.id}`, x: cx, y: cy, w: cw, h: ch });
  }

  // Full-width SELL ALL gold button
  const sellBtnY = my + mh - 46;
  const sellBtnW = mw - 28;
  ctx.fillStyle = totalValue > 0 ? '#f6c343' : 'rgba(130, 130, 120, 0.28)';
  roundRect(ctx, mx + 14, sellBtnY, sellBtnW, 34, 9);
  ctx.fill();
  ctx.fillStyle = totalValue > 0 ? '#1c1408' : '#8d8b82';
  ctx.font = '900 12.5px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    totalValue > 0 ? `SELL ALL HARVEST  ·  +${totalValue.toLocaleString('en-US')}G` : 'HARVEST SATCHEL EMPTY',
    mx + mw * 0.5,
    sellBtnY + 17.5,
  );
  if (totalValue > 0) {
    hitboxes.push({ id: 'sell_all', x: mx + 14, y: sellBtnY, w: sellBtnW, h: 34 });
  }
}

function renderSelectedBedInspector(ctx, world, width) {
  const bed = world.beds[world.ui.selectedBedId ?? 5] ?? world.beds[5];
  if (!bed) return;

  const iw = 232;
  const ih = 86;
  const ix = width - iw - 14;
  const iy = 70;
  drawPanel(ctx, ix, iy, iw, ih, 11, 0.88);

  const crop = bed.cropId ? getCropById(bed.cropId) : null;
  const stageInfo = GROWTH_STAGES[bed.stage] ?? GROWTH_STAGES[0];
  const moistPct = Math.round(bed.moisture * 100);
  const richPct = Math.round((bed.soilRichness ?? 0.25) * 100);
  const canPct = Math.round((world.watering.waterLevel / world.watering.maxWater) * 100);

  if (crop) {
    drawCropIcon(ctx, crop.id, ix + 20, iy + 19, 19);
  }

  ctx.fillStyle = '#fff9eb';
  ctx.font = '800 12px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(crop ? crop.name : `Cedar Bed #${bed.id + 1}`, ix + (crop ? 35 : 12), iy + 18);

  // Stage pill top-right
  ctx.fillStyle = bed.stage >= 3 ? 'rgba(246, 195, 67, 0.28)' : 'rgba(126, 235, 168, 0.22)';
  roundRect(ctx, ix + iw - 74, iy + 8, 64, 18, 6);
  ctx.fill();
  ctx.fillStyle = bed.stage >= 3 ? '#ffe57f' : '#9ef7be';
  ctx.font = '800 9px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(crop ? `STAGE ${bed.stage + 1}/4` : 'EMPTY', ix + iw - 42, iy + 17.5);

  // Stage description + Soil Richness
  ctx.fillStyle = '#d6dec8';
  ctx.font = '700 9.8px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(
    crop ? `${stageInfo.label}  ·  Soil +${richPct}%` : `Rich Cedar Loam  ·  Soil +${richPct}%`,
    ix + 12,
    iy + 38,
  );

  // Moisture gauge bar
  const mbX = ix + 12;
  const mbY = iy + 49;
  const mbW = 114;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  roundRect(ctx, mbX, mbY, mbW, 7, 3.5);
  ctx.fill();
  ctx.fillStyle = bed.moisture >= 0.65 ? '#5ee6f5' : '#e0a958';
  roundRect(ctx, mbX, mbY, Math.max(8, mbW * Math.min(1, bed.moisture)), 7, 3.5);
  ctx.fill();

  ctx.fillStyle = bed.moisture >= 0.65 ? '#8ef5ff' : '#ffd58a';
  ctx.font = '800 9.5px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`MOISTURE ${moistPct}%`, ix + iw - 12, iy + 52.5);

  // Watering Can / Bee status footer
  ctx.fillStyle = bed.beeBoosted ? '#dfc4ff' : '#9ef2b8';
  ctx.font = '700 9.5px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  const statusLine = world.watering.pourTimer > 0
    ? `Copper Can Pouring (${canPct}%) · +25%`
    : bed.beeBoosted
    ? `Bee Synergy ×2 · Can Ready (${canPct}%)`
    : `Watering Can Ready (${canPct}%)`;
  ctx.fillText(statusLine, ix + 12, iy + 72);
}

function renderSeasonChronicleCard(ctx, world, season, schedule, hitboxes, width) {
  const cw = 542;
  const ch = 514;
  const cx = width - cw - 14;
  const cy = 74;
  drawPanel(ctx, cx, cy, cw, ch, 16, 0.93);

  const rankInfo = computeSeasonRank(world.calendar, world.beds, world.inventory);
  const order = getFestivalOrderStatus(world.calendar, world.inventory);

  // Header + Sharp Crimson-Gold RANK S · 4,820 PTS badge
  ctx.fillStyle = '#ffe57f';
  ctx.font = '900 15.5px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  const dayStr = String(world.calendar.day).padStart(2, '0');
  ctx.fillText(`${season.label} CHRONICLE  ·  DAY ${dayStr} / ${DAYS_PER_SEASON}`, cx + 18, cy + 25);

  const badgeW = 158;
  const badgeX = cx + cw - badgeW - 44;
  const rankGrad = ctx.createLinearGradient(badgeX, cy + 11, badgeX + badgeW, cy + 37);
  rankGrad.addColorStop(0, '#9e1c30');
  rankGrad.addColorStop(1, '#c93a2b');
  ctx.fillStyle = rankGrad;
  roundRect(ctx, badgeX, cy + 12, badgeW, 25, 8);
  ctx.fill();
  ctx.strokeStyle = '#ffd54f';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#fff8dc';
  ctx.font = '900 11px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`RANK ${rankInfo.rank}  ·  ${rankInfo.score.toLocaleString('en-US')} PTS`, badgeX + badgeW * 0.5, cy + 25);

  // Close button
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  roundRect(ctx, cx + cw - 34, cy + 13, 22, 22, 6);
  ctx.fill();
  ctx.fillStyle = '#ece4d0';
  ctx.font = '800 12px system-ui, -apple-system, sans-serif';
  ctx.fillText('×', cx + cw - 23, cy + 24.5);
  hitboxes.push({ id: 'close_drawers', x: cx + cw - 34, y: cy + 13, w: 22, h: 22 });

  // 1. Full 14-Day Season Calendar Grid (2 rows × 7 days)
  const gx = cx + 16;
  const gy = cy + 45;
  const cellW = 68;
  const cellH = 49;
  const gap = 5.5;
  for (let d = 1; d <= DAYS_PER_SEASON; d++) {
    const col = (d - 1) % 7;
    const row = Math.floor((d - 1) / 7);
    const dx = gx + col * (cellW + gap);
    const dy = gy + row * (cellH + gap);
    const isToday = d === world.calendar.day;
    const isFest = d === DAYS_PER_SEASON;
    const wKind = schedule[d - 1] ?? 'SUNNY';

    ctx.fillStyle = isToday
      ? 'rgba(246, 195, 67, 0.30)'
      : isFest
      ? 'rgba(242, 82, 68, 0.20)'
      : 'rgba(255, 250, 232, 0.09)';
    roundRect(ctx, dx, dy, cellW, cellH, 8);
    ctx.fill();
    ctx.strokeStyle = isToday ? '#ffd54f' : isFest ? '#ff8a7a' : 'rgba(232, 194, 112, 0.30)';
    ctx.lineWidth = isToday ? 2.0 : 1;
    ctx.stroke();

    ctx.fillStyle = isToday ? '#ffe57f' : '#f2eee0';
    ctx.font = '800 9.5px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`D${String(d).padStart(2, '0')}`, dx + 6, dy + 11);

    drawWeatherGlyph(ctx, wKind, dx + cellW * 0.5, dy + 25.5, 10);

    ctx.fillStyle = isFest ? '#ffb8a8' : '#cbd4cc';
    ctx.font = '700 8.5px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    const dayTag = isFest ? 'FESTIVAL' : wKind === 'GOLDEN' ? 'GOLD' : wKind === 'BREEZE' ? 'WIND' : wKind;
    ctx.fillText(dayTag, dx + cellW * 0.5, dy + 40.5);
  }

  // 1B. FESTIVAL ORDER COMPLETE (×2 BONUS) CHECK PILL
  const pillY = cy + 154;
  const pillW = cw - 32;
  const pillH = 24;
  ctx.fillStyle = order.completed ? 'rgba(66, 194, 118, 0.22)' : 'rgba(246, 195, 67, 0.14)';
  roundRect(ctx, cx + 16, pillY, pillW, pillH, 7);
  ctx.fill();
  ctx.strokeStyle = order.completed ? '#7ef2a6' : '#f6c343';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  const summaryItems = order.items.map((it) => `${it.short} ${it.have}/${it.target}`).join(' · ');
  ctx.fillStyle = order.completed ? '#b0ffca' : '#ffe57f';
  ctx.font = '800 10.5px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(
    order.completed ? '✓  FESTIVAL ORDER: COMPLETE (×2 BONUS)' : `ACTIVE ORDER: ${order.label}`,
    cx + 28,
    pillY + 12.5,
  );
  ctx.fillStyle = '#fff9eb';
  ctx.font = '700 10px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(summaryItems, cx + cw - 28, pillY + 12.5);

  // 2. Season Harvest Value Sparkline (D1 → D14)
  const chartX = cx + 16;
  const chartY = cy + 186;
  const chartW = cw - 32;
  const chartH = 122;
  ctx.fillStyle = 'rgba(12, 18, 16, 0.72)';
  roundRect(ctx, chartX, chartY, chartW, chartH, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(232, 194, 112, 0.35)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  const values = world.calendar.dailyHarvestGold;
  const totalSeason = values.reduce((a, b) => a + b, 0);
  const maxVal = Math.max(200, ...values);

  ctx.fillStyle = '#e8d7a8';
  ctx.font = '800 10.5px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SEASON HARVEST VALUE SPARKLINE (D1 → D14)', chartX + 12, chartY + 15);

  ctx.fillStyle = '#ffe57f';
  ctx.font = '800 11px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`TOTAL ${totalSeason.toLocaleString('en-US')}G  ·  PEAK ${maxVal.toLocaleString('en-US')}G`, chartX + chartW - 12, chartY + 15);

  // Plot area
  const px0 = chartX + 18;
  const px1 = chartX + chartW - 18;
  const py0 = chartY + 32;
  const py1 = chartY + chartH - 22;

  ctx.strokeStyle = 'rgba(255, 245, 215, 0.10)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 2; i++) {
    const gyLine = py0 + (i / 2) * (py1 - py0);
    ctx.beginPath();
    ctx.moveTo(px0, gyLine);
    ctx.lineTo(px1, gyLine);
    ctx.stroke();
  }

  const pts = values.map((v, idx) => ({
    x: px0 + (idx / (DAYS_PER_SEASON - 1)) * (px1 - px0),
    y: py1 - (v / maxVal) * (py1 - py0),
    v,
  }));

  const areaGrad = ctx.createLinearGradient(0, py0, 0, py1);
  areaGrad.addColorStop(0, 'rgba(246, 195, 67, 0.42)');
  areaGrad.addColorStop(1, 'rgba(246, 195, 67, 0.02)');
  ctx.fillStyle = areaGrad;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, py1);
  for (const p of pts) ctx.lineTo(p.x, p.y);
  ctx.lineTo(pts[pts.length - 1].x, py1);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#ffd54f';
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach((p, idx) => {
    if (idx === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.stroke();

  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (i + 1 > world.calendar.day) continue;
    ctx.fillStyle = i + 1 === world.calendar.day ? '#fff8d6' : '#f6c343';
    ctx.beginPath();
    ctx.arc(p.x, p.y, i + 1 === world.calendar.day ? 4.2 : 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#aeb8b0';
  ctx.font = '700 9px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('D1', px0, chartY + chartH - 9);
  ctx.textAlign = 'center';
  ctx.fillText('D7', (px0 + px1) * 0.5, chartY + chartH - 9);
  ctx.textAlign = 'right';
  ctx.fillText('D14 FESTIVAL', px1, chartY + chartH - 9);

  // 3. Three Botanical Ribbons (MASTER WATERER, FULL BLOOM, FESTIVAL PRIZE)
  const ribbons = evaluateBotanicalRibbons(world.calendar, world.beds);
  const ribY = cy + 318;
  const ribW = 162;
  const ribH = 112;
  const ribGap = 12;

  ribbons.forEach((rib, idx) => {
    const rx = cx + 16 + idx * (ribW + ribGap);
    ctx.fillStyle = rib.earned ? 'rgba(246, 195, 67, 0.12)' : 'rgba(255, 255, 255, 0.04)';
    roundRect(ctx, rx, ribY, ribW, ribH, 10);
    ctx.fill();
    ctx.strokeStyle = rib.earned ? rib.color : 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = rib.earned ? 1.8 : 1;
    ctx.stroke();

    const scx = rx + ribW * 0.5;
    const scy = ribY + 35;
    ctx.fillStyle = rib.earned ? rib.color : '#5c6662';
    ctx.beginPath();
    ctx.moveTo(scx - 9, scy + 8);
    ctx.lineTo(scx - 14, scy + 26);
    ctx.lineTo(scx - 4, scy + 20);
    ctx.lineTo(scx + 4, scy + 20);
    ctx.lineTo(scx + 14, scy + 26);
    ctx.lineTo(scx + 9, scy + 8);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(scx, scy, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1d1914';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#fff9e6';
    ctx.font = '900 13px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★', scx, scy + 1);

    ctx.fillStyle = '#fff9eb';
    ctx.font = '800 10.5px system-ui, -apple-system, sans-serif';
    ctx.fillText(rib.title, scx, ribY + 76);

    ctx.fillStyle = '#c8cfc4';
    ctx.font = '600 9.5px system-ui, -apple-system, sans-serif';
    ctx.fillText(rib.subtitle, scx, ribY + 94);
  });

  // 4. Interactive Action Buttons: NEXT SEASON [ENTER] & KEEP TENDING
  const btnY = cy + ch - 62;
  const btnH = 44;
  const btn1W = 262;
  const btn2W = 236;

  ctx.fillStyle = '#f6c343';
  roundRect(ctx, cx + 16, btnY, btn1W, btnH, 10);
  ctx.fill();
  ctx.fillStyle = '#1b1408';
  ctx.font = '900 13px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NEXT SEASON  [ENTER]', cx + 16 + btn1W * 0.5, btnY + 22.5);
  hitboxes.push({ id: 'next_season', x: cx + 16, y: btnY, w: btn1W, h: btnH });

  const btn2X = cx + 16 + btn1W + 12;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.09)';
  roundRect(ctx, btn2X, btnY, btn2W, btnH, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(232, 194, 112, 0.65)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#fff7e0';
  ctx.font = '800 12.5px system-ui, -apple-system, sans-serif';
  ctx.fillText('KEEP TENDING', btn2X + btn2W * 0.5, btnY + 22.5);
  hitboxes.push({ id: 'close_drawers', x: btn2X, y: btnY, w: btn2W, h: btnH });
}
