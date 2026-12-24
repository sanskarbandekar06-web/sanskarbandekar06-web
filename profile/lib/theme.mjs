export const THEMES = {
  light: {
    mode: "light",
    bg: "#FBF3EC",
    surface: "#F5EAE1",
    border: "#EAD3CC",
    text: "#1E0B0C",
    muted: "#7A5E5A",
    levels: ["#F1E2DD", "#F7C6BF", "#F08A80", "#E1141A", "#9A0B10"],
    // 7 shades from lightest skin/highlight to darkest hair/shadow for light background
    avatarShades: [
      "#FADAD5",
      "#F5B6AE",
      "#EC887E",
      "#E14E48",
      "#CE161C",
      "#9A0B10",
      "#5D0609",
    ],
    accent: "#E1141A",
    accentBright: "#9A0B10",
  },
  dark: {
    mode: "dark",
    bg: "#140A0B",
    surface: "#1D0F10",
    border: "#2E1A1C",
    text: "#FBF3EC",
    muted: "#A98F8B",
    levels: ["#24100F", "#5A0D12", "#9A1218", "#E1141A", "#FF5A5E"],
    // Flipped shades for dark background: darkest hair/shadow -> brightest skin/highlight
    avatarShades: [
      "#FF9699",
      "#FF6266",
      "#E1141A",
      "#B31117",
      "#850D12",
      "#590A0D",
      "#360709",
    ],
    accent: "#FF5A5E",
    accentBright: "#FF8588",
  },
};

export function escapeXml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function wrapText(text, maxChars) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let current = "";
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += " " + word;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}
