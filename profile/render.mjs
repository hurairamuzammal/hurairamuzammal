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

// Transparent background theme: sits natively on GitHub's default dark (#0d1117) & light (#ffffff) canvas.
// Glacial / Celestial Blue accent palette from MA-Huraira-KB brand theme.
const THEMES = {
  light: {
    border: '#d0d7de',
    divider: '#e5e7eb',
    fg: '#1f2328',
    muted: '#656d76',
    accent: '#2B7DE9',
    accentSoft: '#7CC4FA',
    iconTint: 'rgba(43, 125, 233, 0.08)',
    iconRing: 'rgba(43, 125, 233, 0.25)',
    pillBg: 'rgba(43, 125, 233, 0.10)',
    emptySquare: '#ebedf0',
    squares: ['#ebedf0', '#CFE6FE', '#9ED0FD', '#7CC4FA', '#2B7DE9'],
    langShades: ['#2B7DE9', '#65AFFF', '#7CC4FA', '#4B9CE2', '#1E4E8C']
  },
  dark: {
    border: '#30363d',
    divider: '#21262d',
    fg: '#e6edf3',
    muted: '#8b949e',
    accent: '#7CC4FA',
    accentSoft: '#65AFFF',
    iconTint: 'rgba(124, 196, 250, 0.10)',
    iconRing: 'rgba(124, 196, 250, 0.28)',
    pillBg: 'rgba(124, 196, 250, 0.12)',
    emptySquare: '#161b22',
    squares: ['#161b22', '#1B3552', '#26548A', '#65AFFF', '#7CC4FA'],
    langShades: ['#7CC4FA', '#65AFFF', '#4B9CE2', '#2B7DE9', '#1E4E8C']
  }
};

const LINKEDIN_PATH =
  'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z';

const LINKEDIN_LOGO_DATA_URI = `data:image/svg+xml;base64,${Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#7CC4FA"><path d="${LINKEDIN_PATH}"/></svg>`
).toString('base64')}`;

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function pluralDays(n) {
  return `${n} ${n === 1 ? 'DAY' : 'DAYS'}`;
}

function getIconPath(slug) {
  if (slug.toLowerCase() === 'linkedin') return LINKEDIN_PATH;
  const key = 'si' + slug.charAt(0).toUpperCase() + slug.slice(1);
  const found =
    simpleIcons[key] ||
    Object.values(simpleIcons).find(
      (i) => i && typeof i === 'object' && i.slug && i.slug.toLowerCase() === slug.toLowerCase()
    );
  if (found && found.path) return found.path;
  return 'M12 2L2 12l10 10 10-10L12 2zm0 4.2L17.8 12 12 17.8 6.2 12 12 6.2z';
}

function makeSampleData() {
  const days = [];
  const today = new Date('2026-12-17T00:00:00Z');
  for (let i = 363; i >= 0; i--) {
    const d = new Date(today.getTime() - i * 86400000);
    const iso = d.toISOString().slice(0, 10);
    const seed = (i * 37 + 13) % 19;
    let level = 0;
    if (i >= 40 && i <= 45) level = (i % 3) + 2;
    else if (i === 0) level = 2;
    else if (seed > 15) level = 4;
    else if (seed > 11) level = 3;
    else if (seed > 7) level = 2;
    else if (seed > 4) level = 1;
    days.push({ date: iso, count: level, level });
  }
  return {
    isSample: true,
    stats: { commits: 327, prs: 14, issues: 2, stars: 17, repos: 31, followers: 8 },
    languages: [
      { name: 'Jupyter Notebook', pct: 79 },
      { name: 'Dart', pct: 11 },
      { name: 'Python', pct: 4 },
      { name: 'TypeScript', pct: 3 },
      { name: 'JavaScript', pct: 3 }
    ],
    calendar: {
      totalContributions: 358,
      days,
      longestStreak: { days: 6, start: '2026-02-11', end: '2026-02-16' },
      currentStreak: { days: 1, start: '2026-12-17', end: '2026-12-17' }
    }
  };
}

let fontBufferCache = null;
async function getSubsetFontCss(text) {
  if (!fontBufferCache) {
    fontBufferCache = await fs.readFile(FONT_PATH);
  }
  const uniqueChars = [...new Set((text + ' 0123456789.-·:/()%->').split(''))].join('');
  const subset = await subsetFont(fontBufferCache, uniqueChars, { targetFormat: 'woff2' });
  const b64 = subset.toString('base64');
  return `@font-face { font-family: 'JBMono'; src: url('data:font/woff2;base64,${b64}') format('woff2'); font-weight: 400; font-style: normal; }`;
}

// Transparent wrapper: sits directly on GitHub's native page background, with crisp blue accent hairline!
function wrapSvg(w, h, theme, fontCss, body, { bordered = true, topAccent = false } = {}) {
  const frame = bordered
    ? `<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="12" fill="none" stroke="${theme.border}" stroke-width="1"/>`
    : '';
  const accentBar = topAccent
    ? `<rect x="28" y="0" width="52" height="3" rx="1.5" fill="${theme.accentSoft}"/>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img">
  <style>
    ${fontCss}
    .mono { font-family: 'JBMono', ui-monospace, SFMono-Regular, Menlo, monospace; }
  </style>
  ${frame}
  ${accentBar}
  ${body}
</svg>
`;
}

// ==========================================
// PROJECT TILE (305 x 146) - Transparent bg, subtle blue architectural polish
// ==========================================
async function renderProjectCard(proj, idx, theme) {
  const W = 305;
  const H = 146;
  const iconBuf = await fs.readFile(path.join(ROOT, proj.icon));
  const iconB64 = iconBuf.toString('base64');

  const textPool = `${proj.name}${proj.subtitle}`;
  const fontCss = await getSubsetFontCss(textPool);
  const clipId = `pclip-${idx}`;

  const body = `
    <defs>
      <clipPath id="${clipId}">
        <rect x="${W / 2 - 28}" y="22" width="56" height="56" rx="14"/>
      </clipPath>
    </defs>
    <!-- Subtle top blue accent notch + corner indicator square -->
    <rect x="${W / 2 - 18}" y="0" width="36" height="3" rx="1.5" fill="${theme.accentSoft}"/>
    <rect x="${W - 22}" y="14" width="7" height="7" rx="2" fill="${theme.squares[3]}"/>
    <!-- Subtle tinted halo around real project icon -->
    <rect x="${W / 2 - 33}" y="17" width="66" height="66" rx="17" fill="${theme.iconTint}" stroke="${theme.iconRing}" stroke-width="1"/>
    <image href="data:image/png;base64,${iconB64}" x="${W / 2 - 28}" y="22" width="56" height="56" clip-path="url(#${clipId})" preserveAspectRatio="xMidYMid slice"/>
    <text x="${W / 2}" y="106" text-anchor="middle" class="mono" font-size="14" fill="${theme.fg}">${esc(proj.name)}</text>
    <text x="${W / 2}" y="127" text-anchor="middle" class="mono" font-size="11" fill="${theme.muted}">${esc(proj.subtitle)}</text>
  `;

  return wrapSvg(W, H, theme, fontCss, body, { bordered: true });
}

// ==========================================
// TECH STACK (1280 x 214) - 2x8 Transparent grid with subtle blue icon wells
// ==========================================
async function renderStack(config, theme) {
  const W = 1280;
  const H = 214;
  const items = config.stack.slice(0, 16);
  const cols = 8;
  const tileW = 146;
  const tileH = 86;
  const gapX = 10;
  const gapY = 12;
  const totalW = cols * tileW + (cols - 1) * gapX;
  const startX = Math.round((W - totalW) / 2);
  const startY = 16;

  let textPool = '';
  const tiles = items.map((item, i) => {
    textPool += item.name;
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = startX + col * (tileW + gapX);
    const y = startY + row * (tileH + gapY);
    const d = getIconPath(item.slug);
    return `
      <g>
        <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="10" fill="none" stroke="${theme.border}" stroke-width="1"/>
        <rect x="${x + tileW - 14}" y="${y + 8}" width="5" height="5" rx="1.5" fill="${theme.accentSoft}" opacity="0.65"/>
        <rect x="${x + tileW / 2 - 20}" y="${y + 11}" width="40" height="40" rx="10" fill="${theme.iconTint}"/>
        <g transform="translate(${x + tileW / 2 - 12}, ${y + 19})">
          <path d="${d}" fill="${theme.accent}"/>
        </g>
        <text x="${x + tileW / 2}" y="${y + 71}" text-anchor="middle" class="mono" font-size="11.5" fill="${theme.fg}">${esc(item.name)}</text>
      </g>`;
  });

  const fontCss = await getSubsetFontCss(textPool);
  return wrapSvg(W, H, theme, fontCss, tiles.join('\n'), { bordered: false });
}

// ==========================================
// STATS (630 x 276) - Transparent bg, top blue bar & LIVE pill
// ==========================================
async function renderStats(data, theme) {
  const W = 630;
  const H = 276;
  const metrics = [
    { label: 'COMMITS', value: data.stats.commits },
    { label: 'PRS', value: data.stats.prs },
    { label: 'ISSUES', value: data.stats.issues },
    { label: 'STARS', value: data.stats.stars },
    { label: 'REPOS', value: data.stats.repos }
  ];

  const maxBlocks = 9;
  const colW = 106;
  const startX = Math.round((W - metrics.length * colW) / 2);
  const baseY = 222;
  const bw = 42;
  const bh = 12;
  const bgap = 4;

  let textPool = 'GITHUB STATSSAMPLE DATALIVE';
  const towers = [];
  metrics.forEach((m, idx) => {
    textPool += m.label + String(m.value);
    const cx = startX + idx * colW + colW / 2;
    const bx = cx - bw / 2;
    const blocks = Math.max(1, Math.min(maxBlocks, Math.round((Math.log10(m.value + 1) / 3.1) * maxBlocks)));
    for (let b = 0; b < blocks; b++) {
      const y = baseY - (b + 1) * (bh + bgap);
      const shadeIdx = Math.min(4, Math.max(1, Math.ceil(((b + 1) / blocks) * 4)));
      towers.push(`<rect x="${bx}" y="${y}" width="${bw}" height="${bh}" rx="3" fill="${theme.squares[shadeIdx]}"/>`);
    }
    const topY = baseY - blocks * (bh + bgap) - 10;
    towers.push(`<text x="${cx}" y="${topY}" text-anchor="middle" class="mono" font-size="15" fill="${theme.fg}">${m.value}</text>`);
    towers.push(`<text x="${cx}" y="248" text-anchor="middle" class="mono" font-size="11" letter-spacing="1.2" fill="${theme.muted}">${m.label}</text>`);
  });

  const fontCss = await getSubsetFontCss(textPool);
  const rightTag = data.isSample ? 'SAMPLE' : 'LIVE';

  const body = `
    <rect x="28" y="25" width="8" height="8" rx="2" fill="${theme.accentSoft}"/>
    <text x="44" y="34" class="mono" font-size="12" letter-spacing="1.6" fill="${theme.muted}">GITHUB STATS</text>
    <rect x="${W - 76}" y="19" width="48" height="20" rx="10" fill="${theme.pillBg}" stroke="${theme.iconRing}" stroke-width="1"/>
    <text x="${W - 52}" y="33" text-anchor="middle" class="mono" font-size="10" letter-spacing="1.1" fill="${data.isSample ? theme.muted : theme.accent}">${rightTag}</text>
    <line x1="28" y1="50" x2="${W - 28}" y2="50" stroke="${theme.divider}" stroke-width="1"/>
    ${towers.join('\n    ')}
  `;

  return wrapSvg(W, H, theme, fontCss, body, { bordered: true, topAccent: true });
}

// ==========================================
// LANGUAGES (630 x 276) - 10x10 Blue Grid, Transparent bg & top blue bar
// ==========================================
async function renderLanguages(data, theme) {
  const W = 630;
  const H = 276;
  const langs = data.languages.slice(0, 5);

  const cellColors = [];
  langs.forEach((l, idx) => {
    for (let k = 0; k < l.pct; k++) cellColors.push(theme.langShades[idx % theme.langShades.length]);
  });
  while (cellColors.length < 100) cellColors.push(theme.emptySquare);

  const sq = 14;
  const gap = 4;
  const step = sq + gap;
  const gx = 32;
  const gy = 72;

  const cells = [];
  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const x = gx + c * step;
    const y = gy + r * step;
    cells.push(`<rect x="${x}" y="${y}" width="${sq}" height="${sq}" rx="3" fill="${cellColors[i]}"/>`);
  }

  let textPool = 'LANGUAGES1 SQ = 1%';
  const legend = langs.map((l, idx) => {
    textPool += l.name + String(l.pct);
    const ly = 90 + idx * 35;
    const col = theme.langShades[idx % theme.langShades.length];
    return `
      <rect x="256" y="${ly - 12}" width="13" height="13" rx="3" fill="${col}"/>
      <text x="280" y="${ly}" class="mono" font-size="13.5" fill="${theme.fg}">${esc(l.name)}</text>
      <text x="${W - 32}" y="${ly}" text-anchor="end" class="mono" font-size="13.5" fill="${theme.muted}">${l.pct}%</text>
    `;
  });

  const fontCss = await getSubsetFontCss(textPool);

  const body = `
    <rect x="28" y="25" width="8" height="8" rx="2" fill="${theme.accentSoft}"/>
    <text x="44" y="34" class="mono" font-size="12" letter-spacing="1.6" fill="${theme.muted}">LANGUAGES</text>
    <rect x="${W - 102}" y="19" width="74" height="20" rx="10" fill="${theme.pillBg}" stroke="${theme.iconRing}" stroke-width="1"/>
    <text x="${W - 65}" y="33" text-anchor="middle" class="mono" font-size="10" letter-spacing="0.8" fill="${theme.accent}">1 SQ = 1%</text>
    <line x1="28" y1="50" x2="${W - 28}" y2="50" stroke="${theme.divider}" stroke-width="1"/>
    ${cells.join('\n    ')}
    ${legend.join('\n')}
  `;

  return wrapSvg(W, H, theme, fontCss, body, { bordered: true, topAccent: true });
}

// ==========================================
// STREAK SUMMARY (1280 x 94) - Transparent 3-column strip directly under the Blue Snake
// ==========================================
async function renderStreakSummary(data, theme) {
  const W = 1280;
  const H = 94;
  const cal = data.calendar;
  const statItems = [
    {
      label: 'TOTAL CONTRIBUTIONS',
      val: String(cal.totalContributions),
      sub: 'LAST 12 MONTHS'
    },
    {
      label: 'CURRENT STREAK',
      val: pluralDays(cal.currentStreak.days),
      sub: cal.currentStreak.start ? `${cal.currentStreak.start} -> ${cal.currentStreak.end}` : 'ACTIVE'
    },
    {
      label: 'LONGEST STREAK',
      val: pluralDays(cal.longestStreak.days),
      sub: cal.longestStreak.start ? `${cal.longestStreak.start} -> ${cal.longestStreak.end}` : 'RECORD'
    }
  ];

  let textPool = '';
  statItems.forEach((s) => (textPool += s.label + s.val + s.sub));
  const fontCss = await getSubsetFontCss(textPool);

  const colW = (W - 72) / 3;
  const itemsSvg = statItems
    .map((s, idx) => {
      const cx = 36 + idx * colW + colW / 2;
      const divider =
        idx > 0
          ? `<line x1="${36 + idx * colW}" y1="20" x2="${36 + idx * colW}" y2="74" stroke="${theme.divider}" stroke-width="1"/>`
          : '';
      return `${divider}
      <circle cx="${cx}" cy="18" r="3" fill="${idx === 2 ? theme.accent : theme.accentSoft}" opacity="${idx === 2 ? '1' : '0.65'}"/>
      <text x="${cx}" y="36" text-anchor="middle" class="mono" font-size="11" letter-spacing="1.6" fill="${theme.muted}">${s.label}</text>
      <text x="${cx}" y="61" text-anchor="middle" class="mono" font-size="21" fill="${idx === 2 ? theme.accent : theme.fg}">${esc(s.val)}</text>
      <text x="${cx}" y="80" text-anchor="middle" class="mono" font-size="10.5" fill="${theme.muted}">${esc(s.sub)}</text>`;
    })
    .join('\n');

  const body = `
    <line x1="36" y1="6" x2="${W - 36}" y2="6" stroke="${theme.divider}" stroke-width="1"/>
    ${itemsSvg}
  `;

  return wrapSvg(W, H, theme, fontCss, body, { bordered: false });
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

  await fs.rm(CARDS_DIR, { recursive: true, force: true });
  await fs.mkdir(CARDS_DIR, { recursive: true });

  for (const mode of ['light', 'dark']) {
    const theme = THEMES[mode];
    const files = {
      [`stack-${mode}.svg`]: await renderStack(config, theme),
      [`stats-${mode}.svg`]: await renderStats(data, theme),
      [`languages-${mode}.svg`]: await renderLanguages(data, theme),
      [`streak-summary-${mode}.svg`]: await renderStreakSummary(data, theme)
    };

    for (let i = 0; i < config.projects.length; i++) {
      files[`project-${i}-${mode}.svg`] = await renderProjectCard(config.projects[i], i, theme);
    }

    for (const [fname, svg] of Object.entries(files)) {
      await fs.writeFile(path.join(CARDS_DIR, fname), svg, 'utf8');
    }
  }

  const encodedLinkedinLogo = encodeURIComponent(LINKEDIN_LOGO_DATA_URI);

  // Clean, refined, default-background GitHub README.md
  // Links row: Portfolio, LinkedIn (with real embedded icon), Email, Profile views (GitHub badge removed)
  const readme = `<div align="center">

<img src=".github/workflows/github.gif" alt="GitHub Banner" width="100%" />

<br />

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="profile/assets/logo-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="profile/assets/logo-light.svg" />
    <img src="profile/assets/logo-dark.svg" alt="MAH Logo" height="40" />
  </picture>
</p>

<h1 align="center">${config.fullName}</h1>
<p align="center"><b>AI / ML Engineer · Fine-Tuning VLMs, RAG Systems &amp; Flutter Apps</b><br /><sub>Lahore, Pakistan · BS CS, FAST NUCES (2022-2026)</sub></p>

<p align="center">
  I build end-to-end <b>AI/ML systems</b>, <b>grounded RAG pipelines</b>, and <b>cross-platform Flutter &amp; SaaS products</b>. My work spans fine-tuning <b>LocalCUA</b> (Qwen3-VL-8B with LoRA &amp; GRPO to <b>76.97% ScreenSpot</b>), delivering <b>FieldQuote</b> and <b>RaftWorks Health</b> at RaftWorks (240 QA defects &amp; RLS audits), quantizing on-device ML models to <b>22.8 KB</b> for <b>Cricket World</b>, and shipping encrypted apps like <b>Notlyfe</b>, <b>WiFi Sync</b>, and <b>Lumen</b>.
</p>

<p align="center">
  <a href="https://portfolio-m-abu-huraira.vercel.app/"><img src="https://img.shields.io/badge/Portfolio-Live-2B7DE9?style=flat-square&labelColor=555555&logo=vercel&logoColor=7CC4FA" alt="Portfolio" /></a>
  <a href="https://www.linkedin.com/in/muhammad-abu-huraira-a44a60248/"><img src="https://img.shields.io/badge/LinkedIn-Connect-2B7DE9?style=flat-square&labelColor=555555&logo=${encodedLinkedinLogo}" alt="LinkedIn" /></a>
  <a href="mailto:huraira.eqeel@gmail.com"><img src="https://img.shields.io/badge/Email-huraira.eqeel%40gmail.com-2B7DE9?style=flat-square&labelColor=555555&logo=gmail&logoColor=7CC4FA" alt="Email" /></a>
  <img src="https://komarev.com/ghpvc/?username=${config.username}&label=Profile%20views&color=2B7DE9&style=flat-square" alt="Profile Views" />
</p>

---

### Featured Projects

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

---

### Tech Stack

${pictureTag('stack', 'Core Technology Stack', '100%')}

---

### Stats &amp; Activity

<p align="center">
  ${pictureTag('stats', 'GitHub Stats', '49%')}
  &nbsp;
  ${pictureTag('languages', 'Top Languages', '49%')}
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/${config.username}/${config.username}/output/snake-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/${config.username}/${config.username}/output/snake-light.svg" />
  <img alt="Contribution Snake" src="https://raw.githubusercontent.com/${config.username}/${config.username}/output/snake-dark.svg" width="100%" />
</picture>

${pictureTag('streak-summary', 'Contribution Totals and Streaks', '100%')}

</div>
`;

  await fs.writeFile(path.join(ROOT, 'README.md'), readme, 'utf8');
  console.log(`Rendered ${Object.keys(THEMES).length * 12} polished transparent SVG cards and README.md (${data.isSample ? 'sample data' : 'live data'}).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
