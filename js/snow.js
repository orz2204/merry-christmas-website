"use strict";

/*
 * ORZ Winter Lab — Subtle ambient background snow layer
 * Low-opacity, slow winter snowfall that stays out of the way.
 */

window.ORZSnow = (function () {
  function mount(canvas) {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const COUNT = 55;
    let width = 0;
    let height = 0;
    let flakes = [];

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function init() {
      resize();
      flakes = Array.from({ length: COUNT }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 0.8 + Math.random() * 1.4,
        vy: 14 + Math.random() * 24,
        vx: -6 + Math.random() * 12,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.18 + Math.random() * 0.35,
      }));
    }

    let last = performance.now();
    function tick(now) {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.vy * dt;
        f.x += (f.vx + Math.sin(now * 0.0007 + f.phase) * 8) * dt;

        if (f.y > height + 6) {
          f.y = -6;
          f.x = Math.random() * width;
        }
        if (f.x < -8) f.x = width + 6;
        if (f.x > width + 8) f.x = -6;

        ctx.fillStyle = `rgba(140, 207, 255, ${f.alpha.toFixed(2)})`;
        ctx.fillRect(f.x, f.y, f.r * 2, f.r * 2);
      }

      requestAnimationFrame(tick);
    }

    window.addEventListener("resize", resize);
    init();
    requestAnimationFrame(tick);
  }

  return { mount };
})();
