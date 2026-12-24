import http from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, dirname, extname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = resolve(__dirname, "..");
const PORT = Number(process.env.PORT || 4321);

function buildColumn(mode) {
  const s = (name) => `/profile/cards/${name}-${mode}.svg`;
  return `
    <div class="gh-column ${mode}">
      <div class="gh-badge">${mode.toUpperCase()} MODE · GitHub README width (896px)</div>
      <div class="gh-readme">
        <img src="${s("header")}" alt="Header" class="w-100" />
        <img src="${s("about")}" alt="About" class="w-100" />
        <img src="${s("stack")}" alt="Stack" class="w-100" />
        <div class="row-2">
          <img src="${s("stats")}" alt="Stats" class="w-49" />
          <img src="${s("languages")}" alt="Languages" class="w-49" />
        </div>
        <img src="${s("streak")}" alt="Streak" class="w-100" />
        <img src="${s("projects-heading")}" alt="Projects" class="w-100" />
        <div class="row-2">
          <img src="${s("project-1")}" alt="MediMesh India" class="w-49" />
          <img src="${s("project-2")}" alt="Coldingrod" class="w-49" />
        </div>
        <div class="row-2">
          <img src="${s("project-3")}" alt="Dexter" class="w-49" />
          <img src="${s("project-4")}" alt="TEJAS" class="w-49" />
        </div>
        <div class="row-4">
          <img src="${s("link-1")}" alt="GitHub" class="w-23" />
          <img src="${s("link-2")}" alt="LinkedIn" class="w-23" />
          <img src="${s("link-3")}" alt="Email" class="w-23" />
          <img src="${s("link-4")}" alt="Portfolio" class="w-23" />
          <img src="${s("link-5")}" alt="Phone" class="w-23" />
          <img src="${s("link-6")}" alt="Instagram" class="w-23" />
        </div>
        <img src="${s("footer")}" alt="Footer" class="w-100" />
      </div>
    </div>
  `;
}

const HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>GitHub Profile README Preview — sanskarbandekar06-web</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
      background: #0d1117;
      color: #e6edf3;
    }
    .toolbar {
      display: flex;
      justify-content: center;
      gap: 12px;
      margin-bottom: 24px;
    }
    .toolbar button {
      padding: 8px 16px;
      border-radius: 6px;
      border: 1px solid #30363d;
      background: #161b22;
      color: #e6edf3;
      cursor: pointer;
      font-size: 13px;
      font-weight: 600;
    }
    .toolbar button.active {
      background: #e1141a;
      border-color: #e1141a;
      color: #fff;
    }
    .grid {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 32px;
    }
    .gh-column {
      width: 896px;
      max-width: 100%;
      border-radius: 10px;
      padding: 16px;
      border: 1px solid #30363d;
    }
    .gh-column.light { background: #ffffff; color: #1f2328; border-color: #d0d7de; }
    .gh-column.dark { background: #0d1117; color: #e6edf3; border-color: #30363d; }
    .gh-badge {
      font-size: 12px;
      font-weight: 600;
      margin-bottom: 12px;
      opacity: 0.75;
    }
    .gh-readme {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 14px;
    }
    .w-100 { width: 100%; height: auto; display: block; }
    .row-2, .row-4 {
      width: 100%;
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 12px;
      align-items: center;
    }
    .w-49 { width: 49%; height: auto; display: block; }
    .w-23 { width: 23%; height: auto; display: block; }
  </style>
</head>
<body>
  <div class="toolbar">
    <button onclick="setView('both')" id="btn-both" class="active">Side by Side (Light &amp; Dark)</button>
    <button onclick="setView('light')" id="btn-light">Light Only</button>
    <button onclick="setView('dark')" id="btn-dark">Dark Only</button>
  </div>
  <div class="grid">
    ${buildColumn("light")}
    ${buildColumn("dark")}
  </div>
  <script>
    function setView(mode) {
      document.querySelectorAll('.toolbar button').forEach(b => b.classList.remove('active'));
      document.getElementById('btn-' + mode).classList.add('active');
      document.querySelector('.gh-column.light').style.display = mode === 'dark' ? 'none' : 'block';
      document.querySelector('.gh-column.dark').style.display = mode === 'light' ? 'none' : 'block';
    }
  </script>
</body>
</html>`;

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || "/").split("?")[0];
  if (urlPath === "/") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(HTML);
    return;
  }

  if (urlPath.startsWith("/profile/cards/") && extname(urlPath) === ".svg") {
    try {
      const filePath = resolve(ROOT_DIR, urlPath.slice(1));
      const svg = await readFile(filePath, "utf8");
      res.writeHead(200, { "Content-Type": "image/svg+xml; charset=utf-8" });
      res.end(svg);
      return;
    } catch {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
  }

  res.writeHead(404);
  res.end("Not found");
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Preview running at http://127.0.0.1:${PORT}`);
});
