import { wrapCardSvg, renderSampleBadge } from "./svg-shell.mjs";
import { escapeXml, wrapText } from "./theme.mjs";
import { renderIconSvg } from "./icons.mjs";

const LEVEL_MAP = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

function formatDateRange(start, end) {
  if (!start || !end) return "No active streak";
  return `${start} -> ${end}`;
}

export async function renderStreakCard(data, theme) {
  const width = 1280;
  const height = 280;
  const weeks = data.contributions.weeks.slice(-53);
  const cell = 13;
  const gap = 3;
  const gx = 36;
  const gy = 84;

  const longestStart = data.contributions.longestStreak?.start;
  const longestEnd = data.contributions.longestStreak?.end;

  let streakIndex = 0;
  const squares = [];
  for (let w = 0; w < weeks.length; w++) {
    const days = weeks[w].contributionDays;
    for (let d = 0; d < days.length; d++) {
      const day = days[d];
      const level = LEVEL_MAP[day.contributionLevel] ?? 0;
      const x = gx + w * (cell + gap);
      const y = gy + d * (cell + gap);
      const baseDelay = ((w / Math.max(1, weeks.length)) * 1.4).toFixed(2);
      const inLongest =
        longestStart && longestEnd && day.date >= longestStart && day.date <= longestEnd;

      squares.push(
        `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="2.5" fill="${theme.levels[level]}" class="pop" style="animation-delay:${baseDelay}s"/>`
      );

      if (inLongest) {
        const hiDelay = (1.6 + streakIndex * 0.08).toFixed(2);
        streakIndex += 1;
        squares.push(
          `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="2.5" fill="${theme.accentBright}" stroke="${theme.text}" stroke-width="1" class="streak-hi" style="animation-delay:${hiDelay}s"/>`
        );
      }
    }
  }

  const extraCss = `
.streak-hi {
  opacity: 1;
  transform-box: fill-box;
  transform-origin: center;
  animation: streakHi 12s cubic-bezier(0.22, 1, 0.36, 1) infinite backwards;
}
@keyframes streakHi {
  0%, 10% { opacity: 0; transform: scale(0.4); }
  16%, 78% { opacity: 1; transform: scale(1.06); }
  85%, 100% { opacity: 0; transform: scale(0.4); }
}
`;

  const allDays = weeks.flatMap((w) => w.contributionDays);
  const firstDate = allDays[0]?.date ?? "";
  const lastDate = allDays[allDays.length - 1]?.date ?? "";
  const totalRange = firstDate && lastDate ? `${firstDate} -> ${lastDate}` : "";

  const total = data.contributions.total;
  const cur = data.contributions.currentStreak;
  const lng = data.contributions.longestStreak;

  const panelX = 916;
  const panelW = 328;

  const statsBlocks = [
    {
      title: "Total Contributions",
      value: `${total}`,
      sub: totalRange,
      y: 74,
    },
    {
      title: "Current Streak",
      value: `${cur.count} ${cur.count === 1 ? "day" : "days"}`,
      sub: formatDateRange(cur.start, cur.end),
      y: 138,
    },
    {
      title: "Longest Streak",
      value: `${lng.count} ${lng.count === 1 ? "day" : "days"}`,
      sub: formatDateRange(lng.start, lng.end),
      y: 202,
      highlight: true,
    },
  ];

  const textSamples = ["CONTRIBUTIONS & STREAK", "Sample data", "Less", "More"];
  const rightPanel = statsBlocks.map((b, i) => {
    textSamples.push(b.title, b.value, b.sub);
    return `
  <g class="pop" style="animation-delay:${(0.3 + i * 0.2).toFixed(2)}s">
    <rect x="${panelX}" y="${b.y}" width="${panelW}" height="54" rx="8" fill="${theme.surface}" stroke="${b.highlight ? theme.accent : theme.border}" stroke-width="1"/>
    <text x="${panelX + 14}" y="${b.y + 21}" font-size="11.5" font-weight="400" class="m">${escapeXml(b.title)}</text>
    <text x="${panelX + panelW - 14}" y="${b.y + 24}" text-anchor="end" font-size="17" font-weight="700" class="${b.highlight ? "a" : "t"}">${escapeXml(b.value)}</text>
    <text x="${panelX + 14}" y="${b.y + 41}" font-size="10.5" font-weight="400" class="m">${escapeXml(b.sub)}</text>
  </g>`;
  });

  // Legend under the contribution graph
  const legendSquares = theme.levels
    .map(
      (col, idx) =>
        `<rect x="${gx + 40 + idx * 15}" y="224" width="11" height="11" rx="2" fill="${col}"/>`
    )
    .join("");

  const body = `
  <g transform="translate(36, 28)">
    <rect x="0" y="2" width="12" height="12" rx="2.5" fill="${theme.accent}"/>
    <text x="20" y="13" font-size="13" font-weight="700" class="m">CONTRIBUTIONS &amp; STREAK</text>
  </g>
  ${data.isSample ? renderSampleBadge(theme, width - 150, 22) : ""}
  <g>${squares.join("")}</g>
  <text x="${gx}" y="233" font-size="10.5" class="m">Less</text>
  ${legendSquares}
  <text x="${gx + 120}" y="233" font-size="10.5" class="m">More</text>
  ${rightPanel.join("")}
`;

  return wrapCardSvg({
    width,
    height,
    title: "Contribution Streak",
    theme,
    textSamples,
    extraCss,
    body,
  });
}

export async function renderProjectsHeadingCard(config, theme) {
  const width = 1280;
  const height = 68;
  const count = config.projects.length;
  const dots = Array.from({ length: 6 }, (_, i) => {
    const x = 1240 - i * 16;
    const delay = (i * 0.1).toFixed(2);
    return `<rect x="${x}" y="28" width="10" height="10" rx="2" fill="${theme.levels[(i % 4) + 1]}" class="pop" style="animation-delay:${delay}s"/>`;
  }).join("");

  const body = `
  <g transform="translate(36, 26)">
    <rect x="0" y="2" width="14" height="14" rx="3" fill="${theme.accent}" class="pop" style="animation-delay:0.05s"/>
    <text x="24" y="14" font-size="15" font-weight="700" class="t">PROJECTS</text>
    <text x="114" y="14" font-size="12.5" font-weight="400" class="m">${count} shipped · click a card to open repository</text>
  </g>
  ${dots}
`;

  return wrapCardSvg({
    width,
    height,
    title: "Projects",
    theme,
    textSamples: ["PROJECTS", `${count} shipped · click a card to open repository`],
    body,
  });
}

export async function renderProjectCard(project, index, theme) {
  const width = 630;
  const height = 290;
  const descLines = wrapText(project.description, 56).slice(0, 4);
  const textSamples = [
    project.name,
    project.repo,
    project.visibility,
    project.status,
    project.language,
    ...descLines,
    ...project.tags,
  ];

  const tagsSvg = [];
  let tx = 28;
  const ty = 212;
  for (let i = 0; i < project.tags.length; i++) {
    const tag = project.tags[i];
    const pillW = tag.length * 7.8 + 20;
    const delay = (0.35 + i * 0.1).toFixed(2);
    tagsSvg.push(`
  <g class="pop" style="animation-delay:${delay}s">
    <rect x="${tx}" y="${ty}" width="${pillW}" height="24" rx="4" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
    <text x="${tx + 10}" y="${ty + 16}" font-size="11.5" font-weight="400" class="m">${escapeXml(tag)}</text>
  </g>`);
    tx += pillW + 8;
  }

  const descSvg = descLines
    .map(
      (line, i) =>
        `<text x="28" y="${116 + i * 20}" font-size="13" font-weight="400" class="t">${escapeXml(line)}</text>`
    )
    .join("");

  const badgeText = `${project.visibility} · ${project.status}`;
  const badgeW = badgeText.length * 7.4 + 20;

  const body = `
  <g class="pop" style="animation-delay:${(0.1 + index * 0.15).toFixed(2)}s">
    <rect x="28" y="28" width="14" height="14" rx="3" fill="${theme.accent}"/>
    <text x="50" y="40" font-size="18" font-weight="700" class="t">${escapeXml(project.name)}</text>
    <rect x="${width - 28 - badgeW}" y="24" width="${badgeW}" height="24" rx="4" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
    <text x="${width - 28 - badgeW / 2}" y="40" text-anchor="middle" font-size="11" font-weight="700" class="m">${escapeXml(badgeText)}</text>
    <text x="28" y="68" font-size="12.5" font-weight="400" class="a">${escapeXml(project.repo)}</text>
    ${descSvg}
  </g>
  ${tagsSvg.join("")}
  <g transform="translate(28, 254)" class="pop" style="animation-delay:0.55s">
    <rect x="0" y="0" width="10" height="10" rx="2" fill="${theme.accent}"/>
    <text x="16" y="9" font-size="12" font-weight="700" class="m">${escapeXml(project.language)}</text>
  </g>
`;

  return wrapCardSvg({
    width,
    height,
    title: `${project.name} — ${project.repo}`,
    theme,
    textSamples,
    body,
  });
}

export async function renderLinkCard(link, index, theme) {
  const width = 300;
  const height = 92;
  const delay = (0.1 + index * 0.12).toFixed(2);
  const body = `
  <g class="pop" style="animation-delay:${delay}s">
    <rect x="18" y="22" width="48" height="48" rx="10" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
    ${renderIconSvg(link.icon, 29, 33, 26, theme.text)}
    <text x="80" y="42" font-size="16" font-weight="700" class="t">${escapeXml(link.label)}</text>
    <text x="80" y="62" font-size="11.5" font-weight="400" class="m">${escapeXml(link.handle)}</text>
    <rect x="${width - 24}" y="14" width="8" height="8" rx="1.5" fill="${theme.accent}"/>
  </g>
`;

  return wrapCardSvg({
    width,
    height,
    title: `${link.label} — ${link.handle}`,
    theme,
    textSamples: [link.label, link.handle],
    body,
  });
}

export async function renderFooterCard(theme) {
  const width = 1280;
  const height = 112;
  const sqCount = 34;
  const sqSize = 14;
  const sqGap = 4;
  const barX = 270;
  const barY = 48;

  const squares = [];
  for (let i = 0; i < sqCount; i++) {
    const x = barX + i * (sqSize + sqGap);
    const delay = (0.2 + i * 0.05).toFixed(2);
    const level = Math.min(4, Math.max(1, Math.ceil(((i + 1) / sqCount) * 4)));
    squares.push(
      `<rect x="${x}" y="${barY}" width="${sqSize}" height="${sqSize}" rx="2.5" fill="${theme.levels[0]}"/>` +
        `<rect x="${x}" y="${barY}" width="${sqSize}" height="${sqSize}" rx="2.5" fill="${theme.levels[level]}" class="pop" style="animation-delay:${delay}s"/>`
    );
  }

  const body = `
  <g transform="translate(36, 60)">
    <rect x="0" y="-12" width="10" height="10" rx="2" fill="${theme.accent}"/>
    <text x="18" y="-3" font-size="14" font-weight="700" class="t">$ git push origin main</text>
  </g>
  <g>${squares.join("")}</g>
  <text x="1244" y="60" text-anchor="end" font-size="14" font-weight="700" class="a pop" style="animation-delay:2.05s">Everything up-to-date</text>
`;

  return wrapCardSvg({
    width,
    height,
    title: "git push origin main — Everything up-to-date",
    theme,
    textSamples: ["$ git push origin main", "Everything up-to-date"],
    body,
  });
}
