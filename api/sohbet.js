// Köprü — sohbet fonksiyonu. Modelle konuşmaya YALNIZCA buradan gidilir; anahtar sunucuda kalır,
// tarayıcıya hiç dönmez. Görevi: ajanın kurduğu cümlenin başına tek doğal karşılama cümlesi önermek.
// Sayı, kod, bilet adı, söz, gelecek zaman ve soru YASAK; bunlar doğrulayıcıdan geçmez.
const MAX_BODY = 8 * 1024; // istek boyutu sınırı
const MAX_IN = 900; // modele gidecek toplam karakter sınırı
const MAX_OUT = 160; // modelin dönebileceği karakter sınırı
const PENCERE = 60_000; // dakikada istek sınırı
const LIM = 20;

const REDACT = [
  [/\b(?:\d[ -]?){13,19}\b/g, "kart bilgisi"],
  [/\+?\d[\d ()-]{7,}\d/g, "telefon numarası"],
  [/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "e-posta adresi"],
];

// kaba ama etkili hız sınırı (tek örnekli dağıtımda yeterli)
const sayim = new Map();
const izin = (ip) => {
  const s = Date.now();
  for (const [k, v] of sayim) if (s - v[0] > PENCERE) sayim.delete(k);
  const v = sayim.get(ip) || [s, 0];
  if (s - v[0] > PENCERE) { v[0] = s; v[1] = 0; }
  v[1]++; sayim.set(ip, v);
  return v[1] <= LIM;
};

const temizle = (t) => {
  let c = String(t || "");
  for (const [re, ad] of REDACT) c = c.replace(re, ad);
  return c.replace(/\s+/g, " ").trim().slice(0, MAX_IN);
};

const SISTEM = `Sen bir bilet satış asistanısın. Tek görevin: sana verilen taslak cümlenin başına,
konuşmaya uygun TEK bir doğal karşılama cümlesi eklemek için kısa bir giriş cümlesi yazmak.

Kurallar (kesin):
- Yalnızca tek cümle yaz.
- Sayı, tutar, kod, bilet adı, tarih, isim ekleme.
- Söz verme, garanti etme, gelecek zaman kullanma ("göndereceğim" gibi).
- Soru sorma.
- Türkçe yaz; yanıt dili sana verilen dil ile aynı olsun.
- 8 kelimeyi geçme.
Yalnızca cümleyi döndür; başka hiçbir şey yazma.`;

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "method" });
  const ip = (req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "?").toString().slice(0, 64);
  if (!izin(ip)) return res.status(429).json({ error: "limit" });

  const key = process.env.API_KEY || process.env.MIMO_API_KEY;
  if (!key) return res.status(503).json({ error: "no-key" });

  const ham = typeof req.body === "string" ? req.body : JSON.stringify(req.body ?? {});
  if (ham.length > MAX_BODY) return res.status(413).json({ error: "cok-uzun" });
  let girdi;
  try { girdi = JSON.parse(ham); } catch { return res.status(400).json({ error: "json" }); }

  const dil = (girdi.dil || "tr") === "tr" ? "Türkçe" : "English";
  const mesaj = temizle(girdi.mesaj);
  const taslak = temizle(girdi.taslak).slice(0, 320);
  if (!mesaj && !taslak) return res.status(400).json({ error: "bos" });

  const ic = [
    { role: "system", content: `${SISTEM}\nYanıt dili: ${dil}.` },
    { role: "user", content: `Müşteri: ${mesaj}\nAjanın kuracağı cümle: ${taslak}\nBu cümlenin başına gelecek giriş:` },
  ];

  try {
    const r = await fetch(`${process.env.MIMO_BASE_URL || "https://api.xiaomimimo.com/v1"}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({ model: process.env.MIMO_MODEL || "mimo-v2.6-flash", messages: ic, max_tokens: 200, temperature: 0.4 }),
      signal: AbortSignal.timeout(12_000),
    });
    if (!r.ok) return res.status(502).json({ error: "model", kod: r.status });
    const j = await r.json();
    const cevap = String(j?.choices?.[0]?.message?.content || "").replace(/^["'\s]+|["'\s]+$/g, "");
    if (!cevap) return res.status(502).json({ error: "bos-yanit" });
    // güvenlik: tek cümle, kısa, soru yok
    const tek = cevap.split(/(?<=[.!?…])\s+/)[0].slice(0, MAX_OUT);
    return res.status(200).json({ ok: true, cumle: tek });
  } catch (e) {
    return res.status(502).json({ error: "baglanti" });
  }
}
