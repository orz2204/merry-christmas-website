"use strict";

/*
 * ORZ Winter Lab — Core 3D Point Cloud Engine
 * Deterministic PRNG, geometry primitives, flat typed-array cloud builder,
 * and 5x7 ASCII glyph bitmasks.
 */

window.ORZEngine = (function () {
  let seed = 7;

  function setSeed(s) {
    seed = s >>> 0;
  }

  function random() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  function rand(min, max) {
    return min + random() * (max - min);
  }

  function rotateY(p, angle) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
  }

  function spherePoints(center, radius, n) {
    const out = new Array(n);
    let i = 0;
    while (i < n) {
      const x = rand(-1, 1);
      const y = rand(-1, 1);
      const z = rand(-1, 1);
      const len2 = x * x + y * y + z * z;
      if (len2 === 0 || len2 > 1) continue;
      const inv = radius / Math.sqrt(len2);
      out[i++] = [
        center[0] + x * inv,
        center[1] + y * inv,
        center[2] + z * inv,
      ];
    }
    return out;
  }

  function boxSurface(size, n) {
    const [sx, sy, sz] = size;
    const areas = [sy * sz, sy * sz, sx * sz, sx * sz, sx * sy, sx * sy];
    const total = areas[0] + areas[1] + areas[2] + areas[3] + areas[4] + areas[5];

    const points = new Array(n);
    for (let i = 0; i < n; i++) {
      let choice = random() * total;
      let face = 0;
      for (; face < 5; face++) {
        choice -= areas[face];
        if (choice <= 0) break;
      }

      const p = [rand(-0.5, 0.5) * sx, rand(-0.5, 0.5) * sy, rand(-0.5, 0.5) * sz];
      const axis = face >> 1;
      const sign = face & 1 ? 1 : -1;
      p[axis] = (sign * size[axis]) / 2;

      points[i] = {
        p,
        nx: axis === 0 ? sign : 0,
        ny: axis === 1 ? sign : 0,
        nz: axis === 2 ? sign : 0,
      };
    }
    return points;
  }

  class CloudBuilder {
    constructor() {
      this.px = [];
      this.py = [];
      this.pz = [];
      this.cr = [];
      this.cg = [];
      this.cb = [];
      this.t0 = [];
    }

    addOne(x, y, z, r, g, b, time) {
      this.px.push(x);
      this.py.push(y);
      this.pz.push(z);
      this.cr.push(r < 0 ? 0 : r > 255 ? 255 : r);
      this.cg.push(g < 0 ? 0 : g > 255 ? 255 : g);
      this.cb.push(b < 0 ? 0 : b > 255 ? 255 : b);
      this.t0.push(time);
    }

    addMany(points, color, time) {
      const r = color[0];
      const g = color[1];
      const b = color[2];
      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        this.addOne(p[0], p[1], p[2], r, g, b, time);
      }
    }

    finish() {
      const count = this.px.length;
      let maxT = 0;
      const t0Arr = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        const t = this.t0[i];
        t0Arr[i] = t;
        if (t > maxT) maxT = t;
      }
      return {
        count,
        maxT,
        px: new Float32Array(this.px),
        py: new Float32Array(this.py),
        pz: new Float32Array(this.pz),
        cr: new Uint8Array(this.cr),
        cg: new Uint8Array(this.cg),
        cb: new Uint8Array(this.cb),
        t0: t0Arr,
      };
    }
  }

  // 5x7 ASCII glyph definitions
  const GLYPH_ROWS = {
    "0": [".###.", "#...#", "#..##", "#.#.#", "##..#", "#...#", ".###."],
    "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
    "#": [".#.#.", ".#.#.", "#####", ".#.#.", "#####", ".#.#.", ".#.#."],
    "$": ["..#..", ".####", "#.#..", ".###.", "..#.#", "####.", "..#.."],
    "%": ["##..#", "##..#", "...#.", "..#..", ".#...", "#..##", "#..##"],
    "&": [".##..", "#..#.", "#.#..", ".#...", "#.#.#", "#..#.", ".##.#"],
    "*": [".....", "#.#.#", ".###.", "#####", ".###.", "#.#.#", "....."],
    "+": [".....", "..#..", "..#..", "#####", "..#..", "..#..", "....."],
    "=": [".....", ".....", "#####", ".....", "#####", ".....", "....."],
    "@": [".###.", "#...#", "#.###", "#.#.#", "#.###", "#....", ".###."],
  };

  const GLYPH_CHARS = "01#$%&*+=@";

  function buildGlyphMasks(cw, ch) {
    const masks = new Array(GLYPH_CHARS.length);
    for (let g = 0; g < GLYPH_CHARS.length; g++) {
      const rows = GLYPH_ROWS[GLYPH_CHARS[g]];
      const mask = new Uint8Array(cw * ch);
      for (let py = 0; py < ch; py++) {
        const row = rows[py];
        for (let px = 0; px < cw; px++) {
          mask[py * cw + px] = row[px] === "#" ? 1 : 0;
        }
      }
      masks[g] = mask;
    }
    return masks;
  }

  return {
    setSeed,
    random,
    rand,
    rotateY,
    spherePoints,
    boxSurface,
    CloudBuilder,
    buildGlyphMasks,
  };
})();
