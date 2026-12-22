(() => {
  const { $, phone, calm, colors: C, sprites, onRepaint, dpr } = window.pencil;
  const cv = $('#cv');
  const x = cv.getContext('2d');
  const book = $('#book');
  const ringButton = $('#ring');
  const mine = {};
  const base = document.createElement('canvas');
  let D, Q, sp, L;
  let run = 'a';
  let sel = 0;
  let ring = false;
  let switched = false;
  let anim = 0;
  let began = 0;
  const moved = (i) => D.a[i] !== D.b[i];
  const at = (ch) => 'ABCD'.indexOf(ch);
  const pos = (i) => {
    const r = i % L.rows;
    return [Math.floor(i / L.rows) * L.cw, 4 + r * L.rh + Math.floor(r / 5) * 5];
  };

  const measure = () => {
    const w = cv.clientWidth;
    const small = phone();
    const cols = small ? 5 : Math.max(5, Math.min(12, Math.round(w / 104)));
    const cw = w / cols;
    const rows = Math.ceil(600 / cols);
    const rh = small ? 14 : 15;
    const num = small ? 18 : 28;
    const step = (cw - num - (small ? 5 : 14)) / 4;
    const ry = small ? 4.4 : 5.2;
    L = { w, cols, cw, rows, rh, num, step, ry, rx: Math.min(step / 2 - 1.2, 9.5), k: dpr(), h: rows * rh + Math.floor((rows - 1) / 5) * 5 + 8 };
    cv.style.height = L.h + 'px';
  };

  const layout = () => {
    measure();
    cv.width = L.w * L.k;
    cv.height = L.h * L.k;
    sp = sprites(L.rx, L.ry, L.k, phone() ? '' : 'ABCD');
    print();
    draw();
  };

  const print = () => {
    const { k, num, step, rx, ry, rh, cw, rows, cols } = L;
    base.width = cv.width;
    base.height = cv.height;
    const g = base.getContext('2d');
    g.scale(k, k);
    g.fillStyle = C.band;
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r += 10) g.fillRect(c * cw, 4 + r * rh + r - 2, cw - 8, rh * 5 + 1);
    const big = num > 20;
    g.textBaseline = 'middle';
    g.textAlign = 'right';
    g.fillStyle = C.label;
    g.font = `600 ${big ? 11 : 10}px Form`;
    for (let i = 0; i < 600; i++) {
      const [px, py] = pos(i);
      const cy = py + rh / 2 - 1;
      if (big || i % 5 === 0) g.fillText(i + 1, px + num - (big ? 5 : 3), cy + 0.5);
      for (let b = 0; b < 4; b++) g.drawImage(sp.rings[b % sp.rings.length], px + num + step * (b + 0.5) - rx - 4, cy - ry - 4, rx * 2 + 8, ry * 2 + 8);
    }
  };

  const draw = (now = 0) => {
    const { k, w, h, num, step, rx, ry, rh, cw } = L;
    x.setTransform(k, 0, 0, k, 0, 0);
    x.clearRect(0, 0, w, h);
    x.drawImage(base, 0, 0, w, h);
    const p = anim ? Math.min(1, (now - began) / 1500) : 1;
    const from = run === 'a' ? 'b' : 'a';
    for (let i = 0; i < 600; i++) {
      const [px, py] = pos(i);
      const cy = py + rh / 2 - 1;
      const m = moved(i);
      const turn = (i / 600) * 0.75;
      const done = !m || !anim || p >= turn + 0.25;
      const R = done ? run : from;
      const other = D[R === 'a' ? 'b' : 'a'][i];
      for (let b = 0; b < 4; b++) {
        const v = +D['p' + R][i * 4 + b];
        const top = at(D[R][i]) === b;
        const box = [px + num + step * (b + 0.5) - rx - 4, cy - ry - 4, rx * 2 + 8, ry * 2 + 8];
        x.globalAlpha = 1;
        if (m && switched && !top && at(other) === b) x.drawImage(sp.smudge, ...box);
        x.globalAlpha = m && anim && !done && p > turn && top ? 0.35 : top ? 0.36 + v * 0.071 : v * 0.03;
        if (x.globalAlpha > 0.02) x.drawImage(sp.marks[(i * 7 + b * 3) % 12], ...box);
      }
      x.globalAlpha = 1;
      if (ring && m) {
        x.strokeStyle = C.ink;
        x.lineWidth = 1.7;
        x.beginPath();
        x.ellipse(px + num + step * 2, cy, step * 2 + 1, rh / 2 + 1.4, -0.02, 0.3, 6.75);
        x.stroke();
      }
      if (i === sel) {
        x.strokeStyle = C.label;
        x.lineWidth = 2;
        x.strokeRect(px + 1, py - 2, cw - 10, rh + 1);
      }
    }
    if (!anim) return;
    if (p < 1) anim = requestAnimationFrame(draw);
    else {
      anim = 0;
      draw();
    }
  };

  const score = () => {
    const n = [...D.key].filter((c, i) => D[run][i] === c).length;
    $('#score').textContent = switched ? `${n} of 600 right. 41 answers changed.` : `${n} of 600 right`;
  };
  const setRing = (on) => {
    ring = on;
    ringButton.setAttribute('aria-pressed', String(on));
  };

  const el = (tag, cls, ...kids) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    n.append(...kids);
    return n;
  };
  const oval = (letter, on) => el('span', `o m${at(letter) + 2}${on ? ' on' : ''}`, el('i', '', letter));

  const open = async (i, up) => {
    sel = i;
    draw();
    Q ||= await fetch('/data/questions.json').then((r) => r.json());
    const [topic, q, ...choices] = Q[i];
    const pick = mine[i];
    const say = (c) => `${c}, ${c === D.key[i] ? 'right' : 'wrong'}`;
    const parts = [el('h3', '', `Question ${i + 1}, ${topic}`)];
    if (q) {
      parts.push(el('p', 'q', q));
      choices.forEach((t, j) => {
        const b = el('button', 'c', oval('ABCD'[j], pick === j), el('span', '', t));
        b.type = 'button';
        b.onclick = () => {
          mine[i] = j;
          open(i);
        };
        parts.push(b);
      });
    } else parts.push(el('p', '', 'I left the text of this one out.'));
    if (q && pick === undefined) parts.push(el('p', '', el('small', '', 'Pick one to see what the model put.')));
    else {
      const rows = [['Model, first try', say(D.a[i])], ['Model, second try', say(D.b[i])], ['Answer key', D.key[i]]];
      if (q) rows.unshift(['You', say('ABCD'[pick])]);
      parts.push(el('table', '', el('tbody', '', ...rows.map(([a, b]) => el('tr', '', el('td', '', a), el('td', '', b))))));
    }
    const next = el('button', 'go', 'Next one that changed');
    next.onclick = () => open(following(sel), up);
    parts.push(next);
    if (phone()) {
      const close = el('button', 'go', 'Close');
      close.onclick = () => {
        book.classList.remove('up');
        cv.focus({ preventScroll: true });
      };
      parts.push(close);
    }
    book.replaceChildren(...parts);
    book.scrollTop = 0;
    if (up && phone()) {
      book.classList.add('up');
      const y = cv.getBoundingClientRect().top + pos(i)[1];
      if (y > innerHeight * 0.4 || y < 90) scrollBy({ top: y - innerHeight * 0.22, behavior: calm.matches ? 'auto' : 'smooth' });
    }
  };
  const following = (i) => {
    do i = (i + 1) % 600;
    while (!moved(i) || !Q?.[i][1] || Q[i][1].length > 420);
    return i;
  };

  cv.onclick = (e) => {
    const r = cv.getBoundingClientRect();
    const c = Math.floor((e.clientX - r.left) / L.cw);
    const y = e.clientY - r.top;
    let best = 0;
    let near = 1e9;
    for (let i = c * L.rows; i < Math.min(600, (c + 1) * L.rows); i++) {
      const d = Math.abs(pos(i)[1] + L.rh / 2 - y);
      if (d < near) [near, best] = [d, i];
    }
    open(best, true);
  };
  cv.onkeydown = (e) => {
    const step = { ArrowDown: 1, ArrowUp: -1, ArrowRight: L.rows, ArrowLeft: -L.rows }[e.key];
    if (step) {
      e.preventDefault();
      open(Math.max(0, Math.min(599, sel + step)));
    }
    if (e.key === 'Enter') open(sel, true);
  };
  $('[data-switch]').addEventListener('change', (e) => {
    if (!D) return;
    run = e.target.value;
    if (!switched) setRing(true);
    switched = true;
    score();
    cancelAnimationFrame(anim);
    anim = 0;
    if (calm.matches) return draw();
    began = performance.now();
    anim = requestAnimationFrame(draw);
  });
  ringButton.onclick = () => {
    setRing(!ring);
    draw();
  };
  $('#lead').onclick = () => {
    if (!D) return;
    setRing(true);
    open(Q ? following(sel) : D.start, true);
  };
  addEventListener(
    'scroll',
    () => {
      if (!book.classList.contains('up')) return;
      const r = cv.getBoundingClientRect();
      if (r.bottom < 120 || r.top > innerHeight) book.classList.remove('up');
    },
    { passive: true },
  );

  const begin = async () => {
    [D] = await Promise.all([fetch('/data/answers.json').then((r) => r.json()), document.fonts.load('600 11px Form'), document.fonts.load('700 17px Schola')]);
    sel = D.start;
    $('[data-switch] input').checked = true;
    layout();
    score();
    onRepaint(layout);
    if (!phone()) {
      const io = new IntersectionObserver((es) => {
        if (!es[0].isIntersecting) return;
        io.disconnect();
        open(sel);
      }, { rootMargin: '600px' });
      io.observe(book);
    }
  };
  measure();
  const near = new IntersectionObserver((es) => {
    if (!es.some((e) => e.isIntersecting)) return;
    near.disconnect();
    begin();
  }, { rootMargin: '500px' });
  near.observe(cv);
})();
