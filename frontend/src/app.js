/* FlipPlay - core: API client, sesi login, helper UI.
   Dipakai oleh login/register, dashboard, dan halaman katalog. */
(function (global) {
  "use strict";

  const CFG = global.FLIPLAY_CONFIG || {};
  const API_BASE = String(CFG.API_BASE_URL || "http://127.0.0.1:8000/api").replace(/\/+$/, "");
  const API_ORIGIN = API_BASE.replace(/\/api$/, "");
  const TOKEN_KEY = "fliplay.token";
  const USER_KEY = "fliplay.user";

  /* ------------------------------------------------------------ storage */
  const memory = {};
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return memory[k] ?? null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { memory[k] = v; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { delete memory[k]; } },
  };

  /* ------------------------------------------------------------ helpers */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));
  }

  function safeNext(value, fallback) {
    // Hanya izinkan redirect ke halaman .html lokal (cegah open redirect).
    return typeof value === "string" && /^[\w\-./]+\.html(#[\w-]*)?$/.test(value) && !value.includes("..")
      && !value.startsWith("/") ? value : fallback;
  }

  /* ------------------------------------------------------------ media config */
  // Anime & Manga: sesuai dokumentasi backend.
  // Drama & Novel: belum ada di dokumentasi; mengikuti pola yang sama (/dramas, /novels).
  const MEDIA = {
    anime: {
      key: "anime", label: "Anime", endpoint: "animes", collection: true,
      countField: "total_episode", countLabel: "Total Episode", countUnit: "Episode",
      tone: { badge: "bg-blue-600", text: "text-blue-300", soft: "bg-blue-500/15", icon: "text-blue-300" },
    },
    manga: {
      key: "manga", label: "Manga", endpoint: "mangas", collection: true,
      countField: "total_chapter", countLabel: "Total Chapter", countUnit: "Chapter",
      tone: { badge: "bg-cyan-600", text: "text-cyan-300", soft: "bg-cyan-500/15", icon: "text-cyan-300" },
    },
    drama: {
      key: "drama", label: "Drama", endpoint: "dramas", collection: false,
      countField: "total_episode", countLabel: "Total Episode", countUnit: "Episode",
      tone: { badge: "bg-teal-600", text: "text-teal-300", soft: "bg-teal-500/15", icon: "text-teal-300" },
    },
    novel: {
      key: "novel", label: "Novel", endpoint: "novels", collection: false,
      countField: "total_chapter", countLabel: "Total Chapter", countUnit: "Chapter",
      tone: { badge: "bg-indigo-600", text: "text-indigo-300", soft: "bg-indigo-500/15", icon: "text-indigo-300" },
    },
  };

  /* ------------------------------------------------------------ session */
  const Auth = {
    token() { return store.get(TOKEN_KEY); },
    user() { try { return JSON.parse(store.get(USER_KEY) || "null"); } catch (e) { return null; } },
    save(token, user) {
      if (token) store.set(TOKEN_KEY, token);
      if (user) store.set(USER_KEY, JSON.stringify(user));
    },
    clear() { store.del(TOKEN_KEY); store.del(USER_KEY); },
    isLoggedIn() { return !!store.get(TOKEN_KEY); },
  };

  /* ------------------------------------------------------------ http */
  class ApiError extends Error {
    constructor(status, message, errors, data) {
      super(message);
      this.status = status;
      this.errors = errors || null;
      this.data = data || null;
    }
  }

  function defaultMessage(status) {
    if (status === 401) return "Sesi tidak valid atau telah berakhir. Silakan login kembali.";
    if (status === 403) return "Anda tidak memiliki akses untuk melakukan aksi ini.";
    if (status === 404) return "Data atau endpoint tidak ditemukan.";
    if (status === 409) return "Data sudah ada.";
    if (status === 422) return "Data yang dikirim tidak valid.";
    if (status >= 500) return "Terjadi kesalahan pada server.";
    return "Permintaan gagal (HTTP " + status + ").";
  }

  async function request(path, opts = {}) {
    const { method = "GET", body, query, auth = true } = opts;
    let url = API_BASE + path;
    if (query) {
      const qs = new URLSearchParams();
      Object.entries(query).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== "") qs.append(k, v); });
      const s = qs.toString();
      if (s) url += "?" + s;
    }

    const headers = { Accept: "application/json" };
    const token = Auth.token();
    if (auth && token) headers.Authorization = "Bearer " + token;

    let payload;
    if (body instanceof FormData) payload = body; // browser mengatur boundary multipart
    else if (body !== undefined) { headers["Content-Type"] = "application/json"; payload = JSON.stringify(body); }

    let res;
    try {
      res = await fetch(url, { method, headers, body: payload });
    } catch (e) {
      throw new ApiError(0, "Tidak dapat terhubung ke server (" + API_BASE + "). Pastikan backend berjalan dan CORS mengizinkan origin halaman ini.");
    }

    let data = null;
    const text = await res.text();
    if (text) { try { data = JSON.parse(text); } catch (e) { data = null; } }

    if (!res.ok) {
      if (res.status === 401 && auth && token) {
        Auth.clear();
        const page = (location.pathname.split("/").pop() || "index").replace(/\.html$/, "");
        if (page !== "login" && page !== "register") {
          const next = page === "dashboard" ? "&next=dashboard.html" : "";
          location.href = "login.html?expired=1" + next;
        }
      }
      throw new ApiError(res.status, (data && data.message) || defaultMessage(res.status), data && data.errors, data);
    }
    return data;
  }

  const unwrapList = (b) => Array.isArray(b) ? b
    : Array.isArray(b && b.data) ? b.data
    : Array.isArray(b && b.data && b.data.data) ? b.data.data : [];
  const unwrapItem = (b) => (b && b.data !== undefined ? b.data : b);

  /* ------------------------------------------------------------ API */
  const Api = {
    async login(email, password) {
      const d = await request("/auth/login", { method: "POST", body: { email, password }, auth: false });
      Auth.save(d.access_token, d.user);
      return d;
    },
    async register(payload) {
      const d = await request("/auth/register", { method: "POST", body: payload, auth: false });
      Auth.save(d.access_token, d.user);
      return d;
    },
    async me() {
      const d = await request("/auth/me");
      return (d && d.user) || unwrapItem(d);
    },
    async logout() {
      try { await request("/auth/logout", { method: "POST" }); } catch (e) { /* token mungkin sudah kedaluwarsa */ }
      Auth.clear();
    },

    media(key) {
      const ep = "/" + MEDIA[key].endpoint;
      return {
        list: (search) => request(ep, { query: { search }, auth: false }).then(unwrapList),
        get: (id) => request(ep + "/" + id, { auth: false }).then(unwrapItem),
        create: (fd) => request(ep, { method: "POST", body: fd }).then(unwrapItem),
        // Laravel tidak membaca multipart pada PUT, sehingga memakai POST + _method=PUT (sesuai dokumentasi).
        update: (id, fd) => { fd.append("_method", "PUT"); return request(ep + "/" + id, { method: "POST", body: fd }).then(unwrapItem); },
        remove: (id) => request(ep + "/" + id, { method: "DELETE" }),
      };
    },

    collections: {
      get: (uid) => request("/members/" + uid + "/collections").then((b) => unwrapItem(b) || {}),
      add: (uid, key, id) => request("/members/" + uid + "/" + MEDIA[key].endpoint + "/" + id, { method: "POST" }),
      remove: (uid, key, id) => request("/members/" + uid + "/" + MEDIA[key].endpoint + "/" + id, { method: "DELETE" }),
    },
  };

  /* ------------------------------------------------------------ role */
  function roleOf(u) {
    if (!u || typeof u !== "object") return null;
    let r = u.role ?? u.role_name ?? (Array.isArray(u.roles) ? (u.roles[0] && (u.roles[0].name ?? u.roles[0])) : null);
    return typeof r === "string" ? r.toLowerCase() : null;
  }

  function jwtRole(token) {
    try {
      const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
      return roleOf(JSON.parse(atob(part)));
    } catch (e) { return null; }
  }

  /* Menentukan role ("creator" | "user"). Dokumentasi tidak menyebut field role pada response,
     jadi urutannya: field role -> /auth/me -> klaim JWT -> probe endpoint koleksi (hanya role user). */
  async function resolveRole() {
    let user = Auth.user();
    let role = roleOf(user);
    if (role) return role;

    try {
      const me = await Api.me();
      if (me) { user = Object.assign({}, user, me); Auth.save(null, user); role = roleOf(me); }
      if (role) return role;
    } catch (e) { if (e.status === 401 || e.status === 0) throw e; }

    role = jwtRole(Auth.token() || "");
    if (!role && user && user.id != null) {
      try { await Api.collections.get(user.id); role = "user"; }
      catch (e) { if (e.status === 403) role = "creator"; else if (e.status === 0) throw e; }
    }
    if (role) Auth.save(null, Object.assign({}, user, { role }));
    return role;
  }

  /* ------------------------------------------------------------ UI: icons */
  const ICON = {
    plus: '<path stroke-linecap="round" stroke-linejoin="round" d="M12 5v14M5 12h14"/>',
    edit: '<path stroke-linecap="round" stroke-linejoin="round" d="M4 20h4l10.5-10.5a2.1 2.1 0 00-4-4L4 16v4zM13.5 6.5l4 4"/>',
    trash: '<path stroke-linecap="round" stroke-linejoin="round" d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 002 2h6a2 2 0 002-2l1-12M9 7V4h6v3"/>',
    search: '<circle cx="11" cy="11" r="7"/><path stroke-linecap="round" d="M20 20l-3.5-3.5"/>',
    logout: '<path stroke-linecap="round" stroke-linejoin="round" d="M15 4h3a2 2 0 012 2v12a2 2 0 01-2 2h-3M10 8l-4 4 4 4M6 12h10"/>',
    close: '<path stroke-linecap="round" d="M6 6l12 12M18 6L6 18"/>',
    home: '<path stroke-linecap="round" stroke-linejoin="round" d="M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10"/>',
    anime: '<rect x="3" y="5" width="18" height="14" rx="3"/><path fill="currentColor" stroke="none" d="M10 9.5v5l4.5-2.5z"/>',
    manga: '<path stroke-linecap="round" stroke-linejoin="round" d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5zM12 6.5V19.5"/>',
    drama: '<rect x="3" y="4" width="18" height="12" rx="2"/><path stroke-linecap="round" d="M8 20h8M12 16v4"/>',
    novel: '<path stroke-linecap="round" stroke-linejoin="round" d="M6 4h10a2 2 0 012 2v14H8a2 2 0 01-2-2V4zM6 18a2 2 0 012-2h10"/>',
    bookmark: '<path stroke-linecap="round" stroke-linejoin="round" d="M6 4h12v17l-6-4-6 4V4z"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path stroke-linecap="round" stroke-linejoin="round" d="M15.5 8.5l-2 5-5 2 2-5 5-2z"/>',
    check: '<path stroke-linecap="round" stroke-linejoin="round" d="M5 12.5l4.5 4.5L19 7.5"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  };
  const icon = (name, cls = "h-5 w-5") =>
    `<svg class="${cls}" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">${ICON[name] || ""}</svg>`;

  /* ------------------------------------------------------------ UI: toast */
  function toast(message, type = "info") {
    let box = $("#toasts");
    if (!box) {
      box = document.createElement("div");
      box.id = "toasts";
      box.setAttribute("aria-live", "polite");
      box.className = "pointer-events-none fixed inset-x-0 bottom-4 z-[80] flex flex-col items-center gap-2 px-4";
      document.body.appendChild(box);
    }
    const tones = {
      success: "border-emerald-500/40 bg-emerald-950/90 text-emerald-200",
      error: "border-rose-500/40 bg-rose-950/90 text-rose-200",
      info: "border-border/40 bg-bgsection text-secondtext",
    };
    const el = document.createElement("div");
    el.className = "toast-pop pointer-events-auto max-w-md rounded-xl border px-4 py-3 text-sm font-medium shadow-2xl " + (tones[type] || tones.info);
    el.textContent = message;
    box.appendChild(el);
    setTimeout(() => { el.style.opacity = "0"; el.style.transition = "opacity .3s"; setTimeout(() => el.remove(), 300); }, 3800);
  }

  /* ------------------------------------------------------------ UI: modal */
  function openModal({ title, html, size = "md", onClose }) {
    const widths = { sm: "sm:max-w-md", md: "sm:max-w-xl", lg: "sm:max-w-2xl", xl: "sm:max-w-4xl" };
    const prevFocus = document.activeElement;
    const root = document.createElement("div");
    root.className = "fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-4";
    root.innerHTML = `
      <div data-close class="absolute inset-0 bg-black/70 backdrop-blur-sm"></div>
      <div role="dialog" aria-modal="true" aria-label="${esc(title)}" tabindex="-1"
           class="modal-pop relative flex max-h-[92vh] w-full ${widths[size] || widths.md} flex-col overflow-hidden rounded-t-3xl border border-border/20 bg-bgsection shadow-2xl outline-none sm:rounded-3xl">
        <div class="flex items-center justify-between border-b border-border/10 px-6 py-4">
          <h2 class="text-lg font-bold text-white">${esc(title)}</h2>
          <button type="button" data-close aria-label="Tutup" class="rounded-lg p-2 text-secondtext hover:bg-white/10 hover:text-actext">${icon("close", "h-5 w-5")}</button>
        </div>
        <div data-body class="overflow-y-auto">${html}</div>
      </div>`;
    document.body.appendChild(root);
    document.body.classList.add("overflow-hidden");

    let closed = false;
    function close(result) {
      if (closed) return;
      closed = true;
      document.removeEventListener("keydown", onKey);
      root.remove();
      if (!$(".modal-pop")) document.body.classList.remove("overflow-hidden");
      if (prevFocus && prevFocus.focus) { try { prevFocus.focus(); } catch (e) { /* abaikan */ } }
      if (onClose) onClose(result);
    }
    function onKey(e) { if (e.key === "Escape") close(); }
    document.addEventListener("keydown", onKey);
    root.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) close(); });

    const dialog = $('[role="dialog"]', root);
    const auto = $("[autofocus]", root);
    (auto || dialog).focus();
    return { root, body: $("[data-body]", root), close };
  }

  function confirmDialog({ title, message, confirmText = "Ya, lanjutkan", danger = false }) {
    return new Promise((resolve) => {
      let answer = false;
      const m = openModal({
        title, size: "sm", onClose: () => resolve(answer),
        html: `<div class="p-6">
          <p class="text-sm leading-relaxed text-secondtext">${message}</p>
          <div class="mt-6 flex justify-end gap-3">
            <button type="button" data-close class="rounded-xl border border-border/30 px-5 py-2.5 text-sm font-semibold text-secondtext hover:bg-white/5">Batal</button>
            <button type="button" id="confirmOk" autofocus class="rounded-xl px-5 py-2.5 text-sm font-semibold text-white ${danger ? "bg-rose-600 hover:bg-rose-500" : "bg-primary hover:bg-hover"}">${esc(confirmText)}</button>
          </div></div>`,
      });
      $("#confirmOk", m.root).addEventListener("click", () => { answer = true; m.close(); });
    });
  }

  /* ------------------------------------------------------------ UI: media */
  function imageUrl(item) {
    if (!item) return "";
    if (item.file_url) return item.file_url;
    if (item.thumbnail_url) return item.thumbnail_url;
    if (item.file_path) return API_ORIGIN + "/storage/" + String(item.file_path).replace(/^\/+/, "");
    return "";
  }

  function placeholder(title) {
    const ch = esc(String(title || "?").trim().charAt(0).toUpperCase() || "?");
    return `<div data-placeholder class="flex h-full w-full items-center justify-center bg-gradient-to-br from-bgsection to-primary/40 text-3xl font-extrabold text-actext/70">${ch}</div>`;
  }

  function thumb(item, cls = "h-full w-full object-cover") {
    const url = imageUrl(item);
    if (!url) return placeholder(item && item.title);
    return `<img src="${esc(url)}" alt="${esc(item.title)}" loading="lazy" data-thumb="${esc(item.title)}" class="${cls}">`;
  }

  // Gambar gagal dimuat -> tampilkan placeholder.
  document.addEventListener("error", (e) => {
    const t = e.target;
    if (t && t.tagName === "IMG" && t.hasAttribute("data-thumb")) {
      const wrap = document.createElement("div");
      wrap.innerHTML = placeholder(t.getAttribute("data-thumb"));
      t.replaceWith(wrap.firstElementChild);
    }
  }, true);

  function countOf(item, key) {
    const v = item && item[MEDIA[key].countField];
    return v === undefined || v === null || v === "" ? "-" : v;
  }

  function metaLine(item, key) {
    const m = MEDIA[key];
    const parts = [];
    if (item.genre) parts.push(esc(item.genre));
    parts.push(esc(countOf(item, key)) + " " + m.countUnit);
    if (item.release_year) parts.push(esc(item.release_year));
    return parts.join(" • ");
  }

  /* Kartu poster dipakai di katalog publik dan dashboard user. */
  function posterCard(item, key, actionHTML = "") {
    const m = MEDIA[key];
    return `
      <article class="group flex flex-col overflow-hidden rounded-2xl border border-border/10 bg-bgsection shadow-lg transition-all hover:-translate-y-1 hover:border-actext/40 hover:shadow-2xl hover:shadow-blue-900/30" data-id="${esc(item.id)}">
        <button type="button" data-detail="${esc(item.id)}" data-type="${key}" class="block text-left" aria-label="Lihat detail ${esc(item.title)}">
          <div class="relative aspect-[3/4] overflow-hidden bg-primarybg">
            ${thumb(item, "h-full w-full object-cover transition-transform duration-500 group-hover:scale-105")}
            <span class="absolute left-3 top-3 rounded-full ${m.tone.badge} px-3 py-1 text-xs font-semibold text-white">${m.label}</span>
          </div>
          <div class="p-4 pb-3">
            <h3 class="line-clamp-2 min-h-[2.75rem] font-bold leading-snug text-white">${esc(item.title)}</h3>
            <p class="mt-1 text-xs text-mutedtext">${metaLine(item, key)}</p>
          </div>
        </button>
        ${actionHTML ? `<div class="mt-auto px-4 pb-4">${actionHTML}</div>` : ""}
      </article>`;
  }

  function detailHTML(item, key, actionHTML = "") {
    const m = MEDIA[key];
    return `
      <div class="grid gap-6 p-6 sm:grid-cols-[200px_1fr]">
        <div class="mx-auto aspect-[3/4] w-48 overflow-hidden rounded-2xl bg-primarybg shadow-xl sm:w-full">${thumb(item)}</div>
        <div>
          <span class="inline-block rounded-full ${m.tone.badge} px-3 py-1 text-xs font-semibold text-white">${m.label}</span>
          <h3 class="mt-3 text-2xl font-extrabold leading-tight text-white">${esc(item.title)}</h3>
          <dl class="mt-4 grid grid-cols-3 gap-3 text-sm">
            <div class="rounded-xl bg-primarybg/60 p-3"><dt class="text-xs text-mutedtext">Genre</dt><dd class="mt-0.5 font-semibold text-white">${esc(item.genre || "-")}</dd></div>
            <div class="rounded-xl bg-primarybg/60 p-3"><dt class="text-xs text-mutedtext">${m.countUnit}</dt><dd class="mt-0.5 font-semibold text-white">${esc(countOf(item, key))}</dd></div>
            <div class="rounded-xl bg-primarybg/60 p-3"><dt class="text-xs text-mutedtext">Rilis</dt><dd class="mt-0.5 font-semibold text-white">${esc(item.release_year || "-")}</dd></div>
          </dl>
          <h4 class="mt-5 text-xs font-bold uppercase tracking-widest text-actext">Sinopsis</h4>
          <p class="mt-2 whitespace-pre-line text-sm leading-relaxed text-secondtext">${esc(item.synopsis || "Belum ada sinopsis.")}</p>
          ${actionHTML ? `<div class="mt-6">${actionHTML}</div>` : ""}
        </div>
      </div>`;
  }

  /* Tombol koleksi (role user). */
  function collectionButton(key, id, inCollection, compact = true) {
    const base = compact ? "w-full rounded-xl px-3 py-2 text-xs" : "rounded-xl px-5 py-2.5 text-sm";
    const c = `data-compact="${compact}"`;
    return inCollection
      ? `<button type="button" data-collect="remove" ${c} data-type="${key}" data-id="${esc(id)}" class="${base} inline-flex items-center justify-center gap-1.5 border border-emerald-500/40 bg-emerald-500/10 font-semibold text-emerald-300 transition hover:border-rose-500/50 hover:bg-rose-500/10 hover:text-rose-300">${icon("check", "h-4 w-4")}Hapus</button>`
      : `<button type="button" data-collect="add" ${c} data-type="${key}" data-id="${esc(id)}" class="${base} inline-flex items-center justify-center gap-1.5 bg-primary font-semibold text-white transition hover:bg-hover">${icon("plus", "h-4 w-4")}Tambah ke koleksi</button>`;
  }

  /* Tambah/hapus item koleksi dari tombol [data-collect]. mem = { anime:Set, manga:Set } diperbarui di tempat. */
  async function toggleCollection(btn, uid, mem) {
    const { collect: action, type, id } = btn.dataset;
    const label = MEDIA[type].label;
    btn.disabled = true;
    try {
      if (action === "add") {
        try {
          const res = await Api.collections.add(uid, type, id);
          toast((res && res.message) || label + " berhasil ditambahkan ke koleksi.", "success");
        } catch (e) {
          if (e.status !== 409) throw e;
          toast(label + " sudah ada di koleksi.", "info");
        }
        mem[type].add(String(id));
      } else {
        try {
          const res = await Api.collections.remove(uid, type, id);
          toast((res && res.message) || label + " dihapus dari koleksi.", "success");
        } catch (e) {
          if (e.status !== 404) throw e;
        }
        mem[type].delete(String(id));
      }
      return true;
    } catch (e) {
      toast(errorText(e), "error");
      btn.disabled = false;
      return false;
    }
  }

  function membershipOf(data) {
    const ids = (arr) => new Set((Array.isArray(arr) ? arr : []).map((x) => String(x && typeof x === "object" ? x.id : x)));
    return { anime: ids(data && data.animes), manga: ids(data && data.mangas) };
  }

  function errorText(err) {
    if (!err) return "Terjadi kesalahan.";
    if (err.errors) {
      const first = Object.values(err.errors).flat()[0];
      if (first) return String(first);
    }
    return err.message || "Terjadi kesalahan.";
  }

  /* ------------------------------------------------------------ navbar auth */
  function renderAuthSlots() {
    $$("[data-auth-slot]").forEach((slot) => {
      const variant = slot.getAttribute("data-auth-slot");
      const user = Auth.user();
      const loggedIn = Auth.isLoggedIn();
      const hideSm = variant === "header" ? "hidden sm:inline-block " : "";
      const stack = variant === "sidebar";
      const btn = "rounded-full px-5 py-2.5 text-sm text-center font-semibold text-white shadow-lg shadow-hover/30 transition-all hover:scale-105 hover:bg-hover ";
      if (loggedIn) {
        slot.innerHTML = `
          <a href="dashboard.html" class="${hideSm}${btn}bg-primary">Dashboard</a>
          <button type="button" data-action="logout" class="${hideSm}${btn}bg-bgsection">Keluar</button>`;
      } else {
        slot.innerHTML = `
          <a href="login.html" class="${hideSm}${btn}bg-bgsection">Login</a>
          <a href="register.html" class="${hideSm}${btn}bg-primary">Daftar</a>`;
      }
      slot.classList.add("flex", stack ? "flex-col" : "flex-row");
      slot.classList.add(stack ? "gap-3" : "gap-3");
    });
  }

  document.addEventListener("click", async (e) => {
    const btn = e.target.closest('[data-action="logout"]');
    if (!btn) return;
    btn.disabled = true;
    await Api.logout();
    location.href = "login.html";
  });

  document.addEventListener("DOMContentLoaded", renderAuthSlots);

  global.FlipApp = {
    API_BASE, MEDIA, Auth, Api, ApiError, $, $$, esc, safeNext, icon, toast, openModal, confirmDialog,
    imageUrl, thumb, placeholder, countOf, metaLine, posterCard, detailHTML, collectionButton, toggleCollection,
    membershipOf, errorText, resolveRole, renderAuthSlots,
  };
})(window);
