// Siteyi derleyip Vercel'deki aynı projenin üretim adresine yayınlar: npm run yayinla
// Adres değişmez, dolayısıyla QR kodu da geçerli kalır.
import { execSync } from "node:child_process";
import { cpSync, mkdirSync, writeFileSync, existsSync } from "node:fs";

const PROJE = "kopru-mdcb";
const calistir = (komut, cwd) => execSync(komut, { stdio: "inherit", cwd });

calistir("npm run build");
// Sunucu fonksiyonu (api/) da dağıtıma girsin: Vercel onu kökteki api/ klasöründen alır.
if (existsSync("api")) cpSync("api", "dist/api", { recursive: true });
// Derleme dist/ klasörünü silip yeniden kurar; proje bağlantısı her seferinde yeniden yazılır.
calistir(`vercel link --yes --project ${PROJE}`, "dist");
mkdirSync("dist", { recursive: true });
writeFileSync("dist/vercel.json", JSON.stringify({
  framework: null,
  headers: [
    { source: "/assets/(.*)", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
    { source: "/video/(.*)", headers: [{ key: "Cache-Control", value: "public, max-age=604800" }] },
    { source: "/pyodide/(.*)", headers: [{ key: "Cache-Control", value: "public, max-age=604800" }] },
    { source: "/film/(.*)", headers: [{ key: "Cache-Control", value: "public, max-age=604800" }] },
  ],
}));
calistir("vercel deploy --prod --yes", "dist");
