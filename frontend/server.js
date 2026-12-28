// Server statis FlipPlay. Jalankan: npm start
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const envFile = path.join(__dirname, ".env");
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);

const PORT = Number(process.env.PORT || 5500);
const API_BASE_URL = process.env.API_BASE_URL;

if (!API_BASE_URL) {
  console.error("API_BASE_URL belum diisi. Salin .env.example menjadi .env.");
  process.exit(1);
}

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};

function send(res, status, body, type = "text/plain; charset=utf-8") {
  res.writeHead(status, { "Content-Type": type });
  res.end(body);
}

const server = http.createServer((req, res) => {
  let url;
  try {
    url = decodeURIComponent(req.url.split("?")[0]);
  } catch {
    return send(res, 400, "Bad request");
  }
  if (url === "/") url = "/index.html";

  // config.js dibuat langsung dari .env, tidak perlu file terpisah.
  if (url === "/js/config.js") {
    const code = `export const API_BASE_URL = ${JSON.stringify(API_BASE_URL)};\n`;
    return send(res, 200, code, TYPES[".js"]);
  }

  // Hanya folder src/ dan assets/ yang boleh diakses (.env tetap aman).
  const root = path.join(__dirname, url.startsWith("/assets/") ? "." : "src");
  const file = path.join(root, url);
  const allowed = url.startsWith("/assets/")
    ? path.join(__dirname, "assets")
    : path.join(__dirname, "src");

  if (!file.startsWith(allowed + path.sep)) {
    return send(res, 404, "Halaman tidak ditemukan");
  }

  fs.readFile(file, (err, data) => {
    if (err) return send(res, 404, "Halaman tidak ditemukan");
    send(
      res,
      200,
      data,
      TYPES[path.extname(file)] || "application/octet-stream",
    );
  });
});

server.on("error", (err) => {
  console.error(
    err.code === "EADDRINUSE"
      ? `Port ${PORT} sedang dipakai. Ganti PORT di .env.`
      : err.message,
  );
  process.exit(1);
});

server.listen(PORT, () => {
  console.log(`FlipPlay berjalan di http://localhost:${PORT}`);
  console.log(`API: ${API_BASE_URL}`);
});
