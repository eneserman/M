import { defineConfig } from "vite";
import { readFileSync, existsSync } from "node:fs";
import handler from "./api/sohbet.js";

// Yerel sunucuda /api/sohbet'i üretimdekiyle AYNI fonksiyon çalıştırır; anahtar .env.local'den okunur.
const envLocal = () => {
  if (!existsSync(".env.local")) return;
  for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim();
  }
};

const api = (req, res, next) => {
  try {
    if (!req || typeof req.url !== "string" || req.url.split("?")[0] !== "/api/sohbet") return next();
    if (req.method !== "POST") { res.statusCode = 405; res.end(JSON.stringify({ error: "method" })); return; }
    envLocal();
    let raw = "";
    req.on("data", (c) => { raw += c; if (raw.length > 16384) req.destroy(); });
    req.on("end", async () => {
      req.body = raw;
      res.status = (n) => { res.statusCode = n; return res; };
      res.json = (o) => { res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(o)); return res; };
      try { await handler(req, res); } catch { res.statusCode = 500; res.end(JSON.stringify({ error: "fonksiyon" })); }
    });
  } catch { if (typeof next === "function") next(); }
};

export default defineConfig({
  base: "./",
  worker: { format: "es" },
  plugins: [{ name: "kopru-api", configureServer: (s) => { s.middlewares.use(api); } }],
  esbuild: { jsx: "automatic", jsxImportSource: "preact" },
  oxc: { jsx: { runtime: "automatic", importSource: "preact" } },
  build: { target: "es2022", chunkSizeWarningLimit: 1200 },
});
