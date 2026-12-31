// Text measurement and font embedding.
//
// GitHub shows README images with <img>, so an SVG cannot load web fonts from
// a URL. Each SVG therefore embeds its own fonts as base64 WOFF2, cut down to
// the exact characters it uses. Variable fonts are pinned to static weights.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as fontkit from 'fontkit';
import subsetFont from 'subset-font';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const fromModules = (p) => path.join(ROOT, 'node_modules', p);

// Files are listed in lookup order: a character comes from the first file
// that has a glyph for it. The "extra" subsets carry arrows and symbols.
const FAMILIES = {
  sans: {
    name: 'Geist',
    stack: "Geist, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
    style: 'normal',
    files: [
      '@fontsource-variable/geist/files/geist-latin-wght-normal.woff2',
      '@fontsource-variable/geist/files/geist-extra-wght-normal.woff2',
    ],
  },
  mono: {
    name: 'Geist Mono',
    stack: "'Geist Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    style: 'normal',
    files: [
      '@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2',
      '@fontsource-variable/geist-mono/files/geist-mono-extra-wght-normal.woff2',
    ],
  },
  serif: {
    name: 'Instrument Serif',
    stack: "'Instrument Serif', ui-serif, Georgia, 'Times New Roman', serif",
    style: 'italic',
    files: ['@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2'],
  },
};

const loaded = new Map();

function family(key) {
  if (loaded.has(key)) return loaded.get(key);
  const def = FAMILIES[key];
  if (!def) throw new Error(`Unknown font family: ${key}`);
  const files = def.files.map((rel) => {
    const buf = readFileSync(fromModules(rel));
    const font = fontkit.create(buf);
    return { rel, buf, font, variable: Boolean(font.variationAxes?.wght), instances: new Map() };
  });
  const fam = { key, ...def, files };
  loaded.set(key, fam);
  return fam;
}

function instance(file, weight) {
  if (!file.variable) return file.font;
  if (!file.instances.has(weight)) file.instances.set(weight, file.font.getVariation({ wght: weight }));
  return file.instances.get(weight);
}

const warned = new Set();

function fileIndexFor(fam, ch) {
  const cp = ch.codePointAt(0);
  const index = fam.files.findIndex((f) => f.font.hasGlyphForCodePoint(cp));
  if (index === -1 && !warned.has(fam.key + ch)) {
    warned.add(fam.key + ch);
    console.warn(`  ! "${ch}" (U+${cp.toString(16).toUpperCase()}) is missing from ${fam.name}; it will use a fallback font.`);
  }
  return index;
}

// Splits text into runs that each come from a single font file.
function runs(fam, text) {
  const out = [];
  for (const ch of text) {
    const index = Math.max(0, fileIndexFor(fam, ch));
    const last = out.at(-1);
    if (last && last.index === index) last.text += ch;
    else out.push({ index, text: ch });
  }
  return out;
}

export function fontStack(key) {
  return family(key).stack;
}

export function fontStyle(key) {
  return family(key).style;
}

/** Advance width of `text` in px, including letter-spacing after every character. */
export function measure(text, { family: key = 'sans', weight = 400, size = 14, ls = 0 } = {}) {
  const fam = family(key);
  let width = 0;
  for (const run of runs(fam, text)) {
    const font = instance(fam.files[run.index], weight);
    const { positions } = font.layout(run.text);
    width += (positions.reduce((sum, p) => sum + p.xAdvance, 0) / font.unitsPerEm) * size;
  }
  return width + ls * [...text].length;
}

/** Greedy word wrap. Returns an array of lines. */
export function wrap(text, maxWidth, style) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (line && measure(next, style) > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Like wrap(), but evens out line lengths (no lonely last word). */
export function wrapBalanced(text, maxWidth, style) {
  const lines = wrap(text, maxWidth, style);
  if (lines.length < 2) return lines;
  let lo = maxWidth / lines.length;
  let hi = maxWidth;
  for (let i = 0; i < 14; i += 1) {
    const mid = (lo + hi) / 2;
    if (wrap(text, mid, style).length > lines.length) lo = mid;
    else hi = mid;
  }
  return wrap(text, hi, style);
}

/** Collects the characters an SVG draws so only those glyphs get embedded. */
export class FontUsage {
  constructor() {
    this.used = new Map();
  }

  add(key, weight, text) {
    const id = `${key}|${weight}`;
    if (!this.used.has(id)) this.used.set(id, new Set());
    const set = this.used.get(id);
    for (const ch of text) set.add(ch);
  }

  async css() {
    const rules = [];
    for (const [id, chars] of this.used) {
      const [key, w] = id.split('|');
      const weight = Number(w);
      const fam = family(key);
      const byFile = new Map();
      for (const ch of chars) {
        const index = fileIndexFor(fam, ch);
        if (index === -1) continue;
        if (!byFile.has(index)) byFile.set(index, []);
        byFile.get(index).push(ch);
      }
      for (const [index, list] of byFile) {
        const file = fam.files[index];
        const options = { targetFormat: 'woff2' };
        if (file.variable) options.variationAxes = { wght: weight };
        const data = await subsetFont(file.buf, list.join(''), options);
        const range = list
          .map((ch) => ch.codePointAt(0))
          .sort((a, b) => a - b)
          .map((cp) => `U+${cp.toString(16).toUpperCase()}`)
          .join(',');
        rules.push(
          `@font-face{font-family:'${fam.name}';font-style:${fam.style};font-weight:${weight};` +
            `src:url(data:font/woff2;base64,${data.toString('base64')}) format('woff2');unicode-range:${range}}`,
        );
      }
    }
    return rules.join('\n');
  }
}
