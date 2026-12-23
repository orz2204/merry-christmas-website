"use strict";

/*
 * ORZ Winter Lab — Scenic 3D ASCII / Particle Christmas Tree
 * Features:
 *   - Midnight gradient night sky, twinkling stars, glowing moon, soft aurora
 *   - Distant snowy mountain ridge silhouette
 *   - Flying Santa Claus & reindeer sleigh (with Rudolph's red nose + stardust trail)
 *   - Richer 6-tier snow-dusted Christmas tree, double garland, twinkling fairy lights
 *   - Glowing golden star with cross rays, 6 wrapped gifts with bows, falling snow
 *   - Click tree to toggle ASCII <-> Particle mode; drag to rotate; click star 5x for secret!
 */

window.ORZChristmasTree = (function () {
  const E = window.ORZEngine;

  const W = 805;
  const H = 805;
  const CW = 5;
  const CH = 7;
  const COLS = W / CW; // 161
  const ROWS = H / CH; // 115
  const CELLS = COLS * ROWS;

  const TREE_H = 2.58;
  const TREE_R = 1.2;
  const BASE_Y = -1.24;
  const TIERS = 6;

  const CAM_DIST = 9.0;
  const FOCAL = (2250.0 * 805) / 900;
  const DEFAULT_TILT = 0.21;

  const NSNOW = 420;

  const GOLD = [255, 210, 82];
  const RED = [235, 70, 82];
  const SNOW_WHITE = [228, 239, 252];
  const BAUBLES = [
    RED,
    GOLD,
    [115, 180, 255],
    [245, 145, 195],
    [255, 170, 75],
    [175, 138, 235],
  ];

  // [angleDeg, distanceFromTrunk, [sx, sy, sz], yawDeg, boxColor, ribbonColor, delay]
  const GIFTS = [
    [200, 1.22, [0.56, 0.43, 0.50], 25, [150, 112, 210], GOLD, 0.00],
    [250, 1.06, [0.43, 0.56, 0.43], -15, [72, 172, 118], RED, 0.20],
    [320, 1.32, [0.62, 0.41, 0.52], 40, RED, GOLD, 0.40],
    [10, 1.22, [0.46, 0.36, 0.46], 10, [85, 140, 228], RED, 0.60],
    [80, 1.26, [0.52, 0.46, 0.52], -30, [232, 140, 72], GOLD, 0.80],
    [140, 1.12, [0.40, 0.32, 0.40], 20, RED, GOLD, 1.00],
  ];

  const GLYPH_MASKS = E.buildGlyphMasks(CW, CH);

  function treeRadius(h) {
    const frac = (h * TIERS) % 1.0;
    return TREE_R * (1 - h) * (0.58 + 0.42 * (1 - frac));
  }

  function buildScene() {
    E.setSeed(7);
    const cloud = new E.CloudBuilder();

    // 1. Ground disc (soft moonlit snow)
    for (let i = 0; i < 34000; i++) {
      const r = 1.9 * Math.sqrt(E.random());
      const a = E.random() * Math.PI * 2;
      const shade = 165 + E.random() * 68;
      const edgeFade = Math.max(0.55, 1 - (r / 1.9) * 0.38);
      cloud.addOne(
        r * Math.cos(a),
        BASE_Y - 0.02,
        r * Math.sin(a),
        shade * 0.78 * edgeFade,
        shade * 0.89 * edgeFade,
        shade * edgeFade,
        r * 0.30
      );
    }

    // 2. Trunk
    for (let i = 0; i < 160; i++) {
      const a = E.random() * Math.PI * 2;
      cloud.addOne(
        0.135 * Math.cos(a),
        BASE_Y + E.random() * 0.34,
        0.135 * Math.sin(a),
        120,
        80,
        48,
        0.15
      );
    }

    // 3. Tree body (6 rich drooping tiers + snow-dusted outer branch tips)
    for (let i = 0; i < 26000; i++) {
      const h = Math.pow(E.random(), 0.86);
      const a = E.random() * Math.PI * 2;
      const depthFactor = 1 - Math.pow(E.random(), 3) * 0.85;
      const r = treeRadius(h) * depthFactor;
      const tierFrac = (h * TIERS) % 1.0;

      // Dust the outer lower tips of each tier with soft snow
      const isSnowTip =
        depthFactor > 0.87 && tierFrac < 0.24 && E.random() < 0.42;

      if (isSnowTip) {
        const s = 0.88 + E.random() * 0.12;
        cloud.addOne(
          r * Math.cos(a),
          BASE_Y + h * TREE_H + 0.015,
          r * Math.sin(a),
          SNOW_WHITE[0] * s,
          SNOW_WHITE[1] * s,
          SNOW_WHITE[2] * s,
          0.45 + h * 2.5 + E.random() * 0.25
        );
      } else {
        const k = E.random();
        cloud.addOne(
          r * Math.cos(a),
          BASE_Y + h * TREE_H,
          r * Math.sin(a),
          18 + 42 * k,
          108 + 122 * k,
          48 + 64 * k,
          0.35 + h * 2.5 + E.random() * 0.25
        );
      }
    }

    // 4. Double spiral garland (red + warm gold)
    const garland = new Array(3800);
    for (let i = 0; i < 3800; i++) garland[i] = E.rand(0.06, 0.91);
    garland.sort((a, b) => a - b);

    for (let i = 0; i < garland.length; i++) {
      const h = garland[i];
      const ang = h * 5.8 * 2 * Math.PI;
      const r = treeRadius(h) * 1.04;
      const isGold = i % 2 === 0;
      const base = isGold ? GOLD : RED;
      const mul = E.rand(0.85, 1.1);
      cloud.addOne(
        r * Math.cos(ang + (isGold ? Math.PI : 0)),
        BASE_Y + h * TREE_H + E.rand(-0.02, 0.02),
        r * Math.sin(ang + (isGold ? Math.PI : 0)),
        base[0] * mul,
        base[1] * mul,
        base[2] * mul,
        3.0 + (h - 0.06) * 2.0
      );
    }

    // 5. Baubles (24 colorful spheres)
    for (let i = 0; i < 24; i++) {
      const h = E.rand(0.08, 0.86);
      const a = E.random() * Math.PI * 2;
      const r = treeRadius(h) * 0.98;
      const center = [
        r * Math.cos(a),
        BASE_Y + h * TREE_H - 0.03,
        r * Math.sin(a),
      ];
      cloud.addMany(
        E.spherePoints(center, 0.095, 250),
        BAUBLES[i % BAUBLES.length],
        4.2 + i * 0.09
      );
    }

    // 6. Star on top
    const star = [];
    const cy = BASE_Y + TREE_H + 0.14;
    const sector = (2 * Math.PI) / 5;
    const halfSector = Math.PI / 5;
    while (star.length < 900) {
      const x = E.rand(-1, 1);
      const y = E.rand(-1, 1);
      const ang = Math.atan2(y, x);
      const rad = Math.hypot(x, y);
      const raw = ang - Math.PI / 2 + halfSector;
      const mod = ((raw % sector) + sector) % sector;
      const d = Math.abs(mod - halfSector);
      if (rad <= 1.0 + ((0.40 - 1.0) * d) / halfSector) {
        star.push([x * 0.21, cy + y * 0.21, E.rand(-0.04, 0.04)]);
      }
    }
    cloud.addMany(star, [255, 224, 110], 3.9);

    // 7. Gifts: boxes, crossed ribbons, bows
    for (const [deg, dist, size, yaw, color, rib, delay] of GIFTS) {
      const a = (deg * Math.PI) / 180;
      const yRot = (yaw * Math.PI) / 180;
      const [sx, sy, sz] = size;
      const bx = dist * Math.cos(a);
      const by = BASE_Y + sy / 2;
      const bz = dist * Math.sin(a);

      const pts = E.boxSurface(size, 3200);
      const w = 0.062 * (sx + sz);
      for (let i = 0; i < pts.length; i++) {
        const item = pts[i];
        const p = item.p;
        const isRib =
          (Math.abs(p[0]) < w && item.nx === 0) ||
          (Math.abs(p[2]) < w && item.nz === 0);
        const rp = E.rotateY(p, yRot);
        const c = isRib ? rib : color;
        const mul = E.rand(0.85, 1.1);
        const appear = 4.9 + delay + (p[1] / sy + 0.5) * 0.35 + (isRib ? 0.28 : 0);
        cloud.addOne(
          rp[0] + bx,
          rp[1] + by,
          rp[2] + bz,
          c[0] * mul,
          c[1] * mul,
          c[2] * mul,
          appear
        );
      }

      for (const sgn of [-1, 1]) {
        const bow = E.spherePoints([sgn * 0.072, sy / 2 + 0.032, 0], 0.058, 42).map(
          (p) => {
            const rp = E.rotateY(p, yRot);
            return [rp[0] + bx, rp[1] + by, rp[2] + bz];
          }
        );
        cloud.addMany(bow, rib, 5.9 + delay);
      }
    }

    return cloud.finish();
  }

  // Twinkling fairy light coordinates on the tree
  function buildFairyLights() {
    E.setSeed(99);
    const lights = [];
    const palette = [
      [255, 224, 120],
      [140, 207, 255],
      [235, 95, 108],
      [166, 227, 161],
    ];
    for (let i = 0; i < 65; i++) {
      const h = E.rand(0.08, 0.90);
      const a = E.random() * Math.PI * 2;
      const r = treeRadius(h) * 1.03;
      lights.push({
        x: r * Math.cos(a),
        y: BASE_Y + h * TREE_H,
        z: r * Math.sin(a),
        color: palette[i % palette.length],
        phase: E.rand(0, Math.PI * 2),
        speed: E.rand(2.0, 4.4),
        t0: 2.8 + h * 1.6,
      });
    }
    return lights;
  }

  // Scenic winter night sky backdrop (pre-rendered offscreen for blazing 60fps!)
  function createBackdropCanvas() {
    const off = document.createElement("canvas");
    off.width = W;
    off.height = H;
    const octx = off.getContext("2d");

    // 1. Deep winter sky gradient
    const sky = octx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0.0, "#03060E");
    sky.addColorStop(0.45, "#071022");
    sky.addColorStop(0.75, "#0D1B31");
    sky.addColorStop(1.0, "#08101E");
    octx.fillStyle = sky;
    octx.fillRect(0, 0, W, H);

    // 2. Soft moonlit glow halo in upper right
    const moonX = W * 0.78;
    const moonY = H * 0.16;
    const halo = octx.createRadialGradient(moonX, moonY, 12, moonX, moonY, 145);
    halo.addColorStop(0, "rgba(218, 236, 255, 0.34)");
    halo.addColorStop(0.35, "rgba(140, 207, 255, 0.11)");
    halo.addColorStop(1, "rgba(140, 207, 255, 0)");
    octx.fillStyle = halo;
    octx.beginPath();
    octx.arc(moonX, moonY, 145, 0, Math.PI * 2);
    octx.fill();

    // Moon disc
    octx.fillStyle = "#EAF3FF";
    octx.beginPath();
    octx.arc(moonX, moonY, 26, 0, Math.PI * 2);
    octx.fill();

    // Subtle crater shading
    octx.fillStyle = "rgba(165, 190, 220, 0.25)";
    octx.beginPath();
    octx.arc(moonX - 7, moonY - 5, 6, 0, Math.PI * 2);
    octx.arc(moonX + 9, moonY + 7, 4.5, 0, Math.PI * 2);
    octx.arc(moonX + 4, moonY - 10, 3.2, 0, Math.PI * 2);
    octx.fill();

    // 3. Soft horizon ground glow beneath the tree
    const gGlow = octx.createRadialGradient(W * 0.5, H * 0.78, 30, W * 0.5, H * 0.78, 340);
    gGlow.addColorStop(0, "rgba(140, 207, 255, 0.10)");
    gGlow.addColorStop(1, "rgba(140, 207, 255, 0)");
    octx.fillStyle = gGlow;
    octx.fillRect(0, H * 0.5, W, H * 0.5);

    // 4. Distant snowy mountain ridge silhouettes
    octx.fillStyle = "#091326";
    octx.beginPath();
    octx.moveTo(0, H);
    octx.lineTo(0, H * 0.70);
    octx.lineTo(W * 0.13, H * 0.59);
    octx.lineTo(W * 0.26, H * 0.67);
    octx.lineTo(W * 0.39, H * 0.57);
    octx.lineTo(W * 0.52, H * 0.66);
    octx.lineTo(W * 0.67, H * 0.58);
    octx.lineTo(W * 0.81, H * 0.65);
    octx.lineTo(W * 0.92, H * 0.59);
    octx.lineTo(W, H * 0.67);
    octx.lineTo(W, H);
    octx.closePath();
    octx.fill();

    // Closer softer ridge line
    octx.fillStyle = "#0B162B";
    octx.beginPath();
    octx.moveTo(0, H);
    octx.lineTo(0, H * 0.75);
    octx.quadraticCurveTo(W * 0.18, H * 0.66, W * 0.36, H * 0.74);
    octx.quadraticCurveTo(W * 0.60, H * 0.64, W * 0.80, H * 0.73);
    octx.quadraticCurveTo(W * 0.92, H * 0.69, W, H * 0.74);
    octx.lineTo(W, H);
    octx.closePath();
    octx.fill();

    // Delicate snow rim on distant peaks
    octx.strokeStyle = "rgba(180, 214, 245, 0.16)";
    octx.lineWidth = 1.5;
    octx.beginPath();
    octx.moveTo(0, H * 0.70);
    octx.lineTo(W * 0.13, H * 0.59);
    octx.lineTo(W * 0.26, H * 0.67);
    octx.lineTo(W * 0.39, H * 0.57);
    octx.lineTo(W * 0.52, H * 0.66);
    octx.lineTo(W * 0.67, H * 0.58);
    octx.lineTo(W * 0.81, H * 0.65);
    octx.lineTo(W * 0.92, H * 0.59);
    octx.lineTo(W, H * 0.67);
    octx.stroke();

    // Tiny distant pine trees along the horizon line
    octx.fillStyle = "#060D1A";
    for (let i = 0; i < 28; i++) {
      const tx = (i / 27) * W + Math.sin(i * 4.1) * 14;
      const base = H * 0.76 + Math.cos(i * 2.3) * 8;
      const th = 14 + (i % 4) * 5;
      octx.beginPath();
      octx.moveTo(tx, base - th);
      octx.lineTo(tx - th * 0.36, base);
      octx.lineTo(tx + th * 0.36, base);
      octx.closePath();
      octx.fill();
    }

    return off;
  }

  function createStars() {
    E.setSeed(2026);
    return Array.from({ length: 110 }, () => ({
      x: E.random() * W,
      y: E.random() * H * 0.60,
      r: 0.7 + E.random() * 1.4,
      phase: E.random() * Math.PI * 2,
      speed: 1.2 + E.random() * 2.6,
    }));
  }

  function createFlakes() {
    const sx = new Float32Array(NSNOW);
    const sy = new Float32Array(NSNOW);
    const sz = new Float32Array(NSNOW);
    const fall = new Float32Array(NSNOW);
    const phase = new Float32Array(NSNOW);
    for (let i = 0; i < NSNOW; i++) {
      sx[i] = E.rand(-3.2, 3.2);
      sy[i] = E.rand(BASE_Y, 2.5);
      sz[i] = E.rand(-3.2, 3.2);
      fall[i] = E.rand(0.24, 0.72);
      phase[i] = E.rand(0, 6.28);
    }
    return { sx, sy, sz, fall, phase };
  }

  // Draw gentle northern lights (aurora borealis)
  function drawAurora(ctx, t) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (let band = 0; band < 2; band++) {
      const grad = ctx.createLinearGradient(0, 20 + band * 55, 0, 220 + band * 65);
      if (band === 0) {
        grad.addColorStop(0, "rgba(140, 207, 255, 0)");
        grad.addColorStop(0.5, "rgba(140, 207, 255, 0.08)");
        grad.addColorStop(1, "rgba(166, 227, 161, 0)");
      } else {
        grad.addColorStop(0, "rgba(166, 227, 161, 0)");
        grad.addColorStop(0.5, "rgba(166, 227, 161, 0.06)");
        grad.addColorStop(1, "rgba(140, 207, 255, 0)");
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      const baseY = 90 + band * 52;
      ctx.moveTo(0, baseY);
      for (let x = 0; x <= W; x += 28) {
        const y =
          baseY +
          Math.sin(x * 0.008 + t * 0.38 + band * 2.1) * 28 +
          Math.cos(x * 0.014 - t * 0.24) * 14;
        ctx.lineTo(x, y);
      }
      for (let x = W; x >= 0; x -= 28) {
        const y =
          baseY +
          92 +
          Math.sin(x * 0.008 + t * 0.38 + band * 2.1) * 28 +
          Math.cos(x * 0.014 - t * 0.24) * 14;
        ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawSkyStars(ctx, stars, t) {
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const a = 0.28 + 0.62 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
      ctx.fillStyle = `rgba(220, 236, 255, ${a.toFixed(2)})`;
      ctx.fillRect(s.x, s.y, s.r, s.r);
    }
  }

  // Flying Santa Claus & reindeer sleigh gliding across the winter sky!
  function drawSantaSleigh(ctx, t, trail) {
    // Loops left -> right every ~15 seconds
    const cycle = (t * 0.068) % 1.0;
    const x = -230 + cycle * (W + 460);
    const y = 138 + Math.sin(cycle * Math.PI * 2) * 34 - Math.sin(cycle * Math.PI) * 52;
    const slope = Math.cos(cycle * Math.PI * 2) * 0.06;

    // Emit golden magic stardust behind the sleigh
    if (Math.random() < 0.72) {
      trail.push({
        x: x - 34 + (Math.random() - 0.5) * 10,
        y: y + 10 + (Math.random() - 0.5) * 12,
        vx: -24 - Math.random() * 20,
        vy: 8 + (Math.random() - 0.5) * 18,
        age: 0,
        life: 1.0 + Math.random() * 0.6,
        r: 1.2 + Math.random() * 1.4,
      });
    }

    // Draw stardust trail
    for (let i = trail.length - 1; i >= 0; i--) {
      const p = trail[i];
      p.age += 0.016;
      p.x += p.vx * 0.016;
      p.y += p.vy * 0.016;
      if (p.age >= p.life) {
        trail.splice(i, 1);
        continue;
      }
      const a = (1 - p.age / p.life) * 0.8;
      ctx.fillStyle = `rgba(255, 224, 130, ${a.toFixed(2)})`;
      ctx.fillRect(p.x, p.y, p.r, p.r);
    }

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(slope);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Soft glow under Santa & sleigh
    const sGlow = ctx.createRadialGradient(25, 0, 4, 25, 0, 95);
    sGlow.addColorStop(0, "rgba(255, 214, 120, 0.16)");
    sGlow.addColorStop(1, "rgba(255, 214, 120, 0)");
    ctx.fillStyle = sGlow;
    ctx.beginPath();
    ctx.arc(25, 0, 95, 0, Math.PI * 2);
    ctx.fill();

    // Sleigh runners (golden)
    ctx.strokeStyle = "#FFD46A";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-36, 17);
    ctx.quadraticCurveTo(0, 19, 26, 15);
    ctx.quadraticCurveTo(34, 13, 33, 6);
    ctx.stroke();

    // Sleigh struts
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-22, 17);
    ctx.lineTo(-20, 9);
    ctx.moveTo(8, 17);
    ctx.lineTo(10, 9);
    ctx.stroke();

    // Sleigh body (deep Christmas crimson)
    ctx.fillStyle = "#D94E5A";
    ctx.beginPath();
    ctx.moveTo(-30, -4);
    ctx.quadraticCurveTo(-32, 10, -18, 11);
    ctx.lineTo(16, 11);
    ctx.quadraticCurveTo(25, 10, 24, -1);
    ctx.lineTo(12, 1);
    ctx.lineTo(-18, 1);
    ctx.closePath();
    ctx.fill();

    // Gold trim along sleigh edge
    ctx.strokeStyle = "#FFD46A";
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Gift sack behind Santa
    ctx.fillStyle = "#8B6A4A";
    ctx.beginPath();
    ctx.arc(-18, -3, 7, 0, Math.PI * 2);
    ctx.fill();

    // Santa Claus body
    ctx.fillStyle = "#E66B75";
    ctx.beginPath();
    ctx.ellipse(-2, -3, 7.5, 9, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // White fluffy coat trim & beard
    ctx.fillStyle = "#F0F5FA";
    ctx.beginPath();
    ctx.arc(-1, -13, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#F8D5C2"; // face
    ctx.beginPath();
    ctx.arc(1.2, -14.2, 3.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF"; // fluffy beard
    ctx.beginPath();
    ctx.arc(2.5, -11.6, 3.2, 0, Math.PI);
    ctx.fill();

    // Santa's red hat + white pom-pom
    ctx.fillStyle = "#E6525E";
    ctx.beginPath();
    ctx.moveTo(-4, -16);
    ctx.lineTo(3, -17);
    ctx.lineTo(-8, -23);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(-8.5, -23, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Waving arm holding reins
    ctx.strokeStyle = "#E66B75";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(2, -7);
    ctx.lineTo(13, -6);
    ctx.stroke();

    // Reins connecting sleigh to reindeer
    ctx.strokeStyle = "rgba(255, 224, 150, 0.72)";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(13, -6);
    ctx.quadraticCurveTo(56, 0, 108, -8);
    ctx.stroke();

    // Draw 3 galloping reindeer
    const offsets = [
      { rx: 52, ry: 3, isRudolph: false, ph: 0.0 },
      { rx: 82, ry: -2, isRudolph: false, ph: 1.7 },
      { rx: 112, ry: -7, isRudolph: true, ph: 3.1 },
    ];

    for (const d of offsets) {
      const gallop = Math.sin(t * 9.5 + d.ph);
      const bob = Math.cos(t * 9.5 + d.ph) * 2.2;
      const gx = d.rx;
      const gy = d.ry + bob;

      // Body
      ctx.fillStyle = "#C9A17A";
      ctx.beginPath();
      ctx.ellipse(gx, gy, 10.5, 4.6, -0.06, 0, Math.PI * 2);
      ctx.fill();

      // Neck & head
      ctx.beginPath();
      ctx.moveTo(gx + 6, gy - 2);
      ctx.lineTo(gx + 13, gy - 9);
      ctx.lineTo(gx + 17, gy - 7);
      ctx.lineTo(gx + 10, gy + 1);
      ctx.closePath();
      ctx.fill();

      // Legs (animated gallop)
      ctx.strokeStyle = "#B58D66";
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(gx - 6, gy + 3);
      ctx.lineTo(gx - 10 - gallop * 4, gy + 11);
      ctx.moveTo(gx - 3, gy + 3);
      ctx.lineTo(gx - 1 + gallop * 3, gy + 10);
      ctx.moveTo(gx + 5, gy + 3);
      ctx.lineTo(gx + 9 + gallop * 4, gy + 10);
      ctx.moveTo(gx + 7, gy + 2);
      ctx.lineTo(gx + 13 - gallop * 3, gy + 9);
      ctx.stroke();

      // Antlers
      ctx.strokeStyle = "#E8CEAC";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(gx + 12, gy - 9);
      ctx.lineTo(gx + 10, gy - 16);
      ctx.moveTo(gx + 11, gy - 13);
      ctx.lineTo(gx + 14, gy - 15);
      ctx.stroke();

      // Rudolph's glowing red nose!
      if (d.isRudolph) {
        const ng = ctx.createRadialGradient(gx + 17.5, gy - 7.5, 0.5, gx + 17.5, gy - 7.5, 11);
        ng.addColorStop(0, "rgba(255, 85, 95, 0.95)");
        ng.addColorStop(0.4, "rgba(255, 85, 95, 0.35)");
        ng.addColorStop(1, "rgba(255, 85, 95, 0)");
        ctx.fillStyle = ng;
        ctx.beginPath();
        ctx.arc(gx + 17.5, gy - 7.5, 11, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#FF5A66";
        ctx.beginPath();
        ctx.arc(gx + 17.5, gy - 7.5, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  function mount(canvas, options) {
    if (!canvas) return null;
    const opts = options || {};
    const ctx = canvas.getContext("2d");

    // Offscreen layer for the transparent 3D tree (so the scenic night sky shows through!)
    const treeLayer = document.createElement("canvas");
    treeLayer.width = W;
    treeLayer.height = H;
    const tctx = treeLayer.getContext("2d");
    const image = tctx.createImageData(W, H);
    const pixels = image.data;

    const backdrop = createBackdropCanvas();
    const skyStars = createStars();
    const fairyLights = buildFairyLights();
    const santaTrail = [];

    const depthBuf = new Float32Array(CELLS);
    const glyphBuf = new Int8Array(CELLS);
    const colRBuf = new Uint8Array(CELLS);
    const colGBuf = new Uint8Array(CELLS);
    const colBBuf = new Uint8Array(CELLS);
    const pDepthBuf = new Float32Array(W * H);

    const scene = buildScene();
    const flakes = createFlakes();
    const starWorldY = BASE_Y + TREE_H + 0.14;

    const state = {
      t: 0,
      angle: 0,
      tilt: DEFAULT_TILT,
      mode: "ascii",
      last: performance.now(),
      dragging: false,
      moved: false,
      downX: 0,
      downY: 0,
      lastX: 0,
      lastY: 0,
      starScreenX: W * 0.5,
      starScreenY: H * 0.18,
    };

    function clearTreePixels() {
      // Zero alpha so backdrop shines through cleanly
      pixels.fill(0);
    }

    function drawSnowOverlay(ca, sa, ct, st) {
      const halfW = W * 0.5;
      const halfH = H * 0.5;
      for (let i = 0; i < NSNOW; i++) {
        const x0 = flakes.sx[i];
        const y0 = flakes.sy[i];
        const z0 = flakes.sz[i];

        const rx = x0 * ca + z0 * sa;
        const rz = -x0 * sa + z0 * ca;
        const y = y0 * ct - rz * st;
        const z = y0 * st + rz * ct;

        const k = FOCAL / (CAM_DIST - z);
        const sx = (halfW + rx * k) | 0;
        const sy = (halfH - y * k) | 0;

        let v = 0.52 + (0.48 * (z + 2.2)) / 4.4;
        if (v < 0.52) v = 0.52;
        else if (v > 1.0) v = 1.0;

        const br = (218 * v) | 0;
        const bg = (236 * v) | 0;
        const bb = (255 * v) | 0;
        const alpha = (215 * v) | 0;

        for (let dy = 0; dy < 2; dy++) {
          const py = sy + dy;
          if (py < 0 || py >= H) continue;
          for (let dx = 0; dx < 2; dx++) {
            const px = sx + dx;
            if (px < 0 || px >= W) continue;
            const idx = (py * W + px) * 4;
            pixels[idx] = br;
            pixels[idx + 1] = bg;
            pixels[idx + 2] = bb;
            pixels[idx + 3] = alpha;
          }
        }
      }
    }

    function drawFairyLights(ca, sa, ct, st) {
      const halfW = W * 0.5;
      const halfH = H * 0.5;
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      for (let i = 0; i < fairyLights.length; i++) {
        const l = fairyLights[i];
        if (state.t < l.t0) continue;

        const rx = l.x * ca + l.z * sa;
        const rz = -l.x * sa + l.z * ca;
        if (rz < -0.25) continue; // only front-facing bulbs shine brightly

        const y = l.y * ct - rz * st;
        const z = l.y * st + rz * ct;
        const k = FOCAL / (CAM_DIST - z);
        const sx = halfW + rx * k;
        const sy = halfH - y * k;

        const pulse = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(state.t * l.speed + l.phase), 2);
        const [r, g, b] = l.color;
        const rad = 7 + pulse * 5;
        const grad = ctx.createRadialGradient(sx, sy, 0.5, sx, sy, rad);
        grad.addColorStop(0, `rgba(${r},${g},${b},${(0.85 * pulse).toFixed(2)})`);
        grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(sx, sy, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    function drawStarGlow() {
      if (state.t < 3.9) return;
      const pulse = 0.85 + 0.15 * Math.sin(state.t * 2.8);
      const sx = state.starScreenX;
      const sy = state.starScreenY;
      const radius = 58;
      const alpha = 0.34 * pulse;

      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const grad = ctx.createRadialGradient(sx, sy, 2, sx, sy, radius);
      grad.addColorStop(0, `rgba(255, 232, 140, ${alpha.toFixed(3)})`);
      grad.addColorStop(0.45, `rgba(255, 210, 95, ${(alpha * 0.38).toFixed(3)})`);
      grad.addColorStop(1, "rgba(255, 210, 95, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sx, sy, radius, 0, Math.PI * 2);
      ctx.fill();

      // Delicate cross sparkle rays
      const ray = 24 * pulse;
      ctx.strokeStyle = `rgba(255, 240, 180, ${(0.45 * pulse).toFixed(2)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(sx - ray, sy);
      ctx.lineTo(sx + ray, sy);
      ctx.moveTo(sx, sy - ray);
      ctx.lineTo(sx, sy + ray);
      ctx.stroke();
      ctx.restore();
    }

    function renderASCII(ca, sa, ct, st) {
      const halfW = W * 0.5;
      const halfH = H * 0.5;
      const t = state.t;
      const count = scene.count;

      depthBuf.fill(-Infinity);
      glyphBuf.fill(-1);
      clearTreePixels();

      for (let i = 0; i < count; i++) {
        if (scene.t0[i] > t) continue;

        const x0 = scene.px[i];
        const y0 = scene.py[i];
        const z0 = scene.pz[i];

        const rx = x0 * ca + z0 * sa;
        const rz = -x0 * sa + z0 * ca;
        const y = y0 * ct - rz * st;
        const z = y0 * st + rz * ct;

        const k = FOCAL / (CAM_DIST - z);
        const sx = halfW + rx * k;
        const sy = halfH - y * k;

        const cx = (sx / CW) | 0;
        const cy = (sy / CH) | 0;
        if (sx < 0 || sy < 0 || cx >= COLS || cy >= ROWS) continue;

        const cell = cy * COLS + cx;
        if (z <= depthBuf[cell]) continue;

        depthBuf[cell] = z;
        glyphBuf[cell] = i % 10;

        let shade = 0.48 + (0.52 * (z + 2.2)) / 4.4;
        if (shade < 0.48) shade = 0.48;
        else if (shade > 1.0) shade = 1.0;

        colRBuf[cell] = (scene.cr[i] * shade) | 0;
        colGBuf[cell] = (scene.cg[i] * shade) | 0;
        colBBuf[cell] = (scene.cb[i] * shade) | 0;
      }

      for (let cy = 0; cy < ROWS; cy++) {
        const baseY = cy * CH;
        const rowOff = cy * COLS;

        for (let cx = 0; cx < COLS; cx++) {
          const cell = rowOff + cx;
          const gid = glyphBuf[cell];
          if (gid < 0) continue;

          const baseX = cx * CW;
          const mask = GLYPH_MASKS[gid];
          const r = colRBuf[cell];
          const g = colGBuf[cell];
          const b = colBBuf[cell];
          const br = (r * 92) >> 8;
          const bg = (g * 92) >> 8;
          const bb = (b * 92) >> 8;

          let m = 0;
          for (let py = 0; py < CH; py++) {
            let idx = ((baseY + py) * W + baseX) * 4;
            for (let px = 0; px < CW; px++) {
              if (mask[m++]) {
                pixels[idx] = r;
                pixels[idx + 1] = g;
                pixels[idx + 2] = b;
                pixels[idx + 3] = 255;
              } else {
                pixels[idx] = br;
                pixels[idx + 1] = bg;
                pixels[idx + 2] = bb;
                pixels[idx + 3] = 155;
              }
              idx += 4;
            }
          }
        }
      }
    }

    function renderParticles(ca, sa, ct, st) {
      const halfW = W * 0.5;
      const halfH = H * 0.5;
      const t = state.t;
      const count = scene.count;

      clearTreePixels();
      pDepthBuf.fill(-Infinity);

      for (let i = 0; i < count; i++) {
        if (scene.t0[i] > t) continue;

        const x0 = scene.px[i];
        const y0 = scene.py[i];
        const z0 = scene.pz[i];

        const rx = x0 * ca + z0 * sa;
        const rz = -x0 * sa + z0 * ca;
        const y = y0 * ct - rz * st;
        const z = y0 * st + rz * ct;

        const k = FOCAL / (CAM_DIST - z);
        const px = (halfW + rx * k) | 0;
        const py = (halfH - y * k) | 0;
        if (px < 0 || px >= W - 1 || py < 0 || py >= H - 1) continue;

        const pIdx = py * W + px;
        if (z <= pDepthBuf[pIdx]) continue;

        let shade = 0.45 + (0.55 * (z + 2.2)) / 4.4;
        if (shade < 0.45) shade = 0.45;
        else if (shade > 1.0) shade = 1.0;

        const r = (scene.cr[i] * shade) | 0;
        const g = (scene.cg[i] * shade) | 0;
        const b = (scene.cb[i] * shade) | 0;

        for (let dy = 0; dy < 2; dy++) {
          const row = (py + dy) * W;
          for (let dx = 0; dx < 2; dx++) {
            const cell = row + px + dx;
            if (z < pDepthBuf[cell]) continue;
            pDepthBuf[cell] = z;
            const idx = cell * 4;
            pixels[idx] = r;
            pixels[idx + 1] = g;
            pixels[idx + 2] = b;
            pixels[idx + 3] = 255;
          }
        }
      }
    }

    function updateStarScreenPos(ct, st) {
      const y = starWorldY * ct;
      const z = starWorldY * st;
      const k = FOCAL / (CAM_DIST - z);
      state.starScreenX = W * 0.5;
      state.starScreenY = H * 0.5 - y * k;
    }

    function frame(now) {
      const dt = Math.min((now - state.last) / 1000, 0.05);
      state.last = now;

      state.t += dt;
      if (!state.dragging) {
        state.angle += dt * 0.42;
      }

      for (let i = 0; i < NSNOW; i++) {
        flakes.sy[i] -= flakes.fall[i] * dt;
        flakes.sx[i] += Math.sin(state.t * 1.3 + flakes.phase[i]) * 0.15 * dt;
        if (flakes.sy[i] < BASE_Y) {
          flakes.sy[i] = 2.5;
          flakes.sx[i] = E.rand(-3.2, 3.2);
        }
      }

      const ca = Math.cos(state.angle);
      const sa = Math.sin(state.angle);
      const ct = Math.cos(state.tilt);
      const st = Math.sin(state.tilt);
      updateStarScreenPos(ct, st);

      // 1. Scenic night sky backdrop
      ctx.drawImage(backdrop, 0, 0);
      drawAurora(ctx, state.t);
      drawSkyStars(ctx, skyStars, state.t);

      // 2. Flying Santa Claus & reindeer sleigh across the night sky
      drawSantaSleigh(ctx, state.t, santaTrail);

      // 3. 3D ASCII / Particle Christmas tree layered cleanly in front
      if (state.mode === "ascii") {
        renderASCII(ca, sa, ct, st);
      } else {
        renderParticles(ca, sa, ct, st);
      }
      drawSnowOverlay(ca, sa, ct, st);
      tctx.putImageData(image, 0, 0);
      ctx.drawImage(treeLayer, 0, 0);

      // 4. Twinkling fairy lights & glowing top star
      drawFairyLights(ca, sa, ct, st);
      drawStarGlow();

      requestAnimationFrame(frame);
    }

    function toggleMode() {
      state.mode = state.mode === "ascii" ? "particle" : "ascii";
      if (typeof opts.onModeChange === "function") {
        opts.onModeChange(state.mode);
      }
      return state.mode;
    }

    canvas.addEventListener("pointerdown", (e) => {
      state.dragging = true;
      state.moved = false;
      state.downX = e.clientX;
      state.downY = e.clientY;
      state.lastX = e.clientX;
      state.lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    });

    canvas.addEventListener("pointermove", (e) => {
      if (!state.dragging) return;
      const dx = e.clientX - state.lastX;
      const dy = e.clientY - state.lastY;
      state.lastX = e.clientX;
      state.lastY = e.clientY;
      if (Math.hypot(e.clientX - state.downX, e.clientY - state.downY) > 6) {
        state.moved = true;
      }
      state.angle += dx * 0.008;
      state.tilt = Math.max(-0.35, Math.min(0.75, state.tilt + dy * 0.004));
    });

    function onPointerUp(e) {
      if (!state.dragging) return;
      state.dragging = false;
      if (canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
      if (!state.moved) {
        toggleMode();
      }
    }

    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerUp);

    requestAnimationFrame(frame);

    return {
      particleCount: scene.count,
      getMode: () => state.mode,
      toggleMode,
    };
  }

  return { mount };
})();
