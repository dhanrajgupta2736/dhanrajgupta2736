// Small helpers for writing SVG by hand: a document wrapper that tracks fonts,
// text and icon primitives, and colour utilities.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as simpleIcons from 'simple-icons';
import { FontUsage, fontStack, fontStyle, measure, wrap } from './fonts.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const LUCIDE_DIR = path.join(ROOT, 'node_modules', 'lucide-static', 'icons');

export const esc = (value) =>
  String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Rounds to 2 decimals so the markup stays short. */
export const n = (value) => Number(value.toFixed(2));

export class Doc {
  constructor({ width, height, title, desc }) {
    this.width = width;
    this.height = height;
    this.title = title;
    this.desc = desc;
    this.fonts = new FontUsage();
    this.defs = [];
    this.css = [];
    this.uid = 0;
  }

  id(prefix = 'i') {
    this.uid += 1;
    return `${prefix}${this.uid}`;
  }

  def(markup) {
    this.defs.push(markup);
  }

  style(css) {
    this.css.push(css);
  }

  measure(content, style) {
    return measure(content, style);
  }

  wrap(content, maxWidth, style) {
    return wrap(content, maxWidth, style);
  }

  /**
   * One line of text. Style keys: x, y, family, weight, size, fill, ls,
   * anchor, opacity, cls, attrs (raw attribute string).
   */
  text(content, style = {}) {
    const { y = 0, anchor, cls, attrs = '' } = style;
    let { x = 0 } = style;
    // Renderers may drop edge spaces in <text>, so turn a leading space into an
    // x offset instead. Trailing spaces never move a start-anchored run.
    if (!anchor || anchor === 'start') {
      const lead = content.match(/^\s+/)?.[0];
      if (lead) {
        x += measure(lead, style);
        content = content.slice(lead.length);
      }
      content = content.replace(/\s+$/, '');
    }
    this.fonts.add(style.family ?? 'sans', style.weight ?? 400, content);
    const a = [`x="${n(x)}"`, `y="${n(y)}"`, fontAttrs(style)];
    if (anchor) a.push(`text-anchor="${anchor}"`);
    if (cls) a.push(`class="${cls}"`);
    if (attrs) a.push(attrs);
    return `<text ${a.join(' ')}>${esc(content)}</text>`;
  }

  async render(body) {
    const fontCss = await this.fonts.css();
    // Animations are written so the un-animated state is the finished frame.
    const reduced = '@media (prefers-reduced-motion:reduce){*{animation:none!important}}';
    const labelledBy = this.desc ? 'title desc' : 'title';
    return [
      // xml:space keeps leading/trailing spaces in text runs that are placed side by side.
      `<svg xmlns="http://www.w3.org/2000/svg" xml:space="preserve" width="${this.width}" height="${this.height}" viewBox="0 0 ${this.width} ${this.height}" fill="none" role="img" aria-labelledby="${labelledBy}">`,
      `<title id="title">${esc(this.title)}</title>`,
      this.desc ? `<desc id="desc">${esc(this.desc)}</desc>` : '',
      `<style>\n${fontCss}\n${this.css.join('\n')}\n${reduced}\n</style>`,
      this.defs.length ? `<defs>${this.defs.join('')}</defs>` : '',
      body,
      '</svg>',
      '',
    ]
      .filter(Boolean)
      .join('\n');
  }
}

function fontAttrs({ family = 'sans', weight = 400, size = 14, fill, ls, opacity }) {
  const a = [`font-family="${fontStack(family)}"`, `font-size="${n(size)}"`, `font-weight="${weight}"`];
  if (fontStyle(family) === 'italic') a.push('font-style="italic"');
  if (ls) a.push(`letter-spacing="${n(ls)}"`);
  if (fill) a.push(`fill="${fill}"`);
  if (opacity !== undefined) a.push(`opacity="${opacity}"`);
  return a.join(' ');
}

// ---------------------------------------------------------------------------
// Icons. "si:slug" is a Simple Icons brand mark, "custom:name" is a mark that
// Simple Icons doesn't ship, anything else is a Lucide icon file name.
// ---------------------------------------------------------------------------

const brands = new Map(
  Object.values(simpleIcons)
    .filter((v) => v && typeof v === 'object' && 'slug' in v)
    .map((v) => [v.slug, v]),
);

const custom = {
  linkedin: {
    hex: '0A66C2',
    path: 'M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z',
  },
};

const lucideCache = new Map();

function lucideInner(name) {
  if (!lucideCache.has(name)) {
    const raw = readFileSync(path.join(LUCIDE_DIR, `${name}.svg`), 'utf8');
    const inner = raw
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/^[\s\S]*?<svg[^>]*>/, '')
      .replace(/<\/svg>\s*$/, '')
      .replace(/\s*\n\s*/g, '')
      .trim();
    lucideCache.set(name, inner);
  }
  return lucideCache.get(name);
}

export function brandHex(name) {
  if (name.startsWith('si:')) return `#${brands.get(name.slice(3))?.hex ?? 'ffffff'}`;
  if (name.startsWith('custom:')) return `#${custom[name.slice(7)]?.hex ?? 'ffffff'}`;
  return null;
}

/** Draws a 24-unit icon scaled to `size`, with its top-left corner at (x, y). */
export function icon(name, { x = 0, y = 0, size = 16, color = 'currentColor', sw = 2, attrs = '' } = {}) {
  const t = `translate(${n(x)} ${n(y)}) scale(${n(size / 24)})`;
  if (name.startsWith('si:') || name.startsWith('custom:')) {
    const mark = name.startsWith('si:') ? brands.get(name.slice(3)) : custom[name.slice(7)];
    if (!mark) throw new Error(`Icon not found: ${name}`);
    return `<path transform="${t}" fill="${color}" d="${mark.path}" ${attrs}/>`;
  }
  return `<g transform="${t}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" ${attrs}>${lucideInner(name)}</g>`;
}

// ---------------------------------------------------------------------------
// Colour
// ---------------------------------------------------------------------------

function channel(v) {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function luminance(hex) {
  const h = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** Brand colour if it reads on a dark panel (contrast >= 3), else the fallback. */
export function readableOnDark(hex, fallback) {
  if (!hex) return fallback;
  const contrast = (luminance(hex) + 0.05) / (luminance('#0d1014') + 0.05);
  return contrast >= 3 ? hex : fallback;
}

/** "#rrggbb" + alpha -> "rgba(r,g,b,a)". */
export function alpha(hex, a) {
  const h = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return `rgba(${r},${g},${b},${a})`;
}
