/**
 * Инициализация визитки из window.CARD_CONFIG, рендеринг иконок соцсетей,
 * модальное окно единого QR-кода и экспорт в PNG / SVG.
 */
(() => {
  const ICONS = {
    telegram: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21.5 4.5 2.8 11.7c-.8.3-.8 1.4.1 1.7l4.7 1.5 1.8 5.4c.2.7 1.1.9 1.6.4l2.7-2.7 4.9 3.6c.7.5 1.7.1 1.9-.7L22.9 5.8c.2-.9-.6-1.6-1.4-1.3Z"/><path d="m7.6 14.9 10.6-6.8-8.1 8.4"/></svg>`,
    instagram: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r="0.8" fill="currentColor" stroke="none"/></svg>`,
    whatsapp: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 11.8a8.5 8.5 0 0 1-12.5 7.5L3.5 20.5l1.3-4.3A8.5 8.5 0 1 1 20.5 11.8Z"/><path d="M9.3 8.9c.2-.4.4-.4.7-.4h.5c.2 0 .4.1.5.4l.7 1.7c.1.3 0 .5-.2.7l-.5.6c-.1.2-.1.4 0 .6a6.4 6.4 0 0 0 2.6 2.3c.2.1.4.1.6-.1l.7-.7c.2-.2.4-.3.7-.2l1.6.7c.3.1.4.3.4.6 0 .7-.4 1.4-1.1 1.7-.6.3-1.4.3-2.3 0-2.5-.8-4.7-2.9-5.8-5.3-.5-1.1-.5-2-.1-2.6Z"/></svg>`,
    artstation: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 16.4 5.9 20a1.5 1.5 0 0 0 1.2.6h9.6l-2.3-4.2H3.5Z"/><path d="m12.3 4.2-6.8 11.7h11.3L12.3 4.2Z"/><path d="m14.8 4.4 5.8 10.2c.4.7.4 1.6 0 2.3L18.9 20l-4.1-7.4"/></svg>`,
    facebook: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h-2.5A4.5 4.5 0 0 0 8 7.5V10H5v4h3v7h4v-7h3.2l.8-4H12V7.5a1.5 1.5 0 0 1 1.5-1.5H15V3Z"/></svg>`,
    default: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>`,
  };

  const config = window.CARD_CONFIG || {};

  const nameEl = document.getElementById("card-name");
  const roleEl = document.getElementById("card-role");
  const sealEl = document.getElementById("seal-kanji");
  const kanjiSubEl = document.getElementById("kanji-subtitle");
  const socialsContainer = document.getElementById("social-links");
  const toastEl = document.getElementById("toast");

  if (config.name && nameEl) {
    nameEl.textContent = config.name;
    document.title = `${config.name} · Визитка`;
  }
  if (typeof config.role === "string" && roleEl) {
    roleEl.textContent = config.role;
    roleEl.hidden = !config.role.trim();
  }
  if (config.sealKanji && sealEl) {
    sealEl.textContent = config.sealKanji;
  }
  if (typeof config.kanjiSubtitle === "string" && kanjiSubEl) {
    kanjiSubEl.textContent = config.kanjiSubtitle;
    kanjiSubEl.hidden = !config.kanjiSubtitle.trim();
  }

  // Безопасная отрисовка ссылок на соцсети
  if (socialsContainer && Array.isArray(config.socials)) {
    const fragment = document.createDocumentFragment();
    let idx = 0;
    for (const item of config.socials) {
      if (!item || item.enabled === false || !item.url) continue;

      const link = document.createElement("a");
      link.className = "social-blade";
      link.href = item.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.style.setProperty("--stagger", String(idx));

      const iconWrap = document.createElement("span");
      iconWrap.className = "social-blade__icon";
      iconWrap.innerHTML = ICONS[item.id] || ICONS.default;

      const meta = document.createElement("span");
      meta.className = "social-blade__meta";

      const label = document.createElement("span");
      label.className = "social-blade__label";
      label.textContent = item.label || item.id;
      meta.appendChild(label);

      if (item.handle) {
        const handle = document.createElement("span");
        handle.className = "social-blade__handle";
        handle.textContent = item.handle;
        meta.appendChild(handle);
      }

      const arrow = document.createElement("span");
      arrow.className = "social-blade__arrow";
      arrow.setAttribute("aria-hidden", "true");
      arrow.textContent = "↗";

      link.append(iconWrap, meta, arrow);
      fragment.appendChild(link);
      idx += 1;
    }
    socialsContainer.appendChild(fragment);
  }

  let toastTimer = 0;
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.classList.remove("is-visible");
    }, 2200);
  }

  function getDefaultUrl() {
    if (config.qrTargetUrl && config.qrTargetUrl.trim()) {
      return config.qrTargetUrl.trim();
    }
    return window.location.href;
  }

  // Копирование ссылки визитки
  const copyBtn = document.getElementById("copy-link-btn");
  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      const targetUrl = getDefaultUrl();
      try {
        await navigator.clipboard.writeText(targetUrl);
        showToast("Ссылка на визитку скопирована");
      } catch {
        showToast("Скопируйте адрес из строки браузера");
      }
    });
  }

  // Модальное окно QR-кода
  const modal = document.getElementById("qr-modal");
  const openQrBtn = document.getElementById("open-qr-btn");
  const closeQrBtn = document.getElementById("close-qr-btn");
  const qrInput = document.getElementById("qr-url-input");
  const qrPreview = document.getElementById("qr-preview");
  const downloadPngBtn = document.getElementById("download-png-btn");
  const downloadSvgBtn = document.getElementById("download-svg-btn");

  let currentSvg = "";

  function renderQr(url) {
    if (!qrPreview || !window.ZenQR) return;
    const value = (url || "").trim() || getDefaultUrl();
    try {
      currentSvg = window.ZenQR.toSvg(value, {
        quietZone: 4,
        fg: "#0a0a0e",
        bg: "#f4efe6",
      });
      qrPreview.innerHTML = currentSvg;
    } catch (err) {
      currentSvg = "";
      qrPreview.textContent = err.message || "Не удалось сгенерировать QR";
    }
  }

  function openModal() {
    if (!modal || !qrInput) return;
    qrInput.value = getDefaultUrl();
    renderQr(qrInput.value);
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    closeQrBtn?.focus();
  }

  function closeModal() {
    if (!modal) return;
    modal.hidden = true;
    document.body.style.overflow = "";
    openQrBtn?.focus();
  }

  openQrBtn?.addEventListener("click", openModal);
  closeQrBtn?.addEventListener("click", closeModal);
  modal?.addEventListener("click", (e) => {
    if (
      e.target instanceof HTMLElement &&
      e.target.hasAttribute("data-close-modal")
    ) {
      closeModal();
    }
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal && !modal.hidden) {
      closeModal();
    }
  });
  qrInput?.addEventListener("input", () => {
    renderQr(qrInput.value);
  });

  // Скачивание SVG
  downloadSvgBtn?.addEventListener("click", () => {
    if (!currentSvg) return;
    const blob = new Blob([currentSvg], {
      type: "image/svg+xml;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "dark-zen-card-qr.svg";
    a.click();
    URL.revokeObjectURL(url);
    showToast("QR-код сохранён в SVG");
  });

  // Скачивание высокочёткого PNG (1024x1024)
  downloadPngBtn?.addEventListener("click", () => {
    if (!window.ZenQR || !qrInput) return;
    const value = qrInput.value.trim() || getDefaultUrl();
    try {
      const { size, modules } = window.ZenQR.generateMatrix(value);
      const quiet = 4;
      const total = size + quiet * 2;
      const outSize = 1024;
      const scale = Math.floor(outSize / total);
      const canvasSize = total * scale;

      const c = document.createElement("canvas");
      c.width = canvasSize;
      c.height = canvasSize;
      const cx = c.getContext("2d");
      if (!cx) return;

      cx.fillStyle = "#f4efe6";
      cx.fillRect(0, 0, canvasSize, canvasSize);
      cx.fillStyle = "#0a0a0e";

      for (let r = 0; r < size; r += 1) {
        for (let col = 0; col < size; col += 1) {
          if (modules[r][col]) {
            cx.fillRect(
              (col + quiet) * scale,
              (r + quiet) * scale,
              scale,
              scale,
            );
          }
        }
      }

      const pngUrl = c.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = pngUrl;
      a.download = "dark-zen-card-qr.png";
      a.click();
      showToast("QR-код сохранён в PNG");
    } catch (err) {
      showToast(err.message || "Ошибка экспорта PNG");
    }
  });
})();
