const PHONE = "01040647867";
const $ = s => document.querySelector(s);
const FIELDS = [["name","이름"],["phone","연락처"],["addr","주소"],["size","면적(평)"],["freq","청소 주기"],["start","희망 시작일"],["note","요청 사항"]];
let db = null, me = null, items = [], unsub = null;

/* 테마: 기본값은 시스템 설정을 따르며, 사용자가 원하면 라이트/다크로 고정할 수 있습니다. */
const themeModes = ["system", "light", "dark"];
const themeNames = {system:"시스템", light:"라이트", dark:"다크"};
const themeIcons = {system:"☼", light:"☀", dark:"☾"};
const themeMedia = window.matchMedia("(prefers-color-scheme: dark)");
function applyTheme(mode) {
  if (!themeModes.includes(mode)) mode = "system";
  if (mode === "system") document.documentElement.removeAttribute("data-theme");
  else document.documentElement.setAttribute("data-theme", mode);
  const dark = mode === "dark" || (mode === "system" && themeMedia.matches);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = dark ? "#101715" : "#f7f8fa";
  const btn = $("#themeBtn");
  if (btn) {
    btn.innerHTML = themeIcons[mode] + ' <span>' + themeNames[mode] + '</span>';
    btn.setAttribute("aria-label", "테마 설정: " + themeNames[mode] + " 모드. 눌러서 변경");
    btn.title = "테마 설정 변경";
  }
}
let themeMode = "system";
try { themeMode = localStorage.getItem("lineclean-theme") || "system"; } catch (_) {}
applyTheme(themeMode);
$("#themeBtn").addEventListener("click", () => {
  themeMode = themeModes[(themeModes.indexOf(themeMode) + 1) % themeModes.length];
  try { localStorage.setItem("lineclean-theme", themeMode); } catch (_) {}
  applyTheme(themeMode);
});
if (themeMedia.addEventListener) themeMedia.addEventListener("change", () => { if (themeMode === "system") applyTheme("system"); });
else if (themeMedia.addListener) themeMedia.addListener(() => { if (themeMode === "system") applyTheme("system"); });

function show(el, cls, html){ el.hidden = false; el.className = "msg " + cls; el.innerHTML = html; }
function plainText(d){ return "[라인앤클린 정기청소 견적 요청]\n" + FIELDS.map(([k,l]) => l + ": " + (d[k] || "-")).join("\n"); }
function esc(s){ return String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }

(async () => {
  try {
    const user = await claude.use("user");
    db = await claude.use("db");
    if (user && db) {
      me = await user.id();
      if (await user.canEdit()) $("#adminBtn").hidden = false;
    }
  } catch (e) { db = null; }
})();

$("#qf").addEventListener("submit", async e => {
  e.preventDefault();
  const f = e.target, d = Object.fromEntries(new FormData(f));
  d.id = "q" + Date.now().toString(36); d.createdAt = Date.now(); d.status = "new";
  const out = $("#result"), btn = $("#sendBtn");
  btn.disabled = true;
  btn.textContent = "요청을 처리하고 있습니다...";
  let saved = false;
  if (db && me) {
    try {
      const ref = db.collection("quotes").doc(me);
      const snap = await ref.get();
      const prev = snap.exists ? (snap.data().items || []) : [];
      await ref.set({ items: [d, ...prev] });
      saved = true;
    } catch (err) { saved = false; }
  }
  btn.disabled = false;
  btn.innerHTML = '견적 요청 보내기 <span>→</span>';
  if (saved) {
    show(out, "ok", "정기청소 견적 요청이 접수되었습니다. 확인 후 연락드리겠습니다.");
    f.reset();
  } else {
    const text = plainText(d);
    show(out, "fb", "요청을 사이트에 저장하지 못했습니다. 아래 버튼으로 문자 내용을 보내 주시거나 전화로 문의해 주세요." +
      '<div class="row"><a class="btn primary" id="smsLink" href="sms:' + PHONE + '?body=' + encodeURIComponent(text) + '">문자로 보내기</a>' +
      '<button class="btn ghost" id="copyBtn" type="button">내용 복사</button>' +
      '<a class="btn ghost" href="tel:' + PHONE + '">전화하기</a></div>');
    $("#copyBtn").onclick = async () => {
      try { await navigator.clipboard.writeText(text); $("#copyBtn").textContent = "복사됨"; }
      catch (_) { $("#copyBtn").textContent = "복사할 수 없습니다"; }
    };
  }
});

function render(){
  const list = $("#list");
  const open = items.filter(i => i.status !== "done").length;
  $("#count").textContent = "전체 " + items.length + "건 · 미확인 " + open + "건";
  if (!items.length) { list.innerHTML = '<div class="msg">아직 접수된 요청이 없습니다.</div>'; return; }
  list.innerHTML = items.map(i => {
    const dt = new Date(i.createdAt).toLocaleString("ko-KR");
    const rows = FIELDS.map(([k,l]) => i[k] ? "<dt>" + l + "</dt><dd>" + esc(i[k]) + "</dd>" : "").join("");
    return '<article class="q' + (i.status === "done" ? " done" : "") + '"><div class="top"><span>' + esc(dt) + '</span>' +
      '<button class="btn ghost" data-uid="' + esc(i.uid) + '" data-id="' + esc(i.id) + '">' + (i.status === "done" ? "미확인으로 되돌리기" : "확인 완료") + '</button></div>' +
      '<h3>' + esc(i.name || "") + '</h3><dl>' + rows + '</dl></article>';
  }).join("");
}

function startAdmin(){
  if (!db || unsub) return;
  const timer = setTimeout(() => { $("#count").textContent = "불러오는 데 시간이 걸리고 있습니다."; }, 10000);
  unsub = db.collection("quotes").onSnapshot(snap => {
    clearTimeout(timer);
    items = [];
    snap.docs.forEach(doc => (doc.data().items || []).forEach(i => items.push({ ...i, uid: doc.id })));
    items.sort((a, b) => b.createdAt - a.createdAt);
    render();
  }, () => { clearTimeout(timer); $("#count").textContent = "목록을 불러오지 못했습니다. 관리자 계정으로 열었는지 확인해 주세요."; });
}

$("#adminBtn").onclick = () => { $("#site").style.display = "none"; $("#admin").style.display = "block"; startAdmin(); };
$("#backBtn").onclick = () => { $("#admin").style.display = "none"; $("#site").style.display = "block"; };
$("#list").addEventListener("click", async e => {
  const b = e.target.closest("button[data-id]"); if (!b) return;
  const uid = b.dataset.uid, id = b.dataset.id;
  const mine = items.filter(i => i.uid === uid).map(({ uid: _u, ...r }) => r.id === id ? { ...r, status: r.status === "done" ? "new" : "done" } : r);
  try { await db.collection("quotes").doc(uid).set({ items: mine }); } catch (_) { alert("상태를 바꾸지 못했습니다."); }
});


/* 스크롤 시 요소가 부드럽게 디졸브되며 나타나는 효과 */
(function initScrollDissolve() {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion || !("IntersectionObserver" in window)) return;

  const revealTargets = [
    ".hero-copy", ".hero-art",
    ".section-heading", ".service-card",
    ".process-list li", ".quote-intro", ".quote-form",
    ".footer-business", ".site-footer .copy"
  ];
  const elements = document.querySelectorAll(revealTargets.join(","));
  elements.forEach((el, index) => {
    el.classList.add("reveal-on-scroll");
    if (el.classList.contains("service-card")) {
      el.style.setProperty("--reveal-delay", (index % 3) * 100 + "ms");
    } else if (el.matches(".process-list li")) {
      el.style.setProperty("--reveal-delay", (index % 3) * 110 + "ms");
    }
  });

  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      obs.unobserve(entry.target);
    });
  }, {
    threshold: 0.12,
    rootMargin: "0px 0px -45px 0px"
  });

  elements.forEach(el => observer.observe(el));
})();

document.getElementById("yr").textContent = new Date().getFullYear();
