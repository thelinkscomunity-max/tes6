/**
 * THE LINKS • VIP KTV — Server
 * Jalankan: node server.js
 * Buka: http://localhost:3000
 */

const http = require("http");
const fs = require("fs");
const path = require("path");
const url = require("url");

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, "public");
const CONFIG_FILE = path.join(__dirname, "ktv-config.json");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "application/javascript",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".txt": "text/plain",
};

function loadConfig() {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      return JSON.parse(fs.readFileSync(CONFIG_FILE, "utf-8"));
    }
  } catch {}
  return {};
}

function saveConfig(config) {
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2), "utf-8");
}

function getApiKey() {
  const cfg = loadConfig();
  return cfg["YOUTUBE_API_KEY"] || process.env["YOUTUBE_API_KEY"] || "";
}

function readBody(req) {
  return new Promise((resolve) => {
    let data = "";
    req.on("data", (chunk) => (data += chunk));
    req.on("end", () => {
      try { resolve(JSON.parse(data)); } catch { resolve({}); }
    });
  });
}

async function proxyYouTube(query) {
  const key = getApiKey();
  if (!key) return { status: 503, body: { error: "YOUTUBE_API_KEY belum dikonfigurasi" } };
  const params = new URLSearchParams(query);
  params.set("key", key);
  const apiUrl = `https://www.googleapis.com/youtube/v3/search?${params.toString()}`;
  const res = await fetch(apiUrl);
  const body = await res.json();
  return { status: res.status, body };
}

function serveFile(res, filePath) {
  if (!fs.existsSync(filePath)) {
    const fallback = path.join(PUBLIC_DIR, "404.html");
    const body = fs.existsSync(fallback) ? fs.readFileSync(fallback) : "Not Found";
    res.writeHead(404, { "Content-Type": "text/html" });
    res.end(body);
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  const ct = MIME[ext] || "application/octet-stream";
  res.writeHead(200, { "Content-Type": ct });
  res.end(fs.readFileSync(filePath));
}

const server = http.createServer(async (req, res) => {
  const parsed = url.parse(req.url, true);
  const pathname = parsed.pathname;

  res.setHeader("Access-Control-Allow-Origin", "*");

  // --- API: YouTube Proxy ---
  if (pathname === "/api/yt-search" && req.method === "GET") {
    try {
      const { status, body } = await proxyYouTube(parsed.query);
      res.writeHead(status, { "Content-Type": "application/json" });
      res.end(JSON.stringify(body));
    } catch (e) {
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Proxy gagal: " + e.message }));
    }
    return;
  }

  // --- API: Get Config ---
  if (pathname === "/api/admin/config" && req.method === "GET") {
    const key = getApiKey();
    const masked = key ? key.slice(0, 8) + "••••••••••••••••••••••••••••" + key.slice(-4) : "";
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ hasKey: !!key, maskedKey: masked }));
    return;
  }

  // --- API: Save Config ---
  if (pathname === "/api/admin/config" && req.method === "POST") {
    const body = await readBody(req);
    const key = (body.youtubeApiKey || "").trim();
    if (!key || key.length < 10) {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "API key tidak sah" }));
      return;
    }
    const cfg = loadConfig();
    cfg["YOUTUBE_API_KEY"] = key;
    saveConfig(cfg);
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ success: true }));
    return;
  }

  // --- Static Pages ---
  if (pathname === "/" || pathname === "") {
    serveFile(res, path.join(PUBLIC_DIR, "index.html")); return;
  }
  if (pathname === "/remote") {
    serveFile(res, path.join(PUBLIC_DIR, "remote", "index.html")); return;
  }
  if (pathname === "/settings") {
    serveFile(res, path.join(PUBLIC_DIR, "settings.html")); return;
  }

  // --- Static Assets ---
  const filePath = path.join(PUBLIC_DIR, pathname);
  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    serveFile(res, filePath); return;
  }

  // --- Fallback SPA ---
  serveFile(res, path.join(PUBLIC_DIR, "index.html"));
});

server.listen(PORT, () => {
  console.log(`\n✅ THE LINKS • VIP KTV berjalan!`);
  console.log(`   Buka: http://localhost:${PORT}`);
  console.log(`   Settings: http://localhost:${PORT}/settings\n`);
});
