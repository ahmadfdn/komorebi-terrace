// KOMOREBI TERRACE — Living Pollinator AI, Koi Stream Swimmers & Twilight Fireflies
// Autonomous honeybees linking blooming Star-Lavender & Moon-Lotus beds to adjacent crops
// for ×2 Pollination Synergy, fluttering swallowtail butterflies, and canal koi fish.

import { getCropById } from './cropCatalog.js';

export function createPollinatorState(rng) {
  const bees = Array.from({ length: 6 }, (_, i) => ({
    id: i,
    x: 420 + (i % 3) * 110 + (rng() - 0.5) * 40,
    y: 255 + Math.floor(i / 3) * 110 + (rng() - 0.5) * 30,
    vx: 0,
    vy: 0,
    targetBedId: i % 12,
    orbitPhase: rng() * Math.PI * 2,
    wingPhase: rng() * Math.PI * 2,
    pollenGlow: 0.7 + rng() * 0.3,
  }));

  const butterflies = Array.from({ length: 5 }, (_, i) => ({
    id: i,
    x: 180 + rng() * 640,
    y: 170 + rng() * 290,
    vx: 14 + rng() * 14,
    vy: (rng() - 0.5) * 12,
    wingPhase: rng() * Math.PI * 2,
    tint: i % 3 === 0 ? '#ffd86b' : i % 3 === 1 ? '#8ee8f5' : '#ffabc7',
    turnTimer: 1.5 + rng() * 2.5,
  }));

  const koi = [
    { t: 0.14, speed: 0.032, offset: -10, primary: '#f26035', spot: '#fff7ea', size: 1.08, phase: 0.2 },
    { t: 0.42, speed: 0.026, offset: 11, primary: '#f6b83b', spot: '#fff4d4', size: 0.96, phase: 1.8 },
    { t: 0.68, speed: 0.03, offset: -6, primary: '#fff5e6', spot: '#e63e32', size: 1.02, phase: 3.1 },
    { t: 0.86, speed: 0.024, offset: 8, primary: '#f07b3f', spot: '#242933', size: 0.9, phase: 4.5 },
  ];

  const fireflies = Array.from({ length: 24 }, (_, i) => ({
    id: i,
    x: 110 + rng() * 760,
    y: 120 + rng() * 410,
    baseX: 110 + rng() * 760,
    baseY: 120 + rng() * 410,
    phase: rng() * Math.PI * 2,
    speed: 0.7 + rng() * 0.9,
    radius: 14 + rng() * 24,
  }));

  return {
    bees,
    butterflies,
    koi,
    fireflies,
    synergyLinks: [],
  };
}

export function evaluateBeeSynergy(world) {
  const attractors = world.beds.filter((b) => {
    if (!b.cropId || b.stage < 2) return false;
    return getCropById(b.cropId).beeAttractor;
  });

  const links = [];
  for (const bed of world.beds) {
    bed.beeBoosted = false;
  }

  for (const src of attractors) {
    src.beeBoosted = true;
    for (const dst of world.beds) {
      if (dst.id === src.id || !dst.cropId) continue;
      const dist = Math.hypot(dst.x - src.x, dst.y - src.y);
      if (dist <= 185) {
        dst.beeBoosted = true;
        links.push({ x1: src.x, y1: src.y - 10, x2: dst.x, y2: dst.y - 10 });
      }
    }
  }

  world.pollinators.synergyLinks = links;
  return links.length;
}

export function updatePollinators(world, dt) {
  const { bees, butterflies, koi, fireflies } = world.pollinators;
  const rng = world.rng;

  const bloomingBeds = world.beds.filter((b) => b.cropId && b.stage >= 2);
  const activeTargets = bloomingBeds.length > 0 ? bloomingBeds : world.beds;

  for (const bee of bees) {
    bee.wingPhase += dt * 36;
    bee.orbitPhase += dt * 2.4;
    let target = activeTargets.find((b) => b.id === bee.targetBedId);
    if (!target || rng() < dt * 0.22) {
      target = activeTargets[Math.floor(rng() * activeTargets.length)];
      bee.targetBedId = target.id;
    }
    const tx = target.x + Math.cos(bee.orbitPhase) * 28;
    const ty = target.y - 18 + Math.sin(bee.orbitPhase * 1.6) * 14;
    bee.vx += (tx - bee.x) * 3.8 * dt;
    bee.vy += (ty - bee.y) * 3.8 * dt;
    bee.vx *= Math.pow(0.24, dt);
    bee.vy *= Math.pow(0.24, dt);
    bee.x += bee.vx * dt;
    bee.y += bee.vy * dt;
  }

  for (const bf of butterflies) {
    bf.wingPhase += dt * 13;
    bf.turnTimer -= dt;
    if (bf.turnTimer <= 0) {
      bf.turnTimer = 1.4 + rng() * 2.4;
      const angle = rng() * Math.PI * 2;
      const speed = 18 + rng() * 20;
      bf.vx = Math.cos(angle) * speed;
      bf.vy = Math.sin(angle) * speed * 0.65;
    }
    bf.x += bf.vx * dt;
    bf.y += (bf.vy + Math.sin(bf.wingPhase * 0.5) * 8) * dt;
    if (bf.x < 120) bf.vx = Math.abs(bf.vx);
    if (bf.x > 820) bf.vx = -Math.abs(bf.vx);
    if (bf.y < 130) bf.vy = Math.abs(bf.vy);
    if (bf.y > 495) bf.vy = -Math.abs(bf.vy);
  }

  for (const fish of koi) {
    fish.t = (fish.t + fish.speed * dt) % 1;
    fish.phase += dt * 6.5;
  }

  for (const f of fireflies) {
    f.phase += dt * f.speed;
    f.x = f.baseX + Math.cos(f.phase) * f.radius;
    f.y = f.baseY + Math.sin(f.phase * 1.3) * (f.radius * 0.6);
  }
}
