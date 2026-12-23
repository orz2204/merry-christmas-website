"use strict";

/*
 * ORZ Winter Lab — Steaming Hot ASCII Coffee Mug
 * Rising curls of ASCII steam, gently rippling crema, winter mug + saucer.
 * Click the mug to swirl & release an extra burst of warm steam!
 */

window.ORZAsciiCoffee = (function () {
  const COLS = 54;
  const ROWS = 30;
  const CELL_W = 8;
  const CELL_H = 12;
  const W = COLS * CELL_W; // 432
  const H = ROWS * CELL_H; // 360

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function rgb(r, g, b) {
    return `rgb(${r | 0},${g | 0},${b | 0})`;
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

    // Steam particles rising from the hot coffee surface
    const steam = [];
    function spawnSteam(burst) {
      const n = burst ? 10 : 1;
      for (let i = 0; i < n; i++) {
        steam.push({
          x: 24 + (Math.random() - 0.5) * (burst ? 14 : 11),
          y: 12.2,
          vy: -(3.2 + Math.random() * (burst ? 3.2 : 1.9)),
          phase: Math.random() * Math.PI * 2,
          freq: 2.2 + Math.random() * 1.4,
          amp: 0.7 + Math.random() * 0.9,
          life: 2.2 + Math.random() * 1.1,
          age: 0,
        });
      }
    }

    const state = {
      t: 0,
      last: performance.now(),
      spawnAcc: 0,
      swirlTimer: 0,
      sips: 0,
      tempC: 84,
    };

    function drawDesk() {
      for (let c = 2; c < COLS - 2; c++) {
        const ch = c % 4 === 0 ? "=" : "-";
        setCell(c, 26, ch, "rgba(76, 98, 122, 0.55)");
      }
    }

    function drawSaucer() {
      const cx = 24;
      const y = 24.4;
      // Wide saucer
      for (let c = cx - 15; c <= cx + 15; c++) {
        const nx = (c - cx) / 15;
        const rim = Math.abs(nx) > 0.85;
        setCell(c, y, rim ? "_" : "=", rim ? "#95A8BE" : "#B8C7D9");
        if (Math.abs(nx) < 0.78) {
          setCell(c, y + 1, "-", "#6F839A");
        }
      }

      // Little metallic spoon resting on the right side of saucer
      const spoon = [
        [35, 24, "/"], [36, 23, "/"], [37, 22, "/"], [38, 22, ")"], [39, 22, "="],
      ];
      for (const [sc, sr, ch] of spoon) {
        setCell(sc, sr, ch, "#8CCFFF");
      }
    }

    function drawMug() {
      const x0 = 13;
      const x1 = 35;
      const y0 = 13;
      const y1 = 23;
      const cx = (x0 + x1) * 0.5;
      const rx = (x1 - x0) * 0.5;

      // Top rim ellipse + hot coffee liquid surface
      for (let c = x0; c <= x1; c++) {
        const nx = (c - cx) / rx;
        if (Math.abs(nx) > 1) continue;
        // Back rim
        setCell(c, y0 - 1, Math.abs(nx) > 0.7 ? "." : "_", "#DCE6F1");
        // Coffee liquid inside rim
        if (Math.abs(nx) < 0.9) {
          const swirlSpeed = state.swirlTimer > 0 ? 9.0 : 2.2;
          const wave = Math.sin(c * 0.8 + state.t * swirlSpeed);
          const ch = wave > 0.55 ? "~" : wave < -0.5 ? "=" : "#";
          const warm = 0.78 + 0.22 * wave;
          // Rich espresso + golden crema tint
          setCell(c, y0, ch, rgb(168 * warm, 102 * warm, 62 * warm));
        }
        // Front rim
        setCell(c, y0 + 1, Math.abs(nx) > 0.75 ? "'" : "-", "#DCE6F1");
      }

      // Mug body (soft ceramic ice-blue/slate)
      for (let r = y0 + 2; r <= y1; r++) {
        const taper = r > y1 - 2 ? (r - (y1 - 2)) * 1 : 0;
        for (let c = x0 + taper; c <= x1 - taper; c++) {
          const nx = (c - cx) / rx;
          if (c === x0 + taper || c === x1 - taper) {
            setCell(c, r, c < cx ? "|" : "|", "#9FB4CB");
            continue;
          }
          if (r === y1) {
            setCell(c, r, "_", "#7D93AC");
            continue;
          }

          // Subtle shading across cylinder
          const shade = clamp(0.88 - Math.pow(nx + 0.2, 2) * 0.45, 0.38, 1);
          const ch =
            shade > 0.78 ? "#" : shade > 0.60 ? "=" : shade > 0.48 ? "-" : ":";
          setCell(c, r, ch, rgb(176 * shade + 24, 198 * shade + 22, 224 * shade + 18));
        }
      }

      // Cute festive stripe & C++ / orz label on the mug
      for (let c = x0 + 2; c <= x1 - 2; c++) {
        setCell(c, y0 + 3, c % 2 === 0 ? "*" : "-", "#E66B75");
        setCell(c, y1 - 2, c % 2 === 0 ? "-" : "+", "#A6E3A1");
      }

      const label = " C++ ";
      const startC = Math.round(cx - label.length * 0.5);
      for (let i = 0; i < label.length; i++) {
        const ch = label[i];
        if (ch !== " ") {
          setCell(startC + i, y0 + 6, ch, "#FFD46A");
        }
      }

      // Ceramic handle on the right
      const handle = [
        [x1 + 1, y0 + 3, "\\"], [x1 + 2, y0 + 3, "_"], [x1 + 3, y0 + 4, "\\"],
        [x1 + 4, y0 + 5, ")"], [x1 + 4, y0 + 6, ")"], [x1 + 4, y0 + 7, ")"],
        [x1 + 3, y0 + 8, "/"], [x1 + 2, y0 + 9, "_"], [x1 + 1, y0 + 9, "/"],
      ];
      for (const [hc, hr, ch] of handle) {
        setCell(hc, hr, ch, "#B8C7D9");
      }
    }

    function drawSteam() {
      const chars = ["(", "~", ")", "s", "S", ".", "`"];
      for (let i = 0; i < steam.length; i++) {
        const s = steam[i];
        const p = s.age / s.life;
        const x = s.x + Math.sin(s.age * s.freq + s.phase) * s.amp * (0.4 + p);
        const alpha = clamp(Math.sin(p * Math.PI) * 0.85, 0, 1);
        const chIdx = Math.min(chars.length - 1, Math.floor(p * chars.length));
        const ch = p > 0.78 ? "." : chars[chIdx];
        setCell(x, s.y, ch, `rgba(218, 234, 248, ${alpha.toFixed(2)})`);
      }
    }

    function drawAmbientSparks() {
      // Soft tiny warmth dots near the mug
      const pts = [
        [9, 10, 0.2], [38, 11, 1.5], [14, 6, 2.7], [34, 5, 3.8],
      ];
      for (const [px, py, ph] of pts) {
        const tw = Math.sin(state.t * 2.1 + ph);
        if (tw > 0.2) {
          setCell(px, py, tw > 0.75 ? "*" : ".", "rgba(255, 212, 106, 0.55)");
        }
      }
    }

    function renderToCanvas() {
      ctx.fillStyle = "#050911";
      ctx.fillRect(0, 0, W, H);
      ctx.font = "11px 'JetBrains Mono', Consolas, monospace";
      ctx.textBaseline = "top";

      for (let r = 0; r < ROWS; r++) {
        const py = r * CELL_H;
        const off = r * COLS;
        for (let c = 0; c < COLS; c++) {
          const ch = charBuf[off + c];
          if (ch === " ") continue;
          ctx.fillStyle = colorBuf[off + c];
          ctx.fillText(ch, c * CELL_W, py);
        }
      }
    }

    function update(dt) {
      state.t += dt;
      if (state.swirlTimer > 0) state.swirlTimer -= dt;

      // Spawn steady curling steam
      state.spawnAcc += dt;
      const interval = state.swirlTimer > 0 ? 0.08 : 0.16;
      while (state.spawnAcc >= interval) {
        state.spawnAcc -= interval;
        spawnSteam(false);
      }

      for (let i = steam.length - 1; i >= 0; i--) {
        const s = steam[i];
        s.age += dt;
        s.y += s.vy * dt;
        if (s.age >= s.life || s.y < 0.5) {
          steam.splice(i, 1);
        }
      }
    }

    function frame(now) {
      const dt = Math.min((now - state.last) / 1000, 0.05);
      state.last = now;

      update(dt);
      clearGrid();
      drawAmbientSparks();
      drawDesk();
      drawSaucer();
      drawMug();
      drawSteam();
      renderToCanvas();

      requestAnimationFrame(frame);
    }

    canvas.addEventListener("click", () => {
      state.sips += 1;
      state.swirlTimer = 1.6;
      state.tempC = Math.min(92, state.tempC + 2);
      spawnSteam(true);
      if (typeof opts.onBrew === "function") {
        opts.onBrew({ sips: state.sips, tempC: state.tempC });
      }
    });

    // Seed initial steam so it's steaming immediately on load
    for (let i = 0; i < 14; i++) {
      spawnSteam(false);
      steam[steam.length - 1].age = Math.random() * 1.6;
      steam[steam.length - 1].y = 12 - steam[steam.length - 1].age * 3.8;
    }

    requestAnimationFrame(frame);
  }

  return { mount };
})();
