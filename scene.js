/**
 * Calavera Stamp Living Canvas Engine
 * Гравюрные вращающиеся 3D-кольца, органические оттиски-орнаменты (кости, волны, полумесяцы),
 * дрейфующие волокна бумаги, волны терракотовых чернил и каллиграфический шлейф.
 * Все пулы предвыделены (zero-alloc render loop).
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
  };

  // --- Пул 1: Дрейфующие пылинки чернил и ворсинки бумаги ---
  const MOTE_COUNT = 48;
  const motes = Array.from({ length: MOTE_COUNT }, () => ({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    size: 1,
    alpha: 0.25,
    phase: 0,
    isFiber: false,
    rot: 0,
  }));

  // --- Пул 2: Орнаменты-завитки из оттиска (волны, косточки, полумесяцы, точки) ---
  const GLYPH_COUNT = 22;
  const glyphs = Array.from({ length: GLYPH_COUNT }, () => ({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    rot: 0,
    vrot: 0,
    scale: 1,
    alpha: 0.22,
    kind: 0, // 0 = волна, 1 = мини-кость, 2 = полумесяц, 3 = тройная точка
  }));

  // --- Пул 3: Вертикальные волны чернильной дымки ---
  const SMOKE_COUNT = 5;
  const smokes = Array.from({ length: SMOKE_COUNT }, (_, i) => ({
    baseXRatio: 0.14 + i * 0.18,
    amplitude: 16 + (i % 3) * 10,
    speed: 0.22 + (i % 2) * 0.1,
    phase: i * 1.4,
    alpha: 0.045 + (i % 2) * 0.02,
  }));

  // --- Пул 4: Ударные волны терракотовых чернил при клике ---
  const RIPPLE_COUNT = 12;
  const ripples = Array.from({ length: RIPPLE_COUNT }, () => ({
    active: false,
    x: 0,
    y: 0,
    maxRadius: 220,
    life: 0,
    duration: 1.25,
  }));
  let rippleCursor = 0;

  // --- Пул 5: Капли-брызги при тапе ---
  const BURST_COUNT = 56;
  const bursts = Array.from({ length: BURST_COUNT }, () => ({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    life: 0,
    maxLife: 0.75,
    size: 1.5,
  }));
  let burstCursor = 0;

  // --- Пул 6: Кистевой след за курсором ---
  const TRAIL_COUNT = 22;
  const trail = Array.from({ length: TRAIL_COUNT }, () => ({
    x: -999,
    y: -999,
    life: 0,
  }));
  let trailCursor = 0;

  // --- Предвычисленный резной круг-оттиск (эффект ручной гравюры) ---
  const STAMP_SEGMENTS = 84;
  const stampPoints = Array.from({ length: STAMP_SEGMENTS }, (_, i) => {
    const t = i / (STAMP_SEGMENTS - 1);
    const angle = t * Math.PI * 2;
    const wobble =
      Math.sin(t * Math.PI * 10) * 0.008 + Math.cos(t * Math.PI * 6) * 0.006;
    return { angle, wobble };
  });

  // --- 3D-орбиты астролябии в терракотовой туши ---
  const RING_POINTS = 56;
  const ringConfigs = [
    {
      tiltX: 0.92,
      tiltZ: 0.34,
      speed: 0.2,
      radiusScale: 0.96,
      nodes: 4,
      deep: false,
    },
    {
      tiltX: -0.78,
      tiltZ: -0.48,
      speed: -0.16,
      radiusScale: 0.83,
      nodes: 6,
      deep: true,
    },
    {
      tiltX: 1.15,
      tiltZ: -0.2,
      speed: 0.13,
      radiusScale: 0.7,
      nodes: 3,
      deep: false,
    },
  ];

  function resetMote(m, randomY) {
    m.x = Math.random() * width;
    m.y = randomY ? Math.random() * height : height + 14 + Math.random() * 50;
    m.vy = -(8 + Math.random() * 16);
    m.vx = (Math.random() - 0.5) * 8;
    m.size = 0.9 + Math.random() * 1.8;
    m.alpha = 0.14 + Math.random() * 0.24;
    m.phase = Math.random() * Math.PI * 2;
    m.isFiber = Math.random() < 0.42;
    m.rot = Math.random() * Math.PI * 2;
  }

  function resetGlyph(g, randomY) {
    g.x = Math.random() * (width + 100) - 50;
    g.y = randomY ? Math.random() * height : -24 - Math.random() * 60;
    g.vx = 5 + Math.random() * 12;
    g.vy = 12 + Math.random() * 18;
    g.rot = Math.random() * Math.PI * 2;
    g.vrot = (Math.random() - 0.5) * 0.75;
    g.scale = 0.7 + Math.random() * 0.65;
    g.alpha = 0.12 + Math.random() * 0.18;
    g.kind = Math.floor(Math.random() * 4);
  }

  function spawnRipple(x, y, power = 1) {
    const r = ripples[rippleCursor];
    rippleCursor = (rippleCursor + 1) % RIPPLE_COUNT;
    r.active = true;
    r.x = x;
    r.y = y;
    r.maxRadius = (155 + Math.random() * 110) * power;
    r.life = 0;
    r.duration = 1.15 + Math.random() * 0.4;

    const count = Math.min(12, Math.floor(8 * power));
    for (let i = 0; i < count; i += 1) {
      const b = bursts[burstCursor];
      burstCursor = (burstCursor + 1) % BURST_COUNT;
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.45;
      const speed = (48 + Math.random() * 105) * power;
      b.active = true;
      b.x = x;
      b.y = y;
      b.vx = Math.cos(angle) * speed;
      b.vy = Math.sin(angle) * speed;
      b.life = 0;
      b.maxLife = 0.5 + Math.random() * 0.4;
      b.size = 1.2 + Math.random() * 1.7;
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

    for (let i = 0; i < MOTE_COUNT; i += 1) resetMote(motes[i], true);
    for (let i = 0; i < GLYPH_COUNT; i += 1) resetGlyph(glyphs[i], true);
  }

  function draw3DAstrolabe(cx, cy, baseRadius, time) {
    const fov = 560;
    const boost = 1 + audioEnergy * 0.4;

    for (let rIdx = 0; rIdx < ringConfigs.length; rIdx += 1) {
      const cfg = ringConfigs[rIdx];
      const rad = baseRadius * cfg.radiusScale;
      const spin = time * cfg.speed;
      const tiltX =
        cfg.tiltX + Math.sin(time * 0.25 + rIdx) * 0.14 + pointer.y * 0.12;
      const tiltZ =
        cfg.tiltZ + Math.cos(time * 0.2 + rIdx) * 0.11 + pointer.x * 0.12;

      const cosX = Math.cos(tiltX);
      const sinX = Math.sin(tiltX);
      const cosZ = Math.cos(tiltZ);
      const sinZ = Math.sin(tiltZ);

      ctx.beginPath();
      for (let i = 0; i <= RING_POINTS; i += 1) {
        const a = (i / RING_POINTS) * Math.PI * 2 + spin;
        const lx = Math.cos(a) * rad;
        const ly = Math.sin(a) * rad;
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

      ctx.strokeStyle = cfg.deep
        ? `rgba(109, 38, 30, ${0.15 * boost})`
        : `rgba(150, 60, 49, ${0.18 * boost})`;
      ctx.lineWidth = 1.05;
      ctx.stroke();

      for (let n = 0; n < cfg.nodes; n += 1) {
        const a = (n / cfg.nodes) * Math.PI * 2 + spin * 1.35;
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
          0.14,
          Math.min(0.6, (1 - z1 / (rad * 1.5)) * 0.38),
        );
        const nodeSize = 2.4 * scale;

        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(Math.PI / 4 + time * 0.7);
        ctx.fillStyle = `rgba(150, 60, 49, ${depthAlpha})`;
        ctx.fillRect(-nodeSize, -nodeSize, nodeSize * 2, nodeSize * 2);
        ctx.restore();
      }
    }
  }

  function drawStampMandala(cx, cy, radius, time) {
    ctx.save();
    ctx.translate(cx, cy);

    const pulse = 1 + Math.sin(time * 0.8) * 0.018 + audioEnergy * 0.035;

    // Внешнее кольцо гравюрного штампа со штрихами
    ctx.save();
    ctx.rotate(time * 0.04);
    ctx.strokeStyle = "rgba(150, 60, 49, 0.16)";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(0, 0, radius * pulse, 0, Math.PI * 2);
    ctx.stroke();

    const ticks = 48;
    for (let i = 0; i < ticks; i += 1) {
      const a = (i / ticks) * Math.PI * 2;
      const isMajor = i % 6 === 0;
      const isMid = i % 3 === 0;
      const inner = isMajor
        ? radius * 0.85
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
        ? "rgba(150, 60, 49, 0.32)"
        : "rgba(120, 85, 77, 0.15)";
      ctx.lineWidth = isMajor ? 1.25 : 0.8;
      ctx.stroke();
    }
    ctx.restore();

    // Двойная резная окружность с органичной неровностью ручного штампа
    const stampR = radius * 0.68 * pulse;
    ctx.save();
    ctx.rotate(-time * 0.03);
    ctx.beginPath();
    for (let i = 0; i < STAMP_SEGMENTS; i += 1) {
      const p = stampPoints[i];
      const r = stampR * (1 + p.wobble);
      const x = Math.cos(p.angle) * r;
      const y = Math.sin(p.angle) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle = "rgba(150, 60, 49, 0.14)";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Повёрнутые ромбы
    const sqR = radius * 0.72 * pulse;
    ctx.strokeStyle = "rgba(150, 60, 49, 0.1)";
    ctx.lineWidth = 0.95;
    for (let k = 0; k < 2; k += 1) {
      ctx.save();
      ctx.rotate((k * Math.PI) / 4);
      ctx.strokeRect(-sqR * 0.707, -sqR * 0.707, sqR * 1.414, sqR * 1.414);
      ctx.restore();
    }
    ctx.restore();

    ctx.restore();
  }

  function drawInkWaves(time) {
    ctx.save();
    ctx.lineWidth = 1.2;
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
          (0.35 + ratio);
        const x = baseX + wave;
        if (step === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = `rgba(150, 60, 49, ${s.alpha + audioEnergy * 0.02})`;
      ctx.stroke();
    }
    ctx.restore();
  }

  function updateAndDrawGlyphs(dt) {
    for (let i = 0; i < GLYPH_COUNT; i += 1) {
      const g = glyphs[i];
      if (!reducedMotion) {
        g.x += (g.vx + pointer.x * 10) * dt;
        g.y += g.vy * dt;
        g.rot += g.vrot * dt;
        if (g.y > height + 30 || g.x > width + 70) {
          resetGlyph(g, false);
        }
      }

      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.rotate(g.rot);
      ctx.scale(g.scale, g.scale);
      ctx.strokeStyle = `rgba(150, 60, 49, ${g.alpha})`;
      ctx.fillStyle = `rgba(150, 60, 49, ${g.alpha})`;
      ctx.lineWidth = 1.35;
      ctx.lineCap = "round";

      if (g.kind === 0) {
        // Волнистый завиток как между буквами штампа
        ctx.beginPath();
        ctx.moveTo(-7, 0);
        ctx.bezierCurveTo(-3, -6, 3, 6, 7, 0);
        ctx.stroke();
      } else if (g.kind === 1) {
        // Мини-кость из узора оттиска
        ctx.beginPath();
        ctx.moveTo(-5, 0);
        ctx.lineTo(5, 0);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(-6, -1.6, 1.6, 0, Math.PI * 2);
        ctx.arc(-6, 1.6, 1.6, 0, Math.PI * 2);
        ctx.arc(6, -1.6, 1.6, 0, Math.PI * 2);
        ctx.arc(6, 1.6, 1.6, 0, Math.PI * 2);
        ctx.stroke();
      } else if (g.kind === 2) {
        // Полумесяц / скобка
        ctx.beginPath();
        ctx.arc(0, 0, 5.5, -0.9, 1.2);
        ctx.stroke();
      } else {
        // Три точки-узелка
        ctx.beginPath();
        ctx.arc(-4, 0, 1.3, 0, Math.PI * 2);
        ctx.arc(0, -3, 1.3, 0, Math.PI * 2);
        ctx.arc(4, 1, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function updateAndDrawMotes(dt, time) {
    for (let i = 0; i < MOTE_COUNT; i += 1) {
      const m = motes[i];
      if (!reducedMotion) {
        m.y += m.vy * (1 + audioEnergy * 0.5) * dt;
        m.x += (m.vx + Math.sin(time * 0.9 + m.phase) * 6) * dt;
        if (m.y < -18 || m.x < -24 || m.x > width + 24) {
          resetMote(m, false);
        }
      }
      const flicker = 0.65 + 0.35 * Math.sin(time * 2.1 + m.phase);
      const a = m.alpha * flicker;
      const px = m.x + pointer.x * (m.size * 6);
      const py = m.y + pointer.y * (m.size * 4);

      if (m.isFiber) {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(m.rot + time * 0.25);
        ctx.beginPath();
        ctx.moveTo(-4, 0);
        ctx.quadraticCurveTo(0, -2, 4, 0.5);
        ctx.strokeStyle = `rgba(120, 85, 77, ${a})`;
        ctx.lineWidth = 0.9;
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(px, py, m.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(150, 60, 49, ${a})`;
        ctx.fill();
      }
    }
  }

  function updateAndDrawRipplesAndTrail(dt) {
    for (let i = 0; i < TRAIL_COUNT; i += 1) {
      const node = trail[i];
      if (node.life > 0) {
        node.life = Math.max(0, node.life - dt * 2.2);
        if (node.life > 0) {
          ctx.beginPath();
          ctx.arc(node.x, node.y, node.life * 4.2, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(150, 60, 49, ${node.life * 0.22})`;
          ctx.fill();
        }
      }
    }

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
      const alpha = (1 - progress) * 0.42;

      ctx.beginPath();
      ctx.arc(r.x, r.y, currentR, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(150, 60, 49, ${alpha})`;
      ctx.lineWidth = 1.6 * (1 - progress) + 0.4;
      ctx.stroke();

      if (progress > 0.08) {
        ctx.beginPath();
        ctx.arc(r.x, r.y, currentR * 0.72, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(109, 38, 30, ${alpha * 0.6})`;
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }
    }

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
      b.vx *= 0.94;
      b.vy *= 0.94;
      const alpha = (1 - progress) * 0.7;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.size * (1 - progress * 0.5), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(150, 60, 49, ${alpha})`;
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

    const cx = width * 0.5 + pointer.x * 18;
    const cy = height * 0.48 + pointer.y * 12;

    drawInkWaves(elapsed);

    const mandalaRadius = Math.max(
      165,
      Math.min(Math.min(width, height) * 0.46, 390),
    );
    drawStampMandala(cx, cy, mandalaRadius, elapsed);
    draw3DAstrolabe(cx, cy, mandalaRadius * 1.06, elapsed);

    updateAndDrawGlyphs(dt);
    updateAndDrawMotes(dt, elapsed);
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
