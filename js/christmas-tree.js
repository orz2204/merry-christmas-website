"use strict";

/*
 * ORZ Winter Lab — Clean, Minimal 3D ASCII / Particle Christmas Tree
 * Redesigned for clarity, calm winter night mood, and crisp readable ASCII glyphs.
 *   - Clean midnight sky gradient, soft twinkling stars, simple glowing moon
 *   - Minimalist Santa & reindeer sleigh gliding peacefully across the upper sky
 *   - Crisp 3D spinning pine tree rendered with real monospace glyphs (no muddy boxes!)
 *   - Soft golden star, single warm garland, colorful baubles, wrapped gifts, gentle snow
 *   - Click tree to toggle ASCII <-> Particle mode; drag horizontally to rotate
 */

window.ORZChristmasTree = (function () {
  const E = window.ORZEngine;

  const W = 805;
  const H = 805;

  // Cleaner, much more readable ASCII grid (instead of cramped 5x7 noisy bitmaps)
  const COLS = 88;
  const ROWS = 58;
  const CW = W / COLS;
  const CH = H / ROWS;
  const CELLS = COLS * ROWS;

  const TREE_H = 2.55;
  const TREE_R = 1.15;
  const BASE_Y = -1.25;
  const TIERS = 5;

  const CAM_DIST = 8.4;
  const FOCAL = 1860;
  const DEFAULT_TILT = 0.16;

  const NSNOW = 95;

  // Palette tuned to ORZ Winter Lab (soft, never harsh neon)
  const GOLD = [255, 214, 102];
  const RED = [235, 92, 102];
  const ICE = [150, 212, 255];
  const BAUBLE_COLORS = [
    RED,
    GOLD,
    ICE,
    [240, 155, 195],
    [166, 227, 161],
  ];

  // 6 gifts neatly spaced around the base
  // [angleDeg, dist, [sx, sy, sz], yawDeg, boxColor, ribColor, delay]
  const GIFTS = [
    [205, 1.18, [0.50, 0.36, 0.44], 20, [148, 118, 205], GOLD, 0.0],
    [255, 1.05, [0.38, 0.46, 0.38], -15, [76, 168, 122], RED, 0.18],
    [325, 1.24, [0.54, 0.34, 0.44], 35, RED, GOLD, 0.36],
    [18, 1.14, [0.42, 0.32, 0.42], 10, [92, 148, 222], GOLD, 0.54],
    [82, 1.20, [0.46, 0.40, 0.46], -28, [224, 148, 86], RED, 0.72],
    [142, 1.08, [0.36, 0.28, 0.36], 18, [205, 86, 98], GOLD, 0.90],
  ];

  function treeRadius(h) {
    const frac = (h * TIERS) % 1.0;
    return TREE_R * (1 - h) * (0.56 + 0.44 * (1 - frac));
  }

  function buildScene() {
    E.setSeed(2026);
    const cloud = new E.CloudBuilder();
    const kinds = []; // 0=ground, 1=trunk, 2=leaf, 3=garland, 4=bauble, 5=star, 6=gift, 7=ribbon, 8=snowtip

    function push(x, y, z, col, t0, kind) {
      cloud.addOne(x, y, z, col[0], col[1], col[2], t0);
      kinds.push(kind);
    }

    // 1. Soft snowy ground disc (clean & airy)
    for (let i = 0; i < 1600; i++) {
      const r = 1.75 * Math.sqrt(E.random());
      const a = E.random() * Math.PI * 2;
      const fade = 1 - (r / 1.75) * 0.48;
      const shade = (165 + E.random() * 55) * fade;
      push(
        r * Math.cos(a),
        BASE_Y - 0.02,
        r * Math.sin(a),
        [shade * 0.80, shade * 0.90, shade],
        r * 0.25,
        0
      );
    }

    // 2. Trunk
    for (let i = 0; i < 90; i++) {
      const a = E.random() * Math.PI * 2;
      push(
        0.115 * Math.cos(a),
        BASE_Y + E.random() * 0.32,
        0.115 * Math.sin(a),
        [135, 92, 58],
        0.1,
        1
      );
    }

    // 3. Classic 5-tier pine tree (clean surface density)
    for (let i = 0; i < 5200; i++) {
      const h = Math.pow(E.random(), 0.88);
      const a = E.random() * Math.PI * 2;
      const surface = 1 - Math.pow(E.random(), 4) * 0.55;
      const r = treeRadius(h) * surface;
      const frac = (h * TIERS) % 1.0;

      const isSnowTip = surface > 0.93 && frac < 0.16 && E.random() < 0.45;
      if (isSnowTip) {
        push(
          r * Math.cos(a),
          BASE_Y + h * TREE_H + 0.01,
          r * Math.sin(a),
          [225, 238, 250],
          0.35 + h * 1.9,
          8
        );
      } else {
        const k = 0.25 + 0.75 * h * 0.4 + E.random() * 0.55;
        push(
          r * Math.cos(a),
          BASE_Y + h * TREE_H,
          r * Math.sin(a),
          [28 + 38 * k, 118 + 98 * k, 68 + 52 * k],
          0.25 + h * 1.9,
          2
        );
      }
    }

    // 4. Single elegant spiral garland (soft warm gold)
    for (let i = 0; i < 420; i++) {
      const h = 0.08 + (i / 420) * 0.82;
      const ang = h * 4.5 * Math.PI * 2;
      const r = treeRadius(h) * 1.04;
      push(
        r * Math.cos(ang),
        BASE_Y + h * TREE_H,
        r * Math.sin(ang),
        GOLD,
        2.1 + h * 1.2,
        3
      );
    }

    // 5. 18 crisp colorful baubles
    for (let i = 0; i < 18; i++) {
      const h = E.rand(0.10, 0.84);
      const a = (i / 18) * Math.PI * 2 * 2.6 + E.rand(-0.2, 0.2);
      const r = treeRadius(h) * 1.03;
      const col = BAUBLE_COLORS[i % BAUBLE_COLORS.length];
      push(
        r * Math.cos(a),
        BASE_Y + h * TREE_H,
        r * Math.sin(a),
        col,
        2.8 + i * 0.06,
        4
      );
    }

    // 6. Clean star on top
    const starY = BASE_Y + TREE_H + 0.14;
    const sector = (2 * Math.PI) / 5;
    const half = Math.PI / 5;
    let sc = 0;
    while (sc < 120) {
      const x = E.rand(-1, 1);
      const y = E.rand(-1, 1);
      const ang = Math.atan2(y, x);
      const rad = Math.hypot(x, y);
      const mod = (((ang - Math.PI / 2 + half) % sector) + sector) % sector;
      const d = Math.abs(mod - half);
      if (rad <= 1.0 + ((0.42 - 1.0) * d) / half) {
        push(x * 0.19, starY + y * 0.19, E.rand(-0.03, 0.03), [255, 224, 118], 2.5, 5);
        sc++;
      }
    }

    // 7. 6 clean wrapped gifts with crossed ribbons & bows
    for (const [deg, dist, size, yaw, color, rib, delay] of GIFTS) {
      const a = (deg * Math.PI) / 180;
      const yRot = (yaw * Math.PI) / 180;
      const [sx, sy, sz] = size;
      const bx = dist * Math.cos(a);
      const by = BASE_Y + sy / 2;
      const bz = dist * Math.sin(a);

      const pts = E.boxSurface(size, 420);
      const w = 0.068 * (sx + sz);
      for (let i = 0; i < pts.length; i++) {
        const item = pts[i];
        const p = item.p;
        const isRib =
          (Math.abs(p[0]) < w && item.nx === 0) ||
          (Math.abs(p[2]) < w && item.nz === 0);
        const rp = E.rotateY(p, yRot);
        push(
          rp[0] + bx,
          rp[1] + by,
          rp[2] + bz,
          isRib ? rib : color,
          3.4 + delay,
          isRib ? 7 : 6
        );
      }

      // Bow loops on top
      for (const sgn of [-1, 1]) {
        const bow = E.spherePoints([sgn * 0.068, sy / 2 + 0.032, 0], 0.052, 14);
        for (const p of bow) {
          const rp = E.rotateY(p, yRot);
          push(rp[0] + bx, rp[1] + by, rp[2] + bz, rib, 3.8 + delay, 7);
        }
      }
    }

    const finished = cloud.finish();
    finished.kinds = new Uint8Array(kinds);
    return finished;
  }

  // Calm winter night sky backdrop (clean gradient + moon + soft distant horizon)
  function createBackdrop() {
    const off = document.createElement("canvas");
    off.width = W;
    off.height = H;
    const octx = off.getContext("2d");

    const sky = octx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0.0, "#040812");
    sky.addColorStop(0.55, "#081224");
    sky.addColorStop(1.0, "#0B182D");
    octx.fillStyle = sky;
    octx.fillRect(0, 0, W, H);

    // Subtle moon halo (upper right, balanced)
    const mx = W * 0.80;
    const my = H * 0.16;
    const halo = octx.createRadialGradient(mx, my, 10, mx, my, 115);
    halo.addColorStop(0, "rgba(220, 236, 255, 0.25)");
    halo.addColorStop(0.45, "rgba(140, 207, 255, 0.07)");
    halo.addColorStop(1, "rgba(140, 207, 255, 0)");
    octx.fillStyle = halo;
    octx.beginPath();
    octx.arc(mx, my, 115, 0, Math.PI * 2);
    octx.fill();

    // Clean crescent moon
    octx.fillStyle = "#E8F2FF";
    octx.beginPath();
    octx.arc(mx, my, 21, 0, Math.PI * 2);
    octx.fill();
    octx.fillStyle = "#060F20";
    octx.beginPath();
    octx.arc(mx + 8, my - 5, 19, 0, Math.PI * 2);
    octx.fill();

    // Soft gentle rolling snow hills along the horizon
    octx.fillStyle = "#071020";
    octx.beginPath();
    octx.moveTo(0, H);
    octx.lineTo(0, H * 0.78);
    octx.quadraticCurveTo(W * 0.25, H * 0.70, W * 0.50, H * 0.77);
    octx.quadraticCurveTo(W * 0.76, H * 0.83, W, H * 0.74);
    octx.lineTo(W, H);
    octx.closePath();
    octx.fill();

    // Very soft glow under the tree
    const glow = octx.createRadialGradient(W * 0.5, H * 0.80, 20, W * 0.5, H * 0.80, 280);
    glow.addColorStop(0, "rgba(140, 207, 255, 0.09)");
    glow.addColorStop(1, "rgba(140, 207, 255, 0)");
    octx.fillStyle = glow;
    octx.fillRect(0, H * 0.5, W, H * 0.5);

    return off;
  }

  function createStars() {
    E.setSeed(1337);
    return Array.from({ length: 72 }, () => ({
      x: E.random() * W,
      y: E.random() * H * 0.62,
      r: 0.9 + E.random() * 1.1,
      phase: E.random() * Math.PI * 2,
      speed: 1.0 + E.random() * 2.0,
    }));
  }

  function createFlakes() {
    return Array.from({ length: NSNOW }, () => ({
      x: E.random() * W,
      y: E.random() * H,
      speed: 18 + E.random() * 34,
      drift: E.rand(-10, 10),
      phase: E.rand(0, Math.PI * 2),
      r: 1.0 + E.random() * 1.5,
      alpha: 0.32 + E.random() * 0.45,
    }));
  }

  // Clean, readable Santa & reindeer sleigh gliding across the UPPER sky
  function drawSanta(ctx, t, trail) {
    const cycle = (t * 0.062) % 1.0;
    const x = -210 + cycle * (W + 420);
    const y = 94 + Math.sin(cycle * Math.PI * 2) * 14 - Math.sin(cycle * Math.PI) * 20;

    if (Math.random() < 0.55) {
      trail.push({
        x: x - 28,
        y: y + 8 + (Math.random() - 0.5) * 8,
        vx: -22 - Math.random() * 16,
        vy: 6 + (Math.random() - 0.5) * 10,
        age: 0,
        life: 0.95,
      });
    }

    for (let i = trail.length - 1; i >= 0; i--) {
      const p = trail[i];
      p.age += 0.016;
      p.x += p.vx * 0.016;
      p.y += p.vy * 0.016;
      if (p.age >= p.life) {
        trail.splice(i, 1);
        continue;
      }
      const a = (1 - p.age / p.life) * 0.7;
      ctx.fillStyle = `rgba(255, 224, 130, ${a.toFixed(2)})`;
      ctx.fillText("·", p.x, p.y);
    }

    ctx.save();
    ctx.translate(x, y);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Runners
    ctx.strokeStyle = "#FFD46A";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-30, 14);
    ctx.quadraticCurveTo(0, 16, 22, 12);
    ctx.quadraticCurveTo(28, 10, 27, 4);
    ctx.stroke();

    // Sleigh body
    ctx.fillStyle = "#D94E5A";
    ctx.beginPath();
    ctx.moveTo(-25, -3);
    ctx.quadraticCurveTo(-26, 9, -15, 9);
    ctx.lineTo(14, 9);
    ctx.quadraticCurveTo(21, 8, 20, -1);
    ctx.lineTo(9, 1);
    ctx.lineTo(-15, 1);
    ctx.closePath();
    ctx.fill();

    // Santa
    ctx.fillStyle = "#E66B75";
    ctx.beginPath();
    ctx.ellipse(-2, -3, 6.5, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#F8D5C2";
    ctx.beginPath();
    ctx.arc(0, -12, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(1.2, -9.8, 2.6, 0, Math.PI);
    ctx.fill();
    // Red hat
    ctx.fillStyle = "#E6525E";
    ctx.beginPath();
    ctx.moveTo(-4, -14);
    ctx.lineTo(2.5, -14.5);
    ctx.lineTo(-7, -20);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(-7.5, -20, 1.9, 0, Math.PI * 2);
    ctx.fill();

    // Reins
    ctx.strokeStyle = "rgba(255, 224, 150, 0.65)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(10, -5);
    ctx.quadraticCurveTo(46, 0, 88, -6);
    ctx.stroke();

    // 2 crisp reindeer (lead is Rudolph!)
    const deer = [
      { rx: 48, ry: 2, rudolph: false, ph: 0 },
      { rx: 82, ry: -3, rudolph: true, ph: 2.0 },
    ];
    for (const d of deer) {
      const gallop = Math.sin(t * 9.0 + d.ph);
      const bob = Math.cos(t * 9.0 + d.ph) * 2.0;
      const gx = d.rx;
      const gy = d.ry + bob;

      ctx.fillStyle = "#C9A17A";
      ctx.beginPath();
      ctx.ellipse(gx, gy, 9.5, 4.2, -0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(gx + 5, gy - 2);
      ctx.lineTo(gx + 12, gy - 8);
      ctx.lineTo(gx + 15, gy - 6);
      ctx.lineTo(gx + 9, gy + 1);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "#B58D66";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(gx - 5, gy + 3);
      ctx.lineTo(gx - 9 - gallop * 3.5, gy + 10);
      ctx.moveTo(gx + 4, gy + 3);
      ctx.lineTo(gx + 8 + gallop * 3.5, gy + 10);
      ctx.stroke();

      ctx.strokeStyle = "#E8CEAC";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(gx + 11, gy - 8);
      ctx.lineTo(gx + 9, gy - 14);
      ctx.moveTo(gx + 10, gy - 12);
      ctx.lineTo(gx + 13, gy - 14);
      ctx.stroke();

      if (d.rudolph) {
        const ng = ctx.createRadialGradient(gx + 15.5, gy - 6.5, 0.5, gx + 15.5, gy - 6.5, 9);
        ng.addColorStop(0, "rgba(255, 90, 100, 0.95)");
        ng.addColorStop(1, "rgba(255, 90, 100, 0)");
        ctx.fillStyle = ng;
        ctx.beginPath();
        ctx.arc(gx + 15.5, gy - 6.5, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#FF5A66";
        ctx.beginPath();
        ctx.arc(gx + 15.5, gy - 6.5, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  function glyphFor(kind, idx, t) {
    switch (kind) {
      case 0: return "."; // ground snow
      case 1: return "|"; // trunk
      case 2: {
        // Soft classic pine foliage characters
        const leaves = ["*", "^", "+", "/"];
        return leaves[idx & 3];
      }
      case 3: return "~"; // garland
      case 4: return "o"; // bauble
      case 5: return "*"; // star
      case 6: return "#"; // gift box
      case 7: return "+"; // gift ribbon
      case 8: return "."; // snow tip
      default: return "*";
    }
  }

  function mount(canvas, options) {
    if (!canvas) return null;
    const opts = options || {};
    const ctx = canvas.getContext("2d");

    const backdrop = createBackdrop();
    const stars = createStars();
    const flakes = createFlakes();
    const santaTrail = [];

    const scene = buildScene();
    const depthBuf = new Float32Array(CELLS);
    const colRBuf = new Uint8Array(CELLS);
    const colGBuf = new Uint8Array(CELLS);
    const colBBuf = new Uint8Array(CELLS);
    const kindBuf = new Int8Array(CELLS);
    const idxBuf = new Int32Array(CELLS);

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
    };

    function drawSky(t) {
      ctx.drawImage(backdrop, 0, 0);
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const a = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
        ctx.fillStyle = `rgba(220, 236, 255, ${a.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function drawSnow(dt, t) {
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.speed * dt;
        f.x += (f.drift + Math.sin(t * 0.8 + f.phase) * 10) * dt;
        if (f.y > H + 4) {
          f.y = -4;
          f.x = Math.random() * W;
        }
        if (f.x < -6) f.x = W + 4;
        if (f.x > W + 6) f.x = -4;

        ctx.fillStyle = `rgba(225, 240, 255, ${f.alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function drawStarHalo(ct, st) {
      if (state.t < 2.5) return;
      const y = starWorldY * ct;
      const z = starWorldY * st;
      const k = FOCAL / (CAM_DIST - z);
      const sx = W * 0.5;
      const sy = H * 0.52 - y * k;
      const pulse = 0.88 + 0.12 * Math.sin(state.t * 2.5);

      const g = ctx.createRadialGradient(sx, sy, 2, sx, sy, 44 * pulse);
      g.addColorStop(0, "rgba(255, 228, 135, 0.42)");
      g.addColorStop(0.5, "rgba(255, 210, 95, 0.14)");
      g.addColorStop(1, "rgba(255, 210, 95, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, 44 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    function renderASCII(ca, sa, ct, st) {
      const halfW = W * 0.5;
      const halfH = H * 0.52;
      const t = state.t;
      const count = scene.count;

      depthBuf.fill(-Infinity);
      kindBuf.fill(-1);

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
        if (cx < 0 || cx >= COLS || cy < 0 || cy >= ROWS) continue;

        const cell = cy * COLS + cx;
        // Let baubles (4) and star (5) win slightly closer so ornaments stay crisp
        const bias = scene.kinds[i] === 4 || scene.kinds[i] === 5 ? 0.08 : 0;
        if (z + bias <= depthBuf[cell]) continue;

        depthBuf[cell] = z + bias;
        kindBuf[cell] = scene.kinds[i];
        idxBuf[cell] = i;

        let shade = 0.48 + (0.52 * (z + 2.0)) / 4.0;
        if (shade < 0.48) shade = 0.48;
        else if (shade > 1.0) shade = 1.0;

        colRBuf[cell] = (scene.cr[i] * shade) | 0;
        colGBuf[cell] = (scene.cg[i] * shade) | 0;
        colBBuf[cell] = (scene.cb[i] * shade) | 0;
      }

      ctx.font = "600 12px 'JetBrains Mono', Consolas, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      for (let cy = 0; cy < ROWS; cy++) {
        const py = cy * CH + CH * 0.5;
        const off = cy * COLS;
        for (let cx = 0; cx < COLS; cx++) {
          const cell = off + cx;
          const kind = kindBuf[cell];
          if (kind < 0) continue;

          const r = colRBuf[cell];
          const g = colGBuf[cell];
          const b = colBBuf[cell];
          const ch = glyphFor(kind, idxBuf[cell], t);

          ctx.fillStyle = `rgb(${r},${g},${b})`;
          ctx.fillText(ch, cx * CW + CW * 0.5, py);
        }
      }
    }

    function renderParticles(ca, sa, ct, st) {
      const halfW = W * 0.5;
      const halfH = H * 0.52;
      const t = state.t;
      const count = scene.count;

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
        if (sx < 0 || sx >= W || sy < 0 || sy >= H) continue;

        const kind = scene.kinds[i];
        let shade = 0.5 + (0.5 * (z + 2.0)) / 4.0;
        if (shade < 0.5) shade = 0.5;
        else if (shade > 1.0) shade = 1.0;

        const r = (scene.cr[i] * shade) | 0;
        const g = (scene.cg[i] * shade) | 0;
        const b = (scene.cb[i] * shade) | 0;
        const size = kind === 4 ? 4.4 : kind === 5 ? 3.2 : kind === 0 ? 1.8 : 2.3;

        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(sx - size * 0.5, sy - size * 0.5, size, size);
      }
    }

    function frame(now) {
      const dt = Math.min((now - state.last) / 1000, 0.05);
      state.last = now;

      state.t += dt;
      if (!state.dragging) {
        state.angle += dt * 0.42;
      }

      const ca = Math.cos(state.angle);
      const sa = Math.sin(state.angle);
      const ct = Math.cos(state.tilt);
      const st = Math.sin(state.tilt);

      drawSky(state.t);
      drawSanta(ctx, state.t, santaTrail);
      drawStarHalo(ct, st);

      if (state.mode === "ascii") {
        renderASCII(ca, sa, ct, st);
      } else {
        renderParticles(ca, sa, ct, st);
      }

      drawSnow(dt, state.t);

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
      state.tilt = Math.max(-0.32, Math.min(0.65, state.tilt + dy * 0.004));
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
