(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add('js');

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch {} }
  };

  /* ---------- theme toggle ---------- */
  const themeBtn = $('#themeBtn');
  const isDark = () => root.dataset.theme
    ? root.dataset.theme === 'dark'
    : matchMedia('(prefers-color-scheme: dark)').matches;
  const syncThemeBtn = () => { themeBtn.dataset.mode = isDark() ? 'dark' : 'light'; };
  const saved = store.get('gd-theme');
  if (saved === 'dark' || saved === 'light') root.dataset.theme = saved;
  syncThemeBtn();
  themeBtn.addEventListener('click', () => {
    const next = isDark() ? 'light' : 'dark';
    root.dataset.theme = next;
    store.set('gd-theme', next);
    syncThemeBtn();
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', syncThemeBtn);

  /* ---------- mobile menu ---------- */
  const header = $('.site-header');
  const burger = $('#burger');
  const setMenu = open => {
    header.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
  };
  burger.addEventListener('click', () => setMenu(!header.classList.contains('open')));
  $$('#navLinks a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  /* ---------- scroll progress ---------- */
  const bar = $('#progress');
  const onScroll = () => {
    const h = root.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${h > 0 ? Math.min(1, scrollY / h) : 0})`;
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- active nav link ---------- */
  const links = $$('#navLinks a');
  const spy = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
      }
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  ['about', 'projects', 'skills', 'resume', 'contact'].forEach(id => { const s = document.getElementById(id); if (s) spy.observe(s); });

  /* ---------- reveal on scroll ---------- */
  const revealObs = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); revealObs.unobserve(e.target); } });
  }, { threshold: 0.12 });
  $$('.reveal').forEach(el => revealObs.observe(el));

  /* ---------- typing role line ---------- */
  const roleEl = $('#role');
  const roles = ['Aspiring Software Developer', 'DSA Problem Solver', 'AI & ML Enthusiast', 'Electronics Engineer'];
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  async function typeLoop() {
    let i = 0;
    await sleep(2200);
    while (true) {
      const word = roles[i % roles.length];
      for (let n = word.length; n >= 0; n--) { roleEl.textContent = word.slice(0, n); await sleep(36); }
      i++;
      const next = roles[i % roles.length];
      await sleep(250);
      for (let n = 1; n <= next.length; n++) { roleEl.textContent = next.slice(0, n); await sleep(70); }
      await sleep(2000);
    }
  }
  if (!reduce) typeLoop();

  /* ---------- count-up stats ---------- */
  const countObs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      countObs.unobserve(e.target);
      const el = e.target, end = +el.dataset.count;
      if (reduce) return;
      const t0 = performance.now(), dur = 1200;
      const tick = now => {
        const p = Math.min(1, (now - t0) / dur);
        el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(tick);
      };
      el.textContent = '0';
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.6 });
  $$('[data-count]').forEach(el => countObs.observe(el));

  /* ---------- project filters ---------- */
  const filters = $$('.filter');
  const cards = $$('.card');
  filters.forEach(btn => btn.addEventListener('click', () => {
    filters.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    const f = btn.dataset.filter;
    cards.forEach(c => {
      const show = f === 'all' || c.dataset.cat === f;
      c.hidden = !show;
      if (show) { c.style.animation = 'none'; void c.offsetWidth; c.style.animation = ''; }
    });
  }));

  /* ---------- card details + tilt ---------- */
  cards.forEach(card => {
    const more = $('.more', card);
    more.addEventListener('click', () => {
      const open = card.classList.toggle('open');
      more.setAttribute('aria-expanded', String(open));
    });
    if (!reduce) {
      card.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse') return;
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        card.style.setProperty('--ry', (x * 6).toFixed(2) + 'deg');
        card.style.setProperty('--rx', (-y * 6).toFixed(2) + 'deg');
      });
      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      });
    }
  });

  /* ---------- marquee: duplicate the track for a seamless loop ---------- */
  const track = $('#marquee');
  if (track) track.innerHTML += track.innerHTML;

  /* ---------- copy buttons ---------- */
  $$('[data-copy]').forEach(btn => btn.addEventListener('click', async () => {
    const text = btn.dataset.copy, label = btn.textContent;
    const flash = msg => { btn.textContent = msg; setTimeout(() => { btn.textContent = label; }, 1600); };
    try {
      await navigator.clipboard.writeText(text);
      flash('Copied');
    } catch {
      const val = btn.closest('.contact-item').querySelector('.val');
      const range = document.createRange();
      range.selectNodeContents(val);
      const sel = getSelection(); sel.removeAllRanges(); sel.addRange(range);
      flash('Selected');
    }
  }));

  /* ---------- hero name: letters rise one by one ---------- */
  (() => {
    const h1 = $('.hero h1'); if (!h1 || reduce) return;
    let i = 0;
    const split = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          [...n.textContent].forEach(ch => {
            if (ch === ' ') { frag.appendChild(document.createTextNode(' ')); return; }
            const s = document.createElement('i');
            s.className = 'ltr'; s.textContent = ch; s.style.setProperty('--i', i++);
            frag.appendChild(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) split(n);
      });
    };
    split(h1);
  })();

  /* ---------- hero background: drifting circuit nodes ---------- */
  (() => {
    const cv = $('#net'); if (!cv || reduce) return;
    const ctx = cv.getContext('2d');
    const hero = cv.parentElement;
    let w = 0, h = 0, dpr = 1, nodes = [], raf = 0, visible = true, color = '#A8561A';
    const readColor = () => { color = getComputedStyle(root).getPropertyValue('--accent').trim() || color; };
    const resize = () => {
      dpr = Math.min(2, devicePixelRatio || 1);
      w = hero.clientWidth; h = hero.clientHeight;
      cv.width = w * dpr; cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.max(18, Math.min(60, Math.round(w * h / 22000)));
      nodes = Array.from({ length: n }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - .5) * .35, vy: (Math.random() - .5) * .35
      }));
    };
    const step = () => {
      raf = 0;
      if (!visible) return;
      ctx.clearRect(0, 0, w, h);
      readColor();
      ctx.fillStyle = color; ctx.strokeStyle = color;
      for (const p of nodes) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;
      }
      for (let a = 0; a < nodes.length; a++) {
        for (let b = a + 1; b < nodes.length; b++) {
          const dx = nodes[a].x - nodes[b].x, dy = nodes[a].y - nodes[b].y, d = Math.hypot(dx, dy);
          if (d < 130) {
            ctx.globalAlpha = (1 - d / 130) * .22; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(nodes[a].x, nodes[a].y); ctx.lineTo(nodes[b].x, nodes[b].y); ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = .45;
      for (const p of nodes) { ctx.beginPath(); ctx.arc(p.x, p.y, 2, 0, 6.283); ctx.fill(); }
      raf = requestAnimationFrame(step);
    };
    const kick = () => { if (!raf && visible) raf = requestAnimationFrame(step); };
    new IntersectionObserver(es => { visible = es[0].isIntersecting; kick(); }).observe(hero);
    addEventListener('resize', () => { resize(); kick(); });
    resize(); kick();
  })();

  /* ---------- soft glow that follows the mouse ---------- */
  (() => {
    const g = $('#glow');
    if (!g || reduce || !matchMedia('(pointer: fine)').matches) return;
    let tx = innerWidth / 2, ty = innerHeight / 3, x = tx, y = ty, on = false;
    addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; if (!on) { on = true; g.classList.add('on'); } }, { passive: true });
    const loop = () => {
      x += (tx - x) * .12; y += (ty - y) * .12;
      g.style.transform = `translate(${x - 200}px, ${y - 200}px)`;
      requestAnimationFrame(loop);
    };
    loop();
  })();

  /* ---------- photo leans toward the pointer ---------- */
  (() => {
    const ph = $('.photo'); if (!ph || reduce) return;
    ph.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const r = ph.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      ph.style.transform = `perspective(900px) rotateY(${(x * 8).toFixed(2)}deg) rotateX(${(-y * 8).toFixed(2)}deg)`;
    });
    ph.addEventListener('pointerleave', () => { ph.style.transform = ''; });
  })();

  /* ---------- skill chips pop in one by one ---------- */
  $$('.skill-card').forEach(card => {
    $$('li', card).forEach((li, n) => li.style.setProperty('--n', n));
    const o = new IntersectionObserver(es => { if (es[0].isIntersecting) { card.classList.add('in'); o.disconnect(); } }, { threshold: 0.2 });
    o.observe(card);
  });

  /* ---------- footer year ---------- */
  const y = $('#year'); if (y) y.textContent = new Date().getFullYear();
})();