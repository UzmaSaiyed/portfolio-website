(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const PAPER = '#f5f5fa';
  const body = document.body;
  const root = document.documentElement;
  const grid = Px.pageTransition();

  /* ---------- Page entry: loader or pixel reveal ---------- */
  function ready() {
    body.classList.remove('is-loading');
    body.classList.add('is-ready');
  }

  function pixelIn() {
    grid.fullColor = PAPER;
    grid.full = true;
    grid.paintFull();
    root.classList.remove('px-enter');
    ready();
    return grid.reveal(PAPER, 900);
  }

  const loader = $('#loader');
  const arrivedByTransition = sessionStorage.getItem('px-enter');
  sessionStorage.removeItem('px-enter');

  if (arrivedByTransition) {
    loader && loader.classList.add('is-done');
    pixelIn();
  } else if (loader && !sessionStorage.getItem('seen-loader') && !Px.reduce) {
    const fill = $('#loaderFill');
    const pct = $('#loaderPct');
    const t0 = performance.now();
    const DUR = 1900;
    (function step(now) {
      const t = Math.min(1, (now - t0) / DUR);
      const p = Math.round((1 - Math.pow(1 - t, 3)) * 100);
      pct.textContent = p + '%';
      fill.style.clipPath = `inset(${100 - p}% 0 0 0)`;
      if (t < 1) return requestAnimationFrame(step);
      sessionStorage.setItem('seen-loader', '1');
      setTimeout(() => { loader.classList.add('is-done'); pixelIn(); }, 350);
    })(t0);
  } else {
    loader && loader.classList.add('is-done');
    ready();
  }

  /* ---------- Header ---------- */

  /* dark bar behind the nav once the page has scrolled */
  const header = $('#header');
  const onTop = () => header.classList.toggle('is-scrolled', scrollY > 10);
  addEventListener('scroll', onTop, { passive: true });
  onTop();

  const menuBtn = $('#menuBtn');
  if (menuBtn) {
    const setMenu = (open) => {
      body.classList.toggle('menu-open', open);
      menuBtn.setAttribute('aria-expanded', open);
      menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    };
    menuBtn.addEventListener('click', () => setMenu(!body.classList.contains('menu-open')));
    $$('#nav a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  }


  /* Hero headline word stagger */
  $$('.hero__title .w').forEach((w, i) => w.style.setProperty('--i', i));

  /* ---------- Reveal on scroll, counters, chart ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      $$('[data-count]', e.target).forEach(count);
      io.unobserve(e.target);
    });
  }, { threshold: 0.18 });
  $$('.reveal, .chart').forEach((el, i) => {
    // small stagger for siblings that enter together
    if (!el.style.getPropertyValue('--d') && el.parentElement && el.matches('.reveal')) {
      const sibs = $$(':scope > .reveal', el.parentElement);
      const n = sibs.indexOf(el);
      if (n > 0 && sibs.length > 1 && !el.closest('.hero')) el.style.setProperty('--d', Math.min(n, 5) * 0.08 + 's');
    }
    io.observe(el);
  });

  function count(el) {
    const target = parseFloat(el.dataset.count);
    const dec = +el.dataset.decimals || 0;
    if (Px.reduce) { el.textContent = target.toFixed(dec); return; }
    const t0 = performance.now();
    (function step(now) {
      const t = Math.min(1, (now - t0) / 1600);
      el.textContent = (target * (1 - Math.pow(1 - t, 4))).toFixed(dec);
      if (t < 1) requestAnimationFrame(step);
    })(t0);
  }

  /* ---------- Hover effects (see fx.js) ---------- */
  Fx.cursorTrail();
  Fx.bursts('.nav a, .pill, .cta__label, .back', '.arrow-link > span');
  ['.hero__title', '.case-hero h1', '.next__name'].forEach((s) => Fx.attachLens($(s)));

  /* Matrix cells are focusable so the hover detail is reachable by keyboard and touch */
  $$('.cell').forEach((c) => { c.tabIndex = 0; c.setAttribute('aria-label', c.textContent.trim() + ': ' + c.dataset.tip); });

  /* ---------- Links that leave with a pixel transition ---------- */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-px-nav], a[data-project]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    Px.navigate(a.href);
  });

  /* ---------- Selected work: pinned, the project changes as you scroll ---------- */
  const slider = $('#slider');
  if (slider) {
    const P = SITE.projects;
    const pin = $('#workPin');
    const stages = $('#sStages');
    const stage = $('.slider__stage', stages);
    const pad = (n) => String(n).padStart(2, '0');
    const wide = matchMedia('(min-width: 961px) and (min-height: 600px)');
    $('#sTot').textContent = pad(P.length);

    function fill(el, p) {
      const url = 'project.html?id=' + p.id;
      $('.slider__name', el).textContent = p.name;
      $('.js-kind', el).textContent = p.kind;
      $('.js-status', el).textContent = p.status;
      $('.slider__desc', el).textContent = p.summary;
      $$('a', el).forEach((a) => { a.href = url; a.dataset.project = p.id; });
      $('.slider__visual', el).setAttribute('aria-label', 'Open case study: ' + p.name);
      Px.renderScreen($('.screen', el), p);
    }

    if (!wide.matches || Px.reduce) {
      // Small screens and reduced motion: all projects listed one after another.
      slider.classList.add('is-static');
      P.forEach((p, i) => {
        const el = i ? stage.cloneNode(true) : stage;
        if (i) stages.appendChild(el);
        fill(el, p);
      });
    } else {
      pin.classList.add('is-pinned');
      pin.style.setProperty('--n', P.length);
      const tabsEl = $('#sIndex');
      const tabs = P.map((p, i) => {
        const t = document.createElement('div');
        t.className = 'slider__tab';
        t.innerHTML = `<small>${pad(i + 1)}</small><span>${p.short}</span>`;
        tabsEl.appendChild(t);
        return t;
      });
      const text = $('.slider__text', stage);
      const px = new PixelGrid($('.slider__px', stage), { cell: 30, trail: false });
      let cur = -1, want = 0, busy = false;

      function show(i) {
        cur = i;
        fill(stage, P[i]);
        $('#sCur').textContent = pad(i + 1);
        tabs.forEach((t, n) => t.classList.toggle('is-on', n === i));
      }

      async function sync() {
        if (busy || want === cur) return;
        busy = true;
        text.classList.add('is-out');
        await px.cover(PAPER, 280);
        show(want);
        text.classList.remove('is-out');
        await px.reveal(PAPER, 450);
        busy = false;
        sync();
      }

      function onScroll() {
        const r = pin.getBoundingClientRect();
        const travel = r.height - innerHeight;
        const prog = Math.min(0.9999, Math.max(0, -r.top / travel)) * P.length;
        want = Math.floor(prog);
        tabs.forEach((t, n) => t.style.setProperty('--p', Math.min(1, Math.max(0, prog - n)).toFixed(3)));
        sync();
      }

      show(0);
      addEventListener('scroll', onScroll, { passive: true });
      addEventListener('resize', onScroll);
      onScroll();
    }
    wide.addEventListener('change', () => location.reload());
  }

})();
