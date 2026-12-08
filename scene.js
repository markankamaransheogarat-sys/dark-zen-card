/**
 * Dark Zen Hypnotic Canvas Engine
 * 3D-астролябия Дхармы, двойной мазок Энсо с кинцуги-золотом,
 * интерактивные ударные волны туши, шлейф кисти, падающие лепестки пепла и искры.
 * Все пулы объектов предвыделены (zero-alloc render loop).
 */
(() => {
  const canvas = document.getElementById("zen-canvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return;

  const reducedMotionQuery = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  );
  let reducedMotion = reducedMotionQuery.matches;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let rafId = 0;
  let lastTime = performance.now();
  let elapsed = 0;
  let audioEnergy = 0;
  let targetAudioEnergy = 0;

  const pointer = {
    tx: 0,
    ty: 0,
    x: 0,
    y: 0,
    px: -999,
    py: -999,
    active: false,
  };

  // --- Пул 1: Тлеющие золотые и алые искры благовоний ---
  const EMBER_COUNT = 56;
  const embers = Array.from({ length: EMBER_COUNT }, () => ({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    size: 1,
    alpha: 0.3,
    phase: 0,
    isCrimson: false,
  }));

  // --- Пул 2: Падающие готические лепестки сакуры / пепла ---
  const PETAL_COUNT = 26;
  const petals = Array.from({ length: PETAL_COUNT }, () => ({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    rot: 0,
    vrot: 0,
    tilt: 0,
    vtilt: 0,
    scale: 1,
    alpha: 0.35,
    crimson: false,
  }));

  // --- Пул 3: Нити дыма благовоний ---
  const SMOKE_COUNT = 6;
  const smokes = Array.from({ length: SMOKE_COUNT }, (_, i) => ({
    baseXRatio: 0.1 + i * 0.16,
    amplitude: 18 + (i % 3) * 12,
    speed: 0.25 + (i % 2) * 0.12,
    phase: i * 1.35,
    alpha: 0.032 + (i % 2) * 0.014,
  }));

  // --- Пул 4: Ударные волны туши при клике/тапе ---
  const RIPPLE_COUNT = 12;
  const ripples = Array.from({ length: RIPPLE_COUNT }, () => ({
    active: false,
    x: 0,
    y: 0,
    radius: 0,
    maxRadius: 240,
    life: 0,
    duration: 1.3,
    power: 1,
  }));
  let rippleCursor = 0;

  // --- Пул 5: Вспышки искр от тапов/кликов ---
  const BURST_COUNT = 64;
  const bursts = Array.from({ length: BURST_COUNT }, () => ({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    life: 0,
    maxLife: 0.8,
    size: 1.5,
    crimson: true,
  }));
  let burstCursor = 0;

  // --- Пул 6: Каллиграфический шлейф за курсором/пальцем ---
  const TRAIL_COUNT = 22;
  const trail = Array.from({ length: TRAIL_COUNT }, () => ({
    x: -999,
    y: -999,
    life: 0,
  }));
  let trailCursor = 0;

  // --- Предвычисленный двойной мазок Энсо ---
  const ENSO_SEGMENTS = 80;
  const ensoPoints = Array.from({ length: ENSO_SEGMENTS }, (_, i) => {
    const t = i / (ENSO_SEGMENTS - 1);
    const angle = -Math.PI * 0.68 + t * Math.PI * 1.82;
    const wobble =
      Math.sin(t * Math.PI * 5) * 0.013 + Math.cos(t * Math.PI * 2) * 0.009;
    const widthProfile = Math.sin(t * Math.PI) * 0.85 + 0.15;
    return { angle, wobble, widthProfile, t };
  });

  // --- Предвычисленные 3D-орбитальные кольца астролябии ---
  const RING_POINTS = 56;
  const ringConfigs = [
    {
      tiltX: 0.92,
      tiltZ: 0.35,
      speed: 0.24,
      radiusScale: 0.94,
      color: "gold",
      nodes: 4,
    },
    {
      tiltX: -0.78,
      tiltZ: -0.52,
      speed: -0.19,
      radiusScale: 0.82,
      color: "crimson",
      nodes: 6,
    },
    {
      tiltX: 1.18,
      tiltZ: -0.22,
      speed: 0.14,
      radiusScale: 0.68,
      color: "ivory",
      nodes: 3,
    },
  ];

  function resetEmber(e, randomY) {
    e.x = Math.random() * width;
    e.y = randomY ? Math.random() * height : height + 14 + Math.random() * 60;
    e.vy = -(14 + Math.random() * 28);
    e.vx = (Math.random() - 0.5) * 10;
    e.size = 0.85 + Math.random() * 2.1;
    e.alpha = 0.2 + Math.random() * 0.5;
    e.phase = Math.random() * Math.PI * 2;
    e.isCrimson = Math.random() < 0.36;
  }

  function resetPetal(p, randomY) {
    p.x = Math.random() * (width + 140) - 70;
    p.y = randomY ? Math.random() * height : -20 - Math.random() * 80;
    p.vx = 10 + Math.random() * 18;
    p.vy = 20 + Math.random() * 26;
    p.rot = Math.random() * Math.PI * 2;
    p.vrot = (Math.random() - 0.5) * 1.6;
    p.tilt = Math.random() * Math.PI * 2;
    p.vtilt = 1.4 + Math.random() * 2.1;
    p.scale = 0.65 + Math.random() * 0.85;
    p.alpha = 0.18 + Math.random() * 0.34;
    p.crimson = Math.random() < 0.55;
  }

  function spawnRipple(x, y, power = 1) {
    const r = ripples[rippleCursor];
    rippleCursor = (rippleCursor + 1) % RIPPLE_COUNT;
    r.active = true;
    r.x = x;
    r.y = y;
    r.radius = 8;
    r.maxRadius = (160 + Math.random() * 120) * power;
    r.life = 0;
    r.duration = 1.15 + Math.random() * 0.45;
    r.power = power;

    const count = Math.min(14, Math.floor(8 * power));
    for (let i = 0; i < count; i += 1) {
      const b = bursts[burstCursor];
      burstCursor = (burstCursor + 1) % BURST_COUNT;
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const speed = (55 + Math.random() * 125) * power;
      b.active = true;
      b.x = x;
      b.y = y;
      b.vx = Math.cos(angle) * speed;
      b.vy = Math.sin(angle) * speed;
      b.life = 0;
      b.maxLife = 0.55 + Math.random() * 0.45;
      b.size = 1.2 + Math.random() * 1.8;
      b.crimson = i % 2 === 0;
    }
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    for (let i = 0; i < EMBER_COUNT; i += 1) resetEmber(embers[i], true);
    for (let i = 0; i < PETAL_COUNT; i += 1) resetPetal(petals[i], true);
  }

  function draw3DAstrolabe(cx, cy, baseRadius, time) {
    const fov = 540;
    const energyBoost = 1 + audioEnergy * 0.45;

    for (let rIdx = 0; rIdx < ringConfigs.length; rIdx += 1) {
      const cfg = ringConfigs[rIdx];
      const rad = baseRadius * cfg.radiusScale;
      const spin = time * cfg.speed;
      const tiltX =
        cfg.tiltX + Math.sin(time * 0.27 + rIdx) * 0.16 + pointer.y * 0.14;
      const tiltZ =
        cfg.tiltZ + Math.cos(time * 0.21 + rIdx) * 0.12 + pointer.x * 0.14;

      const cosX = Math.cos(tiltX);
      const sinX = Math.sin(tiltX);
      const cosZ = Math.cos(tiltZ);
      const sinZ = Math.sin(tiltZ);

      ctx.beginPath();
      for (let i = 0; i <= RING_POINTS; i += 1) {
        const a = (i / RING_POINTS) * Math.PI * 2 + spin;
        const lx = Math.cos(a) * rad;
        const ly = Math.sin(a) * rad;

        // Поворот вокруг X, затем вокруг Z
        const y1 = ly * cosX;
        const z1 = ly * sinX;
        const x2 = lx * cosZ - y1 * sinZ;
        const y2 = lx * sinZ + y1 * cosZ;

        const scale = fov / (fov + z1 + 140);
        const sx = cx + x2 * scale;
        const sy = cy + y2 * scale;

        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }

      if (cfg.color === "crimson") {
        ctx.strokeStyle = `rgba(196, 43, 48, ${0.22 * energyBoost})`;
      } else if (cfg.color === "gold") {
        ctx.strokeStyle = `rgba(196, 164, 104, ${0.22 * energyBoost})`;
      } else {
        ctx.strokeStyle = `rgba(234, 228, 215, ${0.12 * energyBoost})`;
      }
      ctx.lineWidth = 1.05;
      ctx.stroke();

      // Орбитальные узлы-ромбы на 3D-кольце
      for (let n = 0; n < cfg.nodes; n += 1) {
        const a = (n / cfg.nodes) * Math.PI * 2 + spin * 1.4;
        const lx = Math.cos(a) * rad;
        const ly = Math.sin(a) * rad;
        const y1 = ly * cosX;
        const z1 = ly * sinX;
        const x2 = lx * cosZ - y1 * sinZ;
        const y2 = lx * sinZ + y1 * cosZ;
        const scale = fov / (fov + z1 + 140);
        const sx = cx + x2 * scale;
        const sy = cy + y2 * scale;
        const depthAlpha = Math.max(
          0.15,
          Math.min(0.85, (1 - z1 / (rad * 1.5)) * 0.5),
        );
        const nodeSize = 2.6 * scale;

        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(Math.PI / 4 + time * 0.8);
        ctx.fillStyle =
          cfg.color === "crimson"
            ? `rgba(218, 52, 58, ${depthAlpha})`
            : `rgba(218, 188, 125, ${depthAlpha})`;
        ctx.fillRect(-nodeSize, -nodeSize, nodeSize * 2, nodeSize * 2);
        ctx.restore();
      }
    }
  }

  function drawSacredMandala(cx, cy, radius, time) {
    ctx.save();
    ctx.translate(cx, cy);

    const pulse = 1 + Math.sin(time * 0.9) * 0.02 + audioEnergy * 0.04;

    // Внешнее готическое кольцо со шкалой
    ctx.save();
    ctx.rotate(time * 0.045);
    ctx.strokeStyle = "rgba(196, 164, 104, 0.16)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, radius * pulse, 0, Math.PI * 2);
    ctx.stroke();

    const ticks = 48;
    for (let i = 0; i < ticks; i += 1) {
      const a = (i / ticks) * Math.PI * 2;
      const isMajor = i % 6 === 0;
      const isMid = i % 3 === 0;
      const inner = isMajor
        ? radius * 0.84
        : isMid
          ? radius * 0.91
          : radius * 0.955;
      const outer = radius * pulse;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      ctx.beginPath();
      ctx.moveTo(cos * inner, sin * inner);
      ctx.lineTo(cos * outer, sin * outer);
      ctx.strokeStyle = isMajor
        ? "rgba(196, 43, 48, 0.36)"
        : "rgba(196, 164, 104, 0.14)";
      ctx.lineWidth = isMajor ? 1.2 : 0.8;
      ctx.stroke();
    }
    ctx.restore();

    // Восьмиконечная звезда-лотос Дхармы (две вращающиеся навстречу структуры)
    ctx.save();
    ctx.rotate(-time * 0.035);
    const sqRadius = radius * 0.72 * pulse;
    ctx.strokeStyle = "rgba(196, 164, 104, 0.12)";
    ctx.lineWidth = 0.95;
    for (let k = 0; k < 3; k += 1) {
      ctx.save();
      ctx.rotate((k * Math.PI) / 6);
      ctx.strokeRect(
        -sqRadius * 0.707,
        -sqRadius * 0.707,
        sqRadius * 1.414,
        sqRadius * 1.414,
      );
      ctx.restore();
    }
    ctx.restore();

    // Готический лепестковый венец (12 арок)
    ctx.save();
    ctx.rotate(time * 0.028);
    const petalCount = 12;
    const petalR = radius * 0.62 * pulse;
    ctx.strokeStyle = "rgba(196, 43, 48, 0.15)";
    ctx.lineWidth = 0.9;
    for (let i = 0; i < petalCount; i += 1) {
      const a = (i / petalCount) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(
        Math.cos(a) * petalR * 0.45,
        Math.sin(a) * petalR * 0.45,
        petalR * 0.55,
        a - 0.9,
        a + 0.9,
      );
      ctx.stroke();
    }
    ctx.restore();

    // Основной дышащий круг Энсо (тушь + тонкая жилка кинцуги)
    const ensoR = radius * 0.54 * (1 + Math.sin(time * 0.7) * 0.018);
    ctx.save();
    ctx.rotate(time * 0.06);
    for (let i = 1; i < ENSO_SEGMENTS; i += 1) {
      const p0 = ensoPoints[i - 1];
      const p1 = ensoPoints[i];
      const r0 = ensoR * (1 + p0.wobble);
      const r1 = ensoR * (1 + p1.wobble);

      ctx.beginPath();
      ctx.moveTo(Math.cos(p0.angle) * r0, Math.sin(p0.angle) * r0);
      ctx.lineTo(Math.cos(p1.angle) * r1, Math.sin(p1.angle) * r1);
      ctx.lineCap = "round";
      ctx.lineWidth = 2.4 + p1.widthProfile * 7;
      ctx.strokeStyle = `rgba(234, 228, 215, ${0.05 + p1.widthProfile * 0.07})`;
      ctx.stroke();
    }

    // Внутренний алый всплеск-кончик кисти Энсо
    const tip = ensoPoints[ENSO_SEGMENTS - 1];
    const tipR = ensoR * (1 + tip.wobble);
    ctx.beginPath();
    ctx.arc(
      Math.cos(tip.angle) * tipR,
      Math.sin(tip.angle) * tipR,
      2.8,
      0,
      Math.PI * 2,
    );
    ctx.fillStyle = "rgba(196, 43, 48, 0.48)";
    ctx.fill();
    ctx.restore();

    // Вторая золотая нить-орбита (обратное вращение)
    ctx.save();
    ctx.rotate(-time * 0.09);
    const kintsugiR = radius * 0.46;
    ctx.beginPath();
    ctx.arc(0, 0, kintsugiR, 0.3, Math.PI * 1.45);
    ctx.strokeStyle = "rgba(196, 164, 104, 0.25)";
    ctx.lineWidth = 1.25;
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  function drawSmokeAndMist(time) {
    ctx.save();
    ctx.lineWidth = 1.5;
    for (let i = 0; i < SMOKE_COUNT; i += 1) {
      const s = smokes[i];
      const baseX = s.baseXRatio * width + pointer.x * (14 + i * 3);
      ctx.beginPath();
      const steps = 20;
      for (let step = 0; step <= steps; step += 1) {
        const ratio = step / steps;
        const y = height - ratio * height * 0.94;
        const wave =
          Math.sin(ratio * 4.8 - time * s.speed + s.phase) *
          s.amplitude *
          (0.35 + ratio);
        const x = baseX + wave;
        if (step === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = `rgba(220, 212, 198, ${s.alpha + audioEnergy * 0.02})`;
      ctx.stroke();
    }

    // Нижняя горизонтальная дымка у подножия храма
    const mistGrad = ctx.createLinearGradient(0, height * 0.72, 0, height);
    mistGrad.addColorStop(0, "rgba(6, 6, 8, 0)");
    mistGrad.addColorStop(
      1,
      `rgba(158, 31, 36, ${0.06 + Math.sin(time * 0.5) * 0.015})`,
    );
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, height * 0.72, width, height * 0.28);
    ctx.restore();
  }

  function updateAndDrawPetals(dt) {
    for (let i = 0; i < PETAL_COUNT; i += 1) {
      const p = petals[i];
      if (!reducedMotion) {
        p.x += (p.vx + pointer.x * 12) * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;
        p.tilt += p.vtilt * dt;
        if (p.y > height + 30 || p.x > width + 80) {
          resetPetal(p, false);
        }
      }

      const squeeze = 0.35 + Math.abs(Math.cos(p.tilt)) * 0.65;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(p.scale, p.scale * squeeze);

      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.bezierCurveTo(5, -4, 6, 3, 0, 7);
      ctx.bezierCurveTo(-6, 3, -5, -4, 0, -6);
      ctx.fillStyle = p.crimson
        ? `rgba(184, 41, 46, ${p.alpha})`
        : `rgba(216, 206, 190, ${p.alpha * 0.65})`;
      ctx.fill();
      ctx.restore();
    }
  }

  function updateAndDrawEmbers(dt, time) {
    for (let i = 0; i < EMBER_COUNT; i += 1) {
      const e = embers[i];
      if (!reducedMotion) {
        e.y += e.vy * (1 + audioEnergy * 0.7) * dt;
        e.x += (e.vx + Math.sin(time * 1.1 + e.phase) * 7) * dt;
        if (e.y < -18 || e.x < -24 || e.x > width + 24) {
          resetEmber(e, false);
        }
      }
      const flicker = 0.6 + 0.4 * Math.sin(time * 2.6 + e.phase);
      const a = e.alpha * flicker;
      ctx.beginPath();
      ctx.arc(
        e.x + pointer.x * (e.size * 7),
        e.y + pointer.y * (e.size * 5),
        e.size,
        0,
        Math.PI * 2,
      );
      ctx.fillStyle = e.isCrimson
        ? `rgba(208, 45, 50, ${a})`
        : `rgba(208, 174, 112, ${a * 0.9})`;
      ctx.fill();
    }
  }

  function updateAndDrawRipplesAndTrail(dt) {
    // Шлейф туши за курсором
    for (let i = 0; i < TRAIL_COUNT; i += 1) {
      const node = trail[i];
      if (node.life > 0) {
        node.life = Math.max(0, node.life - dt * 2.2);
        if (node.life > 0) {
          ctx.beginPath();
          ctx.arc(node.x, node.y, node.life * 4.5, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(196, 43, 48, ${node.life * 0.28})`;
          ctx.fill();
        }
      }
    }

    // Ударные волны туши
    for (let i = 0; i < RIPPLE_COUNT; i += 1) {
      const r = ripples[i];
      if (!r.active) continue;
      r.life += dt;
      const progress = r.life / r.duration;
      if (progress >= 1) {
        r.active = false;
        continue;
      }
      const easeOut = 1 - Math.pow(1 - progress, 3);
      const currentR = r.maxRadius * easeOut;
      const alpha = (1 - progress) * 0.48;

      ctx.beginPath();
      ctx.arc(r.x, r.y, currentR, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(196, 43, 48, ${alpha})`;
      ctx.lineWidth = 1.6 * (1 - progress) + 0.4;
      ctx.stroke();

      if (progress > 0.08) {
        ctx.beginPath();
        ctx.arc(r.x, r.y, currentR * 0.72, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(196, 164, 104, ${alpha * 0.65})`;
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }
    }

    // Вспышки искр от тапов
    for (let i = 0; i < BURST_COUNT; i += 1) {
      const b = bursts[i];
      if (!b.active) continue;
      b.life += dt;
      const progress = b.life / b.maxLife;
      if (progress >= 1) {
        b.active = false;
        continue;
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vx *= 0.95;
      b.vy *= 0.95;
      const alpha = (1 - progress) * 0.85;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.size * (1 - progress * 0.5), 0, Math.PI * 2);
      ctx.fillStyle = b.crimson
        ? `rgba(218, 52, 58, ${alpha})`
        : `rgba(220, 186, 120, ${alpha})`;
      ctx.fill();
    }
  }

  function renderFrame(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    if (!reducedMotion) {
      elapsed += dt;
    }

    pointer.x += (pointer.tx - pointer.x) * 0.06;
    pointer.y += (pointer.ty - pointer.y) * 0.06;
    audioEnergy += (targetAudioEnergy - audioEnergy) * 0.08;

    ctx.clearRect(0, 0, width, height);

    const cx = width * 0.5 + pointer.x * 20;
    const cy = height * 0.48 + pointer.y * 14;
    const glowRadius = Math.max(width, height) * 0.58;
    const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, glowRadius);
    grad.addColorStop(0, `rgba(170, 28, 34, ${0.12 + audioEnergy * 0.08})`);
    grad.addColorStop(0.35, "rgba(196, 164, 104, 0.045)");
    grad.addColorStop(1, "rgba(5, 5, 7, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    drawSmokeAndMist(elapsed);

    const mandalaRadius = Math.max(
      165,
      Math.min(Math.min(width, height) * 0.46, 390),
    );
    drawSacredMandala(cx, cy, mandalaRadius, elapsed);
    draw3DAstrolabe(cx, cy, mandalaRadius * 1.08, elapsed);

    updateAndDrawPetals(dt);
    updateAndDrawEmbers(dt, elapsed);
    if (!reducedMotion) {
      updateAndDrawRipplesAndTrail(dt);
    }

    if (!reducedMotion) {
      rafId = window.requestAnimationFrame(renderFrame);
    }
  }

  function onPointerMove(e) {
    const nx = (e.clientX / Math.max(width, 1)) * 2 - 1;
    const ny = (e.clientY / Math.max(height, 1)) * 2 - 1;
    pointer.tx = nx;
    pointer.ty = ny;
    pointer.active = true;

    const dx = e.clientX - pointer.px;
    const dy = e.clientY - pointer.py;
    if (dx * dx + dy * dy > 36) {
      pointer.px = e.clientX;
      pointer.py = e.clientY;
      const node = trail[trailCursor];
      trailCursor = (trailCursor + 1) % TRAIL_COUNT;
      node.x = e.clientX;
      node.y = e.clientY;
      node.life = 1;
    }
  }

  function onPointerDown(e) {
    spawnRipple(e.clientX, e.clientY, 1.05);
  }

  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("pointerdown", onPointerDown, { passive: true });

  reducedMotionQuery.addEventListener("change", (ev) => {
    reducedMotion = ev.matches;
    if (reducedMotion) {
      window.cancelAnimationFrame(rafId);
      renderFrame(performance.now());
    } else {
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(renderFrame);
    }
  });

  window.ZenScene = {
    spawnRipple,
    setAudioEnergy(val) {
      targetAudioEnergy = Math.max(0, Math.min(1, val));
    },
  };

  resize();
  if (reducedMotion) {
    renderFrame(performance.now());
  } else {
    rafId = window.requestAnimationFrame(renderFrame);
  }
})();
