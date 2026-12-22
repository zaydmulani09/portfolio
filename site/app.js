(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const dark = matchMedia('(prefers-color-scheme:dark)');
  const colors = {};
  const repaint = [];

  const readColors = () => {
    const s = getComputedStyle(root);
    for (const n of ['paper', 'ink', 'drop', 'label', 'band', 'lead']) colors[n] = s.getPropertyValue('--' + n).trim();
  };

  const sprites = (rx, ry, k, letters = '', size = 9) => {
    let seed = 11;
    const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const one = (paint) => {
      const c = document.createElement('canvas');
      c.width = (rx * 2 + 8) * k;
      c.height = (ry * 2 + 8) * k;
      const g = c.getContext('2d');
      g.scale(k, k);
      g.translate(rx + 4, ry + 4);
      paint(g);
      return c;
    };
    const marks = Array.from({ length: 12 }, () =>
      one((g) => {
        g.strokeStyle = colors.lead;
        g.lineCap = g.lineJoin = 'round';
        const lean = 0.4 + r() * 0.8;
        const over = 0.92 + r() * 0.24;
        g.rotate((r() - 0.5) * 0.24);
        for (let p = 0; p < 2; p++) {
          g.lineWidth = 1.3 + r() * 0.9;
          g.globalAlpha = 0.68 + r() * 0.2;
          g.beginPath();
          for (let i = 0, n = 9 + Math.floor(r() * 5); i <= n; i++) {
            const u = -1 + (2 * i) / n;
            const h = Math.sqrt(Math.max(0.08, 1 - u * u));
            g.lineTo(u * rx * over + (i % 2 ? lean : -lean) + r() - 0.5, (i % 2 ? 1 : -1) * h * ry * 0.88 + (r() - 0.5) * 0.9);
          }
          g.stroke();
        }
      }),
    );
    const smudge = one((g) => {
      g.fillStyle = colors.lead;
      for (let i = 0; i < 26; i++) {
        g.globalAlpha = 0.09;
        g.beginPath();
        g.ellipse((r() - 0.4) * rx * 1.5, (r() - 0.5) * ry * 1.1, rx * (0.4 + r() * 0.5), ry * 0.45, 0, 0, 7);
        g.fill();
      }
    });
    const ring = (letter) =>
      one((g) => {
        g.strokeStyle = colors.drop;
        g.lineWidth = 1.2;
        g.beginPath();
        g.ellipse(0, 0, rx, ry, 0, 0, 7);
        g.stroke();
        g.fillStyle = colors.label;
        g.font = `500 ${size}px Form`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(letter, 0, 0.6);
      });
    return { marks, smudge, rings: [...(letters || ' ')].map(ring) };
  };

  readColors();
  const recolor = () => {
    readColors();
    repaint.forEach((f) => f());
  };
  dark.addEventListener('change', recolor);
  let width = 0;
  requestAnimationFrame(() => (width = innerWidth));
  addEventListener('resize', () => {
    if (innerWidth === width) return;
    width = innerWidth;
    repaint.forEach((f) => f());
  });
  const small = matchMedia('(max-width:760px)');
  const phone = () => small.matches;
  window.pencil = { phone, $, $$, calm, colors, sprites, onRepaint: (f) => repaint.push(f), dpr: () => Math.min(2, devicePixelRatio || 1) };

  const theme = $('[data-theme-toggle]');
  const isDark = () => (root.dataset.theme ? root.dataset.theme === 'dark' : dark.matches);
  const press = () => theme.setAttribute('aria-pressed', String(isDark()));
  press();
  dark.addEventListener('change', press);
  theme.addEventListener('click', () => {
    root.dataset.theme = isDark() ? 'light' : 'dark';
    try {
      localStorage.setItem('theme', root.dataset.theme);
    } catch {}
    press();
    recolor();
  });

  const stop = (fig) => {
    fig.classList.remove('live');
    $('iframe', fig).remove();
    $('img', fig).hidden = false;
    $('[data-run]', fig).setAttribute('aria-pressed', 'false');
  };
  for (const b of $$('[data-run]')) {
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', async () => {
      const fig = b.closest('figure');
      if (fig.classList.contains('live')) return stop(fig);
      $$('figure.live').forEach(stop);
      b.setAttribute('aria-pressed', 'true');
      try {
        await fetch(b.dataset.run, { mode: 'no-cors', cache: 'no-store' });
      } catch {
        location.href = b.dataset.run;
        return;
      }
      const f = document.createElement('iframe');
      f.src = b.dataset.run;
      f.title = `${b.dataset.title}, running`;
      f.allow = 'fullscreen; gpu';
      $('img', fig).hidden = true;
      fig.prepend(f);
      fig.classList.add('live');
      fig.scrollIntoView({ block: 'center' });
    });
  }

  for (const b of $$('[data-copy-from]')) {
    b.addEventListener('click', async () => {
      const was = b.textContent;
      try {
        await navigator.clipboard.writeText(document.getElementById(b.dataset.copyFrom).textContent);
        b.textContent = 'Copied';
      } catch {
        b.textContent = 'Copy failed';
      }
      setTimeout(() => (b.textContent = was), 1600);
    });
  }

  const filter = $('[data-filter]');
  if (filter) {
    const rows = $$('.rows li');
    const q = $('input[type=search]', filter);
    const run = () => {
      const words = q.value.toLowerCase().split(/\s+/).filter(Boolean);
      const lang = $('input[name=lang]:checked', filter).value;
      let n = 0;
      for (const li of rows) {
        const hit = (lang === 'All' || li.dataset.lang === lang) && words.every((w) => li.dataset.s.includes(w));
        li.hidden = !hit;
        n += hit;
      }
      $('output', filter).textContent = n === rows.length ? '' : `${n} shown`;
    };
    filter.addEventListener('input', run);
    filter.addEventListener('submit', (e) => e.preventDefault());
    q.value = new URLSearchParams(location.search).get('q') || '';
    run();
  }

  const nm = $('#nm');
  if (nm) {
    const ng = $('#ng');
    const g = ng.getContext('2d');
    const hits = $('#hits');
    let index = null;
    let sp;
    let began = 0;
    let next = 0;
    let frame = 0;
    let spot;
    const mark = (now) => {
      while (next < 13 && (now - began) / 60 > next) {
        spot(next);
        next++;
      }
      if (next < 13) frame = requestAnimationFrame(mark);
    };
    const draw = (now) => {
      cancelAnimationFrame(frame);
      const w = ng.clientWidth;
      if (!w) return;
      const k = pencil.dpr();
      const c = w / 13;
      const typing = phone() && nm.value;
      const top = phone() ? 40 : 46;
      const rh = phone() ? 9.4 : Math.max(14, c * 0.52);
      const rx = Math.min(10, c / 2 - 3);
      const ry = Math.min(5.6, rh / 2 - 1);
      const h = typing ? top + 1 : top + 10 + 26 * rh;
      if (ng.width !== Math.round(w * k) || ng.height !== Math.round(h * k)) {
        ng.style.height = h + 'px';
        ng.width = Math.round(w * k);
        ng.height = Math.round(h * k);
        sp = sprites(rx, ry, k, phone() ? '' : 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', Math.min(10, ry * 1.9));
      }
      g.setTransform(k, 0, 0, k, 0, 0);
      g.clearRect(0, 0, w, h);
      const s = (nm.value || 'ZAYD MULANI').toUpperCase().padEnd(13);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineWidth = 1.3;
      const put = (img, i, r) => g.drawImage(img, i * c + c / 2 - rx - 4, top + 6 + rh * (r + 0.5) - ry - 4, rx * 2 + 8, ry * 2 + 8);
      for (let i = 0; i < 13; i++) {
        if (i % 2 === 0) {
          g.fillStyle = colors.band;
          g.fillRect(i * c, top, c, h - top);
        }
        g.strokeStyle = colors.drop;
        g.strokeRect(i * c + 0.7, 0.7, c - (i === 12 ? 1.4 : 0), top - 1.4);
        g.fillStyle = colors.ink;
        g.font = `700 ${Math.round(c * 0.8)}px Schola`;
        g.fillText(s[i], i * c + c / 2, top / 2 + 1);
        if (typing) continue;
        for (let r = 0; r < 26; r++) put(sp.rings[r % sp.rings.length], i, r);
      }
      spot = (i) => {
        const r = s.charCodeAt(i) - 65;
        if (!typing && r >= 0 && r < 26) put(sp.marks[(i * 5 + r) % 12], i, r);
      };
      next = 0;
      mark(calm.matches ? 1e9 : now);
    };
    const place = () => (phone() ? $('.namebox') : $('.intro')).insertBefore(hits, phone() ? null : $('#rest'));
    const search = async () => {
      const v = nm.value.trim().toLowerCase();
      draw(1e9);
      hits.hidden = !v;
      $('#rest').hidden = Boolean(v);
      if (!v) return;
      index ||= await fetch('/search.json').then((r) => r.json()).catch(() => []);
      if (v !== nm.value.trim().toLowerCase()) return;
      const words = v.split(/\s+/);
      const found = index
        .map((x) => {
          const t = x.t.toLowerCase();
          const hay = `${t} ${x.d} ${x.s}`.toLowerCase();
          return words.every((w) => hay.includes(w)) ? [t.startsWith(v) ? 0 : t.includes(v) ? 1 : 2, x] : null;
        })
        .filter(Boolean)
        .sort((a, b) => a[0] - b[0]);
      hits.replaceChildren();
      for (const [, x] of found.slice(0, 7)) {
        const a = document.createElement('a');
        a.href = x.u;
        const b = document.createElement('b');
        b.textContent = x.t;
        a.append(b, x.d ? ` ${x.d}` : '');
        hits.append(a);
      }
      const note = document.createElement('p');
      note.className = 'fine';
      note.textContent = found.length ? (found.length > 7 ? `${found.length - 7} more. Keep typing.` : '') : 'Nothing here has that in it. Try rust, sqlite or gpu.';
      hits.append(note);
    };
    nm.addEventListener('input', search);
    nm.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') $('#hits a')?.click();
      if (e.key === 'Escape') {
        nm.value = '';
        search();
      }
    });
    ng.addEventListener('click', (e) => {
      const r = ng.getBoundingClientRect();
      const top = phone() ? 40 : 46;
      const i = Math.floor(((e.clientX - r.left) / r.width) * 13);
      const k = Math.floor(((e.clientY - r.top - top - 6) / (r.height - top - 10)) * 26);
      if (k < 0 || k > 25) return nm.focus();
      const s = nm.value.padEnd(i).split('');
      s[i] = String.fromCharCode(65 + k);
      nm.value = s.join('');
      search();
    });
    const focus = () => location.hash === '#find' && nm.focus({ preventScroll: true });
    addEventListener('hashchange', focus);
    document.fonts.load('700 23px Schola').then(() => document.fonts.load('500 10px Form')).finally(() => {
      place();
      began = performance.now() + 250;
      draw(began - 250);
      focus();
    });
    repaint.push(() => {
      ng.width = 0;
      place();
      draw(1e9);
    });
    nm.addEventListener('focus', () => matchMedia('(pointer:coarse)').matches && $('.namebox').scrollIntoView({ block: 'start' }));
    addEventListener('keydown', (e) => {
      if (e.key !== '/' || /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName)) return;
      e.preventDefault();
      nm.focus();
    });
  }

  const links = $$('.strip nav a[href^="#"]');
  const spots = links.map((a) => $(a.getAttribute('href')));
  if (links.length) {
    let was = -1;
    addEventListener(
      'scroll',
      () => {
        let k = -1;
        spots.forEach((s, i) => s && s.getBoundingClientRect().top < innerHeight * 0.4 && (k = i));
        if (k === was) return;
        was = k;
        links.forEach((a, i) => a.classList.toggle('cur', i === k));
        const nav = $('.strip nav');
        if (links[k] && nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: links[k].offsetLeft - nav.offsetLeft - 20, behavior: calm.matches ? 'auto' : 'smooth' });
      },
      { passive: true },
    );
  }
})();
