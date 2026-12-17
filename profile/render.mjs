import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as simpleIcons from 'simple-icons';
import subsetFont from 'subset-font';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_PATH = path.join(__dirname, 'data', 'github.json');
const FONT_PATH = path.join(__dirname, 'fonts', 'JetBrainsMono-Regular.ttf');
const CARDS_DIR = path.join(__dirname, 'cards');

// Exact MA-Huraira-KB Brand Theme palettes (Zero red, pure architectural charcoal + Glacial/Celestial Blue)
const THEMES = {
  light: {
    cardBg: '#f5f5f5',
    innerBg: '#ffffff',
    border: '#d9d9d9',
    gridLine: '#e6e6e6',
    fg: '#1b1c1e',
    muted: '#666666',
    accent: '#2B7DE9',
    accentSoft: '#7CC4FA',
    accentPillBg: '#E8F4FE',
    squares: ['#ececec', '#CFE6FE', '#9ED0FD', '#7CC4FA', '#2B7DE9'],
    langShades: ['#2B7DE9', '#65AFFF', '#7CC4FA', '#4B9CE2', '#1E4E8C']
  },
  dark: {
    cardBg: '#1b1c1e',
    innerBg: '#242629',
    border: '#3b3b3b',
    gridLine: '#2d3035',
    fg: '#f5f5f5',
    muted: '#9c9fa6',
    accent: '#7CC4FA',
    accentSoft: '#65AFFF',
    accentPillBg: '#1E2D3D',
    squares: ['#242629', '#1B3552', '#26548A', '#65AFFF', '#7CC4FA'],
    langShades: ['#7CC4FA', '#65AFFF', '#4B9CE2', '#2B7DE9', '#1E4E8C']
  }
};

// 5x7 Pixel Font for Contribution-Square Name Header
const PIXEL_FONT = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  ' ': ['000', '000', '000', '000', '000', '000', '000']
};

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function shortHash(text) {
  return crypto.createHash('sha1').update(text).digest('hex').slice(0, 7);
}

function getIconPath(slug) {
  if (slug.toLowerCase() === 'linkedin') {
    return 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z';
  }
  const key = 'si' + slug.charAt(0).toUpperCase() + slug.slice(1);
  const found =
    simpleIcons[key] ||
    Object.values(simpleIcons).find(
      (i) => i && typeof i === 'object' && i.slug && i.slug.toLowerCase() === slug.toLowerCase()
    );
  if (found && found.path) return found.path;
  // Fallback minimal code diamond icon
  return 'M12 2L2 12l10 10 10-10L12 2zm0 4.2L17.8 12 12 17.8 6.2 12 12 6.2z';
}

function makeSampleData() {
  const days = [];
  const today = new Date('2026-12-17T00:00:00Z');
  for (let i = 363; i >= 0; i--) {
    const d = new Date(today.getTime() - i * 86400000);
    const iso = d.toISOString().slice(0, 10);
    // Deterministic realistic blue contribution pattern with a clear 14-day streak
    const seed = (i * 37 + 13) % 19;
    let level = 0;
    if (i >= 40 && i <= 53) level = ((i % 3) + 2);
    else if (i <= 6) level = (i % 3) + 1;
    else if (seed > 15) level = 4;
    else if (seed > 11) level = 3;
    else if (seed > 7) level = 2;
    else if (seed > 4) level = 1;
    days.push({ date: iso, count: level * 2, level });
  }
  return {
    isSample: true,
    stats: { commits: 412, prs: 28, issues: 19, stars: 14, repos: 36, followers: 8 },
    languages: [
      { name: 'Python', pct: 44 },
      { name: 'Dart', pct: 28 },
      { name: 'TypeScript', pct: 16 },
      { name: 'C++', pct: 7 },
      { name: 'Other', pct: 5 }
    ],
    calendar: {
      totalContributions: 548,
      days,
      longestStreak: { days: 14, start: days[310].date, end: days[323].date },
      currentStreak: { days: 7, start: days[357].date, end: days[363].date }
    }
  };
}

let fontBufferCache = null;
async function getSubsetFontCss(text) {
  if (!fontBufferCache) {
    fontBufferCache = await fs.readFile(FONT_PATH);
  }
  const uniqueChars = [...new Set((text + ' 0123456789.-·:/()[]').split(''))].join('');
  const subset = await subsetFont(fontBufferCache, uniqueChars, { targetFormat: 'woff2' });
  const b64 = subset.toString('base64');
  return `@font-face { font-family: 'JBMono'; src: url('data:font/woff2;base64,${b64}') format('woff2'); font-weight: 400; font-style: normal; }`;
}

function wrapSvg(w, h, theme, fontCss, extraCss, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img">
  <style>
    ${fontCss}
    .mono { font-family: 'JBMono', ui-monospace, SFMono-Regular, Menlo, monospace; }
    .sq { transform-box: fill-box; transform-origin: center; }
    ${extraCss}
    @media (prefers-reduced-motion: reduce) {
      * { animation: none !important; opacity: 1 !important; transform: none !important; stroke-dashoffset: 0 !important; }
    }
  </style>
  <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="16" fill="${theme.cardBg}" stroke="${theme.border}" stroke-width="1"/>
  ${body}
</svg>
`;
}

function mahLogoGroup(x, y, scale, ink, accent) {
  return `<g transform="translate(${x}, ${y}) scale(${scale})">
    <line x1="103" y1="29" x2="103" y2="94" stroke="${ink}" stroke-width="8.5" stroke-linecap="round"/>
    <path d="M 22 94 L 22 44 C 22 22, 36 20, 44 35 L 56 61 C 62 74, 70 74, 77 61 L 91 35" fill="none" stroke="${ink}" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M 90 36 C 98 20, 110 21, 117 36 L 142 94" fill="none" stroke="${accent}" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round"/>
    <line x1="107" y1="62" x2="188" y2="62" stroke="${ink}" stroke-width="8.5" stroke-linecap="round"/>
    <line x1="188" y1="26" x2="188" y2="94" stroke="${ink}" stroke-width="8.5" stroke-linecap="round"/>
    <circle cx="156" cy="31" r="6" fill="${accent}"/>
  </g>`;
}

// ==========================================
// CARD 1: HEADER (1280 x 440) - Centered MAH + 5x7 Contribution-Square Name + Summary + Credentials
// ==========================================
async function renderHeader(config, theme) {
  const W = 1280;
  const H = 440;
  const name = config.displayName.toUpperCase();
  const letters = name.split('');

  const cols = [];
  letters.forEach((ch, idx) => {
    const glyph = PIXEL_FONT[ch] || PIXEL_FONT[' '];
    const gw = glyph[0].length;
    for (let x = 0; x < gw; x++) {
      const col = [];
      for (let y = 0; y < 7; y++) col.push(glyph[y][x] === '1');
      cols.push(col);
    }
    if (idx < letters.length - 1) cols.push([false, false, false, false, false, false, false]);
  });

  const totalCols = Math.max(54, cols.length + 14);
  const offsetCol = Math.floor((totalCols - cols.length) / 2);
  const sq = 13;
  const gap = 4;
  const step = sq + gap;
  const gridW = totalCols * step - gap;
  const startX = Math.round((W - gridW) / 2);
  const startY = 108;

  const rects = [];
  for (let c = 0; c < totalCols; c++) {
    for (let r = 0; r < 7; r++) {
      const x = startX + c * step;
      const y = startY + r * step;
      const nameCol = c - offsetCol;
      const isLit = nameCol >= 0 && nameCol < cols.length && cols[nameCol][r];
      const bgSeed = (c * 13 + r * 7) % 11;
      const bgFill = bgSeed === 0 ? theme.squares[1] : theme.squares[0];
      rects.push(`<rect x="${x}" y="${y}" width="${sq}" height="${sq}" rx="3" fill="${bgFill}"/>`);
      if (isLit) {
        const delay = (nameCol * 0.045 + r * 0.02).toFixed(2);
        const shade = (nameCol + r) % 4 === 0 ? theme.squares[4] : theme.squares[3];
        rects.push(
          `<rect class="sq lit" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="3" fill="${shade}" style="animation-delay:${delay}s"/>`
        );
      }
    }
  }

  const summary = config.summaryLines || [];
  const highlights = config.highlights || [];
  let allText = `${config.role}${config.location}FIG. 01 / PROFILE@${config.username}${summary.join('')}`;
  highlights.forEach((h) => (allText += h.label + h.value));
  const fontCss = await getSubsetFontCss(allText);

  const extraCss = `
    .lit {
      animation: sqCycle 12s cubic-bezier(0.23,1,0.32,1) infinite;
    }
    @keyframes sqCycle {
      0%, 4% { opacity: 0; transform: scale(0.4); }
      10%, 84% { opacity: 1; transform: scale(1); }
      92%, 100% { opacity: 0; transform: scale(0.5); }
    }
  `;

  const colW = (W - 72) / 3;
  const highlightsSvg = highlights
    .map((h, i) => {
      const cx = 36 + i * colW + colW / 2;
      const sep =
        i > 0
          ? `<line x1="${36 + i * colW}" y1="364" x2="${36 + i * colW}" y2="414" stroke="${theme.gridLine}" stroke-width="1"/>`
          : '';
      return `${sep}
      <text x="${cx}" y="381" text-anchor="middle" class="mono" font-size="10.5" letter-spacing="1.6" fill="${theme.accent}">${esc(h.label)}</text>
      <text x="${cx}" y="405" text-anchor="middle" class="mono" font-size="13" fill="${theme.fg}">${esc(h.value)}</text>`;
    })
    .join('\n');

  const body = `
    <text x="36" y="38" class="mono" font-size="12" letter-spacing="1.8" fill="${theme.muted}">FIG. 01 / PROFILE</text>
    <text x="${W - 36}" y="38" text-anchor="end" class="mono" font-size="12" letter-spacing="1.8" fill="${theme.muted}">@${esc(config.username).toUpperCase()}</text>
    <line x1="36" y1="54" x2="${W - 36}" y2="54" stroke="${theme.gridLine}" stroke-width="1"/>

    ${mahLogoGroup(W / 2 - 40, 56, 0.4, theme.fg, theme.accentSoft)}

    ${rects.join('\n    ')}

    <text x="${W / 2}" y="262" text-anchor="middle" class="mono" font-size="15.5" fill="${theme.fg}">${esc(config.role)}</text>
    <text x="${W / 2}" y="294" text-anchor="middle" class="mono" font-size="13" fill="${theme.muted}">${esc(summary[0] || '')}</text>
    <text x="${W / 2}" y="316" text-anchor="middle" class="mono" font-size="13" fill="${theme.muted}">${esc(summary[1] || '')}</text>

    <line x1="36" y1="348" x2="${W - 36}" y2="348" stroke="${theme.gridLine}" stroke-width="1"/>
    ${highlightsSvg}
  `;

  return wrapSvg(W, H, theme, fontCss, extraCss, body);
}

// ==========================================
// CARD 2: ABOUT - git log --graph (1280 x 284)
// ==========================================
async function renderAbout(config, theme) {
  const W = 1280;
  const H = 284;
  const rows = config.commits.slice(0, 4);
  const startY = 98;
  const rowGap = 46;

  let textPool = 'FIG. 02 / GIT LOG --GRAPH(HEAD -> main)';
  const items = rows.map((c, i) => {
    const hash = shortHash(c.message + c.date);
    const y = startY + i * rowGap;
    const delay = (0.35 + i * 0.45).toFixed(2);
    textPool += hash + c.message + c.date;
    const headBadge =
      i === 0
        ? `<rect x="192" y="${y - 16}" width="134" height="22" rx="11" fill="${theme.accentPillBg}" stroke="${theme.accentSoft}" stroke-width="1"/>
           <text x="259" y="${y - 1}" text-anchor="middle" class="mono" font-size="11.5" fill="${theme.accent}">HEAD -&gt; main</text>`
        : '';
    const msgX = i === 0 ? 344 : 192;
    return `
      <g class="row" style="animation-delay:${delay}s">
        <rect x="64" y="${y - 11}" width="14" height="14" rx="3" fill="${i === 0 ? theme.squares[4] : theme.squares[3]}"/>
        <text x="98" y="${y}" class="mono" font-size="13.5" fill="${theme.accent}">${hash}</text>
        ${headBadge}
        <text x="${msgX}" y="${y}" class="mono" font-size="14" fill="${theme.fg}">${esc(c.message)}</text>
        <text x="${W - 40}" y="${y}" text-anchor="end" class="mono" font-size="12.5" fill="${theme.muted}">${esc(c.date)}</text>
      </g>`;
  });

  const fontCss = await getSubsetFontCss(textPool);
  const extraCss = `
    .branch {
      stroke-dasharray: 200;
      animation: drawLine 12s cubic-bezier(0.23,1,0.32,1) infinite;
    }
    .row {
      animation: rowCycle 12s cubic-bezier(0.23,1,0.32,1) infinite;
    }
    @keyframes drawLine {
      0%, 3% { stroke-dashoffset: 200; }
      22%, 85% { stroke-dashoffset: 0; }
      94%, 100% { stroke-dashoffset: 200; }
    }
    @keyframes rowCycle {
      0%, 5% { opacity: 0; transform: translateY(8px); }
      14%, 84% { opacity: 1; transform: translateY(0); }
      93%, 100% { opacity: 0; transform: translateY(-4px); }
    }
  `;

  const body = `
    <text x="36" y="38" class="mono" font-size="12" letter-spacing="1.8" fill="${theme.muted}">FIG. 02 / GIT LOG --GRAPH</text>
    <text x="${W - 36}" y="38" text-anchor="end" class="mono" font-size="12" letter-spacing="1.8" fill="${theme.accent}">MAIN BRANCH</text>
    <line x1="36" y1="54" x2="${W - 36}" y2="54" stroke="${theme.gridLine}" stroke-width="1"/>

    <line class="branch" x1="71" y1="90" x2="71" y2="${startY + (rows.length - 1) * rowGap - 4}" stroke="${theme.accentSoft}" stroke-width="2.5" stroke-linecap="round"/>
    ${items.join('\n')}
  `;

  return wrapSvg(W, H, theme, fontCss, extraCss, body);
}

// ==========================================
// CARD 3: STACK - 2 rows of 8 tiles (1280 x 272)
// ==========================================
async function renderStack(config, theme) {
  const W = 1280;
  const H = 272;
  const items = config.stack.slice(0, 16);
  const cols = 8;
  const tileW = 138;
  const tileH = 82;
  const gapX = 14;
  const gapY = 14;
  const totalW = cols * tileW + (cols - 1) * gapX;
  const startX = Math.round((W - totalW) / 2);
  const startY = 74;

  let textPool = 'FIG. 03 / CORE STACK16 TOOLS';
  const tiles = items.map((item, i) => {
    textPool += item.name;
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = startX + col * (tileW + gapX);
    const y = startY + row * (tileH + gapY);
    const delay = (i * 0.09).toFixed(2);
    const d = getIconPath(item.slug);
    return `
      <g class="tile sq" style="animation-delay:${delay}s">
        <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="10" fill="${theme.innerBg}" stroke="${theme.border}" stroke-width="1"/>
        <g transform="translate(${x + tileW / 2 - 12}, ${y + 16}) scale(1)">
          <path d="${d}" fill="${theme.accent}"/>
        </g>
        <text x="${x + tileW / 2}" y="${y + 64}" text-anchor="middle" class="mono" font-size="11.5" fill="${theme.fg}">${esc(item.name)}</text>
      </g>`;
  });

  const fontCss = await getSubsetFontCss(textPool);
  const extraCss = `
    .tile {
      animation: tilePop 12s cubic-bezier(0.23,1,0.32,1) infinite;
    }
    @keyframes tilePop {
      0%, 4% { opacity: 0; transform: scale(0.85); }
      12%, 84% { opacity: 1; transform: scale(1); }
      93%, 100% { opacity: 0; transform: scale(0.88); }
    }
  `;

  const body = `
    <text x="36" y="38" class="mono" font-size="12" letter-spacing="1.8" fill="${theme.muted}">FIG. 03 / CORE STACK</text>
    <text x="${W - 36}" y="38" text-anchor="end" class="mono" font-size="12" letter-spacing="1.8" fill="${theme.muted}">16 TOOLS</text>
    <line x1="36" y1="54" x2="${W - 36}" y2="54" stroke="${theme.gridLine}" stroke-width="1"/>
    ${tiles.join('\n')}
  `;

  return wrapSvg(W, H, theme, fontCss, extraCss, body);
}

// ==========================================
// CARD 4: STATS - Half width (630 x 290)
// ==========================================
async function renderStats(data, theme) {
  const W = 630;
  const H = 290;
  const metrics = [
    { label: 'COMMITS', value: data.stats.commits },
    { label: 'PRS', value: data.stats.prs },
    { label: 'ISSUES', value: data.stats.issues },
    { label: 'STARS', value: data.stats.stars },
    { label: 'REPOS', value: data.stats.repos }
  ];

  const maxBlocks = 9;
  const colW = 104;
  const startX = Math.round((W - metrics.length * colW) / 2);
  const baseY = 236;
  const bw = 42;
  const bh = 12;
  const bgap = 4;

  let textPool = 'FIG. 04 / GITHUB STATSSAMPLE DATA';
  const towers = [];
  metrics.forEach((m, idx) => {
    textPool += m.label + String(m.value);
    const cx = startX + idx * colW + colW / 2;
    const bx = cx - bw / 2;
    const blocks = Math.max(1, Math.min(maxBlocks, Math.round((Math.log10(m.value + 1) / 3.1) * maxBlocks)));
    for (let b = 0; b < blocks; b++) {
      const y = baseY - (b + 1) * (bh + bgap);
      const shadeIdx = Math.min(4, Math.max(1, Math.ceil(((b + 1) / blocks) * 4)));
      const delay = (idx * 0.14 + b * 0.06).toFixed(2);
      towers.push(
        `<rect class="blk sq" x="${bx}" y="${y}" width="${bw}" height="${bh}" rx="3" fill="${theme.squares[shadeIdx]}" style="animation-delay:${delay}s"/>`
      );
    }
    const topY = baseY - blocks * (bh + bgap) - 10;
    towers.push(
      `<text class="num mono" x="${cx}" y="${topY}" text-anchor="middle" font-size="15" fill="${theme.fg}" style="animation-delay:${(idx * 0.14 + blocks * 0.06 + 0.1).toFixed(2)}s">${m.value}</text>`
    );
    towers.push(
      `<text x="${cx}" y="262" text-anchor="middle" class="mono" font-size="11" letter-spacing="1.2" fill="${theme.muted}">${m.label}</text>`
    );
  });

  const fontCss = await getSubsetFontCss(textPool);
  const extraCss = `
    .blk { animation: dropIn 12s cubic-bezier(0.23,1,0.32,1) infinite; }
    .num { font-family: 'JBMono', monospace; animation: numFade 12s cubic-bezier(0.23,1,0.32,1) infinite; }
    @keyframes dropIn {
      0%, 4% { opacity: 0; transform: translateY(-16px); }
      12%, 84% { opacity: 1; transform: translateY(0); }
      93%, 100% { opacity: 0; transform: translateY(6px); }
    }
    @keyframes numFade {
      0%, 8% { opacity: 0; }
      16%, 84% { opacity: 1; }
      93%, 100% { opacity: 0; }
    }
  `;

  const sampleTag = data.isSample
    ? `<text x="${W - 30}" y="38" text-anchor="end" class="mono" font-size="10.5" letter-spacing="1.2" fill="${theme.muted}">SAMPLE DATA</text>`
    : `<text x="${W - 30}" y="38" text-anchor="end" class="mono" font-size="10.5" letter-spacing="1.2" fill="${theme.accent}">LIVE GRAPHQL</text>`;

  const body = `
    <text x="30" y="38" class="mono" font-size="12" letter-spacing="1.8" fill="${theme.muted}">FIG. 04 / GITHUB STATS</text>
    ${sampleTag}
    <line x1="30" y1="54" x2="${W - 30}" y2="54" stroke="${theme.gridLine}" stroke-width="1"/>
    ${towers.join('\n    ')}
  `;

  return wrapSvg(W, H, theme, fontCss, extraCss, body);
}

// ==========================================
// CARD 5: LANGUAGES - 10x10 Grid (630 x 290)
// ==========================================
async function renderLanguages(data, theme) {
  const W = 630;
  const H = 290;
  const langs = data.languages.slice(0, 5);

  const cellColors = [];
  langs.forEach((l, idx) => {
    for (let k = 0; k < l.pct; k++) cellColors.push(theme.langShades[idx % theme.langShades.length]);
  });
  while (cellColors.length < 100) cellColors.push(theme.squares[0]);

  const sq = 15;
  const gap = 4;
  const step = sq + gap;
  const gx = 36;
  const gy = 76;

  const cells = [];
  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const x = gx + c * step;
    const y = gy + r * step;
    const delay = (i * 0.018).toFixed(2);
    cells.push(`<rect x="${x}" y="${y}" width="${sq}" height="${sq}" rx="3" fill="${theme.squares[0]}"/>`);
    cells.push(
      `<rect class="lcell sq" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="3" fill="${cellColors[i]}" style="animation-delay:${delay}s"/>`
    );
  }

  let textPool = 'FIG. 05 / LANGUAGES100% GRID%';
  const legend = langs.map((l, idx) => {
    textPool += l.name + String(l.pct);
    const ly = 96 + idx * 36;
    const col = theme.langShades[idx % theme.langShades.length];
    return `
      <rect x="268" y="${ly - 12}" width="14" height="14" rx="3" fill="${col}"/>
      <text x="294" y="${ly}" class="mono" font-size="14" fill="${theme.fg}">${esc(l.name)}</text>
      <text x="${W - 36}" y="${ly}" text-anchor="end" class="mono" font-size="14" fill="${theme.muted}">${l.pct}%</text>
    `;
  });

  const fontCss = await getSubsetFontCss(textPool);
  const extraCss = `
    .lcell { animation: cellPop 12s cubic-bezier(0.23,1,0.32,1) infinite; }
    @keyframes cellPop {
      0%, 3% { opacity: 0; transform: scale(0.4); }
      10%, 84% { opacity: 1; transform: scale(1); }
      93%, 100% { opacity: 0; transform: scale(0.5); }
    }
  `;

  const body = `
    <text x="30" y="38" class="mono" font-size="12" letter-spacing="1.8" fill="${theme.muted}">FIG. 05 / LANGUAGES</text>
    <text x="${W - 30}" y="38" text-anchor="end" class="mono" font-size="10.5" letter-spacing="1.2" fill="${theme.muted}">1 SQ = 1%</text>
    <line x1="30" y1="54" x2="${W - 30}" y2="54" stroke="${theme.gridLine}" stroke-width="1"/>
    ${cells.join('\n    ')}
    ${legend.join('\n')}
  `;

  return wrapSvg(W, H, theme, fontCss, extraCss, body);
}

// ==========================================
// CARD 6: DAILY STREAK & BLUE HEATMAP (1280 x 320)
// ==========================================
async function renderStreak(data, theme) {
  const W = 1280;
  const H = 320;
  const cal = data.calendar;
  const days = cal.days.slice(-364); // 52 weeks x 7 days
  const sq = 18;
  const gap = 5;
  const step = sq + gap;
  const weeks = 52;
  const gridW = weeks * step - gap;
  const gx = Math.round((W - gridW) / 2);
  const gy = 74;

  const lsStart = cal.longestStreak.start;
  const lsEnd = cal.longestStreak.end;

  const rects = [];
  let streakStep = 0;
  for (let i = 0; i < days.length; i++) {
    const w = Math.floor(i / 7);
    const d = i % 7;
    const x = gx + w * step;
    const y = gy + d * step;
    const day = days[i];
    const inStreak = lsStart && lsEnd && day.date >= lsStart && day.date <= lsEnd;
    const fill = theme.squares[day.level] || theme.squares[0];
    const baseDelay = (w * 0.025 + d * 0.015).toFixed(2);
    rects.push(
      `<rect class="hsq sq" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="4" fill="${fill}" style="animation-delay:${baseDelay}s"/>`
    );
    if (inStreak) {
      const sDelay = (1.6 + streakStep * 0.09).toFixed(2);
      streakStep++;
      rects.push(
        `<rect class="ssq sq" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="4" fill="${theme.squares[4]}" stroke="${theme.fg}" stroke-width="1.2" style="animation-delay:${sDelay}s"/>`
      );
    }
  }

  const statItems = [
    {
      label: 'TOTAL CONTRIBUTIONS',
      val: String(cal.totalContributions),
      sub: 'LAST 12 MONTHS'
    },
    {
      label: 'CURRENT STREAK',
      val: `${cal.currentStreak.days} DAYS`,
      sub: cal.currentStreak.start ? `${cal.currentStreak.start} -> ${cal.currentStreak.end}` : 'ACTIVE'
    },
    {
      label: 'LONGEST STREAK',
      val: `${cal.longestStreak.days} DAYS`,
      sub: cal.longestStreak.start ? `${cal.longestStreak.start} -> ${cal.longestStreak.end}` : 'RECORD'
    }
  ];

  let textPool = 'FIG. 06 / DAILY CONTRIBUTION HEATMAP & STREAKSAMPLE DATALIVE';
  statItems.forEach((s) => (textPool += s.label + s.val + s.sub));

  const colW = (W - 72) / 3;
  const statsSvg = statItems
    .map((s, idx) => {
      const cx = 36 + idx * colW + colW / 2;
      return `
      <text x="${cx}" y="264" text-anchor="middle" class="mono" font-size="11" letter-spacing="1.6" fill="${theme.muted}">${s.label}</text>
      <text x="${cx}" y="289" text-anchor="middle" class="mono" font-size="20" fill="${idx === 2 ? theme.accent : theme.fg}">${esc(s.val)}</text>
      <text x="${cx}" y="306" text-anchor="middle" class="mono" font-size="10.5" fill="${theme.muted}">${esc(s.sub)}</text>
    `;
    })
    .join('\n');

  const fontCss = await getSubsetFontCss(textPool);
  const extraCss = `
    .hsq { animation: heatIn 13s cubic-bezier(0.23,1,0.32,1) infinite; }
    .ssq { animation: streakGlow 13s cubic-bezier(0.23,1,0.32,1) infinite; }
    @keyframes heatIn {
      0%, 2% { opacity: 0; transform: scale(0.5); }
      10%, 86% { opacity: 1; transform: scale(1); }
      94%, 100% { opacity: 0; transform: scale(0.5); }
    }
    @keyframes streakGlow {
      0%, 14% { opacity: 0; transform: scale(0.6); }
      22%, 82% { opacity: 1; transform: scale(1.06); }
      92%, 100% { opacity: 0; transform: scale(0.6); }
    }
  `;

  const body = `
    <text x="36" y="38" class="mono" font-size="12" letter-spacing="1.8" fill="${theme.muted}">FIG. 06 / DAILY CONTRIBUTION HEATMAP &amp; STREAK</text>
    <text x="${W - 36}" y="38" text-anchor="end" class="mono" font-size="11" letter-spacing="1.4" fill="${theme.accent}">${data.isSample ? 'SAMPLE DATA' : '52-WEEK LIVE'}</text>
    <line x1="36" y1="54" x2="${W - 36}" y2="54" stroke="${theme.gridLine}" stroke-width="1"/>

    ${rects.join('\n    ')}

    <line x1="36" y1="244" x2="${W - 36}" y2="244" stroke="${theme.gridLine}" stroke-width="1"/>
    ${statsSvg}
  `;

  return wrapSvg(W, H, theme, fontCss, extraCss, body);
}

// ==========================================
// CARD 7: FEATURED PROJECTS (Heading 1280x64 + 8x 305x144 Icon Tiles)
// ==========================================
async function renderProjectsHeading(theme) {
  const W = 1280;
  const H = 64;
  const text = 'FIG. 07 / FEATURED PROJECTS & PLATFORMS8 SHIPPED SYSTEMS';
  const fontCss = await getSubsetFontCss(text);
  const body = `
    <rect x="36" y="25" width="12" height="12" rx="3" fill="${theme.accentSoft}"/>
    <text x="60" y="36" class="mono" font-size="13" letter-spacing="1.8" fill="${theme.fg}">FIG. 07 / FEATURED PROJECTS &amp; PLATFORMS</text>
    <text x="${W - 36}" y="36" text-anchor="end" class="mono" font-size="12" letter-spacing="1.6" fill="${theme.muted}">8 SHIPPED SYSTEMS</text>
  `;
  return wrapSvg(W, H, theme, fontCss, '', body);
}

async function renderProjectCard(proj, idx, theme) {
  const W = 305;
  const H = 148;
  const iconBuf = await fs.readFile(path.join(ROOT, proj.icon));
  const iconB64 = iconBuf.toString('base64');

  const textPool = `0${idx + 1}${proj.name}${proj.subtitle}`;
  const fontCss = await getSubsetFontCss(textPool);

  const clipId = `pclip-${idx}`;
  const delay = (idx * 0.14).toFixed(2);
  const extraCss = `
    .ptile { animation: ptPop 12s cubic-bezier(0.23,1,0.32,1) infinite; animation-delay: ${delay}s; }
    @keyframes ptPop {
      0%, 4% { opacity: 0; transform: scale(0.92); }
      12%, 85% { opacity: 1; transform: scale(1); }
      94%, 100% { opacity: 0; transform: scale(0.94); }
    }
  `;

  const body = `
    <defs>
      <clipPath id="${clipId}">
        <rect x="${W / 2 - 28}" y="22" width="56" height="56" rx="14"/>
      </clipPath>
    </defs>
    <g class="ptile sq">
      <rect x="${W / 2 - 30}" y="20" width="60" height="60" rx="15" fill="${theme.innerBg}" stroke="${theme.border}" stroke-width="1"/>
      <image href="data:image/png;base64,${iconB64}" x="${W / 2 - 28}" y="22" width="56" height="56" clip-path="url(#${clipId})" preserveAspectRatio="xMidYMid slice"/>
      <rect x="${W - 26}" y="18" width="9" height="9" rx="2.5" fill="${theme.squares[3]}"/>
      <text x="${W / 2}" y="106" text-anchor="middle" class="mono" font-size="14.5" fill="${theme.fg}">${esc(proj.name)}</text>
      <text x="${W / 2}" y="127" text-anchor="middle" class="mono" font-size="11" fill="${theme.muted}">${esc(proj.subtitle)}</text>
    </g>
  `;

  return wrapSvg(W, H, theme, fontCss, extraCss, body);
}

// ==========================================
// CARD 8: LINKS (4x 305 x 78)
// ==========================================
async function renderLinkCard(link, idx, theme) {
  const W = 305;
  const H = 78;
  const fontCss = await getSubsetFontCss(link.label + link.sub + '->');
  const d = getIconPath(link.slug);
  const body = `
    <rect x="20" y="19" width="40" height="40" rx="10" fill="${theme.innerBg}" stroke="${theme.border}" stroke-width="1"/>
    <g transform="translate(30, 29) scale(0.84)">
      <path d="${d}" fill="${theme.accent}"/>
    </g>
    <text x="74" y="36" class="mono" font-size="14" fill="${theme.fg}">${esc(link.label)}</text>
    <text x="74" y="55" class="mono" font-size="11.5" fill="${theme.muted}">${esc(link.sub)}</text>
    <rect x="${W - 30}" y="33" width="10" height="10" rx="2.5" fill="${theme.squares[3]}"/>
  `;
  return wrapSvg(W, H, theme, fontCss, '', body);
}

// ==========================================
// CARD 9: FOOTER - git push origin main (1280 x 102)
// ==========================================
async function renderFooter(theme) {
  const W = 1280;
  const H = 102;
  const barCount = 26;
  const sq = 14;
  const gap = 5;
  const startX = 320;
  const barY = 44;

  const squares = [];
  for (let i = 0; i < barCount; i++) {
    const x = startX + i * (sq + gap);
    const delay = (0.4 + i * 0.08).toFixed(2);
    const fill = i > 18 ? theme.squares[4] : i > 8 ? theme.squares[3] : theme.squares[2];
    squares.push(`<rect x="${x}" y="${barY}" width="${sq}" height="${sq}" rx="3" fill="${theme.squares[0]}"/>`);
    squares.push(
      `<rect class="fsq sq" x="${x}" y="${barY}" width="${sq}" height="${sq}" rx="3" fill="${fill}" style="animation-delay:${delay}s"/>`
    );
  }

  const fontCss = await getSubsetFontCss('$ git push origin mainEverything up-to-date');
  const extraCss = `
    .fsq { animation: fillBar 11s cubic-bezier(0.23,1,0.32,1) infinite; }
    .done { animation: doneFade 11s cubic-bezier(0.23,1,0.32,1) infinite; }
    @keyframes fillBar {
      0%, 5% { opacity: 0; transform: scale(0.4); }
      14%, 82% { opacity: 1; transform: scale(1); }
      92%, 100% { opacity: 0; transform: scale(0.5); }
    }
    @keyframes doneFade {
      0%, 26% { opacity: 0; }
      34%, 84% { opacity: 1; }
      92%, 100% { opacity: 0; }
    }
  `;

  const body = `
    <text x="36" y="56" class="mono" font-size="14" fill="${theme.fg}">$ git push origin main</text>
    ${squares.join('\n    ')}
    <text class="done mono" x="${W - 36}" y="56" text-anchor="end" font-size="13.5" fill="${theme.accent}">Everything up-to-date</text>
  `;

  return wrapSvg(W, H, theme, fontCss, extraCss, body);
}

function pictureTag(name, alt, width = '100%') {
  return `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="profile/cards/${name}-light.svg" />
  <img alt="${esc(alt)}" src="profile/cards/${name}-dark.svg" width="${width}" />
</picture>`;
}

async function main() {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  let data;
  try {
    data = JSON.parse(await fs.readFile(DATA_PATH, 'utf8'));
  } catch {
    data = makeSampleData();
  }

  await fs.mkdir(CARDS_DIR, { recursive: true });

  for (const mode of ['light', 'dark']) {
    const theme = THEMES[mode];
    const files = {
      [`header-${mode}.svg`]: await renderHeader(config, theme),
      [`about-${mode}.svg`]: await renderAbout(config, theme),
      [`stack-${mode}.svg`]: await renderStack(config, theme),
      [`stats-${mode}.svg`]: await renderStats(data, theme),
      [`languages-${mode}.svg`]: await renderLanguages(data, theme),
      [`streak-${mode}.svg`]: await renderStreak(data, theme),
      [`projects-heading-${mode}.svg`]: await renderProjectsHeading(theme),
      [`footer-${mode}.svg`]: await renderFooter(theme)
    };

    for (let i = 0; i < config.projects.length; i++) {
      files[`project-${i}-${mode}.svg`] = await renderProjectCard(config.projects[i], i, theme);
    }
    for (let i = 0; i < config.links.length; i++) {
      files[`link-${i}-${mode}.svg`] = await renderLinkCard(config.links[i], i, theme);
    }

    for (const [fname, svg] of Object.entries(files)) {
      await fs.writeFile(path.join(CARDS_DIR, fname), svg, 'utf8');
    }
  }

  // Generate centralized GitHub README.md
  const readme = `<div align="center">

${pictureTag('header', `${config.fullName} - ${config.role}`, '100%')}

${pictureTag('about', 'About - git log timeline', '100%')}

${pictureTag('stack', 'Core Technology Stack', '100%')}

<p align="center">
  ${pictureTag('stats', 'GitHub Stats', '49%')}
  &nbsp;
  ${pictureTag('languages', 'Top Languages', '49%')}
</p>

${pictureTag('streak', 'Daily Contribution Heatmap and Streak', '100%')}

${pictureTag('projects-heading', 'Featured Projects and Platforms', '100%')}

<p align="center">
  ${config.projects
    .slice(0, 4)
    .map((p, i) => `<a href="${p.url}" title="${esc(p.tooltip)}">${pictureTag(`project-${i}`, p.name, '23.5%')}</a>`)
    .join('\n  &nbsp;\n  ')}
</p>
<p align="center">
  ${config.projects
    .slice(4, 8)
    .map((p, i) => `<a href="${p.url}" title="${esc(p.tooltip)}">${pictureTag(`project-${i + 4}`, p.name, '23.5%')}</a>`)
    .join('\n  &nbsp;\n  ')}
</p>

<p align="center">
  <a href="${config.links[0].url}">${pictureTag('link-0', config.links[0].label, '23.5%')}</a>
  &nbsp;
  <a href="${config.links[1].url}">${pictureTag('link-1', config.links[1].label, '23.5%')}</a>
  &nbsp;
  <a href="${config.links[2].url}">${pictureTag('link-2', config.links[2].label, '23.5%')}</a>
  &nbsp;
  <a href="${config.links[3].url}">${pictureTag('link-3', config.links[3].label, '23.5%')}</a>
</p>

${pictureTag('footer', 'git push origin main - Everything up-to-date', '100%')}

</div>
`;

  await fs.writeFile(path.join(ROOT, 'README.md'), readme, 'utf8');

  // Generate local preview.html showing Dark & Light side by side at GitHub's README width
  const renderStackHtml = (mode) => `
    <div class="gh-frame ${mode}">
      <div class="label">${mode.toUpperCase()} MODE (GitHub 896px)</div>
      <img src="profile/cards/header-${mode}.svg" class="full"/>
      <img src="profile/cards/about-${mode}.svg" class="full"/>
      <img src="profile/cards/stack-${mode}.svg" class="full"/>
      <div class="row2">
        <img src="profile/cards/stats-${mode}.svg"/>
        <img src="profile/cards/languages-${mode}.svg"/>
      </div>
      <img src="profile/cards/streak-${mode}.svg" class="full"/>
      <img src="profile/cards/projects-heading-${mode}.svg" class="full"/>
      <div class="row4">
        <img src="profile/cards/project-0-${mode}.svg"/>
        <img src="profile/cards/project-1-${mode}.svg"/>
        <img src="profile/cards/project-2-${mode}.svg"/>
        <img src="profile/cards/project-3-${mode}.svg"/>
      </div>
      <div class="row4">
        <img src="profile/cards/project-4-${mode}.svg"/>
        <img src="profile/cards/project-5-${mode}.svg"/>
        <img src="profile/cards/project-6-${mode}.svg"/>
        <img src="profile/cards/project-7-${mode}.svg"/>
      </div>
      <div class="row4">
        <img src="profile/cards/link-0-${mode}.svg"/>
        <img src="profile/cards/link-1-${mode}.svg"/>
        <img src="profile/cards/link-2-${mode}.svg"/>
        <img src="profile/cards/link-3-${mode}.svg"/>
      </div>
      <img src="profile/cards/footer-${mode}.svg" class="full"/>
    </div>
  `;

  const previewHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>GitHub README Preview - @${config.username}</title>
  <style>
    body { margin: 0; padding: 32px; background: #0d1117; font-family: ui-monospace, monospace; display: flex; flex-direction: column; align-items: center; gap: 48px; }
    .gh-frame { width: 896px; max-width: 96vw; padding: 28px; border-radius: 14px; display: flex; flex-direction: column; gap: 12px; }
    .gh-frame.dark { background: #0d1117; border: 1px solid #30363d; color: #c9d1d9; }
    .gh-frame.light { background: #ffffff; border: 1px solid #d0d7de; color: #24292f; }
    .label { font-size: 12px; letter-spacing: 0.14em; opacity: 0.7; margin-bottom: 4px; }
    img.full { width: 100%; display: block; }
    .row2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .row2 img { width: 100%; display: block; }
    .row4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
    .row4 img { width: 100%; display: block; }
  </style>
</head>
<body>
  ${renderStackHtml('dark')}
  ${renderStackHtml('light')}
</body>
</html>
`;
  await fs.writeFile(path.join(ROOT, 'preview.html'), previewHtml, 'utf8');
  console.log(`Rendered ${Object.keys(THEMES).length * 16} SVG cards, README.md, and preview.html (${data.isSample ? 'sample data' : 'live data'}).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
