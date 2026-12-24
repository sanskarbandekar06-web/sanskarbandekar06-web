import { readFile } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import subsetFont from "subset-font";

const __dirname = dirname(fileURLToPath(import.meta.url));
const FONT_DIR = resolve(__dirname, "../../node_modules/@fontsource/jetbrains-mono/files");

let regularBuf = null;
let boldBuf = null;

async function loadFonts() {
  if (!regularBuf) {
    regularBuf = await readFile(resolve(FONT_DIR, "jetbrains-mono-latin-400-normal.woff2"));
  }
  if (!boldBuf) {
    boldBuf = await readFile(resolve(FONT_DIR, "jetbrains-mono-latin-700-normal.woff2"));
  }
}

export async function buildFontFaceCss(textSamples) {
  await loadFonts();
  const uniqueChars = [...new Set(textSamples.join("") + " 0123456789.-:()")].join("");

  const [subRegular, subBold] = await Promise.all([
    subsetFont(regularBuf, uniqueChars, { targetFormat: "woff2" }),
    subsetFont(boldBuf, uniqueChars, { targetFormat: "woff2" }),
  ]);

  return `
@font-face {
  font-family: 'JetBrains Mono';
  font-style: normal;
  font-weight: 400;
  src: url('data:font/woff2;base64,${subRegular.toString("base64")}') format('woff2');
}
@font-face {
  font-family: 'JetBrains Mono';
  font-style: normal;
  font-weight: 700;
  src: url('data:font/woff2;base64,${subBold.toString("base64")}') format('woff2');
}`;
}
