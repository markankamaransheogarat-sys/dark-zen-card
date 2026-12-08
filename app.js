/**
 * Инициализация визитки из window.CARD_CONFIG, 3D-наклон и блики карточки,
 * смена дзэн-кандзи, синтез медитативного звука (Web Audio API) и экспорт QR-кода.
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
  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  const cardEl = document.getElementById("zen-card");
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
  const bladeElements = [];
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
      bladeElements.push(link);
      idx += 1;
    }
    socialsContainer.appendChild(fragment);
  }

  // --- 3D-наклон и золотой блик по движению курсора ---
  if (cardEl && !reducedMotion && window.matchMedia("(hover: hover)").matches) {
    let targetRx = 0;
    let targetRy = 0;
    let currentRx = 0;
    let currentRy = 0;
    let rafTilt = 0;

    const tickTilt = () => {
      currentRx += (targetRx - currentRx) * 0.1;
      currentRy += (targetRy - currentRy) * 0.1;
      cardEl.style.setProperty("--tilt-x", `${currentRx.toFixed(2)}deg`);
      cardEl.style.setProperty("--tilt-y", `${currentRy.toFixed(2)}deg`);

      if (
        Math.abs(targetRx - currentRx) > 0.02 ||
        Math.abs(targetRy - currentRy) > 0.02
      ) {
        rafTilt = window.requestAnimationFrame(tickTilt);
      } else {
        rafTilt = 0;
      }
    };

    const startTiltLoop = () => {
      if (!rafTilt) rafTilt = window.requestAnimationFrame(tickTilt);
    };

    cardEl.addEventListener("pointermove", (e) => {
      const rect = cardEl.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      targetRy = (px - 0.5) * 8.5;
      targetRx = (0.5 - py) * 7;
      cardEl.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
      cardEl.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
      startTiltLoop();
    });

    cardEl.addEventListener("pointerleave", () => {
      targetRx = 0;
      targetRy = 0;
      cardEl.style.setProperty("--mx", "50%");
      cardEl.style.setProperty("--my", "22%");
      startTiltLoop();
    });

    for (const blade of bladeElements) {
      blade.addEventListener("pointermove", (e) => {
        const r = blade.getBoundingClientRect();
        const bx = ((e.clientX - r.left) / r.width) * 100;
        const by = ((e.clientY - r.top) / r.height) * 100;
        blade.style.setProperty("--bx", `${bx.toFixed(1)}%`);
        blade.style.setProperty("--by", `${by.toFixed(1)}%`);
      });
    }
  }

  // --- Плавная смена созерцательных кандзи-фраз ---
  if (kanjiSubEl && !kanjiSubEl.hidden && !reducedMotion) {
    const baseText = kanjiSubEl.textContent.trim();
    const phrases = [
      baseText,
      "諸行無常 · 静寂",
      "空即是色 · 墨",
      "明鏡止水 · 禅",
      "涅槃寂静 · 無",
    ];
    let pIdx = 0;
    window.setInterval(() => {
      pIdx = (pIdx + 1) % phrases.length;
      kanjiSubEl.classList.add("is-morphing");
      window.setTimeout(() => {
        kanjiSubEl.textContent = phrases[pIdx];
        kanjiSubEl.classList.remove("is-morphing");
      }, 360);
    }, 4600);
  }

  // --- Процедурный Dark Zen эмбиент (Web Audio API, без внешних файлов) ---
  const soundBtn = document.getElementById("sound-toggle-btn");
  const soundLabel = document.getElementById("sound-label");
  let audioState = null;

  function stopZenAudio() {
    if (!audioState) return;
    const { ctx, master, chimeTimer, oscs } = audioState;
    window.clearInterval(chimeTimer);
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.35);
    window.setTimeout(() => {
      for (const o of oscs) {
        try {
          o.stop();
        } catch {}
      }
      ctx.close().catch(() => {});
    }, 900);
    audioState = null;
    window.ZenScene?.setAudioEnergy(0);
    soundBtn?.classList.remove("is-playing");
    soundBtn?.setAttribute("aria-pressed", "false");
    if (soundLabel) soundLabel.textContent = "Звук";
  }

  function strikeSingingBowl(ctx, destination) {
    if (document.visibilityState === "hidden") return;
    const now = ctx.currentTime + 0.03;
    const harmonics = [
      { freq: 272.2, peak: 0.042, dur: 5.4 },
      { freq: 408.3, peak: 0.022, dur: 4.5 },
      { freq: 544.4, peak: 0.012, dur: 3.6 },
    ];
    for (const h of harmonics) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(h.freq, now);
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(h.peak, now + 0.18);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + h.dur - 0.15);
      gain.gain.linearRampToValueAtTime(0, now + h.dur);
      osc.connect(gain);
      gain.connect(destination);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
      osc.start(now);
      osc.stop(now + h.dur + 0.05);
    }
  }

  function startZenAudio() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      showToast("Браузер не поддерживает Web Audio");
      return;
    }

    let ctx;
    try {
      ctx = new AudioCtx({ latencyHint: "playback" });
    } catch {
      ctx = new AudioCtx();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    // Лимитер/компрессор исключает клиппинг и хрипы на любых динамиках
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.setValueAtTime(-16, ctx.currentTime);
    limiter.knee.setValueAtTime(18, ctx.currentTime);
    limiter.ratio.setValueAtTime(6, ctx.currentTime);
    limiter.attack.setValueAtTime(0.01, ctx.currentTime);
    limiter.release.setValueAtTime(0.25, ctx.currentTime);
    limiter.connect(ctx.destination);

    const master = ctx.createGain();
    master.gain.setValueAtTime(0, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0.32, ctx.currentTime + 1.8);
    master.connect(limiter);

    // Мягкий срез высоких без резонансного «скрипа»
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(520, ctx.currentTime);
    filter.Q.setValueAtTime(0.5, ctx.currentTime);
    filter.connect(master);

    const droneMix = ctx.createGain();
    droneMix.gain.setValueAtTime(0.92, ctx.currentTime);
    droneMix.connect(filter);

    // Чистые синусоидальные обертоны (частота ОМ 136.1 Гц + квинта + октава)
    const oscs = [];
    const droneLayers = [
      { freq: 136.1, amp: 0.07 },
      { freq: 204.15, amp: 0.032 },
      { freq: 272.2, amp: 0.018 },
    ];
    for (const layer of droneLayers) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(layer.freq, ctx.currentTime);
      g.gain.setValueAtTime(layer.amp, ctx.currentTime);
      osc.connect(g);
      g.connect(droneMix);
      osc.start();
      oscs.push(osc);
    }

    // Плавное дыхание громкости дрона (без ухода master.gain в минус)
    const breathGain = ctx.createGain();
    breathGain.gain.setValueAtTime(0.08, ctx.currentTime);
    const lfo = ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.setValueAtTime(0.11, ctx.currentTime);
    lfo.connect(breathGain);
    breathGain.connect(droneMix.gain);
    lfo.start();
    oscs.push(lfo);

    // Первый удар поющей чаши + мягкий интервал
    strikeSingingBowl(ctx, master);
    const chimeTimer = window.setInterval(() => {
      if (ctx.state === "running" && document.visibilityState === "visible") {
        strikeSingingBowl(ctx, master);
        window.ZenScene?.spawnRipple(
          window.innerWidth * 0.5,
          window.innerHeight * 0.46,
          1.35,
        );
      }
    }, 7200);

    audioState = { ctx, master, chimeTimer, oscs };
    window.ZenScene?.setAudioEnergy(0.75);
    window.ZenScene?.spawnRipple(
      window.innerWidth * 0.5,
      window.innerHeight * 0.46,
      1.45,
    );
    soundBtn?.classList.add("is-playing");
    soundBtn?.setAttribute("aria-pressed", "true");
    if (soundLabel) soundLabel.textContent = "Дзэн вкл";
    showToast("Включён звук тибетской чаши");
  }

  soundBtn?.addEventListener("click", () => {
    if (audioState) stopZenAudio();
    else startZenAudio();
  });

  // --- Уведомления ---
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
