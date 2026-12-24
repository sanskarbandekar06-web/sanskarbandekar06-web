import { buildFontFaceCss } from "./font.mjs";
import { escapeXml } from "./theme.mjs";

export async function wrapCardSvg({
  width,
  height,
  title,
  theme,
  textSamples,
  extraCss = "",
  body,
  cycleSeconds = 12,
}) {
  const fontCss = await buildFontFaceCss(textSamples);

  const css = `
${fontCss}
* { box-sizing: border-box; }
.t { font-family: 'JetBrains Mono', monospace; fill: ${theme.text}; }
.m { font-family: 'JetBrains Mono', monospace; fill: ${theme.muted}; }
.a { font-family: 'JetBrains Mono', monospace; fill: ${theme.accent}; }
.pop {
  opacity: 1;
  transform-box: fill-box;
  transform-origin: center;
  animation: sqPop ${cycleSeconds}s cubic-bezier(0.22, 1, 0.36, 1) infinite backwards;
}
.drop {
  opacity: 1;
  transform-box: fill-box;
  transform-origin: center;
  animation: sqDrop ${cycleSeconds}s cubic-bezier(0.22, 1, 0.36, 1) infinite backwards;
}
.flip {
  opacity: 1;
  transform-box: fill-box;
  transform-origin: center;
  animation: sqFlip ${cycleSeconds}s cubic-bezier(0.22, 1, 0.36, 1) infinite backwards;
}
@keyframes sqPop {
  0% { opacity: 0; transform: scale(0.3); }
  4% { opacity: 1; transform: scale(1.08); }
  7%, 78% { opacity: 1; transform: scale(1); }
  85%, 100% { opacity: 0; transform: scale(0.3); }
}
@keyframes sqDrop {
  0% { opacity: 0; transform: translateY(-18px) scale(0.75); }
  5% { opacity: 1; transform: translateY(2px) scale(1); }
  8%, 78% { opacity: 1; transform: translateY(0) scale(1); }
  85%, 100% { opacity: 0; transform: translateY(6px) scale(0.75); }
}
@keyframes sqFlip {
  0% { opacity: 0; transform: scaleX(0.15) scaleY(0.85); }
  5% { opacity: 1; transform: scaleX(1.04) scaleY(1); }
  8%, 78% { opacity: 1; transform: scaleX(1) scaleY(1); }
  85%, 100% { opacity: 0; transform: scaleX(0.15) scaleY(0.85); }
}
@media (prefers-reduced-motion: reduce) {
  .pop, .drop, .flip, .sweep, .line-draw, .streak-hi {
    animation: none !important;
    opacity: 1 !important;
    transform: none !important;
    stroke-dashoffset: 0 !important;
  }
}
${extraCss}
`;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(title)}">
  <title>${escapeXml(title)}</title>
  <style>${css}</style>
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="14" fill="${theme.bg}" stroke="${theme.border}" stroke-width="1"/>
  ${body}
</svg>
`;
}

export function renderSampleBadge(theme, x, y) {
  return `
  <g transform="translate(${x}, ${y})">
    <rect x="0" y="0" width="98" height="22" rx="4" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
    <rect x="7" y="7" width="8" height="8" rx="1.5" fill="${theme.accent}"/>
    <text x="20" y="15" font-size="10.5" font-weight="700" class="m">Sample data</text>
  </g>`;
}
