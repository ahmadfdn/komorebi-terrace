// KOMOREBI TERRACE — Living Botanical VFX & Particle Engine
// Shimmering water-pour arcs, droplet splash rings, drifting sakura petals,
// autumn maple leaves, sunlit pollen motes, twilight fireflies, harvest bursts,
// and bold floating botanical callout ribbons.

export function createVfxState() {
  return {
    droplets: [],
    splashes: [],
    ambient: [],
    bursts: [],
    banners: [],
    rainDrops: [],
  };
}

export function seedAmbientParticles(vfx, seasonKind, count, rng, viewW = 1280, viewH = 720) {
  vfx.ambient.length = 0;
  for (let i = 0; i < count; i++) {
    vfx.ambient.push({
      kind: seasonKind,
      x: rng() * viewW,
      y: rng() * viewH,
      vx: seasonKind === 'pollen' ? 8 + rng() * 14 : -18 - rng() * 22,
      vy: seasonKind === 'pollen' ? -4 + rng() * 8 : 16 + rng() * 20,
      size: seasonKind === 'sakura' ? 4.5 + rng() * 4.5 : seasonKind === 'maple' ? 6 + rng() * 5 : 2.5 + rng() * 3,
      angle: rng() * Math.PI * 2,
      spin: (rng() - 0.5) * 2.4,
      phase: rng() * Math.PI * 2,
      alpha: 0.65 + rng() * 0.35,
    });
  }
}

export function spawnWaterPourVfx(vfx, spoutX, spoutY, targetX, targetY, rng, intensity = 1) {
  const count = Math.round(18 * intensity);
  for (let i = 0; i < count; i++) {
    const t = i / Math.max(1, count - 1);
    const spreadX = (rng() - 0.5) * 16;
    const spreadY = (rng() - 0.5) * 10;
    const px = spoutX + (targetX - spoutX) * t + spreadX * t;
    const arcLift = Math.sin(t * Math.PI) * 18;
    const py = spoutY + (targetY - spoutY) * t - arcLift + spreadY * t;
    vfx.droplets.push({
      x: px,
      y: py,
      vx: (targetX - spoutX) * 1.45 + (rng() - 0.5) * 24,
      vy: (targetY - spoutY) * 1.35 + 48 + rng() * 35,
      r: 2.2 + rng() * 2.4,
      life: 0.32 + rng() * 0.25,
      maxLife: 0.55,
      hue: rng() > 0.35 ? '#72f0ff' : '#d8fbff',
    });
  }

  for (let i = 0; i < 4; i++) {
    vfx.splashes.push({
      x: targetX + (rng() - 0.5) * 34,
      y: targetY + (rng() - 0.5) * 16,
      r: 4 + i * 5,
      maxR: 22 + rng() * 14,
      life: 0.45 + i * 0.08,
      maxLife: 0.65,
      color: '#7ef3ff',
    });
  }
}

export function spawnHarvestBurst(vfx, x, y, colorPrimary, colorLeaf, rng) {
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2 + (rng() - 0.5) * 0.2;
    const spd = 45 + rng() * 95;
    vfx.bursts.push({
      x,
      y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd - 45,
      size: 3.5 + rng() * 4.5,
      life: 0.65 + rng() * 0.45,
      maxLife: 1.05,
      color: i % 3 === 0 ? '#ffe57f' : i % 2 === 0 ? colorPrimary : colorLeaf,
      shape: i % 3 === 0 ? 'star' : 'leaf',
      angle: rng() * Math.PI * 2,
      spin: (rng() - 0.5) * 6,
    });
  }
  vfx.splashes.push({
    x,
    y,
    r: 8,
    maxR: 54,
    life: 0.52,
    maxLife: 0.52,
    color: '#ffe57f',
  });
}

export function spawnFloatingBanner(vfx, x, y, text, subtext = '', accent = '#ffe57f') {
  vfx.banners.push({
    x,
    y,
    vy: -24,
    text,
    subtext,
    accent,
    life: 2.2,
    maxLife: 2.2,
  });
}

export function updateVfx(vfx, dt, seasonKind, weatherId, rng, viewW = 1280, viewH = 720) {
  for (let i = vfx.droplets.length - 1; i >= 0; i--) {
    const d = vfx.droplets[i];
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.vy += 240 * dt;
    d.life -= dt;
    if (d.life <= 0) vfx.droplets.splice(i, 1);
  }

  for (let i = vfx.splashes.length - 1; i >= 0; i--) {
    const s = vfx.splashes[i];
    s.life -= dt;
    const progress = 1 - Math.max(0, s.life / s.maxLife);
    s.r = 5 + progress * (s.maxR - 5);
    if (s.life <= 0) vfx.splashes.splice(i, 1);
  }

  for (let i = vfx.bursts.length - 1; i >= 0; i--) {
    const b = vfx.bursts[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.vy += 120 * dt;
    b.angle += b.spin * dt;
    b.life -= dt;
    if (b.life <= 0) vfx.bursts.splice(i, 1);
  }

  for (let i = vfx.banners.length - 1; i >= 0; i--) {
    const bn = vfx.banners[i];
    bn.y += bn.vy * dt;
    bn.vy *= Math.pow(0.28, dt);
    bn.life -= dt;
    if (bn.life <= 0) vfx.banners.splice(i, 1);
  }

  for (const p of vfx.ambient) {
    p.kind = seasonKind;
    p.phase += dt * 1.9;
    p.angle += p.spin * dt;
    const flutter = Math.sin(p.phase) * (seasonKind === 'pollen' ? 10 : 18);
    p.x += (p.vx + flutter * 0.45) * dt;
    p.y += p.vy * dt;
    if (p.x < -30) p.x = viewW + 20;
    if (p.x > viewW + 30) p.x = -20;
    if (p.y > viewH + 25) {
      p.y = -20;
      p.x = rng() * viewW;
    }
    if (p.y < -30) p.y = viewH + 20;
  }

  if (weatherId === 'RAIN') {
    while (vfx.rainDrops.length < 75) {
      vfx.rainDrops.push({
        x: rng() * (viewW + 140),
        y: rng() * viewH,
        len: 12 + rng() * 10,
        speed: 380 + rng() * 140,
      });
    }
    for (const r of vfx.rainDrops) {
      r.x -= r.speed * 0.22 * dt;
      r.y += r.speed * dt;
      if (r.y > viewH + 20) {
        r.y = -20;
        r.x = rng() * (viewW + 140);
      }
    }
  } else if (vfx.rainDrops.length > 0) {
    vfx.rainDrops.length = 0;
  }
}
