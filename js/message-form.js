"use strict";

/*
 * ORZ Winter Lab — Anonymous Message Sender for GitHub Pages
 * Visitors only type a message and hit Send — NO email, NO name, NO login needed.
 * Delivered straight to dev1.2204.sudo@gmail.com via FormSubmit AJAX.
 */

window.ORZMessageForm = (function () {
  const TARGET_EMAIL = "dev1.2204.sudo@gmail.com";
  const ENDPOINT = `https://formsubmit.co/ajax/${TARGET_EMAIL}`;

  function mount(options) {
    const opts = options || {};
    const form = document.getElementById("msgForm");
    if (!form) return;

    const nameInput = document.getElementById("msgName");
    const bodyInput = document.getElementById("msgBody");
    const submitBtn = document.getElementById("msgSubmit");
    const statusEl = document.getElementById("msgStatus");

    function setStatus(text, kind) {
      if (!statusEl) return;
      statusEl.textContent = text;
      statusEl.className = `msg-status ${kind || ""}`.trim();
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();

      const name = (nameInput ? nameInput.value : "").trim() || "Anonymous";
      const message = (bodyInput.value || "").trim();
      if (!message) {
        setStatus("[ERR] Nội dung lời nhắn không được để trống.", "err");
        bodyInput.focus();
        return;
      }

      if (window.location.protocol === "file:") {
        setStatus(
          "[INFO] Mở qua GitHub Pages (https://...) để gửi trực tiếp.",
          "info"
        );
        return;
      }

      submitBtn.disabled = true;
      setStatus("[...] Đang gửi lời nhắn...", "info");

      const formData = new FormData();
      formData.append("sender", name);
      formData.append("message", message);
      formData.append("_subject", `[ORZ Winter Lab] Lời nhắn từ ${name}`);
      formData.append("_captcha", "false");
      formData.append("_template", "table");

      try {
        const res = await fetch(ENDPOINT, {
          method: "POST",
          headers: { Accept: "application/json" },
          body: formData,
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.message || `HTTP ${res.status}`);
        }

        if (data.success === "true" || data.success === true) {
          setStatus("[ OK ] Đã gửi ẩn danh thành công! Cảm ơn bạn ♥", "ok");
          form.reset();
          if (typeof opts.onSent === "function") opts.onSent();
        } else {
          setStatus(
            "[INFO] Đã gửi yêu cầu — kiểm tra inbox/spam của dev1.2204.sudo@gmail.com lần đầu để bấm Activate Form.",
            "info"
          );
        }
      } catch (err) {
        setStatus(
          `[ERR] Chưa gửi được (${err.message || "network error"}). Thử lại sau nhé.`,
          "err"
        );
      } finally {
        submitBtn.disabled = false;
      }
    });
  }

  return { mount };
})();
