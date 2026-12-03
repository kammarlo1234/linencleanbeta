/* 라인앤클린 — Supabase 연결 (라이브러리 없이 fetch만 사용) */
(function () {
  const cfg = window.LC_CONFIG || {};
  const base = String(cfg.SUPABASE_URL || "").replace(/\/+$/, "");
  const key = String(cfg.SUPABASE_ANON_KEY || "");
  const ready = /^https?:\/\//.test(base) && key.length > 20 && !/여기에/.test(base + key);
  const SK = "lc-admin-session";

  const readSession = () => { try { return JSON.parse(localStorage.getItem(SK)); } catch (_) { return null; } };
  const saveSession = s => { try { localStorage.setItem(SK, JSON.stringify(s)); } catch (_) {} };
  const clearSession = () => { try { localStorage.removeItem(SK); } catch (_) {} };

  async function call(path, { method = "GET", body, token, prefer } = {}) {
    const headers = { apikey: key };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (token) headers.Authorization = "Bearer " + token;
    if (prefer) headers.Prefer = prefer;
    const res = await fetch(base + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    if (!res.ok) {
      let info = {};
      try { info = await res.json(); } catch (_) {}
      const err = new Error(info.msg || info.message || info.error_description || ("HTTP " + res.status));
      err.status = res.status;
      err.code = info.error_code || info.code || "";
      throw err;
    }
    if (res.status === 204) return null;
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  }

  const toSession = r => ({
    access_token: r.access_token,
    refresh_token: r.refresh_token,
    expires_at: r.expires_at || Math.floor(Date.now() / 1000) + (r.expires_in || 3600),
    email: (r.user && r.user.email) || ""
  });

  let refreshing = null;
  async function getToken() {
    const s = readSession();
    if (!s || !s.access_token) return null;
    if (s.expires_at - 60 > Date.now() / 1000) return s.access_token;
    if (!refreshing) {
      refreshing = call("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: { refresh_token: s.refresh_token } })
        .then(r => { const n = toSession(r); if (!n.email) n.email = s.email; saveSession(n); return n.access_token; })
        .catch(e => { if (e.status) clearSession(); return null; })
        .finally(() => { refreshing = null; });
    }
    return refreshing;
  }

  async function authed(path, opts) {
    const token = await getToken();
    if (!token) { const e = new Error("로그인이 필요합니다."); e.status = 401; throw e; }
    try { return await call(path, Object.assign({}, opts, { token })); }
    catch (e) { if (e.status === 401) clearSession(); throw e; }
  }

  window.LC = {
    ready,
    session: readSession,
    getToken,
    async signIn(email, password) {
      const r = await call("/auth/v1/token?grant_type=password", { method: "POST", body: { email, password } });
      saveSession(toSession(r));
    },
    async signOut() {
      const s = readSession();
      clearSession();
      if (s && s.access_token) { try { await call("/auth/v1/logout", { method: "POST", token: s.access_token }); } catch (_) {} }
    },
    /* 방문자: 견적 요청 저장 (등록만 가능, 조회 불가) */
    insertQuote: row => call("/rest/v1/quotes", { method: "POST", body: row, prefer: "return=minimal" }),
    /* 관리자 전용 */
    listQuotes: () => authed("/rest/v1/quotes?select=*&order=created_at.desc&limit=500"),
    updateQuote: (id, patch) => authed("/rest/v1/quotes?id=eq." + encodeURIComponent(id), { method: "PATCH", body: patch, prefer: "return=minimal" }),
    deleteQuote: id => authed("/rest/v1/quotes?id=eq." + encodeURIComponent(id), { method: "DELETE", prefer: "return=minimal" })
  };
})();
