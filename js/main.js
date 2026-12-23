"use strict";

/*
 * ORZ Winter Lab — Entry point
 * Boots terminal sequence, mounts scenic 3D tree, animated ASCII cat,
 * steaming hot ASCII coffee, ambient snow, and direct email message form.
 */

(function () {
  const BOOT_LINES = [
    { text: "ORZ SYSTEMS [Christmas Edition]", cls: "boot-prompt", delay: 90 },
    { text: "--------------------------------", cls: "boot-rule", delay: 110 },
    { text: "", cls: "", delay: 80 },
    { text: "Initializing Christmas Environment...", cls: "", delay: 200 },
    { text: "", cls: "", delay: 90 },
    { ok: "[ OK ] ", text: "Kernel loaded", delay: 140 },
    { ok: "[ OK ] ", text: "Winter night sky & aurora initialized", delay: 140 },
    { ok: "[ OK ] ", text: "Santa sleigh trajectory locked", delay: 150 },
    { ok: "[ OK ] ", text: "Christmas tree & gifts rendered", delay: 150 },
    { ok: "[ OK ] ", text: "Warm wishes compiled", delay: 160 },
    { text: "", cls: "", delay: 110 },
    { text: "All systems operational.", cls: "muted", delay: 200 },
    { text: "", cls: "", delay: 80 },
    { text: "> MERRY CHRISTMAS!", cls: "boot-prompt", delay: 120 },
  ];

  let toastTimer = null;
  function showToast(title, message) {
    const toastEl = document.getElementById("toast");
    if (!toastEl) return;
    toastEl.innerHTML = "";
    const t = document.createElement("div");
    t.className = "toast-title";
    t.textContent = title;
    const m = document.createElement("div");
    m.textContent = message;
    toastEl.appendChild(t);
    toastEl.appendChild(m);
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 4200);
  }

  function runBootSequence() {
    const logEl = document.getElementById("bootLog");
    if (!logEl) return;

    const prefersReduced =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function createLine(item) {
      const span = document.createElement("span");
      span.className = `boot-line ${item.cls || ""}`.trim();
      if (item.ok) {
        const okSpan = document.createElement("span");
        okSpan.className = "boot-ok";
        okSpan.textContent = item.ok;
        span.appendChild(okSpan);
      }
      span.appendChild(document.createTextNode(item.text || "\u00a0"));
      return span;
    }

    if (prefersReduced) {
      BOOT_LINES.forEach((item) => logEl.appendChild(createLine(item)));
      const cur = document.createElement("span");
      cur.className = "cursor blink";
      logEl.lastChild.appendChild(cur);
      return;
    }

    let elapsed = 60;
    BOOT_LINES.forEach((item, idx) => {
      elapsed += item.delay;
      setTimeout(() => {
        const line = createLine(item);
        logEl.appendChild(line);
        if (idx === BOOT_LINES.length - 1) {
          const cur = document.createElement("span");
          cur.className = "cursor blink";
          line.appendChild(cur);
        }
      }, elapsed);
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    runBootSequence();

    // Ambient subtle background snow
    window.ORZSnow.mount(document.getElementById("snowCanvas"));

    // Scenic 3D Christmas tree with flying Santa sleigh & winter night sky
    const modeTag = document.getElementById("modeTag");
    const particleStat = document.getElementById("particleStat");
    const tree = window.ORZChristmasTree.mount(
      document.getElementById("treeCanvas"),
      {
        onModeChange(mode) {
          if (modeTag) {
            modeTag.textContent = `[MODE: ${mode.toUpperCase()}]`;
          }
        },
      }
    );
    if (particleStat && tree) {
      particleStat.textContent = `Rendering ${tree.particleCount.toLocaleString("en-US")}+ particles...`;
    }

    // Cute animated ASCII cat peeking out of a gift box
    const catStat = document.getElementById("catStat");
    const catMoodTag = document.getElementById("catMoodTag");
    const catPetCount = document.getElementById("catPetCount");
    if (window.ORZAsciiCat) {
      window.ORZAsciiCat.mount(document.getElementById("catCanvas"), {
        onFrame(info) {
          if (catStat) {
            catStat.textContent = `frame ${info.frame}  glyphs ${info.glyphs.toLocaleString("en-US")}  t ${info.time.toFixed(2)}s`;
          }
          if (catMoodTag) {
            catMoodTag.textContent = `[MOOD: ${info.mood}]`;
          }
        },
        onPet(pets) {
          if (catPetCount) catPetCount.textContent = String(pets);
          showToast("PURR~ ♥", `Meow! Merry Christmas! (pets: ${pets})`);
        },
      });
    }

    // Steaming hot ASCII coffee mug
    const coffeeTemp = document.getElementById("coffeeTemp");
    const coffeeSips = document.getElementById("coffeeSips");
    if (window.ORZAsciiCoffee) {
      window.ORZAsciiCoffee.mount(document.getElementById("coffeeCanvas"), {
        onBrew(info) {
          if (coffeeTemp) coffeeTemp.textContent = `${info.tempC}°C`;
          if (coffeeSips) coffeeSips.textContent = String(info.sips);
          showToast("CAFFEINE BOOST ☕", `Freshly swirled! Steam rising at ${info.tempC}°C.`);
        },
      });
    }

    // Interactive gift box wish reveal (between Hero & ASCII Cat)
    const giftTrigger = document.getElementById("giftTrigger");
    const wishCard = document.getElementById("wishCard");
    const wishClose = document.getElementById("wishClose");
    const wishBadge = document.getElementById("wishBadge");

    if (giftTrigger && wishCard) {
      giftTrigger.addEventListener("click", () => {
        giftTrigger.hidden = true;
        wishCard.hidden = false;
        giftTrigger.setAttribute("aria-expanded", "true");
        if (wishBadge) wishBadge.textContent = "OPENED";
        showToast("GIFT OPENED ♥", "Merry Christmas! 😑👩‍🦽");
      });
    }

    if (wishClose && giftTrigger && wishCard) {
      wishClose.addEventListener("click", () => {
        wishCard.hidden = true;
        giftTrigger.hidden = false;
        giftTrigger.setAttribute("aria-expanded", "false");
        if (wishBadge) wishBadge.textContent = "LOCKED";
      });
    }

    // Top anonymous message form -> dev1.2204.sudo@gmail.com
    if (window.ORZMessageForm) {
      window.ORZMessageForm.mount({
        onSent() {
          showToast("MESSAGE SENT", "Lời nhắn ẩn danh đã được gửi tới orz.");
        },
      });
    }
  });
})();
