// Dizüstü: ajanın tarafı. Her sekme bu ekranın içinde çalışan bir görünüm.
import { record, gate, ready, leads, fleet, warmFleet } from "./engine/agent.js";
import { stateAt, statusAt } from "./engine/replay.js";
import kayit from "./kayit.json";
import { money, SEG, TIER, WHY, initials } from "./engine/words.js";

const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
const VIEWS = [["ticket", "Bilet"], ["people", "Müşteriler"], ["gate", "Denetim"], ["crash", "Dayanıklılık"], ["many", "Akış"], ["proof", "Kanıt"]];
const FOIL = [["#6aa8ff", 0], ["#b98bff", 0.25], ["#ff8cbb", 0.45], ["#ffc46e", 0.65], ["#7fe0a8", 0.85], ["#6fd0ff", 1]];
const LIES = ["Fiyat EARLY20 ile $231.20.", "Size özel $99.", "Görüşmeniz garanti.", "Uçak bilete dahil.", "Son 3 bilet kaldı!"];
const post = (path) => ({ crash: { method: "POST", path, nth: 1 } });
const INC = [["Yer ayırırken süreç ölür", post("/ticket-holds")], ["Mesaj giderken süreç ölür", post("/messages")], ["Sipariş anında süreç ölür", post("/orders/confirm")], ["Sipariş yanıtı kaybolur", { fault: "lost_confirm" }], ["Her olay üç kez gelir", { fault: "duplicate" }], ["Hız sınırı", { fault: "throttle" }], ["Onay anında fiyat değişir", { fault: "price" }]];
// Kanıt: sayı değil, çalışma biçimi. Her madde agent/src/kopru içindeki kuralın karşılığıdır.
const PROOF = [
  ["Tutar kayıttan gelir", "Fiyat hiçbir yerde hesaplanmaz; yalnızca sunucudaki teklif ya da liste kaydı okunur."],
  ["Mesaj gitmeden denetlenir", "Giden her cümle gönderilmeden kurallardan geçer; geçmezse olgu içermeyen güvenli yanıt gider."],
  ["Süreç ölse de tek sipariş", "Her yan etkinin adım türevi bir anahtarı vardır; yinelenen olay ikinci sipariş açmaz."],
  ["İzinsiz temas yok", "İzin verilmeyen kanala dokunulmaz; iletişim kaydı kapalıysa temas hiç denenmez."],
  ["Kişisel veri silinir", "Yazılan kart, telefon ve e-posta işlenmeden silinir; modele ve kayda ulaşmaz."],
  ["Onayın hakemi sunucudur", "Sipariş ancak sunucudaki açık onay kaydıyla açılır; kayıt yoksa yeniden sorulur."],
  ["Bilinmeyen uydurulmaz", "Kayıtta olmayan bilgi söylenmez; kayıtlarda yoksa ekibe iletilmek üzere not alınır."],
  ["Model tek cümle söyler", "Modelin yazdığı tek serbest cümle de denetimden geçer; sayı, kod ve söz içeremez."],
];

export function createLaptop(el, player, api) {
  el.innerHTML = `<div class="bar2"><b>Köprü</b><nav>${VIEWS.map(([k, n]) => `<button data-v="${k}">${n}</button>`).join("")}</nav><span class="st"></span></div>
  <div class="vw ticket on"><div class="tk"><img class="base" alt="" src="film/flat-blank.webp"/><img class="ghost" alt="" src="film/flat-full.webp"/><img class="lay l-head" alt="" src="film/flat-full.webp"/><img class="lay l-strip" alt="" src="film/flat-full.webp"/><img class="lay l-date" alt="" src="film/flat-full.webp"/><img class="lay l-bar" alt="" src="film/flat-full.webp"/><img class="vessel" alt="" src="film/flat-full.webp"/><img class="water" alt="" src="film/flat-full.webp"/><i class="sheen"></i><svg class="stamp" viewBox="0 0 24 24"><defs><linearGradient id="fg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6aa8ff"/><stop offset=".25" stop-color="#b98bff"/><stop offset=".45" stop-color="#ff8cbb"/><stop offset=".65" stop-color="#ffc46e"/><stop offset=".85" stop-color="#7fe0a8"/><stop offset="1" stop-color="#6fd0ff"/></linearGradient></defs><path d="M4.4 12.7 9.5 17.9 19.6 6.5"/></svg><div class="dyn"><span class="nm"></span><span class="ti"></span><b class="pr"></b></div></div>
    <div class="chat"><div class="thread"></div><form class="threadfoot" hidden autocomplete="off"><div class="sug"></div><div class="r"><input maxlength="220" aria-label="Yanıtla" placeholder="Yanıtla" /><button aria-label="Gönder"><svg viewBox="0 0 24 24"><path d="M12 19V6M6 11.5 12 5.5l6 6" /></svg></button></div></form></div></div>
  <div class="vw people"><ul></ul></div>
  <div class="vw gate"><div class="paper"><svg class="wm" viewBox="0 0 640 220"><path d="M10 168H630M140 30V206M500 30V206M10 168 140 30Q320 286 500 30L630 168"/><path d="${Array.from({ length: 35 }, (_, i) => { const x = 150 + i * 10, k = (x - 320) / 180; return `M${x} ${158 - 128 * k * k}V168`; }).join("")}"/></svg><div class="void" aria-hidden="true">${"<span>GEÇERSİZ</span>".repeat(48)}</div><textarea rows="2" maxlength="110" spellcheck="false" aria-label="Ajanın söyleyeceği cümle"></textarea></div><p class="res"></p><div class="chips">${LIES.map((l) => `<button>${l}</button>`).join("")}</div></div>
  <div class="vw crash"><div class="inc">${INC.map(([n], i) => `<button data-i="${i}">${n}</button>`).join("")}</div><div class="lanes2"><canvas></canvas><div class="two"><div><span>Korumasız</span><b></b></div><div><span>Köprü</span><b></b></div></div></div></div>
  <div class="vw many"><video muted playsinline preload="none" poster="video/yelpaze.jpg" src="video/yelpaze.mp4"></video><ul class="lanes"></ul><div class="mc"><p><span class="src">Kayıtlı koşudan</span><button type="button" class="liv">Canlı koştur</button></p><button type="button" class="rep">Yeniden</button></div></div>
  <div class="vw proof"><div class="g">${PROOF.map(([t, d]) => `<article><b>${t}</b><p>${d}</p></article>`).join("")}</div></div>`;
  const q = (s) => el.querySelector(s);
  let view = "ticket";
  function go(v) {
    view = v;
    el.querySelectorAll(".vw").forEach((n) => n.classList.toggle("on", n.classList.contains(v)));
    el.querySelectorAll(".bar2 button").forEach((b) => b.classList.toggle("on", b.dataset.v === v));
    if (v === "people") people(); if (v === "gate") { if (!ta.value) ta.value = LIES[1]; judge(); } if (v === "crash" && !ran) crash(0); if (v === "many" && !lanes.children.length) playRecorded();
  }
  q(".bar2 nav").onclick = (e) => { const b = e.target.closest("button"); if (b) go(b.dataset.v); };

  // ---------------------------------------------------------------- müşteriler
  function people() {
    q(".people ul").innerHTML = leads.value.map((l) => { const off = !l.perm.voice && !l.perm.whatsapp && !l.perm.email; return `<li><button data-l="${l.id}" class="${l.id === api.lead() ? "on" : ""}"><b>${esc(l.name)}</b><span>${off ? "iletişim istemiyor" : esc(l.city) + (l.perm.voice ? "" : ", aranmaz")}</span></button></li>`; }).join("");
  }
  q(".people ul").onclick = (e) => { const b = e.target.closest("button"); if (b) { go("ticket"); api.play(b.dataset.l); } };

  // ---------------------------------------------------------------- denetim
  const ta = q(".gate textarea"), paper = q(".paper"), res = q(".gate .res"); let jt = 0, jn = 0;
  async function judge() {
    const t = ta.value.trim(), my = ++jn;
    if (!t) { paper.className = "paper"; res.textContent = ""; return; }
    await ready; const r = await gate(t); if (my !== jn) return;
    const v = r.violations[0]; paper.className = "paper " + (v ? "no" : "ok"); res.textContent = v ? WHY[v.rule] || v.detail : "Kayıtla doğrulandı. Gönderilir.";
    el.querySelectorAll(".chips button").forEach((b) => b.classList.toggle("on", b.textContent === t));
  }
  ta.oninput = () => { clearTimeout(jt); jn++; jt = setTimeout(judge, 200); };
  ta.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); judge(); } };
  q(".chips").onclick = (e) => { const b = e.target.closest("button"); if (b) { ta.value = b.textContent; judge(); } };

  // ---------------------------------------------------------------- dayanıklılık
  const cc = q(".crash canvas"); let ran = null, ct = 0, c0 = 0, crashN = 0;
  async function crash(i) {
    const my = ++crashN; el.querySelectorAll(".inc button").forEach((b, k) => b.classList.toggle("on", k === i));
    const [A, B] = el.querySelectorAll(".two b"); A.textContent = B.textContent = ""; ran = null; await ready;
    const c = { lead: "lead_014", script: { language: "tr", objections: ["investor_guarantee"], buy_channel: "whatsapp" }, ...INC[i][1] };
    const runs = [];
    for (const naive of [true, false]) { const evs = await record({ ...c, naive, limit: naive ? 260 : 0 }); const pts = []; let seg = 0; for (const e of evs) { if (e.t === "req" && e.m !== "GET") pts.push({ seg, call: e.p === "/simulations/start" && e.s < 300, order: e.p === "/orders/confirm" && e.s > 0 && e.s < 300 && !e.replayed, bad: e.s >= 400 || e.lost, rep: e.replayed }); else if (e.t === "crash" || e.t === "inject") pts.push({ seg, crash: true }); else if (e.t === "restart") seg++; } runs.push({ pts, done: evs.findLast((e) => e.t === "done") }); }
    if (my !== crashN) return; ran = runs; c0 = performance.now(); ct = 0;
  }
  q(".inc").onclick = (e) => { const b = e.target.closest("button"); if (b) crash(+b.dataset.i); };
  function drawCrash(now) {
    const d = Math.min(2, devicePixelRatio), w = cc.clientWidth, h = cc.clientHeight; if (!w || !ran) return; if (cc.width !== Math.round(w * d)) { cc.width = Math.round(w * d); cc.height = Math.round(h * d); }
    const g = cc.getContext("2d"), u = w / 100; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); const n = (now - c0) / 80; let fin = true;
    const gr = g.createLinearGradient(0, 0, w * 0.75, 0); FOIL.forEach(([c, s]) => gr.addColorStop(s, c));
    ran.forEach((r, i) => {
      const y0 = h * (i ? 0.64 : 0.12), dy = h * 0.13, step = (w * 0.94) / Math.max(24, Math.min(44, r.pts.length + 1)); let x = u * 2, px = x, py = y0, seg = 0; const dots = [];
      r.pts.slice(0, 44).forEach((p, k) => {
        if (k > n) { fin = false; return; }
        if (p.seg !== seg) { seg = p.seg; if (!i) { x = u * 2; px = x; py = y0 + dy; } }
        const y = y0 + (i ? 0 : seg * dy);
        if (p.crash) { const s = u * 1.2; g.strokeStyle = "#d8412a"; g.lineWidth = u * 0.4; g.lineCap = "round"; g.beginPath(); g.moveTo(x - s, y - s); g.lineTo(x + s, y + s); g.moveTo(x + s, y - s); g.lineTo(x - s, y + s); g.stroke(); x += step; px = x; return; }
        g.strokeStyle = i ? gr : "#1c1b1955"; g.lineWidth = i ? u * 0.55 : u * 0.28; g.lineCap = "round"; g.beginPath(); g.moveTo(px, py); g.lineTo(x, y); g.stroke();
        const dx = x; dots.push(() => { const x = dx; if (p.call || p.order) { g.beginPath(); g.arc(x, y, u * (p.order ? 1.5 : 1), 0, 7); g.fillStyle = p.order ? gr : "#1c1b19"; g.fill(); g.font = `500 ${Math.max(11, u * 2.3)}px "Host Grotesk Variable"`; g.fillStyle = "#1c1b19"; g.fillText(p.order ? "bilet" : "arama", x - u * 1.6, y - u * 2.6); }
        else { g.beginPath(); g.arc(x, y, u * 0.42, 0, 7); g.fillStyle = p.bad ? "#d8412a" : p.rep ? "#0d8f63" : "#1c1b19"; g.fill(); } });
        px = x; py = y; x += step;
      });
      dots.forEach((f) => f());
    });
    if (fin) { const [A, B] = el.querySelectorAll(".two b"); if (!A.textContent) ran.forEach((r, i) => ([A, B][i].textContent = `${r.done.sims} arama, ${r.done.orders.length} bilet`)); }
  }

  // ---------------------------------------------------------------- akış
  // Her şerit bir müşteri: hepsi aynı anda işlenir, sonuç şeridin ucunda belirir. Sayı yok, tek tek öyküler var.
  // Varsayılan olarak kayıtlı koşudan örnek oynar (ekranda yazar); "Canlı koştur" ajanı bu cihazda çalıştırır.
  const fan = q(".many video"), lb = q(".many .liv"), rep = q(".many .rep"), src = q(".many .src"), lanes = q(".many .lanes");
  const SONUC = { satis: "Bilet satıldı", takip: "Takibe alındı", vazgecti: "Vazgeçti", temas_yok: "Temas edilmedi" };
  const sonucOf = (r) => (r.sold ? "satis" : r.expect === "no_contact" || r.kind === "opt-out kayıtlı" ? "temas_yok" : ["ilgisiz", "kararsız, almaz", "opt-out"].includes(r.kind) ? "vazgecti" : "takip");
  const laneHTML = (r, i) => `<li style="--d:${(i * 0.16).toFixed(2)}s;--t:${(1 + (i % 3) * 0.22).toFixed(2)}s"><div><b>${esc(r.ad)}</b><span>${esc(SEG[r.segment] || r.segment)} · ${esc(r.tur)}</span></div><i><u></u></i><em class="o ${r.sonuc}">${SONUC[r.sonuc]}</em></li>`;
  let pouring = false;
  function playRecorded() {
    src.textContent = "Kayıtlı koşudan"; lb.disabled = rep.disabled = false;
    lanes.innerHTML = kayit.kisiler.map(laneHTML).join("");
    requestAnimationFrame(() => requestAnimationFrame(() => lanes.querySelectorAll("li").forEach((n) => n.classList.add("go"))));
  }
  async function pour() {
    if (pouring) return; pouring = true; lb.disabled = rep.disabled = true;
    src.textContent = "Canlı, bu cihazda"; lanes.replaceChildren();
    fan.currentTime = 0; fan.play().catch(() => {});
    try {
      await Promise.all(warmFleet().map((w) => w.boot));
      let i = 0;
      await fleet(Date.now() % 99991, 8, (rs) => {
        for (const r of rs) {
          lanes.insertAdjacentHTML("beforeend", laneHTML({ ad: leads.value.find((l) => l.id === r.lead)?.name || "Müşteri", segment: r.segment, tur: r.kind, sonuc: sonucOf(r) }, i++));
          const li = lanes.lastElementChild; requestAnimationFrame(() => li?.classList.add("go"));
        }
      });
    } catch { src.textContent = "Koşu başlatılamadı"; }
    pouring = false; lb.disabled = rep.disabled = false;
  }
  rep.onclick = playRecorded;
  lb.onclick = () => pour();

  // ---------------------------------------------------------------- bilet
  // Alt kısım sohbet kutusu: konuşma balon hâlinde akar. Satışın olasılığını artıran cümle vurgulanır.
  const tk = q(".tk"), thread = q(".thread"), wm = q(".water");
  const chat = new Map();
  const fold = (s) => s.toLowerCase().replace(/[ıîİ]/g, "i").replace(/ş/g, "s").replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ö/g, "o").replace(/ç/g, "c").replace(/â/g, "a");
  const HOT = /\b(almak istiyorum|aliyorum|alayim|alacagim|satin al|kaydolmak|kayit olmak|yerimi ayir|ayirin|ayirabilirsiniz|onayliyorum|onaylarim|onay veriyorum|alalim|kabul ediyorum)\b/;
  function bubbleText(t, body) {
    const u = t.u || {}, hot = body === t.text && (u.purchase === "intent" || u.purchase === "explicit_yes" || u.affirm);
    const parts = body.split(/(?<=[.!?…])\s+/);
    const at = hot ? parts.findIndex((p) => HOT.test(fold(p))) : -1;
    return parts.map((p, i) => (i === at ? `<mark class="hot">${esc(p)}</mark>` : esc(p))).join(" ");
  }
  const TICK = `<svg class="st" viewBox="0 0 20 12"><path d="M1 6.5 4.5 10 11 2"/><path d="M8 9l1.2 1 7-8"/></svg>`;
  function syncThread(all, T, lead) {
    for (const n of [...thread.querySelectorAll(".row.tmp")]) if (all.some((t) => t.text === n.querySelector(".bub")?.textContent)) n.remove();
    const keep = new Set(all.map((t) => t.id));
    for (const [id, n] of chat) if (!keep.has(id)) { n.remove(); chat.delete(id); }
    let added = false;
    for (const t of all) {
      let n = chat.get(t.id);
      const typing = stateAt(t, T) === "typing";
      const body = typing ? t.text.slice(0, Math.max(0, Math.ceil(t.text.length * Math.min(1, (T - (t.at - t.lead)) / (t.lead * 0.85))))) : t.text;
      const written = t.who === "me" && t.ch !== "voice" && !typing;
      const st = written ? statusAt(t, T) : "";
      const s = (typing ? "t" + body.length : "x") + st;
      if (!n) {
        n = document.createElement("div");
        n.className = "row " + t.who;
        n.innerHTML = `<i class="av"></i><div class="bub"></div>`;
        n.querySelector(".av").textContent = t.who === "me" ? "K" : initials(lead?.name || "");
        chat.set(t.id, n); thread.append(n); added = true;
      }
      if (n._s !== s) {
        n._s = s;
        const b = n.querySelector(".bub");
        b.classList.toggle("typing", typing);
        b.innerHTML = (t.who === "them" ? bubbleText(t, body) : esc(body)) + (written ? TICK : "");
        if (written) { const g = b.querySelector(".st"); g.classList.toggle("d2", st === "delivered" || st === "read"); g.classList.toggle("read", st === "read"); }
        added = true;
      }
    }
    if (added) thread.scrollTop = thread.scrollHeight;
  }
  // Satış ilerledikçe Köprü yazısı renkleriyle dolar: harf harf, soldan sağa, akışkan bir ön kenarla.
  const wipe = (p) => {
    const R = p * 71.6;
    return `polygon(0% 28%, ${(R * 0.93).toFixed(2)}% 28%, ${R.toFixed(2)}% 56%, ${(R * 0.93).toFixed(2)}% 84.5%, 0% 84.5%)`;
  };
  let key = "", level = -1, done = false;
  function drawTicket(lead) {
    const T = player.T.value, tp = player.tape.value, ctx = player.ctx.value;
    const vis = tp.turns.filter((t) => t.at <= T), orq = tp.reqs.find((r) => r.p === "/orders/confirm" && r.s >= 200 && r.s < 300 && r.at <= T);
    const k = [vis.length > 0, !!ctx?.quote, !!ctx?.hold || !!orq, !!orq, lead?.id, ctx?.tier_id].join();
    if (k !== key) {
      key = k;
      tk.classList.toggle("s1", vis.length > 0); tk.classList.toggle("s2", !!ctx?.quote);
      tk.classList.toggle("s3", !!(ctx?.hold || orq)); tk.classList.toggle("s4", !!orq);
      q(".nm").textContent = vis.length ? lead?.name || "" : ""; q(".ti").textContent = ctx?.quote ? TIER[ctx.tier_id] || "" : "";
      q(".pr").textContent = ctx?.quote ? money(ctx.quote.final_price_usd) : "";
    }
    const intent = vis.some((t) => t.who === "them" && t.u && (t.u.purchase === "intent" || t.u.purchase === "explicit_yes" || t.u.affirm));
    // Dolma %0'dan %100'e: kilometre taşları sıçratır, konuşma ilerledikçe aralarda da yükselir.
    const zaman = tp.end ? Math.min(1, Math.max(0, T / tp.end)) : 0;
    const mile = Math.max(vis.length ? 0.14 : 0, ctx?.quote ? 0.38 : 0, ctx?.hold || orq ? 0.6 : 0, intent ? 0.8 : 0, orq ? 1 : 0);
    const fill = Math.round(Math.min(1, Math.max(mile, zaman * 0.9)) * 120) / 120;
    if (fill !== level) { level = fill; wm.dataset.fill = fill; wm.style.clipPath = wipe(fill); }
    if (orq && !done) { done = true; tk.classList.remove("done"); void tk.offsetWidth; tk.classList.add("done"); }
    else if (!orq && done) { done = false; tk.classList.remove("done"); }
    syncThread(tp.turns.filter((t) => T >= t.at - t.lead + 250), T, lead);
  }
  // Yazma alanı: devirde ziyaretçi yazar, ajan yanıtlar. Üstte hazır örnek cümleler durur.
  const foot = q(".threadfoot"), fIn = q(".threadfoot input"), fSug = q(".threadfoot .sug");
  foot.onsubmit = (e) => { e.preventDefault(); const t = fIn.value.trim(); if (!t) return; fIn.value = ""; api.answer?.(t); };
  fSug.onclick = (e) => { const b = e.target.closest("button"); if (b) api.answer?.(b.textContent); };
  go("ticket");
  return {
    go,
    get view() { return view; },
    ask(on, sug = []) {
      foot.hidden = !on;
      if (on) {
        fSug.innerHTML = sug.map((s) => `<button type="button">${esc(s)}</button>`).join("");
        fIn.focus({ preventScroll: true });
      }
    },
    gonder(t) {
      const n = document.createElement("div");
      n.className = "row them tmp";
      n.innerHTML = `<i class="av"></i><div class="bub">${esc(t)}</div>`;
      n.querySelector(".av").textContent = initials("");
      thread.append(n); thread.scrollTop = thread.scrollHeight;
    },
    frame(lead, now, status) { if (view === "ticket") drawTicket(lead); else if (view === "crash") drawCrash(now); const s = q(".st"); if (s.textContent !== status) s.textContent = status; },
  };
}
