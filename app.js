import { SITE, TEXT } from "./config.js";
import { addLetter, getCount, getPage, hasSent, isDemo, TEST } from "./store.js";

const $ = (s) => document.querySelector(s);

/* ---------- 테스트 모드 표시 ---------- */
if (TEST) {
  const t = document.createElement("div");
  t.textContent = "🧪 테스트 모드 (편지 제한 없음)";
  t.style.cssText = "position:fixed;top:58px;left:50%;transform:translateX(-50%);z-index:20;background:#fff;color:#c23b5e;border:2px solid #f6a6c1;border-radius:999px;padding:4px 12px;font-size:.78rem;";
  document.body.appendChild(t);
}

/* ---------- 언어 (한국어 / 영어) ---------- */
const LANG_KEY = "yeojin-lang";
let lang = "ko";
try { lang = localStorage.getItem(LANG_KEY) || ""; } catch {}
if (!TEXT[lang]) lang = (navigator.language || "ko").toLowerCase().startsWith("ko") ? "ko" : "en";
const t = (k) => (TEXT[lang] && TEXT[lang][k]) ?? TEXT.ko[k] ?? k;
let locked = false; // 이미 편지를 보냈는지

function applyLang() {
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-ph]").forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
  $("#openWrite").textContent = t(locked ? "sent" : "write");
  $("#doneTitle").textContent = t("doneTitle");
  document.querySelectorAll("#langToggle button").forEach((b) => b.classList.toggle("on", b.dataset.lang === lang));
  try { localStorage.setItem(LANG_KEY, lang); } catch {}
}
document.querySelectorAll("#langToggle button").forEach((b) =>
  b.addEventListener("click", () => { lang = b.dataset.lang; applyLang(); })
);

/* ---------- 인트로 + 배경음악 ---------- */
const INTRO_MS = 3000; // 선물상자가 열리고 트리가 나오기까지
const intro = $("#intro");
const bgm = $("#bgm");
const toggle = $("#musicToggle");
document.body.classList.add("intro-open");

const TRACKS = (SITE.bgm && (SITE.bgm.tracks || (SITE.bgm.src ? [SITE.bgm.src] : []))) || [];
let hasMusic = TRACKS.length > 0;
let trackIdx = 0;
let failed = 0; // 연속으로 재생에 실패한 곡 수

function setMuteUI(playing) {
  toggle.textContent = playing ? "🔊" : "🔇";
  toggle.classList.toggle("off", !playing);
  toggle.setAttribute("aria-label", playing ? "배경음악 끄기" : "배경음악 켜기");
}

function loadTrack(i) {
  trackIdx = (i + TRACKS.length) % TRACKS.length;
  bgm.src = TRACKS[trackIdx];
}
// 곡이 끝나면 다음 곡으로 (곡이 1개면 같은 곡 반복)
bgm.addEventListener("ended", () => {
  loadTrack(trackIdx + 1);
  bgm.play().catch(() => {});
});
// 파일이 없거나 재생할 수 없는 곡은 건너뛰고, 전부 안 되면 버튼도 숨겨요
bgm.addEventListener("error", () => {
  if (!bgm.src) return;
  if (++failed >= TRACKS.length) { hasMusic = false; toggle.hidden = true; return; }
  loadTrack(trackIdx + 1);
  if (!userPaused) bgm.play().catch(() => {});
});
bgm.addEventListener("playing", () => { failed = 0; });

// 클릭 없이 시작을 시도해요. 브라우저가 막으면(대부분의 폰) 화면을 처음 터치하는 순간 시작해요.
async function tryAutoplay() {
  if (!hasMusic) return;
  bgm.volume = SITE.bgm.volume ?? 0.5;
  loadTrack(0);
  toggle.hidden = false;
  try {
    await bgm.play();
    setMuteUI(true);
  } catch (e) {
    // 파일이 없거나 형식이 안 맞으면 error 이벤트가 처리해요 (자동재생 차단은 NotAllowedError)
    setMuteUI(false);
    const unlock = () => {
      cleanup();
      if (!hasMusic || userPaused) return;
      bgm.play().then(() => setMuteUI(true)).catch(() => {});
    };
    const evs = ["pointerdown", "touchstart", "keydown"];
    const cleanup = () => evs.forEach((e) => document.removeEventListener(e, unlock, true));
    evs.forEach((e) => document.addEventListener(e, unlock, true));
  }
}

let userPaused = false; // 사용자가 직접 끈 경우엔 자동으로 다시 켜지 않음
toggle.addEventListener("click", (e) => {
  e.stopPropagation();
  if (bgm.paused) { userPaused = false; bgm.play().then(() => setMuteUI(true)).catch(() => {}); }
  else { userPaused = true; bgm.pause(); setMuteUI(false); }
});
// 다른 앱/탭으로 나가면 잠시 멈추고, 돌아오면 이어서 재생
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { if (!bgm.paused) { bgm.pause(); bgm.dataset.auto = "1"; } }
  else if (bgm.dataset.auto === "1") { bgm.dataset.auto = ""; bgm.play().catch(() => {}); }
});

tryAutoplay();
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
setTimeout(() => {
  document.body.classList.remove("intro-open");
  intro.remove();
}, reduce ? 1400 : INTRO_MS + 100);

/* ---------- 초기 텍스트 ---------- */
$("#title").textContent = SITE.siteTitle;
document.title = "YEOJIN'S"; // 브라우저 탭 제목

function renderMusic() {
  const wrap = $("#musicCards");
  const pills = $("#doneMusic");
  pills.className = "pills";
  SITE.musicCards.forEach((m) => {
    const card = document.createElement("div");
    card.className = "mcard";
    const em = document.createElement("div"); em.className = "emoji"; em.textContent = m.emoji;
    const h = document.createElement("h3"); h.textContent = m.title;
    const a = document.createElement("a");
    a.className = "pill"; a.href = m.url; a.target = "_blank"; a.rel = "noopener noreferrer";
    a.dataset.i18n = "listen"; a.textContent = t("listen");
    card.append(em, h, a);
    wrap.appendChild(card);

    const pa = document.createElement("a");
    pa.href = m.url; pa.target = "_blank"; pa.rel = "noopener noreferrer";
    pa.textContent = "🎵 " + m.title + " ↗";
    pills.appendChild(pa);
  });
}
renderMusic();

/* ---------- 눈 내리기 ---------- */
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const layer = document.querySelector(".snow-layer");
  for (let i = 0; i < 24; i++) {
    const f = document.createElement("span");
    f.className = "flake";
    f.textContent = "❄";
    f.style.left = Math.random() * 100 + "vw";
    f.style.fontSize = 8 + Math.random() * 12 + "px";
    f.style.animationDuration = 8 + Math.random() * 10 + "s";
    f.style.animationDelay = -Math.random() * 12 + "s";
    f.style.setProperty("--sway", Math.random() * 60 - 30 + "px");
    layer.appendChild(f);
  }
}

/* ---------- 장식 일러스트 (viewBox 64x64) ---------- */
const svg = (inner) => `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;

function snowflake() {
  let arms = "";
  for (let a = 0; a < 6; a++)
    arms += `<g transform="rotate(${a * 60} 32 32)"><path d="M32 32 V7 M32 19 L24.5 11.5 M32 19 L39.5 11.5"/></g>`;
  return svg(`<g stroke="#7fb8e6" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none">${arms}</g>
    <g stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none">${arms}</g>
    <circle cx="32" cy="32" r="6" fill="#fff" stroke="#7fb8e6" stroke-width="2.5"/>`);
}
function gift() {
  return svg(`<rect x="10" y="29" width="44" height="29" rx="5" fill="#f2607f" stroke="#c9405f" stroke-width="2"/>
    <rect x="8" y="21" width="48" height="12" rx="4" fill="#f77b96" stroke="#c9405f" stroke-width="2"/>
    <rect x="28" y="21" width="8" height="37" fill="#fff" opacity=".95"/>
    <path d="M32 21 C24 3 9 9 20 20 Z M32 21 C40 3 55 9 44 20 Z" fill="#fff" stroke="#e3a3b3" stroke-width="1.8" stroke-linejoin="round"/>
    <circle cx="32" cy="21" r="4.2" fill="#fff" stroke="#e3a3b3" stroke-width="1.8"/>
    <circle cx="18" cy="44" r="2" fill="#fff" opacity=".75"/><circle cx="46" cy="49" r="2" fill="#fff" opacity=".75"/><circle cx="19" cy="52" r="1.5" fill="#fff" opacity=".6"/>`);
}
function ribbon() {
  const f = 'fill="#f77fa6" stroke="#d9588a" stroke-width="2" stroke-linejoin="round"';
  return svg(`<path d="M29 36 L17 59 L28 54 L32 61 L35 38 Z" ${f}/>
    <path d="M35 36 L47 59 L36 54 L32 61 Z" ${f}/>
    <path d="M32 31 C22 11 5 15 7 30 C9 43 24 41 32 31 Z" ${f}/>
    <path d="M32 31 C42 11 59 15 57 30 C55 43 40 41 32 31 Z" ${f}/>
    <path d="M13 24 C15 20 19 19 23 21" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".7"/>
    <ellipse cx="32" cy="32" rx="6.5" ry="7.5" fill="#f2578f" stroke="#d9588a" stroke-width="2"/>`);
}
function sock() {
  return svg(`<path d="M38 8 C38 0 48 0 48 8" fill="none" stroke="#f2c14e" stroke-width="3" stroke-linecap="round"/>
    <path d="M17 14 H44 V39 C44 44 47 46 53 48 C60 51 59 61 52 61 H29 C20 61 17 53 17 45 Z" fill="#ef5b72" stroke="#c63f58" stroke-width="2" stroke-linejoin="round"/>
    <rect x="17" y="29" width="27" height="5" fill="#fff" opacity=".85"/>
    <path d="M46 51 C51 52 57 55 56 59 C55 60.5 53.5 61 52 61 H47 C45.5 58 45.5 54 46 51 Z" fill="#fff" opacity=".9"/>
    <rect x="13" y="7" width="35" height="12" rx="6" fill="#fff" stroke="#e7b9c3" stroke-width="2"/>
    <circle cx="25" cy="42" r="2" fill="#fff" opacity=".8"/><circle cx="33" cy="47" r="2" fill="#fff" opacity=".8"/><circle cx="24" cy="53" r="1.6" fill="#fff" opacity=".7"/>`);
}
const ICONS = { snow: snowflake, gift, ribbon, sock };
const iconOf = (id) => (ICONS[id] || ICONS.snow)();

/* ---------- 트리 (한 트리에 10개, 페이지로 넘김) ---------- */
// 트리 안쪽 10개 자리(%) — 위에서부터 1·2·3·4개 줄
const SLOTS = [
  [50, 42],
  [42, 53], [58, 53],
  [35, 64], [50, 64], [65, 64],
  [28, 75], [43, 75], [57, 75], [72, 75],
];
const PER = SLOTS.length;

const orn = $("#ornaments");
let total = 0, page = 0, renderToken = 0;
const pageCount = () => Math.max(1, Math.ceil(total / PER));

function sparkle(x, y) {
  for (let k = 0; k < 10; k++) {
    const sp = document.createElement("span");
    sp.className = "sparkle";
    sp.style.left = x + "%";
    sp.style.top = y + "%";
    const a = (Math.PI * 2 * k) / 10;
    sp.style.setProperty("--dx", Math.cos(a) * 36 + "px");
    sp.style.setProperty("--dy", Math.sin(a) * 36 + "px");
    orn.appendChild(sp);
    setTimeout(() => sp.remove(), 900);
  }
}

const frac = (x) => x - Math.floor(x);
const rnd = (a, b) => frac(Math.sin(a * 12.9898 + b * 78.233) * 43758.5453);

// 편지가 온 순서대로 자리를 정해요. 같은 종류끼리 최대한 멀리 떨어지도록 고르고,
// 계산이 편지 순서에만 의존해서 누가 봐도 같은 배치예요 (새 편지가 와도 기존 장식은 안 움직여요).
function layoutPage(items) {
  const free = new Set(SLOTS.map((_, i) => i));
  const placed = [];
  const dist = (a, b) => Math.hypot(SLOTS[a][0] - SLOTS[b][0], (SLOTS[a][1] - SLOTS[b][1]) * 1.22);
  return items.map((it) => {
    let best = -1, bestScore = -Infinity;
    free.forEach((s) => {
      let same = 40, any = 40;
      placed.forEach((p) => {
        const d = dist(s, p.slot);
        if (d < any) any = d;
        if (p.paper === it.paper && d < same) same = d;
      });
      const score = same * 2 + any + rnd(it.seq, s) * 7; // 마지막 항: 약간의 무작위
      if (score > bestScore) { bestScore = score; best = s; }
    });
    free.delete(best);
    placed.push({ slot: best, paper: it.paper });
    return best;
  });
}

function addOrnament({ seq, paper }, slot, idx, isNew) {
  const [bx, by] = SLOTS[slot];
  // 자리마다 살짝 흔들어서 줄 맞춘 느낌을 없애요
  const x = bx + (rnd(slot, 3) - 0.5) * 3;
  const y = by + (rnd(slot, 7) - 0.5) * 2.4;
  const d = document.createElement("div");
  d.className = "env" + (isNew ? " new" : "");
  d.style.left = x + "%";
  d.style.top = y + "%";
  d.style.setProperty("--r", Math.round((rnd(slot, 11) - 0.5) * 36) + "deg");
  d.style.animationDelay = isNew ? "0s" : idx * 60 + "ms";
  d.innerHTML = iconOf(paper);
  orn.appendChild(d);
  if (isNew) sparkle(x, y);
}

function updatePager() {
  $("#pageLabel").textContent = `${page + 1} / ${pageCount()}`;
  $("#prevTree").disabled = page <= 0;
  $("#nextTree").disabled = page >= pageCount() - 1;
}

async function renderPage(animateSeq = 0) {
  const token = ++renderToken;
  updatePager();
  let items = [];
  try { items = await getPage(page, PER); } catch (e) { console.error(e); }
  if (token !== renderToken) return; // 더 최신 요청이 있으면 무시
  orn.innerHTML = "";
  items.sort((a, b) => a.seq - b.seq);
  const slots = layoutPage(items);
  items.forEach((it, i) => addOrnament(it, slots[i], i, it.seq === animateSeq));
}

$("#prevTree").addEventListener("click", () => { if (page > 0) { page--; renderPage(); } });
$("#nextTree").addEventListener("click", () => { if (page < pageCount() - 1) { page++; renderPage(); } });

async function loadTree() {
  try {
    total = await getCount();
  } catch (e) {
    console.error(e);
    total = 0;
  }
  page = pageCount() - 1; // 가장 최근 트리부터 보여줌
  renderPage();
}
loadTree();

/* ---------- 스크래치 카드 ---------- */
const canvas = $("#scratch");
const ctx = canvas.getContext("2d", { willReadFrequently: true });
const revealBtn = $("#revealBtn");
let scratching = false, revealed = false, moves = 0;

function resetScratch() {
  revealed = false;
  canvas.style.transition = "";
  canvas.classList.remove("gone");
  revealBtn.hidden = false;
  const r = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.max(1, Math.round(r.width * dpr));
  canvas.height = Math.max(1, Math.round(r.height * dpr));
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.globalCompositeOperation = "source-over";
  const g = ctx.createLinearGradient(0, 0, r.width, r.height);
  g.addColorStop(0, "#e9d9ee"); g.addColorStop(.35, "#f8f1fb");
  g.addColorStop(.6, "#d9c6e4"); g.addColorStop(1, "#efe2f5");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, r.width, r.height);
  ctx.fillStyle = "rgba(255,255,255,.55)";
  for (let i = 0; i < 40; i++) ctx.fillRect(Math.random() * r.width, Math.random() * r.height, 2, 2);
  ctx.fillStyle = "#9b6aa8";
  ctx.font = "16px 'Jua', 'Gowun Dodum', sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(t("scratch"), r.width / 2, r.height / 2);
  ctx.globalCompositeOperation = "destination-out";
}

function pos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}
function scratchAt(e) {
  const { x, y } = pos(e);
  ctx.beginPath();
  ctx.arc(x, y, 20, 0, Math.PI * 2);
  ctx.fill();
  if (++moves % 6 === 0) checkCleared();
}
function checkCleared() {
  if (revealed) return;
  const { width: w, height: h } = canvas;
  const data = ctx.getImageData(0, 0, w, h).data;
  let clear = 0, total = 0;
  for (let i = 3; i < data.length; i += 4 * 40) { total++; if (data[i] < 40) clear++; }
  if (clear / total > 0.5) reveal();
}
function reveal() {
  revealed = true;
  canvas.classList.add("gone");
  revealBtn.hidden = true;
}
canvas.addEventListener("pointerdown", (e) => { scratching = true; canvas.setPointerCapture(e.pointerId); scratchAt(e); });
canvas.addEventListener("pointermove", (e) => { if (scratching) scratchAt(e); });
["pointerup", "pointercancel"].forEach((t) => canvas.addEventListener(t, () => { scratching = false; checkCleared(); }));
revealBtn.addEventListener("click", reveal);

/* ---------- 메시지 다시 보기 ---------- */
const MSG_KEY = "yeojin-msg";
const saveMsg = (t) => { try { localStorage.setItem(MSG_KEY, t); } catch {} };
const loadMsg = () => { try { return localStorage.getItem(MSG_KEY); } catch { return null; } };

function showDone(msg, withScratch) {
  $("#doneTitle").textContent = t("doneTitle");
  const isImg = /\.(png|jpe?g|webp|gif)$/i.test(msg);
  const box = $("#randomMsg");
  box.textContent = "";
  let ready = Promise.resolve();
  if (isImg) {
    const img = new Image();
    img.className = "msg-img";
    img.alt = `${SITE.artistName}이의 한마디`;
    ready = new Promise((res) => { img.onload = img.onerror = res; });
    img.src = msg;
    box.appendChild(img);
  } else {
    box.textContent = msg;
  }
  open(doneModal);
  if (withScratch) {
    resetScratch();
    // 이미지가 뜨면 말풍선 크기가 바뀌니까 스크래치 막을 다시 맞춰요
    if (isImg) ready.then(() => { if (!revealed) resetScratch(); });
  } else {
    // 다시 볼 때는 긁지 않고 바로 보여줌
    revealed = true;
    canvas.style.transition = "none";
    canvas.classList.add("gone");
    revealBtn.hidden = true;
  }
}
$("#reviewBtn").addEventListener("click", () => {
  const m = loadMsg();
  if (m) showDone(m, false);
});

/* ---------- 1기기 1통 ---------- */
function lockWrite() {
  const b = $("#openWrite");
  locked = true;
  b.disabled = true;
  b.textContent = t("sent");
  b.style.opacity = ".6";
  b.style.cursor = "default";
  if (loadMsg()) $("#reviewBtn").hidden = false;
}
hasSent().then((sent) => { if (sent) lockWrite(); });

/* ---------- 모달 ---------- */
const writeModal = $("#writeModal");
const doneModal = $("#doneModal");
const open = (m) => { m.hidden = false; document.body.style.overflow = "hidden"; };
const close = (m) => { m.hidden = true; document.body.style.overflow = ""; };

$("#openWrite").addEventListener("click", () => open(writeModal));
document.querySelectorAll("[data-close]").forEach((b) =>
  b.addEventListener("click", () => { close(writeModal); close(doneModal); })
);
[writeModal, doneModal].forEach((m) =>
  m.addEventListener("click", (e) => { if (e.target === m) close(m); })
);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { close(writeModal); close(doneModal); }
});

/* ---------- 편지지 선택 ---------- */
let paper = SITE.papers[0].id;
const papersEl = $("#papers");
SITE.papers.forEach((p, idx) => {
  const b = document.createElement("button");
  b.type = "button";
  b.className = p.id + (idx === 0 ? " sel" : "");
  const ic = document.createElement("span");
  ic.className = "pi";
  ic.innerHTML = iconOf(p.id);
  const nm = document.createElement("span");
  nm.dataset.i18n = "paper_" + p.id;
  nm.textContent = t("paper_" + p.id);
  b.append(ic, nm);
  b.addEventListener("click", () => {
    paper = p.id;
    papersEl.querySelectorAll("button").forEach((x) => x.classList.remove("sel"));
    b.classList.add("sel");
    $("#paperPreview").className = "paper " + p.id;
  });
  papersEl.appendChild(b);
});

$("#content").addEventListener("input", (e) => { $("#len").textContent = e.target.value.length; });

/* ---------- 편지 보내기 ---------- */
let lastIdx = -1;
$("#letterForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const err = $("#formError");
  err.hidden = true;
  const nickname = $("#nickname").value.trim().slice(0, SITE.maxNickname);
  const content = $("#content").value.trim().slice(0, SITE.maxContent);
  if (!nickname || !content) { err.textContent = t("needBoth"); err.hidden = false; return; }

  const btn = $("#submitBtn");
  btn.disabled = true;
  btn.textContent = t("sending");
  try {
    await addLetter({ nickname, content, paper });
    // 랜덤 메시지 (직전과 같은 메시지는 피함)
    let n;
    do { n = Math.floor(Math.random() * SITE.randomMessages.length); }
    while (SITE.randomMessages.length > 1 && n === lastIdx);
    lastIdx = n;
    const msg = SITE.randomMessages[n];
    saveMsg(msg);
    $("#letterForm").reset();
    $("#len").textContent = "0";
    close(writeModal);
    showDone(msg, true);
    if (!TEST) lockWrite();
    total = await getCount();
    page = pageCount() - 1;
    renderPage(total); // 새로 달린 장식이 있는 트리로 이동 + 반짝임
  } catch (ex) {
    console.error(ex);
    if (ex.message === "already-sent") {
      lockWrite();
      close(writeModal);
      return;
    }
    err.textContent = t("fail");
    err.hidden = false;
  } finally {
    btn.disabled = false;
    btn.textContent = t("submit");
  }
});

applyLang();

if (isDemo) console.info("데모 모드: Firebase 설정 전이라 이 브라우저에만 저장돼요.");
