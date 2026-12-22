import { Resvg } from '@resvg/resvg-js';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const fonts = join(dirname(fileURLToPath(import.meta.url)), 'fonts');
const fontFiles = ['Schola-400.otf', 'Schola-700.otf', 'ArchivoCondensed-600.ttf'].map((f) => join(fonts, f));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function wrap(text, perLine, maxLines) {
  const lines = [];
  let line = '';
  for (const word of String(text).split(/\s+/)) {
    if (line && (line + ' ' + word).length > perLine) {
      lines.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    lines.length = maxLines;
    lines[maxLines - 1] = `${lines[maxLines - 1].replace(/[\s,.:;]+\S*$/, '')}...`;
  }
  return lines;
}

function grid(word, x, y) {
  const cw = 33;
  const rh = 18.6;
  let seed = [...word].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 2147483647, 7) || 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  let out = '';
  for (let i = 0; i < 11; i++) {
    const ch = word[i] || ' ';
    const cx = x + i * cw + cw / 2;
    if (i % 2 === 0) out += `<rect x="${x + i * cw}" y="${y}" width="${cw}" height="532" fill="#fdeaef"/>`;
    out += `<rect x="${x + i * cw}" y="${y}" width="${cw}" height="42" fill="#fff" stroke="#e0436f" stroke-width="2"/><text x="${cx}" y="${y + 32}" font-family="TeX Gyre Schola" font-weight="700" font-size="29" text-anchor="middle" fill="#1b1820">${esc(ch)}</text>`;
    for (let r = 0; r < 26; r++) {
      const cy = y + 56 + r * rh;
      out += `<ellipse cx="${cx}" cy="${cy}" rx="10.5" ry="7" fill="none" stroke="#e0436f" stroke-width="1.5"/>`;
      if (ch.charCodeAt(0) !== 65 + r) continue;
      let d = '';
      for (let j = 0; j < 11; j++) d += `${j ? 'L' : 'M'}${(cx - 11.5 + j * 2.3 + rnd() * 1.6).toFixed(1)} ${(cy + (j % 2 ? 1 : -1) * (5 + rnd() * 3)).toFixed(1)}`;
      out += `<path d="${d}" fill="none" stroke="#3b3a40" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
  }
  return out;
}

export async function ogImage({ title, sub = '', kind = '' }) {
  const longest = Math.max(...title.split(/\s+/).map((w) => w.length));
  const size = Math.min(title.length <= 24 ? 92 : title.length <= 60 ? 66 : 54, Math.floor(1200 / longest));
  const titleLines = wrap(title, Math.floor(690 / (size * 0.56)), title.length <= 24 ? 2 : 5);
  const subLines = sub ? wrap(sub, 44, titleLines.length > 3 ? 2 : 4) : [];
  const word = title.toUpperCase().replace(/[^A-Z ]/g, ' ').replace(/ +/g, ' ').trim();
  const marks = Array.from({ length: 29 }, (_, i) => `<rect x="0" y="${8 + i * 22}" width="34" height="7" fill="#1b1820"/>`).join('');
  const top = 112 + size;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" font-family="Archivo SemiBold, Archivo">
<rect width="1200" height="630" fill="#fff"/>${marks}
<text x="78" y="78" font-size="29" font-weight="600" fill="#bb2450">${esc(kind ? `${kind}, by Zayd Mulani` : 'zayd.dpdns.org')}</text>
${titleLines.map((l, i) => `<text x="76" y="${top + i * size * 1.08}" font-family="TeX Gyre Schola" font-weight="700" font-size="${size}" letter-spacing="${-size * 0.015}" fill="#1b1820">${esc(l)}</text>`).join('')}
${subLines.map((l, i) => `<text x="78" y="${566 - (subLines.length - 1 - i) * 39}" font-family="TeX Gyre Schola" font-size="29" fill="#1b1820">${esc(l)}</text>`).join('')}
${grid(word, 792, 49)}
</svg>`;
  return new Resvg(svg, { font: { fontFiles, loadSystemFonts: false, defaultFontFamily: 'TeX Gyre Schola' } }).render().asPng();
}
