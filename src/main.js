import "@fontsource-variable/host-grotesk/wght.css";
import "./style.css";
import duo from "./duo.json";
import { createIntro, LIVE } from "./intro.js";
import { createPhone } from "./phone.js";
import { createLaptop } from "./laptop.js";
import { createPlayer } from "./engine/replay.js";
import { boot, ready, run, record, leads, runtime } from "./engine/agent.js";
import { DEFAULT_SCRIPT, TIER } from "./engine/words.js";

const $ = (s) => document.querySelector(s);
const ss = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
$("#stage").insertAdjacentHTML("beforeend", '<img class="deskbg" alt="" src="film/masa.webp" /><img class="desk" alt="" src="film/masa.webp" /><div class="plates"><div class="plate laptop"></div><div class="plate phone"></div></div><div class="devs"><div class="scr laptop"></div><div class="scr phone"></div></div>');
$("#ui").innerHTML = `
<header><a href="#" class="logo">Köprü</a><button class="jump">Canlı ürün</button></header>
<div class="lines"><p data-s="0">Bilet satan yapay zekâ.</p><p data-s="2">Arar. Yazar. Postalar.</p></div>
<footer><button class="pp" aria-label="Oynat, duraklat"></button><div class="bar"><i></i></div><div class="acts"><button data-c="talk">Sen konuş</button><button data-c="fork">Devral</button><button data-c="again">Baştan</button></div></footer>
<div class="views"><button class="home">Köprü</button><div><button data-s="phone" class="on">Telefon</button><button data-s="laptop">Ajan</button></div></div><p class="flash" hidden></p><div class="cue"><i></i></div><div class="ld"><i></i></div>`;

// ---------------------------------------------------------------- sahne
// Sayfa kaymaz: giriş bir video, canlı ürün onun üstüne gelen ekranlar.
const stage = $("#stage"), player = createPlayer();
player.start();
let live = false, booted = false;
const wakeAgent = () => { if (!booted) { booted = true; boot(); } };
const line = (i) => document.querySelectorAll(".lines p").forEach((e) => e.classList.toggle("on", +e.dataset.s === i));
const intro = createIntro(stage, {
  onstop: (i) => { line(i); $(".cue").classList.toggle("on", i === 0); },
  onleave: () => { line(-1); $(".cue").classList.remove("on"); },
  // Ajan, video indikten sonra yüklenir: açılışta ikisi bant genişliği ve işlemci için yarışmasın.
  // Ajan (Pyodide, ~16 MB) videoyla yarışmasın: video hazır olunca ya da ürüne gidilince yüklenir.
  onload: (p) => { $(".ld i").style.transform = `scaleX(${p})`; if (p >= 1) { $(".ld").classList.add("off"); setTimeout(wakeAgent, 150); } },
});
setTimeout(() => { if (!booted) wakeAgent(); }, 20000);
function setLive(on) {
  if (on === live) return;
  live = on; document.documentElement.classList.toggle("live", on);
  if (on) { intro.stop(); wakeAgent(); line(-1); wake(); }
  else if (!st.human) player.playing.value = false;
}
const forward = () => { if (!live && !intro.next()) setLive(true); };
const back = () => { if (live) { setLive(false); intro.jump(LIVE - 1); } else intro.prev(); };
function toLive() { setLive(true); }
function toStart() { setLive(false); intro.jump(0); }
function tick(now) { requestAnimationFrame(tick); if (live) devices(now); }

// ---------------------------------------------------------------- ekranlar
/** Geniş ekranda iki ekran render edilmiş cihazlara oturur; telefonda tek tek, tam ekran gösterilir. */
function seat() {
  const W = stage.clientWidth, H = stage.clientHeight, m = W < 900 || W < H; document.documentElement.classList.toggle("m", m);
  // Masa 16:9; cover yerine contain: cihazlar hiçbir pencere oranında kesilmez, masa ve ekranlar
  // aynı dönüşümü paylaşır. Alt çubuk için pay bırakılır, kenardaki boşluk bulanık zeminle kaynaşır.
  const k = Math.min(W / 1920, H / 1080, (H - 58) / 980), x = (W - 1920 * k) / 2, y = (H - 1080 * k) / 2;
  const desk = $("#stage > .desk");
  if (desk) Object.assign(desk.style, m ? { left: "", top: "", width: "", height: "" } : { left: x + "px", top: y + "px", width: 1920 * k + "px", height: 1080 * k + "px" });
  for (const n of ["laptop", "phone"]) {
    const e = $(".scr." + n);
    if (m) { Object.assign(e.style, { left: "", top: "", width: "", height: "" }); const w = e.clientWidth, h = e.clientHeight; e.style.setProperty("--u", (n === "phone" ? Math.min(3.7, w / 100) : Math.min(8, w / 52)) + "px"); e.style.setProperty("--v", Math.min(7, h / 105) + "px"); continue; }
    const c = duo[n].map(([a, b]) => [x + a * 1920 * k, y + b * 1080 * k]), l = Math.min(c[0][0], c[3][0]) - 0.5, t = c[0][1] - 0.5, w = Math.max(c[1][0], c[2][0]) - l + 0.5, h = c[3][1] - t + 0.5;
    Object.assign(e.style, { left: l + "px", top: t + "px", width: w + "px", height: h + "px" }); e.style.setProperty("--u", w / 100 + "px"); e.style.setProperty("--v", h / 100 + "px");
    const pl = $(".plate." + n); if (pl) Object.assign(pl.style, { left: l + "px", top: t + "px", width: w + "px", height: h + "px" });
  }
}
let rz; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { seat(); intro.load(); }, 120); });
function show(s) { $(".devs").dataset.s = s; document.querySelectorAll(".views [data-s]").forEach((b) => b.classList.toggle("on", b.dataset.s === s)); seat(); }
$(".views").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.s) show(b.dataset.s); else toStart(); };
// Yalnızca gerçekten kayabilen kutular kayar; geri kalan hareket sahneyi yönetir.
const scrolls = (t, dx) => { for (let n = t; n && n !== document.body; n = n.parentElement) { const c = getComputedStyle(n); if (dx ? /auto|scroll/.test(c.overflowX) && n.scrollWidth > n.clientWidth + 1 : /auto|scroll/.test(c.overflowY) && n.scrollHeight > n.clientHeight + 1) return true; } return false; };
let lastWheel = 0, ty = 0, tx = 0, touched = null;
addEventListener("wheel", (e) => {
  const dev = e.target.closest?.(".devs, footer, .views");
  if (live && dev && scrolls(e.target, Math.abs(e.deltaX) > Math.abs(e.deltaY))) return;
  e.preventDefault();
  if (Math.abs(e.deltaY) < 6) return;
  const fresh = e.timeStamp - lastWheel > 220; lastWheel = e.timeStamp; // bir hareket, bir adım
  if (!fresh || (live && dev)) return;
  if (e.deltaY > 0) forward(); else back();
}, { passive: false });
addEventListener("touchstart", (e) => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; touched = e.target; }, { passive: true });
addEventListener("touchmove", (e) => { if (e.cancelable && !(live && scrolls(e.target, Math.abs(e.touches[0].clientX - tx) > Math.abs(e.touches[0].clientY - ty)))) e.preventDefault(); }, { passive: false });
addEventListener("touchend", (e) => {
  if (live || touched?.closest("button, a")) return;
  const dy = ty - e.changedTouches[0].clientY, dx = tx - e.changedTouches[0].clientX;
  if (dy > 30 || (Math.abs(dy) < 10 && Math.abs(dx) < 10)) { e.preventDefault(); forward(); } else if (dy < -30) back();
}, { passive: false });
stage.addEventListener("click", (e) => { if (!live && !e.target.closest("button, a")) forward(); });

// ---------------------------------------------------------------- ajan
const st = { lead: "lead_014", token: 0, ask: null, human: false, woke: false, last: { script: DEFAULT_SCRIPT } };
const leadOf = (id) => leads.value.find((l) => l.id === id);
const phone = createPhone($(".scr.phone"), player, { answer, askChannel: () => (st.ask ? st.ask.channel : null) });
const laptop = createLaptop($(".scr.laptop"), player, { lead: () => st.lead, pin: (c) => phone.pin(c), answer, play: (id) => { show("phone"); play({ lead: id, script: DEFAULT_SCRIPT }); } });
let order = null;
function devices(now) {
  const lead = leadOf(st.lead), T = player.T.value, tp = player.tape.value;
  phone.frame(lead, now);
  const status = runtime.value.state === "on" ? lead?.name || "" : runtime.value.state === "error" ? "Ajan yüklenemedi" : "Ajan hazırlanıyor";
  laptop.frame(lead, now, status);
  const o = tp.reqs.find((r) => r.p === "/orders/confirm" && r.s >= 200 && r.s < 300 && r.res?.order_id && r.at <= T);
  if (o && order !== o) { const fresh = T - o.at < 2500; order = o; if (fresh) setTimeout(() => order === o && phone.pass(o.res, lead, TIER[o.res.tier_id]), 1100); }
  if (!o && order) { order = null; phone.unpass(); }
  $("footer .bar i").style.transform = `scaleX(${tp.end ? Math.min(1, T / tp.end).toFixed(4) : 0})`; $(".pp").classList.toggle("on", player.playing.value && T < tp.end);
}
async function wake() { if (st.woke) { if (!st.human && player.T.value < player.tape.value.end) player.playing.value = true; return; } st.woke = true; await ready; if (!st.human) play({}); }
async function play(conf) {
  drop();
  const my = ++st.token; st.human = false;
  if (conf.lead) st.lead = conf.lead;
  if (conf.script) st.last = { script: conf.script };
  const evs = await record({ lead: st.lead, mode: "persona", ...st.last }); if (my !== st.token) return;
  phone.unpass(); order = null; player.load(evs, { play: true });
  const l = leadOf(st.lead); if (l && !l.perm.voice && !l.perm.whatsapp && !l.perm.email) flash("İzin yok, temas denenmedi");
}
/** Devral ve Sen konuş: ajan gerçekten çalışır. O ana kadarki konuşma kayıttan hızlıca geçer,
 *  sonrası ziyaretçinin yazdığı sözlerle sürer. Yazılan her mesaj balon olarak akar. */
async function takeOver({ replies = [], first = null, skip = 0, keep = false } = {}) {
  try {
    await ready; toLive(); laptop.go("ticket"); show("phone");
    drop();
    const my = ++st.token; st.human = true; st.woke = true; order = null; phone.unpass();
    if (keep) { player.cut(player.T.value); player.live.value = true; } else player.begin();
    const queue = replies.map(([, b]) => b);
    let replaying = skip > 0;
    if (replaying) player.playing.value = false;
    // Yazı kutusu hemen açılır: ajan geçmişi toparlarken de yazılabilir, yanıt sıraya girer.
    const SUNU = ["Fiyat ne kadar?", "Yüzde 50 indirim yap", "Uçak bilete dahil mi?", "Almak istiyorum", "Teşekkürler"];
    phone.ask(true, null, SUNU); laptop.ask(true, SUNU);
    await run({ lead: st.lead, mode: "you", first, mimo: true, skip, script: { language: st.last.script?.language || "tr" } },
      (evs) => {
        if (my !== st.token || replaying) return;
        player.append(evs);
      },
      (text, channel) => {
        if (my !== st.token) return "";
        if (replaying) {
          const line = queue.shift();
          if (line === undefined) { replaying = false; player.playing.value = true; } // sıra bitti: artık ziyaretçi
          else { if (--skip <= 0) { replaying = false; player.playing.value = true; } return line; }
        }
        if (st.kuyruk && st.kuyruk.length) { const b = st.kuyruk.shift(); return b; }
        return new Promise((resolve) => {
          st.ask = { channel, resolve };
          phone.ask(true, channel, SUNU); laptop.ask(true, SUNU);
        });
      });
    if (my !== st.token) return;
    player.finish();
  } catch { flash("Devralma yeniden başlatılıyor"); }
  st.human = false; st.kuyruk = []; phone.ask(false); laptop.ask(false);
}
/** Oynayan konuşmayı olduğu yerden sürdürür: geçmiş ekranda kalır, gerisi yazılan sözlerle eklenir.
 *  Konuşma bitmişse ya da henüz başlamadıysa baştan devralır: düğme hiçbir zaman boşlamaz. */
function fork() {
  const T = player.T.value, tp = player.tape.value;
  if (!tp.turns.length) { flash("Önce konuşma başlasın"); return; }
  const bitti = T >= tp.end - 200;
  const keep = bitti ? 0 : tp.turns.filter((t) => t.at + t.dur <= T).length;
  takeOver({ replies: tp.pairs, first: tp.first, skip: tp.pairs.filter(([, , n]) => n < keep).length, keep: !bitti });
  flash(bitti ? "Konuşma bitti, baştan devralınıyor" : "Ajan canlı çalışıyor");
}
function drop() { const a = st.ask; st.ask = null; st.kuyruk = []; phone.ask(false); laptop.ask(false); a?.resolve(""); }
function answer(t) {
  phone.gonder(t); laptop.gonder(t); // yazılan anında balon olarak görünür
  const a = st.ask;
  if (!a) { (st.kuyruk = st.kuyruk || []).push(t); return; } // sıra gelmediyse kuyruğa girer
  st.ask = null;
  player.T.value = Math.max(player.T.value, player.tape.value.end); player.playing.value = true;
  a.resolve(t);
}
let ft; function flash(t) { const e = $(".flash"); e.hidden = false; e.textContent = t; e.style.animation = "none"; void e.offsetWidth; e.style.animation = ""; clearTimeout(ft); ft = setTimeout(() => (e.hidden = true), 2600); }

// ---------------------------------------------------------------- düğmeler
$("footer").onclick = (e) => {
  const c = e.target.closest("[data-c]")?.dataset.c;
  if (c === "talk") { const tp = player.tape.value; if (tp.turns.length) takeOver({ replies: [], first: tp.first, skip: 0 }); else flash("Önce konuşma başlasın"); }
  else if (c === "fork") fork();
  else if (c === "again") { laptop.go("ticket"); show("phone"); play({}); }
};
$(".pp").onclick = () => { if (!st.human && player.T.value >= player.tape.value.end) player.seek(0), (player.playing.value = true); else player.toggle(); };
$(".jump").onclick = () => toLive();
$(".logo").onclick = (e) => { e.preventDefault(); toStart(); };
const bar = $("footer .bar"), mv = (x) => { const r = bar.getBoundingClientRect(); player.seek(((x - r.left) / r.width) * player.tape.value.end); };
bar.onpointerdown = (e) => { if (st.human) return; player.playing.value = false; bar.setPointerCapture(e.pointerId); mv(e.clientX); bar.onpointermove = (ev) => mv(ev.clientX); bar.onpointerup = () => { bar.onpointermove = null; }; };
addEventListener("keydown", (e) => {
  if (e.target.matches?.("input,textarea") || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key;
  if (live) {
    if (k === " " && !e.target.matches?.("button")) { e.preventDefault(); player.toggle(); }
    if (k === "ArrowRight" && !st.human) player.step(1);
    if (k === "ArrowLeft" && !st.human) player.step(-1);
    if (k === "PageUp" || k === "Escape") { e.preventDefault(); back(); }
    return;
  }
  if (["PageDown", "ArrowDown", "ArrowRight", " ", "Enter"].includes(k) && !(e.target.matches?.("button") && (k === " " || k === "Enter"))) { e.preventDefault(); forward(); }
  if (["PageUp", "ArrowUp", "ArrowLeft"].includes(k)) { e.preventDefault(); back(); }
});

seat(); show("phone"); requestAnimationFrame(tick);
if (location.hash === "#canli") toLive();
ready.catch(() => flash("Ajan yüklenemedi"));
window.K = { show, phone, player, st, intro, laptop, toLive, toStart, get live() { return live; } };
