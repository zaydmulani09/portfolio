(() => {
  const { $, calm, colors: C, sprites, onRepaint, dpr } = window.pencil;
  const FILE = 'H4sIAAAAAAACCiVQS26FMAy8yhwAcYcuu6i6eRcwiR+xABvZRoievkrexpv5eeYLVWJDIcV7lxOmjEUS9gbhLTtPCHqglk10BS12JSQnkFa0frLxIGKhsuFh8sBOyT7jVxm3m67DUgKsdq0NafBLFIT1T86hnvFD+vRYycBtXgPkjEhzrqDAaaLJHl3N5Luwf3gTwkA4JJI2hjL5eCqSfKQWO4UrRNMG4Bw549UYpXHZ4jpAORDW2usGslEi7OBP7cVt4xnfiWocfY2xyt2ktN5t/gfEE8/jRwEAAA==';
  const LB = [3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258], LX = [0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0], DB = [1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577], DX = [0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13], ORD = [16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];
  const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
  const crc = (b, n) => { let c = ~0; for (let i = 0; i < n; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
  function tree(len) { const count = new Uint16Array(16), at = new Uint16Array(16), sym = new Uint16Array(len.length); for (const l of len) count[l]++; count[0] = 0; let left = 1; for (let i = 1; i < 16; i++) { left = left * 2 - count[i]; if (left < 0) return null; } for (let i = 1; i < 15; i++) at[i + 1] = at[i] + count[i]; len.forEach((l, s) => { if (l) sym[at[l]++] = s; }); return { count, sym }; }
  function inflate(buf, start, end, cap, trace) {
    let p = start * 8; const stop = end * 8, out = new Uint8Array(cap); let n = 0; const from = trace && new Uint32Array(cap + 1), src = trace && new Int32Array(cap).fill(-1); let body = 0;
    const bit = () => { if (p >= stop) throw 0; const v = (buf[p >> 3] >> (p & 7)) & 1; p++; return v; };
    const get = (k) => { let v = 0; for (let i = 0; i < k; i++) v |= bit() << i; return v; };
    const sym = (t) => { let code = 0, first = 0, ix = 0; for (let l = 1; l < 16; l++) { code |= bit(); const c = t.count[l]; if (code - c < first) return t.sym[ix + code - first]; ix += c; first = (first + c) << 1; code <<= 1; } throw 0; };
    let ok = true;
    try {
      for (let last = 0; !last; ) {
        last = bit(); const type = get(2); let lt, dt;
        if (type === 0) { p = (p + 7) & ~7; const l = get(16); if ((l ^ get(16)) !== 0xffff) throw 0; for (let i = 0; i < l; i++) { if (n >= cap) throw 0; if (trace) from[n] = p; out[n++] = get(8); } continue; }
        if (type === 3) throw 0;
        if (type === 1) { const l = new Uint8Array(288).fill(8); l.fill(9, 144, 256); l.fill(7, 256, 280); lt = tree(l); dt = tree(new Uint8Array(30).fill(5)); }
        else { const hl = get(5) + 257, hd = get(5) + 1, hc = get(4) + 4, c = new Uint8Array(19); for (let i = 0; i < hc; i++) c[ORD[i]] = get(3); const ct = tree(c); if (!ct) throw 0; const l = new Uint8Array(hl + hd); for (let i = 0; i < hl + hd; ) { const s = sym(ct); if (s < 16) l[i++] = s; else { const v = s === 16 ? l[i - 1] : 0; let r = s === 16 ? 3 + get(2) : s === 17 ? 3 + get(3) : 11 + get(7); while (r-- && i < hl + hd) l[i++] = v; } } lt = tree(l.subarray(0, hl)); dt = tree(l.subarray(hl)); if (!lt || !dt) throw 0; }
        body ||= p;
        for (;;) { const at = p, s = sym(lt); if (s === 256) break; if (s < 256) { if (n >= cap) throw 0; if (trace) from[n] = at; out[n++] = s; continue; } if (s > 285) throw 0; const len = LB[s - 257] + get(LX[s - 257]), ds = sym(dt); if (ds > 29) throw 0; const dist = DB[ds] + get(DX[ds]); if (dist > n) throw 0; for (let i = 0; i < len; i++) { if (n >= cap) throw 0; if (trace) { from[n] = at; src[n] = n - dist; } out[n] = out[n - dist]; n++; } }
      }
    } catch { ok = false; }
    if (trace) from[n] = p;
    return { out, n, ok, from, src, body };
  }
  const box = $('#flip');
  const el = (tag, cls, ...kids) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    n.append(...kids);
    return n;
  };
  const F = Uint8Array.from(atob(FILE), (c) => c.charCodeAt(0));
  const bits = F.length * 8;
  const head = 80;
  const body = bits - 64;
  const u32 = (i) => (F[i] | (F[i + 1] << 8) | (F[i + 2] << 16) | (F[i + 3] << 24)) >>> 0;
  const size = u32(F.length - 4);
  const read = () => {
    const r = inflate(F, 10, F.length - 8, size + 40);
    return { r, sum: crc(r.out, r.n), text: new TextDecoder('latin1').decode(r.out.subarray(0, r.n)) };
  };
  const good = read().text;
  const want = u32(F.length - 8);
  const flips = new Set();
  const cv = el('canvas');
  cv.id = 'bits';
  cv.tabIndex = 0;
  cv.setAttribute('role', 'application');
  cv.setAttribute('aria-label', `${bits} bubbles, one for each bit. Arrow keys move, Enter flips.`);
  const g = cv.getContext('2d');
  const out = el('p', 'out');
  const msg = el('p', 'why');
  msg.setAttribute('aria-live', 'polite');
  const fix = el('button', 'act', 'Repair');
  const undo = el('button', '', 'Undo');
  const btns = el('div', 'btns', fix, undo);
  let L, sp, at = 700, busy = false;

  const layout = () => {
    const w = cv.clientWidth;
    if (!w) return;
    const cols = w < 460 ? 32 : 48;
    const c = w / cols;
    const rh = c * 0.72;
    L = { w, cols, c, rh, rx: c / 2 - 1, ry: rh / 2 - 1, k: dpr(), h: Math.ceil(bits / cols) * rh + 4 };
    cv.style.height = L.h + 'px';
    cv.width = w * L.k;
    cv.height = L.h * L.k;
    sp = sprites(L.rx, L.ry, L.k);
    draw();
  };
  const draw = (scan = -1) => {
    const { cols, c, rh, rx, ry, k, w, h } = L;
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, w, h);
    g.lineWidth = 1.1;
    for (let i = 0; i < bits; i++) {
      const cx = ((i % cols) + 0.5) * c;
      const cy = (Math.floor(i / cols) + 0.5) * rh + 2;
      g.globalAlpha = i < head || i >= body ? 0.4 : 1;
      g.drawImage(sp.rings[0], cx - rx - 4, cy - ry - 4, rx * 2 + 8, ry * 2 + 8);
      if ((F[i >> 3] >> (i & 7)) & 1) g.drawImage(sp.marks[(i * 7) % 12], cx - rx - 4, cy - ry - 4, rx * 2 + 8, ry * 2 + 8);
      g.globalAlpha = 1;
      if (flips.has(i) || i === scan || (i === at && document.activeElement === cv)) {
        g.strokeStyle = flips.has(i) ? C.label : C.ink;
        g.lineWidth = 2.4;
        g.beginPath();
        g.ellipse(cx, cy, rx + 3.5, ry + 3.5, 0, 0, 7);
        g.stroke();
        g.lineWidth = 1.1;
      }
    }
  };
  const status = (note) => {
    const { r, sum, text } = read();
    out.replaceChildren();
    let wrong = 0;
    for (let i = 0; i < text.length; ) {
      const bad = text[i] !== good[i];
      let j = i;
      while (j < text.length && (text[j] !== good[j]) === bad) j++;
      const part = text.slice(i, j).replace(/[\x00-\x1f\x7f-\x9f]/g, '\u00b7');
      out.append(bad ? el('mark', '', part) : part);
      if (bad) wrong += j - i;
      i = j;
    }
    const whole = r.ok && sum === want && r.n === size;
    if (!r.ok) out.append(el('small', '', ' The unpacker gave up here.'));
    fix.disabled = whole;
    undo.hidden = !flips.size;
    const count = flips.size === 1 ? 'One bit is flipped.' : `${flips.size} bits are flipped.`;
    msg.textContent = note || (whole ? 'The file is whole and its checksum matches.' : `${count} ${r.ok ? `${wrong} ${wrong === 1 ? 'letter is' : 'letters are'} wrong.` : `The unpacker stopped after ${r.n} of ${size} letters.`} The checksum should be ${want.toString(16).padStart(8, '0')} and is ${sum.toString(16).padStart(8, '0')}.`);
    draw();
    return whole;
  };
  const toggle = (i) => {
    if (i < head || i >= body) {
      msg.textContent = 'That bubble is part of the header or the checksum. Try a darker one.';
      return;
    }
    F[i >> 3] ^= 1 << (i & 7);
    flips.has(i) ? flips.delete(i) : flips.add(i);
    status();
  };
  const repair = async () => {
    busy = true;
    fix.disabled = true;
    msg.textContent = 'Trying every bubble.';
    const pace = Math.ceil((body - head) / 70);
    for (let i = head; i < body; i++) {
      F[i >> 3] ^= 1 << (i & 7);
      const r = inflate(F, 10, F.length - 8, size + 40);
      if (r.ok && r.n === size && crc(r.out, r.n) === want) {
        flips.clear();
        busy = false;
        at = i;
        return status(`Found it on try ${(i - head + 1).toLocaleString('en-US')}. The checksum matches again.`);
      }
      F[i >> 3] ^= 1 << (i & 7);
      if (!calm.matches && (i - head) % pace === 0) {
        draw(i);
        await new Promise((f) => setTimeout(f, 16));
      }
    }
    busy = false;
    status('No single bubble fixes it, so more than one is wrong. This small version only tries one at a time. Undo a flip and try again.');
  };
  fix.onclick = repair;
  undo.onclick = () => {
    if (!busy) toggle([...flips].at(-1));
  };
  cv.onclick = (e) => {
    if (busy) return;
    const r = cv.getBoundingClientRect();
    at = Math.min(bits - 1, Math.max(0, Math.floor((e.clientY - r.top - 2) / L.rh) * L.cols + Math.floor((e.clientX - r.left) / L.c)));
    toggle(at);
  };
  cv.onkeydown = (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -L.cols, ArrowDown: L.cols }[e.key];
    if (!step && e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    if (step) {
      at = Math.max(0, Math.min(bits - 1, at + step));
      draw();
    } else if (!busy) toggle(at);
  };
  cv.onfocus = cv.onblur = () => draw();
  box.replaceChildren(el('div', 'flipper', cv, el('div', '', out, btns, msg)));
  layout();
  status();
  onRepaint(layout);
})();
