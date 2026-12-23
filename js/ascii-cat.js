"use strict";

/*
 * ORZ Winter Lab — Cute Animated ASCII Cat in a Gift Box (Enhanced Motion Edition)
 * Living monospace ASCII scene on Canvas 2D:
 *   - Gentle breathing, head sway, subtle head tilt & cursor-following lean
 *   - Automatic idle behaviors: peek-a-boo duck/pop, ear twitches, paw tapping,
 *     cute blinking, happy wiggle, and gentle tail swish behind the box
 *   - Click / pet the cat for a happy hop, paw wave, blush, box wiggle,
 *     floating hearts (♥), and golden sparkles!
 */

window.ORZAsciiCat = (function () {
  const COLS = 88;
  const ROWS = 46;
  const CELL_W = 8;
  const CELL_H = 12;
  const W = COLS * CELL_W; // 704
  const H = ROWS * CELL_H; // 552

  const RAMP = " .:-=+*#%@";

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function hash2(x, y) {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
  }

  function rgb(r, g, b) {
    return `rgb(${r | 0},${g | 0},${b | 0})`;
  }

  function pointInTri(px, py, ax, ay, bx, by, cx, cy) {
    const d1 = (px - bx) * (ay - by) - (ax - bx) * (py - by);
    const d2 = (px - cx) * (by - cy) - (bx - cx) * (py - cy);
    const d3 = (px - ax) * (cy - ay) - (cx - ax) * (py - ay);
    const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
    const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
    return !(hasNeg && hasPos);
  }

  function mount(canvas, options) {
    if (!canvas) return null;
    const opts = options || {};
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    const charBuf = new Array(COLS * ROWS);
    const colorBuf = new Array(COLS * ROWS);

    function clearGrid() {
      charBuf.fill(" ");
      colorBuf.fill("#000000");
    }

    function setCell(c, r, ch, color) {
      const ci = Math.round(c);
      const ri = Math.round(r);
      if (ci < 0 || ci >= COLS || ri < 0 || ri >= ROWS) return;
      if (!ch || ch === " ") return;
      const idx = ri * COLS + ci;
      charBuf[idx] = ch;
      colorBuf[idx] = color;
    }

    // Subtle ambient ASCII snowflakes
    const bgSnow = Array.from({ length: 46 }, () => ({
      x: Math.random() * COLS,
      y: Math.random() * ROWS,
      speed: 1.4 + Math.random() * 2.4,
      phase: Math.random() * Math.PI * 2,
      ch: Math.random() < 0.5 ? "." : Math.random() < 0.7 ? "`" : "*",
    }));

    // Hanging ornaments swaying above
    const ornaments = [
      { ax: 16, topY: 1, len: 10.5, kind: "diamond", col: [110, 210, 240], col2: [220, 110, 180], phase: 0.2 },
      { ax: 46, topY: 0, len: 10.0, kind: "round", col: [232, 95, 95], col2: [255, 165, 120], phase: 1.4 },
      { ax: 56, topY: 0, len: 13.5, kind: "round", col: [248, 198, 92], col2: [255, 232, 165], phase: 2.3 },
      { ax: 64, topY: 0, len: 12.2, kind: "diamond", col: [98, 188, 250], col2: [165, 230, 175], phase: 3.1 },
      { ax: 75, topY: 1, len: 10.8, kind: "round", col: [232, 95, 95], col2: [255, 150, 130], phase: 4.5 },
    ];

    // Particles: floating hearts, sparkles, and sleepy zZz
    const particles = [];

    const state = {
      t: 0,
      last: performance.now(),
      mouseX: 0,
      mouseY: 0,
      smoothMouseX: 0,
      smoothMouseY: 0,
      hasMouse: false,

      // Blinking
      blinkTimer: 2.2,
      blinking: 0,

      // Ear twitches
      leftEarTimer: 3.2,
      leftEarTwitch: 0,
      rightEarTimer: 5.1,
      rightEarTwitch: 0,

      // Idle choreography
      actionTimer: 4.8,
      action: "idle", // "idle" | "peek" | "wiggle" | "wave"
      actionTime: 0,
      actionDur: 0,

      // Happy / pet reaction
      happyTimer: 0,
      hopVel: 0,
      hopY: 0,
      boxShake: 0,

      // Stats
      pets: 0,
      frames: 0,
    };

    function spawnHeartsAndSparkles(cx, cy, count) {
      for (let i = 0; i < count; i++) {
        const isHeart = i % 3 !== 2;
        particles.push({
          x: cx + (Math.random() - 0.5) * 18,
          y: cy - 3 + Math.random() * 5,
          vx: (Math.random() - 0.5) * 6.5,
          vy: -(5.5 + Math.random() * 5.0),
          life: 1.2 + Math.random() * 0.7,
          age: 0,
          ch: isHeart ? "♥" : i % 2 === 0 ? "*" : "+",
          color: isHeart ? [238, 108, 122] : [255, 214, 106],
        });
      }
    }

    function spawnPopSparkles(cx, cy) {
      for (let i = 0; i < 4; i++) {
        particles.push({
          x: cx + (i < 2 ? -16 : 16) + (Math.random() - 0.5) * 4,
          y: cy - 6 + (Math.random() - 0.5) * 4,
          vx: (i < 2 ? -1 : 1) * (2.5 + Math.random() * 2.5),
          vy: -(2.5 + Math.random() * 2.5),
          life: 0.75 + Math.random() * 0.35,
          age: 0,
          ch: i % 2 === 0 ? "*" : "+",
          color: [140, 207, 255],
        });
      }
    }

    function drawBackgroundTexture() {
      const chars = "-_=~:/\\.,`";
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const n = hash2(c * 0.8, r * 0.8);
          if (n > 0.72) {
            const ch = chars[((n * 100) % chars.length) | 0];
            const b = (34 + (n - 0.72) * 85) | 0;
            setCell(c, r, ch, rgb(b * 0.85, b * 0.95, b * 1.15));
          }
        }
      }

      // Drifting ambient snow
      for (let i = 0; i < bgSnow.length; i++) {
        const s = bgSnow[i];
        setCell(s.x, s.y, s.ch, "rgba(180,218,248,0.55)");
      }
    }

    function drawWindow() {
      const x0 = 2;
      const x1 = 21;
      const y0 = 3;
      const y1 = 19;

      for (let r = y0; r <= y1; r++) {
        for (let c = x0; c <= x1; c++) {
          const isBorder = r === y0 || r === y1 || c === x0 || c === x1;
          const isMullion = c === 11 || r === 11;

          if (isBorder || isMullion) {
            setCell(c, r, isMullion ? "|" : "#", "#9E7052");
            continue;
          }

          const t = (r - y0) / (y1 - y0);
          if (t < 0.38) {
            const k = hash2(c, r);
            setCell(c, r, k > 0.5 ? "=" : "-", rgb(185, 118, 92));
          } else {
            const skyR = 45 + t * 25;
            const skyG = 72 + t * 40;
            const skyB = 135 + t * 55;
            setCell(c, r, r % 2 === 0 ? "#" : "=", rgb(skyR, skyG, skyB));
          }
        }
      }

      const lights = [
        [5, 14, "#FFD46A"], [6, 14, "#FFB86C"],
        [14, 13, "#FFD46A"], [15, 13, "#FFD46A"],
        [17, 15, "#E66B75"], [8, 16, "#8CCFFF"],
        [16, 17, "#E66B75"], [17, 17, "#E66B75"], [18, 17, "#E66B75"],
      ];
      for (const [lc, lr, col] of lights) {
        const tw = 0.75 + 0.25 * Math.sin(state.t * 3 + lc);
        setCell(lc, lr, tw > 0.85 ? "@" : "%", col);
      }

      for (let r = 21; r <= 32; r++) {
        for (let c = 2; c <= 14; c += 2) {
          setCell(c, r, r % 2 === 0 ? ":" : "|", "rgba(130, 108, 92, 0.45)");
        }
      }
    }

    function drawOrnaments() {
      for (let i = 0; i < ornaments.length; i++) {
        const o = ornaments[i];
        const energy = state.happyTimer > 0 ? 1.8 : 1.0;
        const sway = Math.sin(state.t * 1.15 * energy + o.phase) * (0.14 + (state.boxShake * 0.08));
        const bx = o.ax + Math.sin(sway) * o.len;
        const by = o.topY + Math.cos(sway) * o.len;

        const steps = Math.ceil(o.len * 1.4);
        for (let s = 1; s < steps; s++) {
          const f = s / steps;
          setCell(
            o.ax + (bx - o.ax) * f,
            o.topY + (by - o.topY) * f,
            "|",
            "#7C92AB"
          );
        }

        const ry = o.kind === "diamond" ? 3.2 : 2.3;
        const rx = o.kind === "diamond" ? 2.1 : 3.2;

        for (let r = Math.floor(by - ry - 1); r <= Math.ceil(by + ry + 1); r++) {
          for (let c = Math.floor(bx - rx - 1); c <= Math.ceil(bx + rx + 1); c++) {
            const nx = (c - bx) / rx;
            const ny = (r - by) / ry;
            const d = o.kind === "diamond" ? Math.abs(nx) + Math.abs(ny) : Math.hypot(nx, ny);
            if (d <= 1.05) {
              const highlight = clamp(1 - Math.hypot(nx + 0.35, ny + 0.35) * 0.85, 0, 1);
              const base = (Math.floor(c + r) % 2 === 0) ? o.col2 : o.col;
              const cr = base[0] * (0.55 + 0.45 * highlight);
              const cg = base[1] * (0.55 + 0.45 * highlight);
              const cb = base[2] * (0.55 + 0.45 * highlight);
              const ch = d > 0.82 ? (nx < 0 ? "/" : "\\") : RAMP[clamp((highlight * 8 + 2) | 0, 2, 9)];
              setCell(c, r, ch, rgb(cr, cg, cb));
            }
          }
        }
      }
    }

    // Swishing fluffy tail peeking out behind the right edge of the box
    function drawTail() {
      const baseX = 71;
      const baseY = 39;
      const speed = state.happyTimer > 0 ? 6.5 : 2.4;
      const wag = Math.sin(state.t * speed);
      const len = 10;

      for (let i = 0; i <= len; i++) {
        const f = i / len;
        const tx = baseX + f * 6.5 + Math.sin(f * 3.1 + state.t * speed) * (1.2 + Math.abs(wag) * 1.4);
        const ty = baseY - f * 9.5 + Math.cos(state.t * speed * 0.5) * 0.8 * f;
        const rad = lerp(1.6, 0.9, f);
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (Math.hypot(dx, dy) <= rad) {
              const shade = 0.85 - Math.abs(dx) * 0.12 - (1 - f) * 0.1;
              setCell(
                tx + dx,
                ty + dy,
                f > 0.8 ? "%" : "@",
                rgb(232 * shade + 12, 236 * shade + 12, 242 * shade + 10)
              );
            }
          }
        }
      }
    }

    function drawCat(motion) {
      const cx = 42.5 + motion.offsetX;
      const cy = 22.8 + motion.offsetY;
      const rx = 18.2;
      const ry = 10.6;
      const tilt = motion.tilt; // subtle head tilt in radians
      const ct = Math.cos(-tilt);
      const st = Math.sin(-tilt);

      // Helper to transform a head-local point -> world grid point
      function toWorld(lx, ly) {
        const c = Math.cos(tilt);
        const s = Math.sin(tilt);
        return [cx + lx * c - ly * s, cy + lx * s + ly * c];
      }

      // Ear twitch offsets
      const lTw = state.leftEarTwitch > 0 ? Math.sin(state.leftEarTwitch * Math.PI * 5) * 1.9 : 0;
      const rTw = state.rightEarTwitch > 0 ? Math.sin(state.rightEarTwitch * Math.PI * 5) * 1.9 : 0;

      // Local-space ear triangles
      const leftEar = [-16.5, -4.0, -18.5 + lTw, -12.6, -6.0, -7.8];
      const rightEar = [4.5, -8.2, 12.2 + rTw, -14.0, 15.8, -3.6];

      // Draw head + ears (clipped cleanly above the box lid rim so ducking looks real!)
      const rimY = 32;
      for (let r = Math.floor(cy - 17); r <= Math.min(rimY, Math.ceil(cy + 12)); r++) {
        for (let c = Math.floor(cx - 24); c <= Math.ceil(cx + 24); c++) {
          const dx = c - cx;
          const dy = r - cy;
          const lx = dx * ct - dy * st;
          const ly = dx * st + dy * ct;

          const inLeftEar = pointInTri(lx, ly, ...leftEar);
          const inRightEar = pointInTri(lx, ly, ...rightEar);

          const ny = ly / ry;
          const widthBoost = 1 + 0.08 * ny;
          const nx = lx / (rx * widthBoost);
          const inHead = nx * nx + ny * ny <= 1.0;

          if (!inHead && !inLeftEar && !inRightEar) continue;

          const shade = clamp(0.88 - Math.abs(nx) * 0.24 - Math.max(0, ny) * 0.14, 0.35, 1);
          const n = hash2(c * 1.3, r * 1.7);

          const stripe =
            ny > -0.82 &&
            ny < -0.35 &&
            Math.abs(nx) < 0.42 &&
            (Math.abs(lx + 4) < 1.2 || Math.abs(lx) < 1.2 || Math.abs(lx - 4) < 1.2);

          if (inLeftEar && !inHead) {
            if (pointInTri(lx, ly, -14.5, -4.5, -15.8 + lTw, -10.1, -8.5, -7.0)) {
              setCell(c, r, n > 0.45 ? "%" : "#", rgb(232 * shade, 172 * shade, 184 * shade));
              continue;
            }
          }
          if (inRightEar && !inHead) {
            if (pointInTri(lx, ly, 6.5, -7.2, 11.4 + rTw, -11.2, 13.5, -4.2)) {
              setCell(c, r, n > 0.45 ? "%" : "#", rgb(232 * shade, 172 * shade, 184 * shade));
              continue;
            }
          }

          if (stripe) {
            setCell(c, r, n > 0.5 ? "=" : "#", rgb(172 * shade, 180 * shade, 192 * shade));
            continue;
          }

          const edge = Math.hypot(nx, ny);
          const ch =
            inHead && edge > 0.90
              ? n > 0.5 ? ":" : "%"
              : RAMP[clamp((shade * 8.5 + (n - 0.5) * 2) | 0, 4, 9)];

          setCell(c, r, ch, rgb(232 * shade + 18, 234 * shade + 18, 240 * shade + 14));
        }
      }

      // Helper that respects box rim clipping
      function setFace(lx, ly, ch, col) {
        const [wx, wy] = toWorld(lx, ly);
        if (wy > rimY - 0.2) return;
        setCell(wx, wy, ch, col);
      }

      // Blush cheeks
      const blushOn = state.happyTimer > 0 || state.action === "wiggle" || state.action === "wave";
      const bScale = blushOn ? 1.0 : 0.48;
      const blushCol = rgb(242 * bScale + 12, 128 * bScale + 30, 146 * bScale + 30);
      for (const side of [-1, 1]) {
        for (let bx = -2; bx <= 2; bx++) {
          setFace(side * 12.2 + bx, 3.2, blushOn ? "/" : "=", blushCol);
        }
      }

      // Eye tracking
      const lookX = clamp(state.smoothMouseX * 1.5, -1.4, 1.4) + Math.sin(state.t * 0.55) * 0.25;
      const lookY = clamp(state.smoothMouseY * 0.9, -0.7, 0.7);
      const isBlinking = state.blinking > 0;
      const isHappy = state.happyTimer > 0;

      const eyes = [
        { ex: -7.8, ey: 0.6, erx: 5.2, ery: 3.9 },
        { ex: 6.4, ey: -0.4, erx: 5.4, ery: 4.1 },
      ];

      for (const eye of eyes) {
        if (isHappy) {
          for (let dx = -3; dx <= 3; dx++) {
            const dy = -Math.cos((dx / 3) * (Math.PI * 0.5)) * 2.1;
            setFace(eye.ex + dx, eye.ey + dy + 0.5, dx === 0 ? "^" : dx < 0 ? "/" : "\\", "#141A24");
            setFace(eye.ex + dx, eye.ey + dy + 1.3, "=", "#2B3547");
          }
          continue;
        }

        if (isBlinking) {
          for (let dx = -4; dx <= 4; dx++) {
            setFace(eye.ex + dx, eye.ey + 0.6, "_", "#18202E");
            setFace(eye.ex + dx, eye.ey + 1.2, "-", "#2C394E");
          }
          continue;
        }

        for (let ly = eye.ey - eye.ery; ly <= eye.ey + eye.ery; ly += 0.85) {
          for (let lx = eye.ex - eye.erx; lx <= eye.ex + eye.erx; lx += 0.85) {
            const nx = (lx - eye.ex) / eye.erx;
            const ny = (ly - eye.ey) / eye.ery;
            const d = nx * nx + ny * ny;
            if (d <= 1.0) {
              setFace(lx, ly, d > 0.8 ? "%" : "@", d > 0.8 ? "#1B2433" : "#070B12");
            }
          }
        }

        // Specular catchlights
        const hx = eye.ex - 1.7 + lookX;
        const hy = eye.ey - 1.4 + lookY;
        setFace(hx, hy, "@", "#FFFFFF");
        setFace(hx + 1, hy, "#", "#E6F4FF");
        setFace(hx, hy + 1, "%", "#C8E6FF");

        if (Math.sin(state.t * 4.2 + eye.ex) > -0.3) {
          setFace(eye.ex + 1.9 + lookX * 0.5, eye.ey + 1.6 + lookY * 0.5, "*", "#8CCFFF");
        }
      }

      // Cute pink nose & w mouth
      setFace(-1.6, 3.2, "=", "#E88B9D");
      setFace(-0.6, 3.2, "@", "#F2A1B2");
      setFace(0.4, 3.2, "=", "#E88B9D");
      setFace(-2.1, 4.2, "\\", "#4F5D73");
      setFace(-0.6, 4.2, isHappy ? "o" : "w", "#6A788F");
      setFace(0.9, 4.2, "/", "#4F5D73");

      // Whiskers with gentle wiggle
      const wWig = Math.sin(state.t * 3.1) * 0.35;
      for (const side of [-1, 1]) {
        const wx0 = side * 14.5;
        const wx1 = side * 22.0;
        for (let i = 0; i < 3; i++) {
          const wy = 1.8 + i * 1.4;
          for (let s = 0; s <= 6; s++) {
            const f = s / 6;
            setFace(
              wx0 + (wx1 - wx0) * f,
              wy + (i - 1) * f * 0.8 + wWig * f,
              s % 2 === 0 ? "-" : "~",
              "rgba(190, 206, 222, 0.55)"
            );
          }
        }
      }

      // Paws: alternate gentle tap, and right paw waves up during "wave" or "happy"!
      const tapL = Math.max(0, Math.sin(state.t * 4.2)) * 0.55;
      const tapR = Math.max(0, Math.sin(state.t * 4.2 + Math.PI)) * 0.55;
      const isWaving = state.happyTimer > 0 || state.action === "wave";
      const waveLift = isWaving ? 4.2 + Math.sin(state.t * 9.5) * 0.8 : 0;
      const waveSway = isWaving ? Math.sin(state.t * 9.5) * 2.2 : 0;

      const paws = [
        { px: cx - 10.5 + motion.offsetX * 0.4, py: 30.8 - tapL + motion.pawDrop },
        {
          px: cx + 9.5 + motion.offsetX * 0.4 + waveSway,
          py: 30.8 - tapR - waveLift + motion.pawDrop,
        },
      ];

      for (const p of paws) {
        for (let r = Math.floor(p.py - 1.7); r <= Math.ceil(p.py + 1.7); r++) {
          for (let c = Math.floor(p.px - 3.6); c <= Math.ceil(p.px + 3.6); c++) {
            const dx = (c - p.px) / 3.6;
            const dy = (r - p.py) / 1.7;
            if (dx * dx + dy * dy <= 1.0) {
              setCell(c, r, dy > 0.4 ? "=" : "@", dy > 0.4 ? "#BDC7D4" : "#E5ECF3");
            }
          }
        }
        // Toe beans when waving up!
        if (isWaving && p === paws[1]) {
          setCell(p.px - 1, p.py - 0.1, "o", "#F2A1B2");
          setCell(p.px + 1, p.py - 0.1, "o", "#F2A1B2");
          setCell(p.px, p.py + 0.5, "@", "#E88B9D");
        } else {
          setCell(p.px - 1, p.py + 0.5, "|", "#8D99AA");
          setCell(p.px + 1, p.py + 0.5, "|", "#8D99AA");
        }
      }
    }

    function drawGiftBox() {
      const shakeX = state.boxShake > 0 ? Math.sin(state.t * 42) * state.boxShake * 1.4 : 0;
      const x0 = Math.round(15 + shakeX);
      const x1 = Math.round(70 + shakeX);
      const y0 = 32;
      const y1 = 43;
      const midX = Math.floor((x0 + x1) / 2);

      for (let c = x0 - 2; c <= x1 + 2; c++) {
        setCell(c, y0, "=", "#E8BD7C");
        setCell(c, y0 + 1, hash2(c, y0) > 0.4 ? "#" : "-", "#C8955A");
      }

      for (let r = y0 + 2; r <= y1; r++) {
        for (let c = x0; c <= x1; c++) {
          const isRibbon = Math.abs(c - midX) <= 3;
          const isEdge = c === x0 || c === x1 || r === y1;
          if (isEdge) {
            setCell(c, r, r === y1 ? "_" : "|", "#7C5838");
            continue;
          }

          if (isRibbon) {
            const shade = 0.85 + 0.15 * Math.cos((c - midX) * 0.6);
            setCell(c, r, r % 2 === 0 ? "%" : "#", rgb(228 * shade, 72 * shade, 82 * shade));
            continue;
          }

          const n = hash2(c * 0.9, r * 1.4);
          const shade = 0.72 + 0.25 * (1 - (r - y0) / (y1 - y0)) + (n - 0.5) * 0.18;
          const ch = r % 2 === 0 ? (n > 0.55 ? "#" : "=") : n > 0.6 ? "+" : "-";
          setCell(c, r, ch, rgb(212 * shade, 152 * shade, 88 * shade));
        }
      }

      // Red bow ribbon tail swaying subtly on bottom-left
      const bowBob = Math.sin(state.t * 3.0) * 0.35;
      const bow = [
        [8, 37 + bowBob, "/"], [9, 36 + bowBob, "/"], [10, 35, "#"], [11, 36, "\\"], [12, 37, "\\"],
        [7, 38 + bowBob, "#"], [8, 38, "%"], [9, 38, "="], [10, 38, "%"], [11, 38, "#"],
        [9, 39, "/"], [10, 39, "|"], [11, 39, "\\"], [12, 40, "\\"], [13, 41, "\\"],
        [7, 40 + bowBob, "/"], [6, 41 + bowBob, "/"], [14, 39, "-"], [15, 39, "-"],
      ];
      for (const [bc, br, ch] of bow) {
        setCell(bc + shakeX, br, ch, "#E66B75");
      }
    }

    function drawParticles() {
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const a = clamp(1 - p.age / p.life, 0, 1);
        setCell(p.x, p.y, p.ch, `rgba(${p.color[0]},${p.color[1]},${p.color[2]},${a.toFixed(2)})`);
      }
    }

    function renderToCanvas() {
      ctx.fillStyle = "#050911";
      ctx.fillRect(0, 0, W, H);
      ctx.font = "11px 'JetBrains Mono', Consolas, monospace";
      ctx.textBaseline = "top";

      let count = 0;
      for (let r = 0; r < ROWS; r++) {
        const py = r * CELL_H;
        const off = r * COLS;
        for (let c = 0; c < COLS; c++) {
          const ch = charBuf[off + c];
          if (ch === " ") continue;
          ctx.fillStyle = colorBuf[off + c];
          ctx.fillText(ch, c * CELL_W, py);
          count++;
        }
      }
      return count;
    }

    function computeMotion() {
      // Base breathing & gentle side sway
      let offsetX = Math.sin(state.t * 1.1) * 1.3 + state.smoothMouseX * 2.4;
      let offsetY = Math.sin(state.t * 2.1) * 0.85 + state.smoothMouseY * 1.0 + state.hopY;
      let tilt = Math.sin(state.t * 1.1) * 0.055 + state.smoothMouseX * 0.06;
      let pawDrop = 0;

      // Idle choreography overrides
      if (state.action === "peek") {
        const p = state.actionTime / state.actionDur; // 0..1
        // Duck down smoothly, pause shyly, pop right back up with a tiny bounce!
        let duck = 0;
        if (p < 0.35) {
          duck = Math.sin((p / 0.35) * (Math.PI * 0.5));
        } else if (p < 0.65) {
          duck = 1;
        } else {
          const u = (p - 0.65) / 0.35;
          duck = Math.cos(u * Math.PI * 0.5) - Math.sin(u * Math.PI) * 0.25;
        }
        offsetY += duck * 6.8;
        pawDrop = duck * 1.5;
        tilt += Math.sin(p * Math.PI * 2) * 0.04;
      } else if (state.action === "wiggle") {
        const env = Math.sin((state.actionTime / state.actionDur) * Math.PI);
        offsetX += Math.sin(state.t * 11.5) * 1.9 * env;
        tilt += Math.sin(state.t * 11.5) * 0.10 * env;
      } else if (state.action === "wave") {
        const env = Math.sin((state.actionTime / state.actionDur) * Math.PI);
        tilt += 0.06 * env;
        offsetY -= 0.7 * env;
      }

      if (state.happyTimer > 0) {
        tilt += Math.sin(state.t * 10) * 0.07;
      }

      return { offsetX, offsetY, tilt, pawDrop };
    }

    function update(dt) {
      state.t += dt;
      state.frames += 1;

      // Smooth cursor lean
      const tx = state.hasMouse ? state.mouseX : 0;
      const ty = state.hasMouse ? state.mouseY : 0;
      state.smoothMouseX = lerp(state.smoothMouseX, tx, Math.min(1, dt * 6));
      state.smoothMouseY = lerp(state.smoothMouseY, ty, Math.min(1, dt * 6));

      // Ambient snow
      for (let i = 0; i < bgSnow.length; i++) {
        const s = bgSnow[i];
        s.y += s.speed * dt;
        s.x += Math.sin(state.t * 0.9 + s.phase) * 0.8 * dt;
        if (s.y >= ROWS) {
          s.y = 0;
          s.x = Math.random() * COLS;
        }
      }

      // Blinking
      state.blinkTimer -= dt;
      if (state.blinkTimer <= 0) {
        state.blinking = 0.15;
        state.blinkTimer = 2.0 + Math.random() * 2.6;
      }
      if (state.blinking > 0) state.blinking -= dt;

      // Independent ear twitches
      state.leftEarTimer -= dt;
      if (state.leftEarTimer <= 0) {
        state.leftEarTwitch = 0.42;
        state.leftEarTimer = 3.2 + Math.random() * 4.2;
      }
      if (state.leftEarTwitch > 0) state.leftEarTwitch -= dt;

      state.rightEarTimer -= dt;
      if (state.rightEarTimer <= 0) {
        state.rightEarTwitch = 0.42;
        state.rightEarTimer = 4.0 + Math.random() * 4.8;
      }
      if (state.rightEarTwitch > 0) state.rightEarTwitch -= dt;

      // Idle action scheduler
      if (state.action === "idle") {
        state.actionTimer -= dt;
        if (state.actionTimer <= 0 && state.happyTimer <= 0) {
          const pool = ["peek", "wiggle", "wave"];
          state.action = pool[Math.floor(Math.random() * pool.length)];
          state.actionTime = 0;
          state.actionDur =
            state.action === "peek" ? 2.6 : state.action === "wave" ? 2.1 : 1.7;
          state.actionTimer = 4.2 + Math.random() * 3.8;
          if (state.action === "peek") {
            setTimeout(() => spawnPopSparkles(42.5, 22), 1850);
          }
        }
      } else {
        state.actionTime += dt;
        if (state.actionTime >= state.actionDur) {
          state.action = "idle";
        }
      }

      // Happy hop spring physics
      if (state.happyTimer > 0) state.happyTimer -= dt;
      state.hopVel += (-state.hopY * 90 - state.hopVel * 9.5) * dt;
      state.hopY += state.hopVel * dt;
      state.boxShake = Math.max(0, state.boxShake - dt * 2.8);

      // Floating particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.age += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96;
        if (p.age >= p.life) particles.splice(i, 1);
      }
    }

    function currentMood() {
      if (state.happyTimer > 0) return "HAPPY";
      if (state.action === "peek") return "PEEK";
      if (state.action === "wiggle") return "WIGGLE";
      if (state.action === "wave") return "WAVE";
      if (state.blinking > 0) return "BLINK";
      return "COZY";
    }

    function frame(now) {
      const dt = Math.min((now - state.last) / 1000, 0.05);
      state.last = now;

      update(dt);
      clearGrid();

      const motion = computeMotion();
      drawBackgroundTexture();
      drawWindow();
      drawOrnaments();
      drawTail();
      drawCat(motion);
      drawGiftBox();
      drawParticles();

      const glyphs = renderToCanvas();
      if (typeof opts.onFrame === "function" && state.frames % 6 === 0) {
        opts.onFrame({
          frame: state.frames,
          glyphs,
          time: state.t,
          mood: currentMood(),
          pets: state.pets,
        });
      }

      requestAnimationFrame(frame);
    }

    function triggerPet() {
      state.pets += 1;
      state.happyTimer = 2.2;
      state.hopVel = -26; // cute spring hop!
      state.boxShake = 1.0;
      spawnHeartsAndSparkles(42.5, 20, 9);
      if (typeof opts.onPet === "function") {
        opts.onPet(state.pets);
      }
    }

    canvas.addEventListener("pointermove", (e) => {
      const rect = canvas.getBoundingClientRect();
      state.mouseX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      state.mouseY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      state.hasMouse = true;
    });

    canvas.addEventListener("pointerleave", () => {
      state.hasMouse = false;
    });

    canvas.addEventListener("click", triggerPet);

    requestAnimationFrame(frame);

    return {
      pet: triggerPet,
    };
  }

  return { mount };
})();
