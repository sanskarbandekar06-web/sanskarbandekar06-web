import { createHash } from "node:crypto";
import { wrapCardSvg, renderSampleBadge } from "./svg-shell.mjs";
import { escapeXml, wrapText } from "./theme.mjs";
import { renderIconSvg } from "./icons.mjs";
import { textToPixelMask } from "./pixel-font.mjs";

export async function renderHeaderCard(config, avatarGrid, theme) {
  const width = 1280;
  const height = 420;
  const cell = 8;
  const gap = 1;
  const gridPx = 40 * (cell + gap) - gap; // 359
  const avX = 36;
  const avY = Math.round((height - gridPx) / 2);

  const isBoundary = (x, y) => {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || nx >= 40 || ny < 0 || ny >= 40 || avatarGrid[ny][nx] < 0) {
          return true;
        }
      }
    }
    return false;
  };

  const avatarSquares = [];
  for (let y = 0; y < 40; y++) {
    for (let x = 0; x < 40; x++) {
      let val = avatarGrid[y][x];
      if (val >= 0 && theme.mode === "dark" && isBoundary(x, y) && val < 5) {
        // Camouflage white-background anti-aliased fringe on dark cards
        val = 5;
      }
      const fill = val < 0 ? theme.levels[0] : theme.avatarShades[val];
      const delay = (((x + y) / 78) * 1.4).toFixed(2);
      const sx = avX + x * (cell + gap);
      const sy = avY + y * (cell + gap);
      avatarSquares.push(
        `<rect x="${sx}" y="${sy}" width="${cell}" height="${cell}" rx="2" fill="${fill}" class="pop" style="animation-delay:${delay}s"/>`
      );
    }
  }

  // Right side: 5x7 pixel font on a contribution-style grid
  const mask = textToPixelMask(config.name);
  const maskCols = mask[0].length;
  const padCols = 3;
  const totalCols = maskCols + padCols * 2;
  const totalRows = 9; // 1 row padding top & bottom
  const nCell = 12;
  const nGap = 3;
  const rightX = 436;
  const nameGridY = 66;

  const nameSquares = [];
  for (let r = 0; r < totalRows; r++) {
    for (let c = 0; c < totalCols; c++) {
      const mr = r - 1;
      const mc = c - padCols;
      const isName = mr >= 0 && mr < 7 && mc >= 0 && mc < maskCols && mask[mr][mc];
      const sx = rightX + c * (nCell + nGap);
      const sy = nameGridY + r * (nCell + nGap);
      const seed = (r * 31 + c * 17 + 7) % 10;
      const bgColor = seed < 7 ? theme.levels[0] : theme.levels[1];
      const bgOpacity = seed < 7 ? "0.7" : "0.45";
      const delay = ((c / totalCols) * 1.5).toFixed(2);

      if (isName) {
        nameSquares.push(
          `<rect x="${sx}" y="${sy}" width="${nCell}" height="${nCell}" rx="2.5" fill="${bgColor}" opacity="${bgOpacity}"/>` +
          `<rect x="${sx}" y="${sy}" width="${nCell}" height="${nCell}" rx="2.5" fill="${theme.accentBright}" class="name-lit" style="animation-delay:${delay}s"/>`
        );
      } else {
        const bgDelay = (((c + r) / (totalCols + totalRows)) * 0.9).toFixed(2);
        nameSquares.push(
          `<rect x="${sx}" y="${sy}" width="${nCell}" height="${nCell}" rx="2.5" fill="${bgColor}" opacity="${bgOpacity}" class="pop" style="animation-delay:${bgDelay}s"/>`
        );
      }
    }
  }

  const gridWidth = totalCols * (nCell + nGap) - nGap;
  const gridHeight = totalRows * (nCell + nGap) - nGap;

  const extraCss = `
.name-lit {
  opacity: 1;
  transform-box: fill-box;
  transform-origin: center;
  animation: nameLit 12s cubic-bezier(0.22, 1, 0.36, 1) infinite backwards;
}
.sweep {
  opacity: 0;
  animation: sweepMove 12s ease-in-out infinite;
}
@keyframes nameLit {
  0%, 8% { opacity: 0; transform: scale(0.4); }
  14%, 78% { opacity: 1; transform: scale(1); }
  85%, 100% { opacity: 0; transform: scale(0.4); }
}
@keyframes sweepMove {
  0%, 16% { transform: translateX(-220px); opacity: 0; }
  22% { opacity: 0.55; }
  36% { transform: translateX(${gridWidth + 120}px); opacity: 0.55; }
  40%, 100% { transform: translateX(${gridWidth + 120}px); opacity: 0; }
}
`;

  const roleY = nameGridY + gridHeight + 56;
  const locY = roleY + 34;
  const focusY = locY + 34;

  const body = `
  <defs>
    <linearGradient id="sweepGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${theme.bg}" stop-opacity="0"/>
      <stop offset="50%" stop-color="#FFFFFF" stop-opacity="0.65"/>
      <stop offset="100%" stop-color="${theme.bg}" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="nameClip">
      <rect x="${rightX}" y="${nameGridY}" width="${gridWidth}" height="${gridHeight}" rx="6"/>
    </clipPath>
  </defs>

  <g>${avatarSquares.join("")}</g>
  <g>${nameSquares.join("")}</g>
  <g clip-path="url(#nameClip)">
    <rect x="${rightX}" y="${nameGridY}" width="180" height="${gridHeight}" fill="url(#sweepGrad)" class="sweep"/>
  </g>

  <text x="${rightX}" y="${roleY}" font-size="24" font-weight="700" class="t">${escapeXml(config.role)}</text>
  <g transform="translate(${rightX}, ${locY - 14})">
    <rect x="0" y="2" width="12" height="12" rx="2.5" fill="${theme.accent}"/>
    <text x="20" y="13" font-size="16" font-weight="400" class="m">${escapeXml(config.location)} · @${escapeXml(config.username)}</text>
  </g>
  <text x="${rightX}" y="${focusY}" font-size="13.5" font-weight="400" class="m">${escapeXml(config.currentFocus)}</text>
`;

  return wrapCardSvg({
    width,
    height,
    title: `${config.name} — ${config.role}`,
    theme,
    textSamples: [config.role, config.location, config.username, config.currentFocus, "·@"],
    extraCss,
    body,
  });
}

export async function renderAboutCard(config, theme) {
  const width = 1280;
  const rowGap = 54;
  const startY = 82;
  const height = startY + config.about.length * rowGap + 24;

  const lineTop = startY + 6;
  const lineBottom = startY + (config.about.length - 1) * rowGap + 6;
  const lineLen = Math.max(1, lineBottom - lineTop);

  const extraCss = `
.line-draw {
  stroke-dasharray: ${lineLen};
  stroke-dashoffset: 0;
  animation: drawLine 12s ease-out infinite;
}
@keyframes drawLine {
  0% { stroke-dashoffset: ${lineLen}; opacity: 0.2; }
  18%, 78% { stroke-dashoffset: 0; opacity: 1; }
  85%, 100% { stroke-dashoffset: ${lineLen}; opacity: 0.2; }
}
`;

  const textSamples = ["git log --graph --oneline", "(HEAD -> main)"];
  const rows = config.about.map((item, idx) => {
    const hash = createHash("sha256").update(item.message).digest("hex").slice(0, 7);
    const y = startY + idx * rowGap;
    const delay = (0.15 + idx * 0.28).toFixed(2);
    const isHead = idx === 0;
    const dateLabel = item.date ? `[${item.date}]` : "";
    const wrapped = wrapText(item.message, 84);
    textSamples.push(hash, item.message, dateLabel);

    const msgLines = wrapped
      .map(
        (line, li) =>
          `<text x="${isHead ? 302 : 168}" y="${y + 11 + li * 18}" font-size="14" font-weight="400" class="t">${escapeXml(line)}</text>`
      )
      .join("");

    return `
  <g class="pop" style="animation-delay:${delay}s">
    <rect x="44" y="${y}" width="12" height="12" rx="2.5" fill="${isHead ? theme.accent : theme.levels[3]}" stroke="${theme.bg}" stroke-width="2"/>
    <text x="74" y="${y + 11}" font-size="14" font-weight="700" class="a">${hash}</text>
    ${isHead ? `<text x="148" y="${y + 11}" font-size="13.5" font-weight="700" class="a">(HEAD -&gt; main)</text>` : ""}
    ${msgLines}
    ${dateLabel ? `<text x="1244" y="${y + 11}" text-anchor="end" font-size="12.5" font-weight="400" class="m">${escapeXml(dateLabel)}</text>` : ""}
  </g>`;
  });

  const body = `
  <g transform="translate(36, 28)">
    <rect x="0" y="2" width="12" height="12" rx="2.5" fill="${theme.accent}"/>
    <text x="20" y="13" font-size="13" font-weight="700" class="m">git log --graph --oneline</text>
  </g>
  <line x1="50" y1="${lineTop}" x2="50" y2="${lineBottom}" stroke="${theme.levels[2]}" stroke-width="2.5" class="line-draw"/>
  ${rows.join("")}
`;

  return wrapCardSvg({
    width,
    height,
    title: "About — git log",
    theme,
    textSamples,
    extraCss,
    body,
  });
}

export async function renderStackCard(config, theme) {
  const width = 1280;
  const cols = 8;
  const tileSize = 138;
  const gap = 16;
  const startX = 36;
  const startY = 68;
  const rowsCount = Math.ceil(config.stack.length / cols);
  const height = startY + rowsCount * (tileSize + gap) - gap + 30;

  const textSamples = ["TECH STACK", `${config.stack.length} tools`];
  const tiles = config.stack.map((item, idx) => {
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    const x = startX + c * (tileSize + gap);
    const y = startY + r * (tileSize + gap);
    const delay = (idx * 0.08).toFixed(2);
    textSamples.push(item.name);

    return `
  <g class="flip" style="animation-delay:${delay}s">
    <rect x="${x}" y="${y}" width="${tileSize}" height="${tileSize}" rx="10" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
    <rect x="${x + 10}" y="${y + 10}" width="8" height="8" rx="1.5" fill="${theme.levels[(idx % 4) + 1]}"/>
    ${renderIconSvg(item.icon, x + (tileSize - 42) / 2, y + 32, 42, theme.text)}
    <text x="${x + tileSize / 2}" y="${y + 108}" text-anchor="middle" font-size="13" font-weight="700" class="t">${escapeXml(item.name)}</text>
  </g>`;
  });

  const body = `
  <g transform="translate(36, 28)">
    <rect x="0" y="2" width="12" height="12" rx="2.5" fill="${theme.accent}"/>
    <text x="20" y="13" font-size="13" font-weight="700" class="m">TECH STACK</text>
    <text x="1208" y="13" text-anchor="end" font-size="12" font-weight="400" class="m">${config.stack.length} tools</text>
  </g>
  ${tiles.join("")}
`;

  return wrapCardSvg({
    width,
    height,
    title: "Tech Stack",
    theme,
    textSamples,
    body,
  });
}

export async function renderStatsCard(data, theme) {
  const width = 630;
  const height = 360;
  const maxBlocks = 10;
  const blockSize = 18;
  const blockGap = 4;
  const items = [
    { label: "Commits", value: data.stats.commits },
    { label: "PRs", value: data.stats.prs },
    { label: "Issues", value: data.stats.issues },
    { label: "Stars", value: data.stats.stars },
    { label: "Repos", value: data.stats.repos },
  ];

  const colWidth = 106;
  const startX = 50;
  const baseBottomY = 304;
  const textSamples = ["GITHUB STATS", "Sample data", "log scale"];

  const towers = items.map((item, idx) => {
    const cx = startX + idx * colWidth + colWidth / 2;
    const bx = cx - blockSize / 2;
    const blocks =
      item.value <= 0 ? 0 : Math.min(maxBlocks, Math.max(1, Math.round(Math.log10(item.value + 1) * 3.4)));
    textSamples.push(item.label, String(item.value));

    const slots = [];
    for (let b = 0; b < maxBlocks; b++) {
      const by = baseBottomY - (b + 1) * (blockSize + blockGap);
      if (b < blocks) {
        const levelIdx = Math.min(4, Math.max(1, Math.ceil(((b + 1) / maxBlocks) * 4)));
        const delay = (idx * 0.14 + b * 0.08).toFixed(2);
        slots.push(
          `<rect x="${bx}" y="${by}" width="${blockSize}" height="${blockSize}" rx="3" fill="${theme.levels[0]}"/>` +
          `<rect x="${bx}" y="${by}" width="${blockSize}" height="${blockSize}" rx="3" fill="${theme.levels[levelIdx]}" class="drop" style="animation-delay:${delay}s"/>`
        );
      } else {
        slots.push(
          `<rect x="${bx}" y="${by}" width="${blockSize}" height="${blockSize}" rx="3" fill="${theme.levels[0]}"/>`
        );
      }
    }

    const topValueY = baseBottomY - blocks * (blockSize + blockGap) - 10;
    const valueDelay = (idx * 0.14 + blocks * 0.08).toFixed(2);

    return `
  <g>
    ${slots.join("")}
    <text x="${cx}" y="${topValueY}" text-anchor="middle" font-size="14" font-weight="700" class="t pop" style="animation-delay:${valueDelay}s">${item.value}</text>
    <text x="${cx}" y="330" text-anchor="middle" font-size="12.5" font-weight="400" class="m">${escapeXml(item.label)}</text>
  </g>`;
  });

  const body = `
  <g transform="translate(28, 26)">
    <rect x="0" y="2" width="12" height="12" rx="2.5" fill="${theme.accent}"/>
    <text x="20" y="13" font-size="13" font-weight="700" class="m">GITHUB STATS</text>
    <text x="132" y="13" font-size="11" font-weight="400" class="m">log scale</text>
  </g>
  ${data.isSample ? renderSampleBadge(theme, width - 124, 22) : ""}
  ${towers.join("")}
`;

  return wrapCardSvg({
    width,
    height,
    title: "GitHub Stats",
    theme,
    textSamples,
    body,
  });
}

export async function renderLanguagesCard(data, theme) {
  const width = 630;
  const height = 360;
  const rawLangs = data.languages.length ? data.languages : [{ name: "TypeScript", size: 1 }];
  const totalSize = rawLangs.reduce((sum, l) => sum + l.size, 0) || 1;

  const top = rawLangs.slice(0, 4).map((l) => ({ ...l }));
  const restSize = rawLangs.slice(4).reduce((sum, l) => sum + l.size, 0);
  if (restSize > 0) {
    top.push({ name: "Other", size: restSize });
  }

  // Largest-remainder rounding so percentages sum to exactly 100
  const exact = top.map((l) => (l.size / totalSize) * 100);
  const floors = exact.map((v) => Math.floor(v));
  let remainder = 100 - floors.reduce((a, b) => a + b, 0);
  const order = exact
    .map((v, i) => ({ i, frac: v - floors[i] }))
    .sort((a, b) => b.frac - a.frac);
  for (let k = 0; k < remainder; k++) {
    floors[order[k % order.length].i] += 1;
  }

  const palette = [
    theme.levels[4],
    theme.levels[3],
    theme.levels[2],
    theme.levels[1],
    theme.muted,
  ];

  const entries = top.map((l, i) => ({
    name: l.name,
    pct: floors[i],
    color: palette[i % palette.length],
  }));

  const gridCells = [];
  for (const entry of entries) {
    for (let k = 0; k < entry.pct; k++) {
      gridCells.push(entry.color);
    }
  }

  const cell = 21;
  const gap = 3;
  const gx = 34;
  const gy = 84;
  const squares = [];
  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const x = gx + c * (cell + gap);
    const y = gy + r * (cell + gap);
    const delay = (i * 0.022).toFixed(2);
    squares.push(
      `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="3.5" fill="${theme.levels[0]}"/>` +
      `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="3.5" fill="${gridCells[i] ?? theme.levels[0]}" class="pop" style="animation-delay:${delay}s"/>`
    );
  }

  const textSamples = ["LANGUAGES", "10x10 · 1% per square", "Sample data"];
  const legendX = 316;
  const legendY = 98;
  const legendItems = entries.map((entry, idx) => {
    const ly = legendY + idx * 42;
    const delay = (0.3 + idx * 0.16).toFixed(2);
    textSamples.push(entry.name, `${entry.pct}%`);
    return `
  <g class="pop" style="animation-delay:${delay}s">
    <rect x="${legendX}" y="${ly}" width="16" height="16" rx="3" fill="${entry.color}"/>
    <text x="${legendX + 26}" y="${ly + 13}" font-size="14" font-weight="700" class="t">${escapeXml(entry.name)}</text>
    <text x="${width - 34}" y="${ly + 13}" text-anchor="end" font-size="14" font-weight="400" class="m">${entry.pct}%</text>
  </g>`;
  });

  const body = `
  <g transform="translate(28, 26)">
    <rect x="0" y="2" width="12" height="12" rx="2.5" fill="${theme.accent}"/>
    <text x="20" y="13" font-size="13" font-weight="700" class="m">LANGUAGES</text>
    <text x="114" y="13" font-size="11" font-weight="400" class="m">10x10 · 1% per square</text>
  </g>
  ${data.isSample ? renderSampleBadge(theme, width - 124, 22) : ""}
  <g>${squares.join("")}</g>
  <g>${legendItems.join("")}</g>
`;

  return wrapCardSvg({
    width,
    height,
    title: "Top Languages",
    theme,
    textSamples,
    body,
  });
}
