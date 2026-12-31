// Generates every SVG in assets/ from scripts/content.mjs.
// Run with `npm run build`. Design tokens match dhanrajgupta.xyz.

import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Doc, alpha, brandHex, icon, n, readableOnDark } from './lib/svg.mjs';
import { measure, wrap, wrapBalanced } from './lib/fonts.mjs';
import { buttons, contact, credentials, featured, hero, sections, stack, terminal } from './content.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'assets');
const GENERATED = /^(hero|btn-.*|section-.*|project-.*|stack|credentials|contact)\.svg$/;

const T = {
  bg: '#07080a',
  bg2: '#0a0c0f',
  line: 'rgba(255,255,255,0.07)',
  line2: 'rgba(255,255,255,0.11)',
  text: '#eef0f3',
  text2: '#b4bac4',
  text3: '#858d99',
  mint: '#5ef1b6',
  blue: '#7cb2ff',
  violet: '#a993ff',
  amber: '#ffcf5c',
  orange: '#ff9a3d',
  cyan: '#5fd9f5',
};

// Section headers sit straight on the GitHub page, so they get a light twin.
const DARK_PAGE = { text: T.text, text3: T.text3, mint: T.mint, blue: T.blue };
const LIGHT_PAGE = { text: '#1f2328', text3: '#59636e', mint: '#0b8a5e', blue: '#2f6fdb' };

const TONE = { blue: T.blue, dim: T.text3, orange: T.orange, amber: T.amber, mint: T.mint, violet: T.violet };
const EASE_OUT = 'cubic-bezier(.16,1,.3,1)';

// ---------------------------------------------------------------------------
// Shared pieces
// ---------------------------------------------------------------------------

const plain = (parts) => parts.map((p) => (typeof p === 'string' ? p : p.accent ?? p.strong)).join('');

const radial = (id, color, opacity) =>
  `<radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity="${opacity}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;

function roundedRect(x, y, w, h, r) {
  return `M${n(x + r)} ${n(y)}H${n(x + w - r)}A${r} ${r} 0 0 1 ${n(x + w)} ${n(y + r)}V${n(y + h - r)}A${r} ${r} 0 0 1 ${n(x + w - r)} ${n(y + h)}H${n(x + r)}A${r} ${r} 0 0 1 ${n(x)} ${n(y + h - r)}V${n(y + r)}A${r} ${r} 0 0 1 ${n(x + r)} ${n(y)}Z`;
}

/**
 * Draws rich text on one baseline: plain strings, { strong } in bold and
 * { accent } in the italic serif with the mint-to-blue gradient.
 */
function richLine(d, parts, o) {
  const out = [];
  let x = o.x;
  for (const part of parts) {
    if (typeof part === 'string' || part.strong) {
      const content = typeof part === 'string' ? part : part.strong;
      const st = { family: 'sans', weight: part.strong ? 600 : o.weight, size: o.size, ls: o.ls };
      out.push(d.text(content, { ...st, x, y: o.y, fill: part.strong ? (o.strongFill ?? o.fill) : o.fill }));
      x += measure(content, st);
    } else if (part.accent) {
      const size = o.size * (o.accentScale ?? 1.1);
      const st = { family: 'serif', weight: 400, size, ls: -0.01 * size };
      const w = measure(part.accent, st);
      const lead = 0.02 * size;
      const gid = d.id('ag');
      d.def(
        `<linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="${n(x)}" y1="${n(o.y - size * 0.7)}" x2="${n(x + w)}" y2="${n(o.y)}">` +
          `<stop offset=".1" stop-color="${o.accentFrom}"/><stop offset=".85" stop-color="${o.accentTo}"/></linearGradient>`,
      );
      out.push(d.text(part.accent, { ...st, x: x + lead, y: o.y, fill: `url(#${gid})` }));
      x += lead + w + 0.05 * size;
    }
  }
  return { markup: out.join(''), width: x - o.x };
}

/** Pulsing "live" dot: a ripple that scales out under a solid dot. */
const liveDot = (cx, cy, color = T.mint, r = 3.5) =>
  `<circle class="pulse" cx="${n(cx)}" cy="${n(cy)}" r="${r}" fill="${color}"/><circle cx="${n(cx)}" cy="${n(cy)}" r="${r}" fill="${color}"/>`;

const PULSE_CSS =
  '.pulse{transform-box:fill-box;transform-origin:center;animation:pulse 2.4s cubic-bezier(.2,.7,.2,1) infinite}' +
  '@keyframes pulse{0%{transform:scale(1);opacity:.55}80%,100%{transform:scale(3.2);opacity:0}}';

/**
 * Lays out chips left to right, wrapping at maxX. When chips need more than
 * one row, the rows are evened out so no chip ends up alone on the last row.
 */
function flowChips(items, opts) {
  const { x0, maxX, gap, rowGap, height, widthOf } = opts;
  const widths = items.map((item, i) => widthOf(item, i));
  const layout = (limit) => {
    let x = x0;
    let y = 0;
    let rows = 1;
    const placed = items.map((item, i) => {
      const w = widths[i];
      if (x > x0 && x + w > limit) {
        x = x0;
        y += height + rowGap;
        rows += 1;
      }
      const at = { item, x, y, w };
      x += w + gap;
      return at;
    });
    return { placed, rows, height: y + height };
  };
  const greedy = layout(maxX);
  if (greedy.rows < 2) return greedy;
  let lo = x0 + Math.max(...widths);
  let hi = maxX;
  for (let i = 0; i < 16; i += 1) {
    const mid = (lo + hi) / 2;
    if (layout(mid).rows > greedy.rows) lo = mid;
    else hi = mid;
  }
  return layout(hi);
}

// ---------------------------------------------------------------------------
// Hero: intro copy on the left, an animated proof terminal on the right
// ---------------------------------------------------------------------------

function terminalBlock(d, box) {
  const { x: tx, y: ty, w: tw, h: th } = box;
  const seqs = terminal.sequences;
  const S = 7.5;
  const D = S * seqs.length;
  const pct = (t) => n((t / D) * 100);
  const fs = 11.5;
  const cw = fs * 0.6; // Geist Mono advance is 600/1000 em
  const mono = { family: 'mono', weight: 400, size: fs };
  const out = [];

  const bgId = d.id('g');
  const glow = d.id('f');
  const soft = d.id('f');
  const cometId = d.id('g');
  const barId = d.id('g');
  d.def(
    `<linearGradient id="${bgId}" gradientUnits="userSpaceOnUse" x1="0" y1="${ty}" x2="0" y2="${ty + th}"><stop offset="0" stop-color="#101318"/><stop offset="1" stop-color="#0a0c0f"/></linearGradient>` +
      `<filter id="${glow}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="28"/></filter>` +
      `<filter id="${soft}" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="2.4"/></filter>` +
      `<linearGradient id="${cometId}" gradientUnits="userSpaceOnUse" x1="${tx}" y1="${ty}" x2="${tx + tw}" y2="${ty + th}"><stop offset="0" stop-color="${T.mint}"/><stop offset="1" stop-color="${T.blue}"/></linearGradient>` +
      `<linearGradient id="${barId}"><stop offset="0" stop-color="${T.mint}"/><stop offset="1" stop-color="${T.blue}"/></linearGradient>`,
  );

  // Glow, window and a light that travels around the border.
  out.push(`<rect x="${tx + 40}" y="${ty + 60}" width="${tw - 80}" height="${th - 100}" rx="40" fill="${T.mint}" opacity=".14" filter="url(#${glow})"/>`);
  out.push(`<rect x="${tx + 0.5}" y="${ty + 0.5}" width="${tw - 1}" height="${th - 1}" rx="15.5" fill="url(#${bgId})" stroke="${T.line2}"/>`);
  const border = roundedRect(tx + 0.5, ty + 0.5, tw - 1, th - 1, 15.5);
  out.push(`<path class="comet" d="${border}" pathLength="1000" stroke="url(#${cometId})" stroke-width="3" stroke-opacity=".75" filter="url(#${soft})"/>`);
  out.push(`<path class="comet" d="${border}" pathLength="1000" stroke="url(#${cometId})" stroke-width="1.2"/>`);

  // Title bar with traffic lights and tabs.
  const barH = 40;
  ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => out.push(`<circle cx="${tx + 20 + i * 18}" cy="${ty + 20}" r="5.5" fill="${c}"/>`));
  out.push(d.text(terminal.title, { ...mono, x: tx + 76, y: ty + 24, fill: T.text3 }));
  const tabSt = { family: 'mono', weight: 500, size: 10.5 };
  const tabW = seqs.map((s) => measure(s.tab, tabSt) + 18);
  const railW = tabW.reduce((a, b) => a + b, 0) + 2 * (seqs.length - 1) + 6;
  const railX = tx + tw - 10 - railW;
  out.push(`<rect x="${n(railX + 0.5)}" y="${ty + 7.5}" width="${n(railW - 1)}" height="25" rx="8" fill="#000" fill-opacity=".25" stroke="${T.line}"/>`);
  let tabX = railX + 3;
  seqs.forEach((s, i) => {
    const w = tabW[i];
    const mid = tabX + w / 2;
    out.push(d.text(s.tab, { ...tabSt, x: mid, y: ty + 23.5, anchor: 'middle', fill: T.text3 }));
    out.push(
      `<g class="tab t${i}"><rect x="${n(tabX)}" y="${ty + 10}" width="${n(w)}" height="20" rx="6" fill="#fff" fill-opacity=".08"/>` +
        `${d.text(s.tab, { ...tabSt, x: mid, y: ty + 23.5, anchor: 'middle', fill: T.text })}</g>`,
    );
    tabX += w + 2;
  });
  out.push(`<path d="M${tx + 0.5} ${ty + barH + 0.5}H${tx + tw - 0.5}" stroke="${T.line}"/>`);

  // One log per project; they take turns.
  const bx = tx + 18;
  const headY = ty + barH + 30;
  const keyW = 6 * cw + 12;
  const lineY0 = headY + 32;
  const lh = 23.5;
  const css = [];
  seqs.forEach((s, i) => {
    const g = [];
    const hx = bx + 2 * cw;
    const len = [...s.header].length;
    const typed = n(len * cw);
    g.push(d.text('#', { ...mono, x: bx, y: headY, fill: T.mint }));
    g.push(d.text(s.header, { ...mono, x: hx, y: headY, fill: T.text }));
    g.push(`<rect class="ty" x="${n(hx)}" y="${headY - 11}" width="${n(typed + 1)}" height="15" fill="url(#${bgId})"/>`);
    g.push(`<g class="blink"><rect class="caret" x="${n(hx + typed + 1)}" y="${headY - 10}" width="6.5" height="13" fill="${T.mint}"/></g>`);
    s.lines.forEach((line, k) => {
      const y = lineY0 + k * lh;
      const parts = [d.text(line.k, { family: 'mono', weight: 600, size: fs, ls: 0.23, x: bx, y, fill: TONE[line.tone] })];
      let vx = bx + keyW;
      let v = line.v;
      if (v.startsWith('✓ ')) {
        parts.push(icon('check', { x: vx - 0.5, y: y - 9.5, size: 11, color: T.mint, sw: 3 }));
        vx += 2 * cw;
        v = v.slice(2);
      }
      parts.push(d.text(v, { ...mono, x: vx, y, fill: T.text2 }));
      g.push(`<g class="ln l${k}">${parts.join('')}</g>`);
    });
    const k = s.lines.length;
    const ly = lineY0 + k * lh + 8;
    g.push(
      `<g class="ln l${k}">${icon('arrow-up-right', { x: bx - 1.5, y: ly - 10, size: 12, color: T.mint, sw: 2 })}` +
        `${d.text(s.link, { ...mono, size: 11, x: bx + 15, y: ly, fill: T.mint })}</g>`,
    );
    out.push(`<g class="seq s${i}">${g.join('')}</g>`);

    // Typing: a cover shrinks one character at a time while the caret steps along.
    const t0 = pct(0.35);
    const t1 = pct(1.35);
    css.push(
      `@keyframes ty${i}{0%,${t0}%{transform:scaleX(1);animation-timing-function:steps(${len},end)}${t1}%,100%{transform:scaleX(0)}}` +
        `@keyframes cr${i}{0%,${t0}%{transform:translateX(-${typed}px);animation-timing-function:steps(${len},end)}${t1}%,100%{transform:none}}` +
        `.s${i} .ty{animation:ty${i} ${D}s ${i * S}s infinite both}.s${i} .caret{animation:cr${i} ${D}s ${i * S}s infinite both}`,
    );
  });

  // Footer: live dot and a progress bar that restarts with each log.
  const fy = ty + th - 34;
  const fcy = fy + 17;
  out.push(`<path d="M${tx + 0.5} ${fy + 0.5}H${tx + tw - 0.5}" stroke="${T.line}"/>`);
  out.push(liveDot(bx + 3.5, fcy));
  const fst = { family: 'mono', weight: 400, size: 10.5, ls: 0.42 };
  out.push(d.text(terminal.footer, { ...fst, x: bx + 15, y: fcy + 3.6, fill: T.text3 }));
  const px0 = bx + 15 + measure(terminal.footer, fst) + 12;
  const px1 = tx + tw - 18;
  out.push(`<rect x="${n(px0)}" y="${fcy - 1}" width="${n(px1 - px0)}" height="2" rx="1" fill="${T.line2}"/>`);
  out.push(`<rect class="pb" x="${n(px0)}" y="${fcy - 1}" width="${n(px1 - px0)}" height="2" rx="1" fill="url(#${barId})"/>`);

  const maxLines = Math.max(...seqs.map((s) => s.lines.length)) + 1;
  for (let k = 0; k < maxLines; k += 1) {
    const at = 1.6 + k * 0.4;
    css.push(`@keyframes l${k}{0%,${pct(at)}%{opacity:0;transform:translateY(4px)}${pct(at + 0.3)}%,100%{opacity:1;transform:none}}.l${k}{animation:l${k} ${D}s ease-out infinite both}`);
  }
  css.push(
    `.seq,.tab{animation:seq ${D}s linear infinite both}` +
      `@keyframes seq{0%{opacity:0}1%{opacity:1}${pct(S - 0.45)}%{opacity:1}${pct(S)}%{opacity:0}100%{opacity:0}}`,
  );
  seqs.forEach((_, i) => {
    if (i) css.push(`.s${i},.t${i}{opacity:0;animation-delay:${i * S}s}.s${i} .ln{animation-delay:${i * S}s}`);
  });
  css.push(
    '.ty,.caret,.pb{transform-box:fill-box}.ty{transform-origin:100% 50%;transform:scaleX(0)}' +
      `.blink{animation:blink 1.05s steps(1) infinite}@keyframes blink{50%{opacity:0}}` +
      `.pb{transform-origin:0 50%;animation:pb ${S}s linear infinite}@keyframes pb{from{transform:scaleX(0)}}` +
      // Hidden unless animating, so reduced motion doesn't show a frozen dash.
      `.comet{opacity:0;stroke-dasharray:80 920;stroke-linecap:round;animation:comet ${S}s linear infinite}@keyframes comet{from{opacity:1;stroke-dashoffset:0}to{opacity:1;stroke-dashoffset:-1000}}`,
  );
  d.style(css.join('\n'));
  return out.join('\n');
}

async function buildHero() {
  const W = 880;
  const H = 430;
  const R = 20;
  const d = new Doc({
    width: W,
    height: H,
    title: 'Dhanraj Gupta: I build cloud and Web3 systems that prove they work.',
    desc: `${hero.status} ${hero.statusWhen}. ${hero.lede} Based in Nashik, India. A terminal replays verified runs of VASUKI, QuantMesh x402 and Pump Short Scanner.`,
  });

  const clip = d.id('c');
  const gm = d.id('g');
  const gb = d.id('g');
  const gs = d.id('g');
  const grid = d.id('p');
  const fade = d.id('g');
  const mask = d.id('m');
  d.def(`<clipPath id="${clip}"><rect width="${W}" height="${H}" rx="${R}"/></clipPath>`);
  d.def(radial(gm, T.mint, 0.2) + radial(gb, T.blue, 0.15) + radial(gs, T.mint, 0.07));
  d.def(`<pattern id="${grid}" width="44" height="44" patternUnits="userSpaceOnUse"><path d="M44 .5H.5V44" stroke="#fff" stroke-opacity=".05"/></pattern>`);
  d.def(`<radialGradient id="${fade}" gradientUnits="userSpaceOnUse" cx="${W / 2}" cy="0" r="${W * 0.62}"><stop offset=".25" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient>`);
  d.def(`<mask id="${mask}"><rect width="${W}" height="${H}" fill="url(#${fade})"/></mask>`);
  d.style(
    '.a1,.a2{transform-box:fill-box;transform-origin:center}' +
      '.a1{animation:a1 18s ease-in-out infinite alternate}.a2{animation:a2 22s ease-in-out infinite alternate}' +
      '@keyframes a1{to{transform:translate(70px,40px) scale(1.08)}}@keyframes a2{to{transform:translate(-60px,30px) scale(.92)}}' +
      `.rise{animation:rise .9s ${EASE_OUT} both}.d1{animation-delay:.06s}.d2{animation-delay:.12s}.d3{animation-delay:.2s}.d4{animation-delay:.28s}` +
      '@keyframes rise{from{opacity:0;transform:translateY(10px)}}' +
      PULSE_CSS,
  );

  const parts = [];
  parts.push(
    `<g clip-path="url(#${clip})"><rect width="${W}" height="${H}" fill="${T.bg}"/>` +
      `<circle class="a1" cx="130" cy="-30" r="430" fill="url(#${gm})"/>` +
      `<circle class="a2" cx="790" cy="40" r="380" fill="url(#${gb})"/>` +
      `<rect width="${W}" height="${H}" fill="url(#${grid})" mask="url(#${mask})"/>` +
      `<circle cx="${W * 0.72}" cy="${H * 0.34}" r="320" fill="url(#${gs})"/>` +
      `<path d="M0 370.5H${W}" stroke="${T.line}"/></g>`,
  );
  parts.push(`<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="${R - 0.5}" stroke="${T.line2}"/>`);

  const x0 = 44;

  // Availability pill.
  const py = 36;
  const ph = 30;
  const pst = { family: 'sans', weight: 500, size: 13, ls: -0.13 };
  const when = ` ${hero.statusWhen}`;
  const w1 = measure(hero.status, pst);
  const w2 = measure(when, pst);
  const pw = 27 + w1 + w2 + 8 + 13 + 13;
  parts.push(
    `<g class="rise"><rect x="${x0 + 0.5}" y="${py + 0.5}" width="${n(pw - 1)}" height="${ph - 1}" rx="${(ph - 1) / 2}" fill="${alpha(T.mint, 0.06)}" stroke="${alpha(T.mint, 0.26)}"/>` +
      liveDot(x0 + 15, py + 15) +
      d.text(hero.status, { ...pst, x: x0 + 27, y: py + 19.5, fill: T.text }) +
      d.text(when, { ...pst, x: x0 + 27 + w1, y: py + 19.5, fill: T.text2 }) +
      icon('arrow-right', { x: x0 + 27 + w1 + w2 + 8, y: py + 8.5, size: 13, color: T.text2 }) +
      '</g>',
  );

  // Greeting, headline, lede.
  const hello = richLine(d, hero.hello, { x: x0, y: 104, size: 15.5, weight: 400, fill: T.text2, strongFill: T.text });
  parts.push(`<g class="rise d1">${hello.markup}</g>`);
  const hs = 44;
  const headline = hero.headline.map(
    (line, i) =>
      richLine(d, line, { x: x0 - 1, y: 158 + i * 47, size: hs, weight: 600, fill: T.text, ls: -0.045 * hs, accentFrom: T.mint, accentTo: T.blue }).markup,
  );
  parts.push(`<g class="rise d2">${headline.join('')}</g>`);
  const ledeSt = { family: 'sans', weight: 400, size: 14.5 };
  const lede = wrap(hero.lede, 396, ledeSt).map((line, i) => d.text(line, { ...ledeSt, x: x0, y: 292 + i * 22, fill: T.text2 }));
  parts.push(`<g class="rise d3">${lede.join('')}</g>`);

  // Facts strip along the bottom.
  const fy = 404;
  const fst = { family: 'mono', weight: 400, size: 11.5, ls: 0.23 };
  let fx = x0;
  const facts = hero.facts.map((f) => {
    const m = icon(f.icon, { x: fx, y: fy - 10.5, size: 13, color: T.text3 }) + d.text(f.text, { ...fst, x: fx + 20, y: fy, fill: T.text3 });
    fx += 20 + measure(f.text, fst) + 26;
    return m;
  });
  const siteW = measure(hero.site, fst);
  facts.push(d.text(hero.site, { ...fst, x: W - x0 - 18 - siteW, y: fy, fill: T.text2 }));
  facts.push(icon('arrow-up-right', { x: W - x0 - 13, y: fy - 10.5, size: 13, color: T.mint }));
  parts.push(`<g class="rise d4">${facts.join('')}</g>`);

  parts.push(terminalBlock(d, { x: 476, y: 33, w: 368, h: 304 }));
  return d.render(parts.join('\n'));
}

// ---------------------------------------------------------------------------
// Link buttons
// ---------------------------------------------------------------------------

async function buildButton(b) {
  // Sized so all seven fit on one line of GitHub's 846 px README column.
  const H = 36;
  const label = { family: 'sans', weight: b.primary ? 600 : 500, size: 13, ls: -0.13 };
  const suffix = { family: 'mono', weight: 500, size: 9.5, ls: 0.3 };
  const padL = 12;
  const iconS = 14;
  const gap = 7;
  const padR = b.arrow ? 11 : 14;
  const wl = measure(b.label, label);
  const ws = b.suffix ? 5 + measure(b.suffix, suffix) : 0;
  const wa = b.arrow ? 5 + 14 : 0;
  const W = Math.ceil(padL + iconS + gap + wl + ws + wa + padR);
  const d = new Doc({ width: W, height: H, title: b.suffix ? `${b.label} (${b.suffix})` : b.label, desc: '' });
  const fg = b.primary ? '#03140d' : T.text;
  const iconColor = b.primary ? '#03140d' : T.text2;
  const parts = [];
  if (b.primary) {
    parts.push(`<rect width="${W}" height="${H}" rx="18" fill="${T.mint}"/>`);
    parts.push(`<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="17.5" stroke="#fff" stroke-opacity=".3"/>`);
  } else {
    const sheen = d.id('g');
    d.def(`<linearGradient id="${sheen}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`);
    parts.push(`<rect width="${W}" height="${H}" rx="18" fill="#0d1014"/>`);
    parts.push(`<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="17.5" fill="url(#${sheen})" stroke="#fff" stroke-opacity=".14"/>`);
  }
  const ix = padL;
  parts.push(icon(b.icon, { x: ix, y: (H - iconS) / 2, size: iconS, color: iconColor, sw: 2 }));
  const lx = ix + iconS + gap;
  const base = H / 2 + 4.5;
  parts.push(d.text(b.label, { ...label, x: lx, y: base, fill: fg }));
  if (b.suffix) {
    parts.push(d.text(b.suffix, { ...suffix, x: lx + wl + 5, y: base - 0.5, fill: b.primary ? 'rgba(3,20,13,.6)' : T.text3 }));
  }
  if (b.arrow) parts.push(icon('arrow-up-right', { x: lx + wl + ws + 5, y: (H - 14) / 2, size: 14, color: fg, sw: 2.2 }));
  return d.render(parts.join('\n'));
}

// ---------------------------------------------------------------------------
// Section headers (transparent, so one file per GitHub theme)
// ---------------------------------------------------------------------------

async function buildSection(s, theme) {
  const W = 880;
  const H = 84;
  const d = new Doc({ width: W, height: H, title: `${s.index} · ${s.kicker}: ${plain(s.title)}`, desc: '' });
  const idxSt = { family: 'mono', weight: 600, size: 12 };
  const kSt = { family: 'mono', weight: 500, size: 12, ls: 1.68 };
  const ky = 18;
  const idxW = measure(s.index, idxSt);
  const barX = 2 + idxW + 12;
  const bar = d.id('g');
  d.def(`<linearGradient id="${bar}"><stop offset="0" stop-color="${theme.mint}"/><stop offset="1" stop-color="${theme.mint}" stop-opacity="0"/></linearGradient>`);
  const parts = [
    d.text(s.index, { ...idxSt, x: 2, y: ky, fill: theme.mint }),
    `<rect x="${n(barX)}" y="${ky - 4.5}" width="36" height="1" fill="url(#${bar})"/>`,
    d.text(s.kicker.toUpperCase(), { ...kSt, x: barX + 48, y: ky, fill: theme.text3 }),
    richLine(d, s.title, { x: 0, y: 68, size: 32, weight: 600, fill: theme.text, ls: -1.22, accentFrom: theme.mint, accentTo: theme.blue, accentScale: 1.08 }).markup,
  ];
  return d.render(parts.join('\n'));
}

// ---------------------------------------------------------------------------
// Featured project cards (2 x 2 grid in the README)
// ---------------------------------------------------------------------------

const CARD_W = 434;

function projectCard(d, p, fixedH) {
  const W = CARD_W;
  const pad = 24;
  const inner = W - 2 * pad;
  const ac = T[p.accent];
  const out = [];

  // Kicker: number, rule, event.
  const ky = pad + 11;
  const numSt = { family: 'mono', weight: 600, size: 11.5 };
  const kSt = { family: 'mono', weight: 500, size: 10.5, ls: 0.32 };
  const numW = measure(p.num, numSt);
  out.push(d.text(p.num, { ...numSt, x: pad, y: ky, fill: ac }));
  out.push(`<rect x="${n(pad + numW + 10)}" y="${ky - 4}" width="22" height="1" fill="${alpha(ac, 0.6)}"/>`);
  out.push(d.text(p.kicker, { ...kSt, x: pad + numW + 42, y: ky, fill: T.text3 }));

  // Title and tagline.
  const titleY = ky + 41;
  out.push(d.text(p.title, { family: 'sans', weight: 600, size: 30, ls: -1.26, x: pad - 1, y: titleY, fill: T.text }));
  const tagSt = { family: 'serif', weight: 400, size: 19.5, ls: -0.2 };
  const tagLines = wrapBalanced(p.tagline, inner, tagSt);
  tagLines.forEach((line, i) => out.push(d.text(line, { ...tagSt, x: pad, y: titleY + 30 + i * 24, fill: T.text })));
  const tagEnd = titleY + 30 + (tagLines.length - 1) * 24;

  // Pipeline chips; a highlight runs through them like a request.
  const chipSt = { family: 'mono', weight: 500, size: 9.5, ls: 0.66 };
  const chipH = 22;
  const arrowW = 16;
  const flowTop = tagEnd + 20;
  const flow = flowChips(p.flow, {
    x0: pad,
    maxX: pad + inner,
    gap: arrowW,
    rowGap: 8,
    height: chipH,
    widthOf: (step) => measure(step.toUpperCase(), chipSt) + 16,
  });
  const step = 0.55;
  const D = n(p.flow.length * step + 1.6);
  flow.placed.forEach(({ item, x, y, w }, i) => {
    const cy = flowTop + y;
    if (i > 0 && x > pad) out.push(d.text('→', { family: 'mono', weight: 400, size: 10, x: x - arrowW / 2, y: cy + 14.5, anchor: 'middle', fill: T.text3 }));
    out.push(`<rect x="${n(x + 0.5)}" y="${n(cy + 0.5)}" width="${n(w - 1)}" height="${chipH - 1}" rx="6.5" fill="${alpha(ac, 0.07)}" stroke="${alpha(ac, 0.28)}"/>`);
    out.push(`<rect class="fl" style="animation-delay:${n(i * step)}s" x="${n(x + 0.5)}" y="${n(cy + 0.5)}" width="${n(w - 1)}" height="${chipH - 1}" rx="6.5" fill="${alpha(ac, 0.16)}" stroke="${alpha(ac, 0.9)}"/>`);
    out.push(d.text(item.toUpperCase(), { ...chipSt, x: x + 8, y: cy + 14.6, fill: T.text2 }));
  });
  d.style(`.fl{opacity:0;animation:fl ${D}s ease-in-out infinite}@keyframes fl{0%{opacity:0}${n((0.2 / D) * 100)}%{opacity:1}${n((0.9 / D) * 100)}%{opacity:0}100%{opacity:0}}`);

  // Metrics: value over label, three columns.
  const my = flowTop + flow.height + 20;
  const colW = inner / 3;
  const vSt = { family: 'sans', weight: 600, size: 22, ls: -0.66 };
  const lSt = { family: 'sans', weight: 400, size: 11 };
  const labels = p.metrics.map((m, i) => wrap(m.label, colW - (i ? 28 : 14), lSt));
  const maxLines = Math.max(...labels.map((l) => l.length));
  const mb = my + 52 + (maxLines - 1) * 14 + 16;
  out.push(`<path d="M${pad} ${my + 0.5}H${W - pad}M${pad} ${mb + 0.5}H${W - pad}" stroke="${T.line}"/>`);
  p.metrics.forEach((m, i) => {
    const cx = pad + i * colW + (i ? 14 : 0);
    if (i) out.push(`<path d="M${n(pad + i * colW) + 0.5} ${my + 14}V${mb - 13}" stroke="${T.line}"/>`);
    out.push(d.text(m.value, { ...vSt, x: cx, y: my + 34, fill: T.text }));
    labels[i].forEach((line, j) => out.push(d.text(line, { ...lSt, x: cx, y: my + 52 + j * 14, fill: T.text3 })));
  });

  // Stack tags.
  const tagTop = mb + 16;
  const tSt = { family: 'mono', weight: 400, size: 10.5 };
  const tags = flowChips(p.stack, { x0: pad, maxX: pad + inner, gap: 6, rowGap: 6, height: 24, widthOf: (t) => measure(t, tSt) + 18 });
  tags.placed.forEach(({ item, x, y, w }) => {
    out.push(`<rect x="${n(x + 0.5)}" y="${n(tagTop + y + 0.5)}" width="${n(w - 1)}" height="23" rx="6.5" fill="#fff" fill-opacity=".03" stroke="${T.line2}"/>`);
    out.push(d.text(item, { ...tSt, x: x + 9, y: tagTop + y + 15.7, fill: T.text2 }));
  });

  // Footer: where the card leads, and the live URL if there is one.
  const naturalH = tagTop + tags.height + 50;
  const H = fixedH ?? naturalH;
  const fy = H - 24;
  const repo = p.repo.split('/').pop();
  const rSt = { family: 'mono', weight: 400, size: 11 };
  out.push(`<path d="M${pad} ${fy - 21.5}H${W - pad}" stroke="${T.line}"/>`);
  out.push(icon('si:github', { x: pad, y: fy - 10.5, size: 13, color: T.text2 }));
  out.push(d.text(repo, { ...rSt, x: pad + 20, y: fy, fill: T.text2 }));
  out.push(icon('arrow-up-right', { x: pad + 23 + measure(repo, rSt), y: fy - 10, size: 12, color: ac, sw: 2.2 }));
  if (p.live) {
    const lw = measure(p.live, rSt);
    out.push(icon('globe', { x: W - pad - lw - 19, y: fy - 10.5, size: 13, color: T.text3 }));
    out.push(d.text(p.live, { ...rSt, x: W - pad - lw, y: fy, fill: T.text3 }));
  }
  return { markup: out.join('\n'), height: naturalH, H };
}

async function buildProjects() {
  // Measure every card first so the grid gets one shared height.
  const heights = featured.map((p) => projectCard(new Doc({ width: 1, height: 1, title: '' }), p).height);
  const H = Math.max(...heights);
  return Promise.all(
    featured.map(async (p) => {
      const W = CARD_W;
      const d = new Doc({
        width: W,
        height: H,
        title: `${p.title}: ${p.tagline}`,
        desc: `${p.kicker}. ${p.metrics.map((m) => `${m.value} ${m.label}`).join('; ')}. Built with ${p.stack.join(', ')}.`,
      });
      const ac = T[p.accent];
      const clip = d.id('c');
      const bg = d.id('g');
      const glow = d.id('g');
      const edge = d.id('g');
      d.def(`<clipPath id="${clip}"><rect width="${W}" height="${H}" rx="18"/></clipPath>`);
      d.def(`<linearGradient id="${bg}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f1216"/><stop offset="1" stop-color="#0a0c0f"/></linearGradient>`);
      d.def(radial(glow, ac, 0.17));
      d.def(`<linearGradient id="${edge}"><stop offset="0" stop-color="${ac}" stop-opacity="0"/><stop offset=".5" stop-color="${ac}" stop-opacity=".7"/><stop offset="1" stop-color="${ac}" stop-opacity="0"/></linearGradient>`);
      const card = projectCard(d, p, H);
      const body = [
        `<g clip-path="url(#${clip})"><rect width="${W}" height="${H}" fill="url(#${bg})"/><circle cx="${W - 50}" cy="-10" r="230" fill="url(#${glow})"/></g>`,
        `<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="17.5" stroke="${T.line2}"/>`,
        `<path d="M70 .5H${W - 70}" stroke="url(#${edge})"/>`,
        card.markup,
      ];
      return { file: `project-${p.file}.svg`, svg: await d.render(body.join('\n')) };
    }),
  );
}

// ---------------------------------------------------------------------------
// Stack
// ---------------------------------------------------------------------------

async function buildStack() {
  const W = 880;
  const pad = 28;
  const chipX0 = pad + 208;
  const chipH = 28;
  const nameSt = { family: 'sans', weight: 500, size: 12.5, ls: -0.06 };
  const rows = stack.map((group) => ({
    group,
    ...flowChips(group.items, { x0: chipX0, maxX: W - pad, gap: 6, rowGap: 6, height: chipH, widthOf: (it) => 10 + 14 + 7 + measure(it.name, nameSt) + 11 }),
  }));
  const rowGap = 14;
  const H = pad * 2 + rows.reduce((sum, r) => sum + Math.max(32, r.height), 0) + (rows.length - 1) * (rowGap * 2 + 1);
  const d = new Doc({
    width: W,
    height: H,
    title: 'Stack: what I build with',
    desc: stack.map((g) => `${g.title}: ${g.items.map((i) => i.name).join(', ')}.`).join(' '),
  });
  const clip = d.id('c');
  const bg = d.id('g');
  const glow = d.id('g');
  d.def(`<clipPath id="${clip}"><rect width="${W}" height="${H}" rx="20"/></clipPath>`);
  d.def(`<linearGradient id="${bg}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1014"/><stop offset="1" stop-color="#08090c"/></linearGradient>`);
  d.def(radial(glow, T.mint, 0.08));
  const out = [
    `<g clip-path="url(#${clip})"><rect width="${W}" height="${H}" fill="url(#${bg})"/><circle cx="60" cy="0" r="360" fill="url(#${glow})"/></g>`,
    `<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="19.5" stroke="${T.line2}"/>`,
  ];
  let y = pad;
  rows.forEach((row, ri) => {
    const { group, placed } = row;
    out.push(`<rect x="${pad + 0.5}" y="${y + 0.5}" width="27" height="27" rx="7.5" fill="${alpha(T.mint, 0.07)}" stroke="${alpha(T.mint, 0.25)}"/>`);
    out.push(icon(group.icon, { x: pad + 6.5, y: y + 6.5, size: 15, color: T.mint, sw: 2 }));
    out.push(d.text(group.title, { family: 'sans', weight: 600, size: 13, ls: -0.2, x: pad + 40, y: y + 12, fill: T.text }));
    out.push(d.text(group.blurb, { family: 'sans', weight: 400, size: 11, x: pad + 40, y: y + 27, fill: T.text3 }));
    placed.forEach(({ item, x, y: cy, w }) => {
      const top = y + cy;
      const color = item.color ?? (item.icon.includes(':') ? readableOnDark(brandHex(item.icon), T.text2) : T.text2);
      out.push(`<rect x="${n(x + 0.5)}" y="${n(top + 0.5)}" width="${n(w - 1)}" height="${chipH - 1}" rx="7.5" fill="#fff" fill-opacity=".025" stroke="${T.line}"/>`);
      out.push(icon(item.icon, { x: x + 10, y: top + 7, size: 14, color, sw: 2 }));
      out.push(d.text(item.name, { ...nameSt, x: x + 31, y: top + 18.4, fill: T.text }));
    });
    y += Math.max(32, row.height);
    if (ri < rows.length - 1) {
      out.push(`<path d="M${pad} ${y + rowGap + 0.5}H${W - pad}" stroke="${T.line}"/>`);
      y += rowGap * 2 + 1;
    }
  });
  return d.render(out.join('\n'));
}

// ---------------------------------------------------------------------------
// Credentials
// ---------------------------------------------------------------------------

async function buildCredentials() {
  const W = 880;
  const gap = 12;
  const tw = (W - gap * (credentials.length - 1)) / credentials.length;
  const pad = 20;
  const titleSt = { family: 'sans', weight: 600, size: 13.5, ls: -0.15 };
  const issuerSt = { family: 'sans', weight: 400, size: 11.5 };
  const footSt = { family: 'mono', weight: 400, size: 10.5 };
  const laid = credentials.map((c) => ({ c, title: wrap(c.title, tw - pad * 2, titleSt), issuer: wrap(c.issuer, tw - pad * 2, issuerSt) }));
  const contentH = Math.max(...laid.map((l) => 74 + (l.title.length - 1) * 18 + 20 + (l.issuer.length - 1) * 15));
  const H = contentH + 58;
  const d = new Doc({
    width: W,
    height: H,
    title: 'Credentials',
    desc: credentials.map((c) => `${c.value}: ${c.title}, ${c.issuer}, ${c.date}.`).join(' '),
  });
  d.style(PULSE_CSS);
  const bg = d.id('g');
  d.def(`<linearGradient id="${bg}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f1216"/><stop offset="1" stop-color="#0a0c0f"/></linearGradient>`);
  const out = [];
  laid.forEach(({ c, title, issuer }, i) => {
    const x = i * (tw + gap);
    const ac = T[c.accent];
    const clip = d.id('c');
    const glow = d.id('g');
    d.def(`<clipPath id="${clip}"><rect x="${n(x)}" width="${n(tw)}" height="${H}" rx="16"/></clipPath>`);
    d.def(radial(glow, ac, 0.14));
    out.push(`<g clip-path="url(#${clip})"><rect x="${n(x)}" width="${n(tw)}" height="${H}" fill="url(#${bg})"/><circle cx="${n(x + tw - 30)}" cy="-20" r="150" fill="url(#${glow})"/></g>`);
    out.push(`<rect x="${n(x + 0.5)}" y=".5" width="${n(tw - 1)}" height="${H - 1}" rx="15.5" stroke="${T.line2}"/>`);
    out.push(d.text(c.value, { family: 'sans', weight: 600, size: 28, ls: -0.98, x: x + pad - 1, y: 48, fill: ac }));
    if (c.verifiable) {
      // Public verification link exists (listed under the image in the README).
      const cx = x + tw - pad - 11;
      out.push(`<circle cx="${n(cx)}" cy="34" r="13.5" fill="${alpha(T.mint, 0.08)}" stroke="${alpha(T.mint, 0.3)}"/>`);
      out.push(icon('badge-check', { x: cx - 8, y: 26, size: 16, color: T.mint, sw: 2 }));
    }
    title.forEach((line, j) => out.push(d.text(line, { ...titleSt, x: x + pad, y: 74 + j * 18, fill: T.text })));
    const iy = 74 + (title.length - 1) * 18 + 20;
    issuer.forEach((line, j) => out.push(d.text(line, { ...issuerSt, x: x + pad, y: iy + j * 15, fill: T.text3 })));
    out.push(`<path d="M${n(x + pad)} ${H - 40.5}H${n(x + tw - pad)}" stroke="${T.line}"/>`);
    out.push(d.text(`${c.date} · ${c.detail}`, { ...footSt, x: x + pad, y: H - 18, fill: T.text3 }));
  });
  return d.render(out.join('\n'));
}

// ---------------------------------------------------------------------------
// Contact card
// ---------------------------------------------------------------------------

async function buildContact() {
  const W = 880;
  const H = 180;
  const R = 20;
  const d = new Doc({
    width: W,
    height: H,
    title: plain(contact.title),
    desc: `${contact.sub} ${contact.meta}. Email ${contact.email}.`,
  });
  d.style(PULSE_CSS + '.a1{transform-box:fill-box;transform-origin:center;animation:a1 16s ease-in-out infinite alternate}@keyframes a1{to{transform:translate(-90px,20px) scale(1.1)}}');
  const clip = d.id('c');
  const gm = d.id('g');
  const gb = d.id('g');
  const grid = d.id('p');
  const fade = d.id('g');
  const mask = d.id('m');
  d.def(`<clipPath id="${clip}"><rect width="${W}" height="${H}" rx="${R}"/></clipPath>`);
  d.def(radial(gm, T.mint, 0.16) + radial(gb, T.blue, 0.14));
  d.def(`<pattern id="${grid}" width="44" height="44" patternUnits="userSpaceOnUse"><path d="M44 .5H.5V44" stroke="#fff" stroke-opacity=".045"/></pattern>`);
  d.def(`<radialGradient id="${fade}" gradientUnits="userSpaceOnUse" cx="${W}" cy="${H}" r="${W * 0.6}"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient>`);
  d.def(`<mask id="${mask}"><rect width="${W}" height="${H}" fill="url(#${fade})"/></mask>`);
  const out = [
    `<g clip-path="url(#${clip})"><rect width="${W}" height="${H}" fill="${T.bg}"/>` +
      `<circle cx="40" cy="${H + 40}" r="300" fill="url(#${gm})"/>` +
      `<circle class="a1" cx="${W - 80}" cy="-20" r="320" fill="url(#${gb})"/>` +
      `<rect width="${W}" height="${H}" fill="url(#${grid})" mask="url(#${mask})"/></g>`,
    `<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="${R - 0.5}" stroke="${T.line2}"/>`,
  ];
  const x0 = 40;
  const idxSt = { family: 'mono', weight: 600, size: 12 };
  const idxW = measure(contact.index, idxSt);
  const bar = d.id('g');
  d.def(`<linearGradient id="${bar}"><stop offset="0" stop-color="${T.mint}"/><stop offset="1" stop-color="${T.mint}" stop-opacity="0"/></linearGradient>`);
  out.push(d.text(contact.index, { ...idxSt, x: x0, y: 46, fill: T.mint }));
  out.push(`<rect x="${n(x0 + idxW + 12)}" y="41.5" width="36" height="1" fill="url(#${bar})"/>`);
  out.push(d.text(contact.kicker.toUpperCase(), { family: 'mono', weight: 500, size: 12, ls: 1.68, x: x0 + idxW + 60, y: 46, fill: T.text3 }));
  out.push(richLine(d, contact.title, { x: x0 - 1, y: 94, size: 32, weight: 600, fill: T.text, ls: -1.22, accentFrom: T.mint, accentTo: T.blue, accentScale: 1.08 }).markup);
  out.push(liveDot(x0 + 4, 124));
  out.push(d.text(contact.sub, { family: 'sans', weight: 400, size: 14, x: x0 + 16, y: 129, fill: T.text2 }));
  out.push(d.text(contact.meta, { family: 'mono', weight: 400, size: 11, ls: 0.22, x: x0, y: 153, fill: T.text3 }));

  // Call to action on the right.
  const btnSt = { family: 'sans', weight: 600, size: 14.5, ls: -0.15 };
  const bw = Math.ceil(20 + measure(contact.cta, btnSt) + 8 + 15 + 18);
  const bh = 46;
  const bx = W - x0 - bw;
  const by = 58;
  const shadow = d.id('f');
  d.def(`<filter id="${shadow}" x="-30%" y="-60%" width="160%" height="260%"><feGaussianBlur stdDeviation="10"/></filter>`);
  out.push(`<rect x="${bx + 10}" y="${by + 18}" width="${bw - 20}" height="${bh - 10}" rx="18" fill="${T.mint}" opacity=".45" filter="url(#${shadow})"/>`);
  out.push(`<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="${bh / 2}" fill="${T.mint}"/>`);
  out.push(`<rect x="${bx + 0.5}" y="${by + 0.5}" width="${bw - 1}" height="${bh - 1}" rx="${bh / 2 - 0.5}" stroke="#fff" stroke-opacity=".3"/>`);
  out.push(d.text(contact.cta, { ...btnSt, x: bx + 20, y: by + bh / 2 + 5.1, fill: '#03140d' }));
  out.push(icon('arrow-right', { x: bx + 20 + measure(contact.cta, btnSt) + 8, y: by + (bh - 15) / 2, size: 15, color: '#03140d', sw: 2.3 }));
  const eSt = { family: 'mono', weight: 400, size: 11.5 };
  const ew = measure(contact.email, eSt);
  out.push(icon('mail', { x: W - x0 - ew - 19, y: by + bh + 19.5, size: 13, color: T.text3 }));
  out.push(d.text(contact.email, { ...eSt, x: W - x0 - ew, y: by + bh + 30, fill: T.text2 }));
  return d.render(out.join('\n'));
}

// ---------------------------------------------------------------------------

async function main() {
  mkdirSync(OUT, { recursive: true });
  for (const f of readdirSync(OUT)) if (GENERATED.test(f)) rmSync(path.join(OUT, f));

  const files = [];
  files.push({ file: 'hero.svg', svg: await buildHero() });
  for (const b of buttons) files.push({ file: `btn-${b.file}.svg`, svg: await buildButton(b) });
  for (const s of sections) {
    files.push({ file: `section-${s.file}.svg`, svg: await buildSection(s, DARK_PAGE) });
    files.push({ file: `section-${s.file}-light.svg`, svg: await buildSection(s, LIGHT_PAGE) });
  }
  files.push(...(await buildProjects()));
  files.push({ file: 'stack.svg', svg: await buildStack() });
  files.push({ file: 'credentials.svg', svg: await buildCredentials() });
  files.push({ file: 'contact.svg', svg: await buildContact() });

  let total = 0;
  for (const { file, svg } of files) {
    writeFileSync(path.join(OUT, file), svg);
    total += svg.length;
    console.log(`  ${file.padEnd(32)} ${(svg.length / 1024).toFixed(1).padStart(6)} KB`);
  }
  console.log(`  ${files.length} files, ${(total / 1024).toFixed(0)} KB total`);
}

await main();
