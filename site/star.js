(() => {
  const { $, calm, colors, dpr, phone, onRepaint } = window.pencil;
  const box = $('#star');
  const stages = [
    { from: 710, to: 985, lo: 1.2, hi: 2, step: 0.002, digits: 3, near: 0.003 },
    { from: 0, to: 4000, step: 0.00002, digits: 5, near: 0.0001 },
  ];
  const best = 1.583392;
  let pts;
  let used;
  let stage = 0;
  let low;
  let tried = [];
  let frame = 0;

  const el = (tag, cls, ...kids) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    n.append(...kids);
    return n;
  };
  const canvas = (cls, label) => {
    const c = el('canvas', cls);
    c.setAttribute('role', 'img');
    c.setAttribute('aria-label', label);
    return c;
  };
  const raw = canvas('raw', 'Brightness of the star in the order it was measured, 2018 to 2025. It looks like noise.');
  const fold = canvas('fold', 'The same measurements cut into equal pieces and stacked');
  const trace = canvas('trace', 'How well the dots lined up at each length tried so far');
  const slider = el('input');
  slider.type = 'range';
  slider.id = 'loop';
  const size = el('output');
  const meter = el('p', 'meter');
  const bubbles = Array.from({ length: 10 }, (_, i) => el('span', `o m${i % 8}`, el('i', '', String(i + 1))));
  meter.append(...bubbles);
  meter.setAttribute('aria-hidden', 'true');
  const say = el('p', 'why');
  say.setAttribute('aria-live', 'polite');
  const find = el('button', 'act', 'Find it for me');
  const more = el('button', 'act', 'Now use all seven years');
  find.type = more.type = 'button';

  const spread = (P) => {
    const n = new Float64Array(20);
    const a = new Float64Array(20);
    let inside = 0;
    let count = 0;
    let total = 0;
    for (const [t, m] of used) {
      const b = Math.floor((((t / P) % 1) + 1) % 1 * 20);
      n[b]++;
      a[b] += m - used.mean;
      total += (m - used.mean) ** 2;
    }
    inside = total;
    for (let b = 0; b < 20; b++) {
      if (!n[b]) continue;
      inside -= a[b] ** 2 / n[b];
      count += n[b] - 1;
    }
    return inside / count / (total / (used.length - 1));
  };
  const fit = (P) => Math.min(1, Math.max(0, (1 - spread(P)) / (1 - used.best)));

  const brush = (c, height) => {
    const k = dpr();
    const w = c.clientWidth;
    c.style.height = `${height}px`;
    if (c.width !== Math.round(w * k)) c.width = Math.round(w * k);
    if (c.height !== Math.round(height * k)) c.height = Math.round(height * k);
    const g = c.getContext('2d');
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, w, height);
    g.font = '600 14px Form, sans-serif';
    return [g, w];
  };
  const y = (m, h, pad) => pad + ((m - 13690) / 245) * (h - pad * 2);
  const years = [2019, 2020, 2021, 2022, 2023, 2024, 2025];

  const drawRaw = () => {
    const h = 116;
    const [g, w] = brush(raw, h);
    const a = pts[0][0] - 20;
    const b = pts.at(-1)[0] + 20;
    const x = (t) => ((t - a) / (b - a)) * w;
    const s = stages[stage];
    g.fillStyle = colors.band;
    g.fillRect(Math.max(0, x(s.from)), 0, Math.min(w, x(s.to)) - Math.max(0, x(s.from)), h - 22);
    g.fillStyle = colors.label;
    g.textAlign = 'center';
    for (const n of years) {
      if (phone() && n % 2 === 0) continue;
      const at = x(Date.UTC(n, 0, 1) / 864e5 + 2440587.5 - 2458000);
      g.fillText(n, Math.min(w - 16, at), h - 5);
      g.fillRect(at, h - 22, 1.4, 5);
    }
    g.fillStyle = colors.ink;
    for (const [t, m] of pts) g.fillRect(x(t) - 1, y(m, h - 22, 6) - 1, 2, 2);
  };

  const drawFold = () => {
    const P = +slider.value;
    const h = phone() ? 250 : 330;
    const [g, w] = brush(fold, h);
    g.fillStyle = colors.band;
    for (let i = 0; i < 4; i++) g.fillRect((i * w) / 4, 0, w / 8, h);
    g.fillStyle = colors.ink;
    g.globalAlpha = stage ? 0.7 : 0.9;
    const r = stage ? 1.7 : 2.6;
    g.beginPath();
    for (const [t, m] of used) {
      const at = ((((t - low) / P + 0.25) % 1) + 1) % 1;
      g.moveTo(at * w + r, y(m, h, 26));
      g.arc(at * w, y(m, h, 26), r, 0, 7);
    }
    g.fill();
    g.globalAlpha = 1;
    g.fillStyle = colors.label;
    g.fillText('brighter', 8, 18);
    g.fillText('dimmer', 8, h - 9);
  };

  const drawTrace = () => {
    const h = 54;
    const [g, w] = brush(trace, h);
    const { lo, hi } = stages[stage];
    const x = (P) => 8 + ((P - lo) / (hi - lo)) * (w - 16);
    g.fillStyle = colors.lead;
    tried.forEach((v, i) => {
      if (v !== undefined) g.fillRect(x(lo + i * stages[stage].step) - 0.75, h - 2 - v * (h - 6), 1.5, 2 + v * (h - 6));
    });
    g.fillStyle = colors.drop;
    g.fillRect(8, h - 1.4, w - 16, 1.4);
  };

  const show = () => {
    const s = stages[stage];
    const P = +slider.value;
    const f = fit(P);
    tried[Math.round((P - s.lo) / s.step)] = f;
    const score = Math.round(f * 10);
    bubbles.forEach((b, i) => b.classList.toggle('on', i < score));
    size.textContent = `${P.toFixed(s.digits)} days`;
    slider.setAttribute('aria-valuetext', `${P.toFixed(s.digits)} days, lined up ${score} out of 10`);
    drawFold();
    drawTrace();
    if (frame) return;
    const hit = Math.abs(P - best) <= s.near;
    if (hit && !stage) more.hidden = false;
    const text = !hit
      ? score > 4
        ? 'Something is showing. Go a little either way.'
        : stage
          ? 'The dips are smeared out. Move a little at a time.'
          : 'Just noise at this length.'
      : stage
        ? `There it is. A small error adds up over 1,700 loops, so seven years of dots only line up when the length is almost exact. My own figure is ${best} days, give or take 0.000010.`
        : 'There it is. The light drops twice in every loop, once by about 16% and once by about 8%.';
    if (say.textContent !== text) say.textContent = text;
  };

  const halt = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    find.textContent = 'Find it for me';
  };

  const enter = (n) => {
    halt();
    const s = stages[n];
    if (n) {
      s.lo = Math.round((+slider.value - 0.0083) * 1e5) / 1e5;
      s.hi = s.lo + 800 * s.step;
    }
    stage = n;
    used = pts.filter(([t]) => t >= s.from && t <= s.to);
    used.mean = used.reduce((a, p) => a + p[1], 0) / used.length;
    used.best = spread(best);
    const mid = (used[0][0] + used.at(-1)[0]) / 2;
    low = pts.low + Math.round((mid - pts.low) / best) * best;
    tried = [];
    slider.min = s.lo;
    slider.max = s.hi;
    slider.step = s.step;
    slider.value = n ? s.lo + 150 * s.step : 1.3;
    more.textContent = n ? 'Back to one season' : 'Now use all seven years';
    count.textContent = n ? `All ${used.length} dots, cut every` : `The ${used.length} dots from the shaded season, cut every`;
    drawRaw();
    show();
  };

  const seek = () => {
    if (frame) {
      halt();
      return show();
    }
    const s = stages[stage];
    const last = Math.round((s.hi - s.lo) / s.step);
    let i = 0;
    const settle = () => {
      halt();
      slider.value = s.lo + tried.indexOf(Math.max(...tried)) * s.step;
      show();
    };
    if (calm.matches) {
      for (; i <= last; i++) tried[i] = fit(s.lo + i * s.step);
      return settle();
    }
    find.textContent = 'Stop';
    say.textContent = 'Trying every length on the slider.';
    tried = [];
    const began = performance.now();
    const go = (now) => {
      const to = Math.min(last, Math.max(i, Math.floor(((now - began) / 4500) * last)));
      for (; i < to; i++) tried[i] = fit(s.lo + i * s.step);
      slider.value = s.lo + to * s.step;
      show();
      if (to < last) frame = requestAnimationFrame(go);
      else settle();
    };
    frame = requestAnimationFrame(go);
  };

  const count = el('span');
  const start = async () => {
    const d = await fetch('/data/star.json').then((x) => x.json());
    pts = d.t.map((t, i) => [t / 1e4, d.m[i]]);
    pts.low = d.low;
    const label = el('label', '', count, ' ', size);
    label.htmlFor = 'loop';
    more.hidden = true;
    box.className = 'star';
    box.replaceChildren(el('p', 'cap', `All ${pts.length} measurements, in the order they were taken`), raw, label, fold, el('div', 'tune', trace, slider), el('div', 'read-out', el('div', '', el('p', 'cap', 'How well the dots line up'), meter), el('div', 'btns', find, more)), say);
    slider.oninput = () => {
      halt();
      show();
    };
    find.onclick = seek;
    more.onclick = () => enter(stage ? 0 : 1);
    enter(0);
    onRepaint(() => {
      drawRaw();
      drawFold();
      drawTrace();
    });
    document.fonts.ready.then(() => {
      drawRaw();
      drawFold();
    });
  };
  start();
})();
