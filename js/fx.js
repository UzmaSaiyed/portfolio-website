/* Hover effects modelled on thelonelypixel.co.uk:
   1. cursorTrail  – 1px rainbow dots on a 4px grid around the pointer, leaving a fading trail
   2. burst        – a link's label breaks into pixels and re-forms in italic serif
   3. lens         – large text turns into displaced pixel blocks in a circle under the pointer
   All three are off for touch devices and reduced motion. */
(function () {
  const RAINBOW = [[255, 59, 59], [255, 138, 31], [255, 212, 0], [61, 220, 74], [34, 184, 255], [122, 92, 255], [255, 79, 179], [255, 255, 255]];
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const allowed = () => fine.matches && !reduce.matches;
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const rgb = (c) => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
  const parseRgb = (s) => (s.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number);
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const rainbowFor = (n) => RAINBOW[((n * 2654435761) >>> 0) % RAINBOW.length];

  /* ---------- 1. Cursor trail ---------- */
  function cursorTrail() {
    if (!allowed()) return;
    const STEP = 4, LIFE = 2200;
    const cv = document.createElement('canvas');
    cv.className = 'fx-cursor';
    cv.setAttribute('aria-hidden', 'true');
    document.body.prepend(cv);
    const ctx = cv.getContext('2d');
    let w = 0, h = 0, cur = null, running = false, since = 0, radius = 24;
    const trail = new Map();
    const size = () => { w = cv.width = innerWidth; h = cv.height = innerHeight; };
    size();
    addEventListener('resize', size);

    const colourAt = (x, y) => RAINBOW[((((x / STEP) * 73856093) ^ ((y / STEP) * 19349663)) >>> 0) % RAINBOW.length];
    const dot = (x, y, a) => {
      ctx.fillStyle = rgb(colourAt(x, y));
      ctx.globalAlpha = a * 0.22; ctx.fillRect(x - 1, y - 1, 3, 3);
      ctx.globalAlpha = a; ctx.fillRect(x, y, 1, 1);
    };
    const drop = () => { if (cur) trail.set(cur.x + ',' + cur.y, { x: cur.x, y: cur.y, t: performance.now() }); cur = null; };
    const run = () => { if (!running) { running = true; requestAnimationFrame(frame); } };

    addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      // no trail over areas that opt out (the contact section)
      if (e.target.closest && e.target.closest('[data-no-fx]')) { if (cur) { drop(); run(); } return; }
      const x = Math.floor(e.clientX / STEP) * STEP, y = Math.floor(e.clientY / STEP) * STEP;
      if (cur && cur.x === x && cur.y === y) return;
      drop();
      cur = { x, y };
      since = performance.now();
      run();
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { drop(); run(); });

    function frame() {
      const now = performance.now();
      ctx.clearRect(0, 0, w, h);
      for (const [k, d] of trail) {
        const life = 1 - (now - d.t) / LIFE;
        if (life <= 0) trail.delete(k); else dot(d.x, d.y, life * life);
      }
      if (cur) {
        const target = 24 + 4 * (1 - Math.pow(1 - Math.min(1, (now - since) / LIFE), 3));
        radius += (target - radius) * 0.12;
        const n = Math.round(radius / STEP) * STEP;
        for (let dy = -n; dy <= n; dy += STEP) {
          for (let dx = -n; dx <= n; dx += STEP) {
            if (!dx && !dy) continue;
            const dist = Math.hypot(dx, dy);
            if (dist <= radius) dot(cur.x + dx, cur.y + dy, 0.5 * Math.pow(1 - dist / radius, 1.5));
          }
        }
        dot(cur.x, cur.y, 1);
      }
      ctx.globalAlpha = 1;
      if ((cur || trail.size) && !document.hidden) requestAnimationFrame(frame);
      else { running = false; if (document.hidden) ctx.clearRect(0, 0, w, h); }
    }
  }

  /* ---------- 2. Label burst ---------- */
  const PAD = 40, BURST_MS = 900;

  function attachBurst(label) {
    if (label._burst) return;
    label._burst = true;
    label.classList.add('pb');
    const host = label.closest('a, button') || label;
    const cv = document.createElement('canvas');
    cv.className = 'pfx';
    cv.setAttribute('aria-hidden', 'true');
    let raf = 0, timer = 0, inside = false;

    /* Read the label's text as a list of opaque pixels. */
    function sample() {
      const cs = getComputedStyle(label);
      const r = label.getBoundingClientRect();
      const w = Math.ceil(r.width) + PAD * 2, h = Math.ceil(r.height) + PAD * 2;
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const x = c.getContext('2d', { willReadFrequently: true });
      x.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      x.textBaseline = 'alphabetic';
      if ('letterSpacing' in x) x.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
      const text = label.textContent;
      const m = x.measureText(text);
      const asc = m.fontBoundingBoxAscent || m.actualBoundingBoxAscent;
      const desc = m.fontBoundingBoxDescent || m.actualBoundingBoxDescent;
      x.fillText(text, PAD, PAD + (r.height - (asc + desc)) / 2 + asc);
      const data = x.getImageData(0, 0, w, h).data;
      const pts = [];
      let minx = 1e9, maxx = -1e9, sumy = 0;
      for (let py = 0; py < h; py++) {
        for (let px = 0; px < w; px++) {
          if (data[(py * w + px) * 4 + 3] > 110) {
            pts.push(px, py);
            if (px < minx) minx = px;
            if (px > maxx) maxx = px;
            sumy += py;
          }
        }
      }
      const n = pts.length / 2;
      return { pts, n, w, h, minx, span: Math.max(1, maxx - minx), cx: (minx + maxx) / 2, cy: n ? sumy / n : h / 2 };
    }

    /* Give every pixel a direction, a distance and a start delay (left to right). */
    function particles(s, seed) {
      const out = [];
      for (let i = 0; i < s.n; i++) {
        const x = s.pts[i * 2], y = s.pts[i * 2 + 1];
        const ang = Math.atan2(y - s.cy, (x - s.cx) * 0.6) + (Math.random() - 0.5) * 2.2;
        out.push({ x, y, cos: Math.cos(ang), sin: Math.sin(ang), d: 5 + Math.random() * 15, lift: (Math.random() - 0.3) * 5, n: i * 7 + seed, del: Math.random() * 0.12 + ((x - s.minx) / s.span) * 0.14 });
      }
      return out;
    }

    function lockWidth() {
      if (label.classList.contains('burst')) return;
      label.style.minWidth = '';
      const was = label.classList.contains('it');
      label.classList.remove('it');
      const a = label.getBoundingClientRect().width;
      label.classList.add('it');
      const b = label.getBoundingClientRect().width;
      label.classList.toggle('it', was);
      label.style.minWidth = Math.ceil(Math.max(a, b)) + 'px';
    }
    label._lockWidth = lockWidth;
    lockWidth();

    function play(on) {
      if (!allowed()) { label.classList.toggle('it', on); return; }
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      label.classList.remove('burst');
      const before = sample();
      const inkFrom = parseRgb(getComputedStyle(label).color);
      label.classList.toggle('it', on);
      const after = sample();
      const inkTo = parseRgb(getComputedStyle(label).color);
      label.classList.add('burst');

      const w = Math.max(before.w, after.w), h = Math.max(before.h, after.h);
      const dpr = Math.min(devicePixelRatio || 1, 2);
      cv.width = w * dpr; cv.height = h * dpr;
      cv.style.cssText = `width:${w}px;height:${h}px;left:${-PAD}px;top:${-PAD}px`;
      cv.classList.remove('out');
      if (!cv.isConnected) label.appendChild(cv);
      const ctx = cv.getContext('2d');
      const oldP = particles(before, 3), newP = particles(after, 101);
      const t0 = performance.now();

      const px = (x, y, alpha, colour, glow) => {
        if (alpha <= 0.02) return;
        const rx = Math.round(x), ry = Math.round(y);
        ctx.fillStyle = rgb(colour);
        if (glow > 0) { ctx.globalAlpha = Math.min(1, alpha) * 0.22 * glow; ctx.fillRect(rx - 1, ry - 1, 3, 3); }
        ctx.globalAlpha = Math.min(1, alpha);
        ctx.fillRect(rx, ry, 1, 1);
      };

      (function frame(now) {
        const k = Math.min(1, (now - t0) / BURST_MS);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        // old text flies apart
        for (const p of oldP) {
          const t = clamp((k - p.del) / 0.42);
          if (t >= 1) continue;
          const e = 1 - Math.pow(1 - t, 3);
          px(p.x + p.cos * p.d * e, p.y + p.sin * p.d * e - p.lift * e + t * t * 5, Math.pow(1 - t, 1.4),
            mix(rainbowFor(p.n), inkFrom, Math.min(1, Math.max(0, 0.5 - t * 4) * 1.4)), clamp(t * 4));
        }
        // new text gathers
        for (const p of newP) {
          const t = clamp((k - 0.3 - p.del) / 0.5);
          if (t <= 0) continue;
          const e = 1 - easeInOut(t);
          const settle = clamp((t - 0.8) / 0.2);
          px(p.x + p.cos * p.d * e, p.y + p.sin * p.d * e - p.lift * e, Math.min(1, t * 2.2),
            mix(rainbowFor(p.n), inkTo, Math.min(1, settle * 1.4)), 1 - settle);
        }
        ctx.globalAlpha = 1;
        if (k < 1) { raf = requestAnimationFrame(frame); return; }
        raf = 0;
        label.classList.remove('burst');
        cv.classList.add('out');
        timer = setTimeout(() => cv.remove(), 240);
      })(t0);
    }

    host.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      if (inside) return;
      inside = true;
      play(true);
    });
    host.addEventListener('pointerleave', () => { if (inside) { inside = false; play(false); } });
    host.addEventListener('focusin', () => { if (host.matches(':focus-visible') && !inside) { inside = true; play(true); } });
    host.addEventListener('focusout', () => { if (inside && !host.matches(':hover')) { inside = false; play(false); } });
  }

  /* Wrap a bare text label in a span so the burst can swap its font without moving the box. */
  function labelOf(el) {
    if (el.children.length === 0) {
      const span = document.createElement('span');
      span.textContent = el.textContent;
      el.textContent = '';
      el.appendChild(span);
      return span;
    }
    return el;
  }

  function bursts(wrapSel, directSel) {
    if (!fine.matches) return;
    const go = () => {
      const all = [...document.querySelectorAll(wrapSel)].map(labelOf).concat([...document.querySelectorAll(directSel)]);
      all.forEach(attachBurst);
      let t = 0;
      addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => all.forEach((l) => l._lockWidth()), 150); });
    };
    const ready = document.fonts && document.fonts.load ? document.fonts.load('italic 400 17px "Instrument Serif"').catch(() => {}) : Promise.resolve();
    ready.then(go);
  }

  /* ---------- 3. Pixel lens on large text ---------- */
  const MARGIN = 100;

  function rasterise(target) {
    const box = target.getBoundingClientRect();
    const size = parseFloat(getComputedStyle(target).fontSize) || 100;
    const cell = Math.max(3, Math.round(size / 36));
    const cols = Math.ceil(box.width / cell), rows = Math.ceil(box.height / cell);
    const c = document.createElement('canvas');
    c.width = cols; c.height = rows;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.scale(1 / cell, 1 / cell);
    x.textBaseline = 'alphabetic';
    const inks = [], inkIdx = new Map();
    const inkId = (el) => {
      let col = getComputedStyle(el).color;
      const m = col.match(/[\d.]+/g) || [];
      if (m.length === 4 && +m[3] === 0) { const g = el.closest('[data-ink]'); col = g ? g.dataset.ink : getComputedStyle(target).color; }
      if (!inkIdx.has(col)) { inkIdx.set(col, inks.length); inks.push(col); }
      return inkIdx.get(col);
    };
    // Each ink is drawn with its index in the red channel so cells remember their colour.
    const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const cs = getComputedStyle(node.parentElement);
      x.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      x.fillStyle = `rgb(${inkId(node.parentElement)},0,0)`;
      const m = x.measureText('Hg');
      const asc = m.fontBoundingBoxAscent ?? m.actualBoundingBoxAscent;
      const desc = m.fontBoundingBoxDescent ?? m.actualBoundingBoxDescent;
      for (let i = 0; i < node.length; i++) {
        const ch = node.data[i];
        if (ch === ' ' || ch === '\n') continue;
        range.setStart(node, i); range.setEnd(node, i + 1);
        const r = range.getBoundingClientRect();
        if (!r.width) continue;
        x.fillText(ch, r.left - box.left, r.top - box.top + (r.height - (asc + desc)) / 2 + asc);
      }
    }
    target.querySelectorAll('i').forEach((sq) => {
      const r = sq.getBoundingClientRect();
      if (!r.width) return;
      const bg = getComputedStyle(sq).backgroundColor;
      if (!inkIdx.has(bg)) { inkIdx.set(bg, inks.length); inks.push(bg); }
      x.fillStyle = `rgb(${inkIdx.get(bg)},0,0)`;
      x.fillRect(r.left - box.left, r.top - box.top, r.width, r.height);
    });
    const d = x.getImageData(0, 0, cols, rows).data;
    const a = new Uint8Array(cols * rows), ink = new Uint8Array(cols * rows);
    for (let i = 0; i < a.length; i++) { a[i] = d[i * 4 + 3]; ink[i] = Math.min(inks.length - 1, d[i * 4]); }
    return { cell, cols, rows, a, ink, inks, w: box.width, size };
  }

  function attachLens(target) {
    if (!target || target._lens) return;
    target._lens = true;
    // host listens for the pointer and carries the canvas; the text itself gets masked
    const host = document.createElement('div');
    host.className = 'lens-host';
    target.parentNode.insertBefore(host, target);
    host.appendChild(target);
    target.classList.add('lens-target');
    const cv = document.createElement('canvas');
    cv.className = 'lens-px';
    cv.setAttribute('aria-hidden', 'true');
    host.appendChild(cv);
    const ctx = cv.getContext('2d');
    const noise = new Float32Array(4096).map(() => Math.random());
    let ras = null, raf = 0, over = false, p = 0, mx = 0, my = 0, cx = 0, cy = 0, dpr = 1;

    function fit() {
      dpr = Math.min(2, devicePixelRatio || 1);
      const w = Math.round((host.clientWidth + MARGIN * 2) * dpr), h = Math.round((host.clientHeight + MARGIN * 2) * dpr);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    }

    function frame() {
      raf = 0;
      if (!ras) return;
      p += ((over ? 1 : 0) - p) * (over ? 0.16 : 0.12);
      cx += (mx - cx) * 0.35;
      cy += (my - cy) * 0.35;
      const hr = host.getBoundingClientRect(), tr = target.getBoundingClientRect();
      const ox = tr.left - hr.left, oy = tr.top - hr.top;
      const R = ras.size * 0.55 * (0.35 + 0.65 * p), s = ras.cell;
      target.style.setProperty('--px-x', (cx - ox).toFixed(1) + 'px');
      target.style.setProperty('--px-y', (cy - oy).toFixed(1) + 'px');
      target.style.setProperty('--px-r', (R * p).toFixed(1) + 'px');
      host.classList.toggle('is-px', p > 0.01);
      ctx.setTransform(dpr, 0, 0, dpr, MARGIN * dpr, MARGIN * dpr);
      ctx.clearRect(-MARGIN, -MARGIN, cv.width / dpr, cv.height / dpr);

      if (p > 0.01) {
        const push = ras.size * 0.2 * p;
        const c0 = Math.max(0, Math.floor((cx - R - ox) / s)), c1 = Math.min(ras.cols - 1, Math.ceil((cx + R - ox) / s));
        const r0 = Math.max(0, Math.floor((cy - R - oy) / s)), r1 = Math.min(ras.rows - 1, Math.ceil((cy + R - oy) / s));
        for (let col = c0; col <= c1; col++) {
          const px = ox + col * s + s / 2;
          for (let row = r0; row <= r1; row++) {
            const alpha = ras.a[row * ras.cols + col];
            if (alpha < 40) continue;
            const py = oy + row * s + s / 2;
            const dx = px - cx, dy = py - cy, dist = Math.hypot(dx, dy);
            if (dist > R) continue;
            const edge = 1 - smooth(R * 0.7, R, dist);
            const force = Math.pow(1 - dist / R, 2);
            const n1 = noise[(col * 31 + row * 17) & 4095], n2 = noise[(col * 7 + row * 131) & 4095];
            const ux = dist ? dx / dist : 0, uy = dist ? dy / dist : -1;
            const spark = force > 0.2 && n1 > 0.9;
            const out = push * force * (spark ? 1.6 + n2 * 1.6 : n1 * 1.1 - 0.2);
            const jitter = s * 2.2 * force * p;
            const fx = Math.round((px + ux * out + (n2 - 0.5) * jitter) / s) * s;
            const fy = Math.round((py + uy * out + (n1 - 0.5) * jitter) / s) * s;
            ctx.globalAlpha = (alpha / 255) * edge * (spark ? 0.95 : 1);
            ctx.fillStyle = spark ? rgb(RAINBOW[Math.floor(n2 * 7) % 7]) : ras.inks[ras.ink[row * ras.cols + col]];
            ctx.fillRect(fx - s / 2, fy - s / 2, s, s);
          }
        }
        ctx.globalAlpha = 1;
      }
      if (over || p > 0.01) raf = requestAnimationFrame(frame);
      else { host.classList.remove('is-px'); target.style.removeProperty('--px-r'); }
    }

    host.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || !allowed()) return;
      const r = host.getBoundingClientRect();
      mx = e.clientX - r.left; my = e.clientY - r.top;
      if (!over) {
        if (!ras || Math.abs(ras.w - target.getBoundingClientRect().width) > 1) ras = rasterise(target);
        fit();
        over = true; cx = mx; cy = my;
      }
      if (!raf) raf = requestAnimationFrame(frame);
    });
    host.addEventListener('pointerleave', () => { over = false; if (!raf && ras) raf = requestAnimationFrame(frame); });
    addEventListener('resize', () => { ras = null; });
    if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => { ras = null; });
  }

  window.Fx = { cursorTrail, bursts, attachLens };
})();
