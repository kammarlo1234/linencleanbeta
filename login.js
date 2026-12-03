(function () {
  const $ = s => document.querySelector(s);
  const form = $("#lf"), msg = $("#msg"), btn = $("#loginBtn");

  function show(text, cls) { msg.hidden = false; msg.className = "msg " + (cls || "fb"); msg.textContent = text; }

  function loginError(e) {
    if (!e.status) return "서버에 연결하지 못했습니다. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.";
    if (e.status === 429) return "로그인 시도가 너무 많습니다. 잠시 후 다시 시도해 주세요.";
    if (e.status === 400 || e.status === 401) return "이메일 또는 비밀번호가 올바르지 않습니다.";
    return "로그인하지 못했습니다. 잠시 후 다시 시도해 주세요.";
  }

  form.addEventListener("submit", async e => {
    e.preventDefault();
    if (!window.LC || !LC.ready) return;
    const email = $("#email").value.trim(), password = $("#password").value;
    if (!email || !password) { show("이메일과 비밀번호를 모두 입력해 주세요."); return; }
    btn.disabled = true; btn.textContent = "로그인하는 중...";
    msg.hidden = true;
    try {
      await LC.signIn(email, password);
      location.replace("admin.html");
    } catch (err) {
      show(loginError(err));
      btn.disabled = false; btn.textContent = "로그인";
      $("#password").select();
    }
  });

  (async () => {
    if (!window.LC || !LC.ready) {
      show("Supabase 연결 정보가 아직 설정되지 않았습니다. config.js에 Project URL과 anon key를 입력해 주세요.");
      btn.disabled = true;
      return;
    }
    if (await LC.getToken()) location.replace("admin.html");
  })();
})();
