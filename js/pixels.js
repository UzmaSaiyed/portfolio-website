/* Pixel effects: a canvas grid of square cells.
   - trail: cells light up under the pointer and fade out
   - cover / reveal: cells switch on or off in random order (transitions) */
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  class PixelGrid {
    constructor(canvas, opts = {}) {
      this.c = canvas;
      this.ctx = canvas.getContext('2d');
      this.o = Object.assign({ cell: 28, colors: ['#ffffff'], alpha: 1, fade: 0.035, spread: 1, host: canvas.parentElement, trail: true }, opts);
      this.cells = new Map(); // key -> {a, color}
      this.mode = null;       // null | 'cover' | 'reveal'
      this.running = false;
      this.tick = this.tick.bind(this);
      this.resize();
      new ResizeObserver(() => this.resize()).observe(this.c);
      if (this.o.trail && !reduce) {
        this.o.host.addEventListener('pointermove', (e) => this.onMove(e));
      }
    }

    resize() {
      const r = this.c.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.w = r.width; this.h = r.height;
      this.c.width = Math.max(1, Math.round(r.width * dpr));
      this.c.height = Math.max(1, Math.round(r.height * dpr));
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const s = typeof this.o.cell === 'function' ? this.o.cell(this.w, this.h) : this.o.cell;
      this.cols = Math.max(1, Math.ceil(this.w / s));
      this.rows = Math.max(1, Math.ceil(this.h / s));
      this.sx = this.w / this.cols;
      this.sy = this.h / this.rows;
      if (this.full) this.paintFull();
    }

    pick() { return this.o.colors[(Math.random() * this.o.colors.length) | 0]; }

    onMove(e) {
      if (this.mode) return;
      const r = this.c.getBoundingClientRect();
      const cx = Math.floor((e.clientX - r.left) / this.sx);
      const cy = Math.floor((e.clientY - r.top) / this.sy);
      const n = this.o.spread;
      for (let dy = -n; dy <= n; dy++) {
        for (let dx = -n; dx <= n; dx++) {
          const x = cx + dx, y = cy + dy;
          if (x < 0 || y < 0 || x >= this.cols || y >= this.rows) continue;
          const centre = dx === 0 && dy === 0;
          if (!centre && Math.random() > 0.3) continue;
          this.cells.set(x + ',' + y, { x, y, a: centre ? 1 : 0.4 + Math.random() * 0.5, color: this.pick() });
        }
      }
      this.start();
    }

    start() { if (!this.running) { this.running = true; requestAnimationFrame(this.tick); } }

    paintFull() {
      this.ctx.clearRect(0, 0, this.w, this.h);
      this.ctx.globalAlpha = 1;
      this.ctx.fillStyle = this.fullColor;
      this.ctx.fillRect(0, 0, this.w, this.h);
    }

    /* cover(): cells switch on until the canvas is solid. reveal(): the reverse. */
    cover(color, dur = 650) { return this.sweep('cover', color, dur); }
    reveal(color, dur = 800) { return this.sweep('reveal', color, dur); }

    sweep(mode, color, dur) {
      return new Promise((done) => {
        this.fullColor = color;
        if (reduce) {
          this.full = mode === 'cover';
          if (this.full) this.paintFull(); else this.ctx.clearRect(0, 0, this.w, this.h);
          return done();
        }
        this.cells.clear();
        this.full = false;
        this.mode = mode;
        this.t0 = performance.now();
        this.dur = dur;
        this.order = new Float32Array(this.cols * this.rows);
        for (let i = 0; i < this.order.length; i++) this.order[i] = Math.random() * 0.85;
        this.done = done;
        this.start();
      });
    }

    tick(now) {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.w, this.h);

      if (this.mode) {
        const p = Math.min(1, (now - this.t0) / this.dur);
        ctx.globalAlpha = 1;
        ctx.fillStyle = this.fullColor;
        for (let y = 0; y < this.rows; y++) {
          for (let x = 0; x < this.cols; x++) {
            const on = p >= this.order[y * this.cols + x];
            const show = this.mode === 'cover' ? on : !on;
            if (show) ctx.fillRect(Math.floor(x * this.sx), Math.floor(y * this.sy), Math.ceil(this.sx) + 1, Math.ceil(this.sy) + 1);
          }
        }
        if (p >= 1) {
          const mode = this.mode;
          this.mode = null;
          this.full = mode === 'cover';
          if (this.full) this.paintFull(); else ctx.clearRect(0, 0, this.w, this.h);
          this.running = false;
          const d = this.done; this.done = null; d && d();
          return;
        }
        return requestAnimationFrame(this.tick);
      }

      if (this.full) { this.paintFull(); this.running = false; return; }

      this.cells.forEach((c, k) => {
        c.a -= this.o.fade;
        if (c.a <= 0) return this.cells.delete(k);
        ctx.globalAlpha = Math.min(1, c.a) * this.o.alpha;
        ctx.fillStyle = c.color;
        ctx.fillRect(Math.floor(c.x * this.sx), Math.floor(c.y * this.sy), Math.ceil(this.sx), Math.ceil(this.sy));
      });
      ctx.globalAlpha = 1;
      if (this.cells.size) requestAnimationFrame(this.tick); else this.running = false;
    }
  }

  /* Shared full-screen transition between pages and after the loader. */
  let pageGrid = null;
  function pageTransition() {
    const el = document.getElementById('pxTransition');
    if (!el) return null;
    if (!pageGrid) pageGrid = new PixelGrid(el, { trail: false, cell: (w, h) => Math.max(w, h) / 16 });
    return pageGrid;
  }

  /* Leave the page with a pixel cover, then follow the link. */
  function navigate(url) {
    const g = pageTransition();
    if (!g || reduce) { location.href = url; return; }
    sessionStorage.setItem('px-enter', '1');
    g.cover('#f5f5fa', 550).then(() => { location.href = url; });
  }

  // When coming back through the browser's back button, clear any leftover cover.
  window.addEventListener('pageshow', (e) => {
    if (e.persisted && pageGrid) { pageGrid.full = false; pageGrid.ctx.clearRect(0, 0, pageGrid.w, pageGrid.h); }
  });

  /* Draw a project's terminal-style visual into el. */
  function renderScreen(el, p) {
    el.dataset.accent = p.accent;
    const term = document.createElement('div');
    term.className = 'term';
    const bar = document.createElement('div');
    bar.className = 'term__bar';
    bar.innerHTML = '<i></i><i></i><i></i>';
    const title = document.createElement('span');
    title.textContent = p.screen.title;
    bar.appendChild(title);
    const body = document.createElement('div');
    body.className = 'term__body';
    p.screen.lines.forEach(([kind, text], i) => {
      const line = document.createElement('p');
      line.className = 't-' + kind;
      line.style.setProperty('--i', i);
      line.textContent = text;
      body.appendChild(line);
    });
    term.append(bar, body);
    el.replaceChildren(term);
    requestAnimationFrame(() => requestAnimationFrame(() => term.classList.add('run')));
  }

  window.PixelGrid = PixelGrid;
  window.Px = { pageTransition, navigate, renderScreen, reduce };
})();
