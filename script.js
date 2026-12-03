const PHONE = "01040647867";
const $ = s => document.querySelector(s);
const FIELDS = [["name","이름"],["phone","연락처"],["addr","주소"],["size","면적(평)"],["freq","청소 주기"],["start","희망 시작일"],["note","요청 사항"]];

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

$("#qf").addEventListener("submit", async e => {
  e.preventDefault();
  const f = e.target, d = Object.fromEntries(new FormData(f));
  const out = $("#result"), btn = $("#sendBtn");
  const okMsg = "정기청소 견적 요청이 접수되었습니다. 확인 후 연락드리겠습니다.";
  if (d.website) { show(out, "ok", okMsg); f.reset(); return; } /* 스팸 방지용 숨김 칸이 채워진 경우 */
  btn.disabled = true;
  btn.textContent = "요청을 처리하고 있습니다...";
  let saved = false;
  if (window.LC && LC.ready) {
    try {
      await LC.insertQuote({
        name: d.name.trim(), phone: d.phone.trim(), addr: d.addr.trim(),
        size: String(d.size).trim(), freq: d.freq,
        start_date: d.start || null, note: (d.note || "").trim() || null
      });
      saved = true;
    } catch (err) { saved = false; }
  }
  btn.disabled = false;
  btn.innerHTML = '견적 요청 보내기 <span>→</span>';
  if (saved) {
    show(out, "ok", okMsg);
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
