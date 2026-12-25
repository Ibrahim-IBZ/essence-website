// Header visual: three clouds of points in the Essence circle shape.
// They gather one after another, then the area all three share turns red.
(() => {
  const box = document.querySelector('.hero-visual');
  const canvas = box.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');

  // All positions are in a 540 x 540 drawing, scaled to fit.
  const SIZE = 540;
  const R = 138;
  const CENTERS = [[270, 158], [168, 343], [372, 343]]; // business, technical, creative
  const STARTS = [0.1, 0.9, 1.7]; // seconds
  const RED_AT = 3.2;
  const DONE_AT = 5;
  // Each name fades in once its circle has mostly gathered
  const TAGS = [['business', 0.9], ['technical', 1.7], ['creative', 2.5], ['brand', 3.7]]
    .map(([name, at]) => ({ el: box.querySelector(`.tag.${name}`), at }));

  // Brand circle: how far the outline sits from the middle at each angle (1 = a true circle)
  const OUTLINE = new Float32Array(361);
  const CURVES = [[100, 50, 100, 82, 82, 100, 50, 100], [50, 100, 18, 100, 0, 82, 0, 50], [0, 50, 0, 18, 18, 0, 50, 0], [50, 0, 82, 0, 100, 18, 100, 50]];
  for (const [ax, ay, bx, by, cx, cy, dx, dy] of CURVES) {
    for (let i = 0; i <= 600; i++) {
      const t = i / 600, u = 1 - t;
      const x = u * u * u * ax + 3 * u * u * t * bx + 3 * u * t * t * cx + t * t * t * dx - 50;
      const y = u * u * u * ay + 3 * u * u * t * by + 3 * u * t * t * cy + t * t * t * dy - 50;
      OUTLINE[Math.round(((Math.atan2(y, x) * 180) / Math.PI + 360) % 360)] = Math.hypot(x, y) / 50;
    }
  }
  OUTLINE[360] = OUTLINE[0];
  const outline = (x, y) => OUTLINE[Math.round(((Math.atan2(y, x) * 180) / Math.PI + 360) % 360)];
  const inside = (x, y, [cx, cy]) => Math.hypot(x - cx, y - cy) < R * outline(x - cx, y - cy) * 0.985;

  const shape = (cx, cy, r) => {
    const k = r / 50;
    const p = new Path2D();
    const at = (x, y) => [cx + (x - 50) * k, cy + (y - 50) * k];
    p.moveTo(...at(100, 50));
    for (const c of CURVES) p.bezierCurveTo(...at(c[2], c[3]), ...at(c[4], c[5]), ...at(c[6], c[7]));
    p.closePath();
    return p;
  };
  const SHAPES = CENTERS.map(([x, y]) => shape(x, y, R));

  // Points: most sit on the rim, the rest on a slowly turning sphere
  const perCircle = window.innerWidth < 760 ? 1500 : 3200;
  const points = [];
  CENTERS.forEach((center, circle) => {
    for (let i = 0; i < perCircle; i++) {
      const rim = Math.random() < 0.55;
      const stray = Math.random() < 0.025;
      const spread = (Math.random() + Math.random() + Math.random() - 1.5) * 0.075;
      const up = Math.random() * 2 - 1;
      points.push({
        circle, rim,
        angle: Math.random() * Math.PI * 2,
        level: up, ring: Math.sqrt(1 - up * up),
        reach: stray ? 1.08 + Math.random() * 0.3 : rim ? 0.97 + spread : 1 + spread * 0.4,
        speed: 0.02 + Math.random() * 0.05,
        phase: Math.random() * Math.PI * 2,
        away: 0.15 + Math.random() * 0.75,
        late: Math.random() * 0.5,
        light: 0.25 + Math.random() ** 2 * 0.75,
        size: 0.7 + Math.random() ** 3 * 1.3,
      });
    }
  });
  const reds = [];
  while (reds.length < 420) {
    const x = 190 + Math.random() * 160, y = 200 + Math.random() * 140;
    if (CENTERS.every((c) => inside(x, y, c))) reds.push({ x, y, phase: Math.random() * 6.283, light: 0.45 + Math.random() * 0.55, size: 0.9 + Math.random() * 1.1 });
  }

  const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - (1 - t) ** 4);
  let scale = 1;

  function draw(time) {
    for (const { el, at } of TAGS) el.style.opacity = Math.min(1, Math.max(0, (time - at) / 0.9));
    const ratio = canvas.width / SIZE;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, SIZE, SIZE);

    const red = ease((time - RED_AT) / 1.2);
    if (red) {
      ctx.save();
      SHAPES.forEach((path) => ctx.clip(path));
      ctx.globalAlpha = red * 0.55;
      ctx.fillStyle = '#E61C24';
      ctx.fillRect(0, 0, SIZE, SIZE);
      ctx.restore();
    }

    ctx.fillStyle = '#fff';
    for (const p of points) {
      const gathered = ease((time - STARTS[p.circle] - p.late) / 1.7);
      if (!gathered) continue;
      let x, y, depth = 1;
      if (p.rim) {
        const a = p.angle + time * p.speed;
        x = Math.cos(a); y = Math.sin(a);
      } else {
        const a = p.angle + time * 0.14;
        x = Math.cos(a) * p.ring; y = p.level;
        depth = 0.55 + 0.45 * Math.sin(a);
      }
      const far = R * outline(x, y) * (p.reach + Math.sin(time * 0.6 + p.phase) * 0.012 + p.away * (1 - gathered));
      ctx.globalAlpha = gathered * p.light * depth;
      const s = p.size * scale;
      ctx.fillRect(CENTERS[p.circle][0] + x * far, CENTERS[p.circle][1] + y * far, s, s);
    }

    if (red) {
      ctx.fillStyle = '#FF3B42';
      for (const p of reds) {
        ctx.globalAlpha = red * p.light * (0.8 + 0.2 * Math.sin(time * 1.4 + p.phase));
        const s = p.size * scale;
        ctx.fillRect(p.x + Math.sin(time * 0.5 + p.phase) * 1.2, p.y + Math.cos(time * 0.4 + p.phase) * 1.2, s, s);
      }
    }
    ctx.globalAlpha = 1;
  }

  let time = 0, last = 0, frame = 0, visible = true;
  const tick = (now) => {
    time += Math.min((now - last) / 1000, 0.1);
    last = now;
    draw(time);
    frame = requestAnimationFrame(tick);
  };
  function update() {
    cancelAnimationFrame(frame);
    if (still.matches) { time = Math.max(time, DONE_AT); draw(time); return; }
    if (visible) { last = performance.now(); frame = requestAnimationFrame(tick); } else draw(time);
  }
  function resize() {
    const width = canvas.clientWidth;
    canvas.width = canvas.height = Math.round(width * Math.min(window.devicePixelRatio || 1, 2));
    scale = Math.max(1, (SIZE / width) * 0.95); // keep points visible when the drawing is small
    draw(time);
  }

  still.addEventListener('change', update);
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); }).observe(box);
  box.classList.add('ready');
  resize();
  update();
})();
