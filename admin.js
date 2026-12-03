(function () {
  const $ = s => document.querySelector(s);
  const STATUS = { new: "신규", contacted: "상담중", done: "완료" };
  let items = [], filter = "new", loaded = false;

  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const digits = s => String(s || "").replace(/[^0-9+]/g, "");

  function when(iso) {
    const d = new Date(iso), diff = (Date.now() - d.getTime()) / 1000;
    const abs = d.toLocaleString("ko-KR", { month: "long", day: "numeric", hour: "numeric", minute: "2-digit" });
    let rel = "";
    if (diff < 60) rel = "방금 전";
    else if (diff < 3600) rel = Math.floor(diff / 60) + "분 전";
    else if (diff < 86400) rel = Math.floor(diff / 3600) + "시간 전";
    else if (diff < 86400 * 7) rel = Math.floor(diff / 86400) + "일 전";
    return abs + (rel ? " · " + rel : "");
  }

  function toLogin() { location.replace("login.html"); }
  const reveal = () => document.documentElement.classList.remove("chk");

  function render() {
    const c = { new: 0, contacted: 0, done: 0 };
    items.forEach(i => { if (c[i.status] != null) c[i.status]++; });
    $("#nNew").textContent = c.new; $("#nContacted").textContent = c.contacted; $("#nDone").textContent = c.done; $("#nAll").textContent = items.length;
    document.querySelectorAll(".stat").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.filter === filter)));
    document.title = (c.new ? "(" + c.new + ") " : "") + "견적 요청 관리 | 라인앤클린";

    const q = ($("#search").value || "").trim().toLowerCase(), qd = digits(q);
    const shown = items.filter(i => {
      if (filter !== "all" && i.status !== filter) return false;
      if (!q) return true;
      const hay = [i.name, i.addr, i.note, i.memo].join(" ").toLowerCase();
      return hay.includes(q) || (qd.length >= 3 && digits(i.phone).includes(qd));
    });

    const list = $("#list");
    if (!items.length) {
      list.innerHTML = '<div class="adm-empty"><b>아직 접수된 견적 요청이 없습니다.</b><p>홈페이지에서 견적 요청이 들어오면 이곳에 표시됩니다.</p></div>';
      return;
    }
    if (!shown.length) {
      list.innerHTML = '<div class="adm-empty"><b>조건에 맞는 요청이 없습니다.</b><p>다른 상태를 선택하거나 검색어를 지워 보세요.</p></div>';
      return;
    }
    list.innerHTML = shown.map(i => {
      const tel = digits(i.phone);
      const seg = Object.keys(STATUS).map(k =>
        '<button type="button" data-act="status" data-id="' + esc(i.id) + '" data-val="' + k + '" aria-pressed="' + (i.status === k) + '">' + STATUS[k] + '</button>').join("");
      return '<article class="req" data-status="' + esc(i.status) + '">' +
        '<header class="req-head"><div><h3>' + esc(i.name) + '</h3><p class="req-time">' + esc(when(i.created_at)) + '</p></div>' +
        '<span class="badge s-' + esc(i.status) + '">' + esc(STATUS[i.status] || i.status) + '</span></header>' +
        '<dl class="req-info">' +
          '<div><dt>연락처</dt><dd><a href="tel:' + esc(tel) + '">' + esc(i.phone) + '</a></dd></div>' +
          '<div><dt>면적</dt><dd>' + esc(i.size) + '평</dd></div>' +
          '<div class="wide"><dt>주소</dt><dd>' + esc(i.addr) + '</dd></div>' +
          '<div><dt>청소 주기</dt><dd>' + esc(i.freq) + '</dd></div>' +
          '<div><dt>희망 시작일</dt><dd>' + (i.start_date ? esc(i.start_date) : "-") + '</dd></div>' +
          (i.note ? '<div class="wide"><dt>요청 사항</dt><dd class="pre">' + esc(i.note) + '</dd></div>' : '') +
        '</dl>' +
        '<label class="req-memo">관리 메모<textarea class="memo" data-id="' + esc(i.id) + '" rows="2" maxlength="2000" placeholder="통화 내용, 방문 일정 등을 적어 두세요.">' + esc(i.memo || "") + '</textarea></label>' +
        '<div class="req-actions"><div class="seg" role="group" aria-label="상태 변경">' + seg + '</div>' +
        '<div class="req-links"><a class="btn ghost" href="tel:' + esc(tel) + '">전화</a><a class="btn ghost" href="sms:' + esc(tel) + '">문자</a>' +
        '<button type="button" class="btn ghost danger" data-act="del" data-id="' + esc(i.id) + '">삭제</button></div></div>' +
      '</article>';
    }).join("");
  }

  async function load(manual) {
    const btn = $("#refreshBtn");
    if (manual) { btn.disabled = true; btn.textContent = "불러오는 중..."; }
    try {
      items = await LC.listQuotes() || [];
      if (!loaded) filter = items.some(i => i.status === "new") ? "new" : "all"; /* 처음 열 때: 신규가 있으면 신규부터, 없으면 전체 */
      loaded = true;
      $("#updated").textContent = "마지막 확인 " + new Date().toLocaleTimeString("ko-KR", { hour: "numeric", minute: "2-digit" }) + " · 30초마다 자동 새로고침";
      render();
    } catch (e) {
      if (e.status === 401) { toLogin(); return; }
      $("#updated").textContent = "목록을 불러오지 못했습니다.";
      if (!loaded) $("#list").innerHTML = '<div class="adm-empty"><b>목록을 불러오지 못했습니다.</b><p>인터넷 연결을 확인하고 새로고침을 눌러 주세요. 계속되면 Supabase 설정(SQL 실행 여부)을 확인해 주세요.</p></div>';
    } finally {
      if (manual) { btn.disabled = false; btn.textContent = "새로고침"; }
    }
  }

  async function patch(id, change) {
    const row = items.find(i => i.id === id);
    if (!row) return;
    const before = Object.assign({}, row);
    Object.assign(row, change);
    render();
    try { await LC.updateQuote(id, change); }
    catch (e) {
      Object.assign(row, before); render();
      if (e.status === 401) { toLogin(); return; }
      alert("저장하지 못했습니다. 인터넷 연결을 확인하고 다시 시도해 주세요.");
    }
  }

  $("#stats").addEventListener("click", e => {
    const b = e.target.closest(".stat"); if (!b) return;
    filter = b.dataset.filter; render();
  });
  $("#search").addEventListener("input", render);
  $("#refreshBtn").addEventListener("click", () => load(true));
  $("#logoutBtn").addEventListener("click", async () => { await LC.signOut(); toLogin(); });

  $("#list").addEventListener("click", async e => {
    const b = e.target.closest("button[data-act]"); if (!b) return;
    const id = b.dataset.id;
    if (b.dataset.act === "status") {
      patch(id, { status: b.dataset.val });
    } else if (b.dataset.act === "del") {
      const row = items.find(i => i.id === id);
      if (!row || !confirm((row.name || "이 요청") + " 님의 견적 요청을 삭제할까요?\n삭제하면 되돌릴 수 없습니다.")) return;
      try { await LC.deleteQuote(id); items = items.filter(i => i.id !== id); render(); }
      catch (err) { if (err.status === 401) toLogin(); else alert("삭제하지 못했습니다. 다시 시도해 주세요."); }
    }
  });

  $("#list").addEventListener("change", e => {
    const t = e.target.closest("textarea.memo"); if (!t) return;
    const row = items.find(i => i.id === t.dataset.id);
    const val = t.value.trim() || null;
    if (row && (row.memo || null) !== val) patch(t.dataset.id, { memo: val });
  });

  (async () => {
    if (!window.LC || !LC.ready) {
      reveal();
      $("#updated").textContent = "";
      $("#list").innerHTML = '<div class="adm-empty"><b>Supabase 연결 정보가 아직 설정되지 않았습니다.</b><p>config.js에 Project URL과 anon key를 입력해 주세요.</p></div>';
      return;
    }
    if (!(await LC.getToken())) { toLogin(); return; }
    reveal();
    const s = LC.session(); if (s && s.email) $("#who").textContent = s.email;
    await load(false);
    setInterval(() => {
      const a = document.activeElement;
      if (document.hidden || (a && a.matches && a.matches("textarea.memo"))) return;
      load(false);
    }, 30000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) load(false); });
  })();
})();
