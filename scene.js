/**
 * Dark Zen Canvas Scene
 * Лаконичная фоновая анимация: священный круг Энсо, вращающаяся геометрия Дхармы,
 * лёгкий дым благовоний и тлеющие золотые/алые искры.
 * Без аллокаций внутри цикла рендеринга (object pools).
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

  // Плавный параллакс от курсора / касания
  const pointer = {
    tx: 0,
    ty: 0,
    x: 0,
    y: 0,
  };

  // Предвыделенный пул частиц (пепел, золотая пыльца и алые искры благовоний)
  const EMBER_COUNT = 46;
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

  // Предвыделенный пул нитей дыма благовоний
  const SMOKE_COUNT = 5;
  const smokes = Array.from({ length: SMOKE_COUNT }, (_, i) => ({
    baseXRatio: 0.16 + i * 0.17,
    amplitude: 16 + (i % 3) * 10,
    speed: 0.22 + (i % 2) * 0.09,
    phase: i * 1.4,
    alpha: 0.028 + (i % 2) * 0.014,
  }));

  // Предвычисленные сегменты мазка Энсо (чтобы не пересоздавать в цикле)
  const ENSO_SEGMENTS = 72;
  const ensoPoints = Array.from({ length: ENSO_SEGMENTS }, (_, i) => {
    const t = i / (ENSO_SEGMENTS - 1);
    const angle = -Math.PI * 0.65 + t * Math.PI * 1.78;
    // Небольшая органическая вариация радиуса и толщины кисти суми-э
    const wobble =
      Math.sin(t * Math.PI * 5) * 0.012 + Math.cos(t * Math.PI * 2) * 0.008;
    const widthProfile = Math.sin(t * Math.PI) * 0.85 + 0.15;
    return { angle, wobble, widthProfile, t };
  });

  function resetEmber(e, randomY) {
    e.x = Math.random() * width;
    e.y = randomY ? Math.random() * height : height + 12 + Math.random() * 60;
    e.vy = -(10 + Math.random() * 22);
    e.vx = (Math.random() - 0.5) * 8;
    e.size = 0.8 + Math.random() * 1.8;
    e.alpha = 0.16 + Math.random() * 0.44;
    e.phase = Math.random() * Math.PI * 2;
    e.isCrimson = Math.random() < 0.28;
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

    for (let i = 0; i < EMBER_COUNT; i += 1) {
      resetEmber(embers[i], true);
    }
  }

  function drawMandala(cx, cy, radius, time) {
    ctx.save();
    ctx.translate(cx, cy);

    // Внешнее тонкое кольцо с готическими делениями
    ctx.save();
    ctx.rotate(time * 0.028);
    ctx.strokeStyle = "rgba(196, 164, 104, 0.11)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();

    // 16 лучей дхармачакры / готического креста
    const spokes = 16;
    for (let i = 0; i < spokes; i += 1) {
      const a = (i / spokes) * Math.PI * 2;
      const inner = i % 2 === 0 ? radius * 0.84 : radius * 0.91;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      ctx.beginPath();
      ctx.moveTo(cos * inner, sin * inner);
      ctx.lineTo(cos * radius, sin * radius);
      ctx.strokeStyle =
        i % 4 === 0 ? "rgba(196, 43, 48, 0.24)" : "rgba(196, 164, 104, 0.12)";
      ctx.stroke();
    }
    ctx.restore();

    // Внутренний вращающийся квадрат-мандала (две наложенные ромбовидные рамки)
    ctx.save();
    ctx.rotate(-time * 0.02);
    const sqRadius = radius * 0.72;
    ctx.strokeStyle = "rgba(196, 164, 104, 0.08)";
    ctx.lineWidth = 0.9;
    for (let k = 0; k < 2; k += 1) {
      ctx.save();
      ctx.rotate((k * Math.PI) / 4);
      ctx.strokeRect(
        -sqRadius * 0.707,
        -sqRadius * 0.707,
        sqRadius * 1.414,
        sqRadius * 1.414,
      );
      ctx.restore();
    }
    ctx.restore();

    // Живой круг Энсо (суми-э мазок тушью + золотая кромка)
    const breathe = 1 + Math.sin(time * 0.65) * 0.015;
    const ensoR = radius * 0.56 * breathe;
    ctx.save();
    ctx.rotate(Math.sin(time * 0.15) * 0.08);

    for (let i = 1; i < ENSO_SEGMENTS; i += 1) {
      const p0 = ensoPoints[i - 1];
      const p1 = ensoPoints[i];
      const r0 = ensoR * (1 + p0.wobble);
      const r1 = ensoR * (1 + p1.wobble);

      ctx.beginPath();
      ctx.moveTo(Math.cos(p0.angle) * r0, Math.sin(p0.angle) * r0);
      ctx.lineTo(Math.cos(p1.angle) * r1, Math.sin(p1.angle) * r1);
      ctx.lineCap = "round";
      ctx.lineWidth = 2.2 + p1.widthProfile * 6.5;
      ctx.strokeStyle = `rgba(234, 228, 215, ${0.045 + p1.widthProfile * 0.065})`;
      ctx.stroke();
    }

    // Тонкая алая капля киновари на кончике круга Энсо
    const tip = ensoPoints[ENSO_SEGMENTS - 1];
    const tipR = ensoR * (1 + tip.wobble);
    ctx.beginPath();
    ctx.arc(
      Math.cos(tip.angle) * tipR,
      Math.sin(tip.angle) * tipR,
      2.2,
      0,
      Math.PI * 2,
    );
    ctx.fillStyle = "rgba(196, 43, 48, 0.35)";
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  function drawSmoke(time) {
    ctx.save();
    ctx.lineWidth = 1.4;
    for (let i = 0; i < SMOKE_COUNT; i += 1) {
      const s = smokes[i];
      const baseX = s.baseXRatio * width + pointer.x * (12 + i * 3);
      ctx.beginPath();
      const steps = 18;
      for (let step = 0; step <= steps; step += 1) {
        const ratio = step / steps;
        const y = height - ratio * height * 0.92;
        const wave =
          Math.sin(ratio * 4.5 - time * s.speed + s.phase) *
          s.amplitude *
          (0.4 + ratio);
        const x = baseX + wave;
        if (step === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.strokeStyle = `rgba(220, 212, 198, ${s.alpha})`;
      ctx.stroke();
    }
    ctx.restore();
  }

  function updateAndDrawEmbers(dt, time) {
    for (let i = 0; i < EMBER_COUNT; i += 1) {
      const e = embers[i];
      if (!reducedMotion) {
        e.y += e.vy * dt;
        e.x += (e.vx + Math.sin(time * 0.9 + e.phase) * 6) * dt;
        if (e.y < -16 || e.x < -20 || e.x > width + 20) {
          resetEmber(e, false);
        }
      }
      const flicker = 0.65 + 0.35 * Math.sin(time * 2.2 + e.phase);
      const a = e.alpha * flicker;
      ctx.beginPath();
      ctx.arc(
        e.x + pointer.x * (e.size * 6),
        e.y + pointer.y * (e.size * 4),
        e.size,
        0,
        Math.PI * 2,
      );
      ctx.fillStyle = e.isCrimson
        ? `rgba(196, 43, 48, ${a})`
        : `rgba(196, 164, 104, ${a * 0.85})`;
      ctx.fill();
    }
  }

  function renderFrame(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    if (!reducedMotion) {
      elapsed += dt;
    }

    // Плавная инерция параллакса
    pointer.x += (pointer.tx - pointer.x) * 0.05;
    pointer.y += (pointer.ty - pointer.y) * 0.05;

    ctx.clearRect(0, 0, width, height);

    // Глубокий фон-сияние в центре
    const cx = width * 0.5 + pointer.x * 16;
    const cy = height * 0.48 + pointer.y * 12;
    const glowRadius = Math.max(width, height) * 0.55;
    const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, glowRadius);
    grad.addColorStop(0, "rgba(158, 31, 36, 0.08)");
    grad.addColorStop(0.38, "rgba(196, 164, 104, 0.03)");
    grad.addColorStop(1, "rgba(6, 6, 8, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    drawSmoke(elapsed);

    const mandalaRadius = Math.min(width, height) * 0.44;
    drawMandala(cx, cy, Math.max(150, Math.min(mandalaRadius, 360)), elapsed);

    updateAndDrawEmbers(dt, elapsed);

    if (!reducedMotion) {
      rafId = window.requestAnimationFrame(renderFrame);
    }
  }

  function onPointerMove(e) {
    const nx = (e.clientX / Math.max(width, 1)) * 2 - 1;
    const ny = (e.clientY / Math.max(height, 1)) * 2 - 1;
    pointer.tx = nx;
    pointer.ty = ny;
  }

  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("pointermove", onPointerMove, { passive: true });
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

  resize();
  if (reducedMotion) {
    renderFrame(performance.now());
  } else {
    rafId = window.requestAnimationFrame(renderFrame);
  }
})();
