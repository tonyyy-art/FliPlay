/* FlipPlay - Dashboard.
   Role "creator": kelola (CRUD) Anime, Manga, Drama, Novel.
   Role "user"   : ringkasan, koleksi pribadi (Anime, Manga, Drama, dan Novel), dan jelajah katalog. */
import {
  MEDIA,
  Auth,
  Api,
  $,
  $$,
  esc,
  icon,
  toast,
  openModal,
  confirmDialog,
  posterCard,
  detailHTML,
  collectionButton,
  toggleCollection,
  membershipOf,
  errorText,
  thumb,
  countOf,
  resolveRole,
} from "./app.js";

const view = $("#view");
const state = {
  user: null,
  role: null,
  tab: "overview",
  items: {}, // cache daftar media (creator)
  search: {}, // kata kunci pencarian per tab (creator)
  pendingAdd: null, // buka form tambah setelah pindah tab
  col: { animes: [], mangas: [], dramas: [], novels: [] }, // isi koleksi (user)
  mem: {
    anime: new Set(),
    manga: new Set(),
    drama: new Set(),
    novel: new Set(),
  },
  sub: "anime", // sub-tab media (user)
  explore: { anime: [], manga: [], drama: [], novel: [], q: "", loaded: {} },
};
let renderToken = 0; // mencegah hasil request lama menimpa tampilan yang baru

const CREATOR_TABS = [
  { id: "overview", label: "Ringkasan", icon: "grid" },
  { id: "anime", label: "Anime", icon: "anime" },
  { id: "manga", label: "Manga", icon: "manga" },
  { id: "drama", label: "Drama", icon: "drama" },
  { id: "novel", label: "Novel", icon: "novel" },
];
const USER_TABS = [
  { id: "overview", label: "Ringkasan", icon: "home" },
  { id: "collection", label: "Koleksi Saya", icon: "bookmark" },
  { id: "explore", label: "Jelajahi", icon: "compass" },
];

const collKeys = Object.keys(MEDIA).filter((k) => MEDIA[k].collection);
const colOf = (key) => state.col[MEDIA[key].endpoint] || [];
const tabs = () => (state.role === "creator" ? CREATOR_TABS : USER_TABS);
const INPUT =
  "w-full rounded-xl border border-gray-700 bg-primarybg p-3 text-sm text-white placeholder-gray-500 outline-none transition-colors focus:border-actext focus:ring-1 focus:ring-actext aria-[invalid=true]:border-rose-500";

/* ------------------------------------------------------------ util */
function fmtDate(v) {
  const d = v ? new Date(v) : null;
  return d && !isNaN(d)
    ? d.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "";
}
const skeletonGrid = (n = 8) =>
  `<div class="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">${Array.from(
    { length: n },
    () =>
      '<div class="aspect-[3/4] animate-pulse rounded-2xl bg-bgsection"></div>',
  ).join("")}</div>`;
const skeletonList = (n = 5) =>
  `<ul class="space-y-3">${Array.from(
    { length: n },
    () => '<li class="h-28 animate-pulse rounded-2xl bg-bgsection"></li>',
  ).join("")}</ul>`;

function errorBox(err, retryAttr, extra = "") {
  const missing = err && err.status === 404;
  return `<div class="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-8 text-center">
      <p class="text-lg font-bold text-rose-300">${missing ? "Endpoint belum tersedia" : "Gagal memuat data"}</p>
      <p class="mx-auto mt-1 max-w-md text-sm text-rose-200/80">${esc(missing && extra ? extra : errorText(err))}</p>
      <button type="button" ${retryAttr} class="mt-4 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500">Coba lagi</button>
    </div>`;
}

function emptyBox(title, text, actionHTML = "") {
  return `<div class="rounded-2xl border border-dashed border-border/30 bg-bgsection/40 px-6 py-14 text-center">
      <p class="text-lg font-bold text-white">${esc(title)}</p>
      <p class="mx-auto mt-1 max-w-sm text-sm text-mutedtext">${esc(text)}</p>
      ${actionHTML ? `<div class="mt-5 flex justify-center">${actionHTML}</div>` : ""}
    </div>`;
}

const primaryBtn =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-hover/30 transition hover:bg-hover";
const ghostBtn =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-border/30 px-4 py-2.5 text-sm font-semibold text-secondtext transition hover:bg-white/5 hover:text-actext";

function pills(list, active, attr) {
  return `<div class="inline-flex max-w-full overflow-x-auto rounded-xl border border-border/20 bg-bgsection p-1">${list
    .map(
      (i) =>
        `<button type="button" ${attr}="${i.id}" class="rounded-lg px-4 py-2 text-sm font-semibold transition ${i.id === active ? "bg-primary text-white" : "text-secondtext hover:text-actext"}">${esc(i.label)}${i.count != null ? ` <span class="ml-1 text-xs opacity-70">${i.count}</span>` : ""}</button>`,
    )
    .join("")}</div>`;
}

/* ------------------------------------------------------------ shell */
function setupShell() {
  const creator = state.role === "creator";
  const badge = $("#roleBadge");
  badge.textContent = creator ? "Creator Studio" : "Member";
  badge.className =
    "hidden rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wider sm:inline-block " +
    (creator
      ? "border-amber-400/40 bg-amber-400/10 text-amber-300"
      : "border-actext/40 bg-actext/10 text-actext");
  $("#userName").textContent = state.user.name || "Pengguna";
  $("#userEmail").textContent = state.user.email || "";
  $("#logoutIcon").innerHTML = icon("logout", "h-4 w-4");

  const link = (t, active) =>
    `<a href="#${t.id}" ${active ? 'aria-current="page"' : ""} class="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors ${active ? "bg-primary/20 text-actext" : "text-secondtext hover:bg-white/5 hover:text-actext"}">${icon(t.icon)}${esc(t.label)}</a>`;
  const chip = (t, active) =>
    `<a href="#${t.id}" ${active ? 'aria-current="page"' : ""} class="inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold ${active ? "border-actext/50 bg-primary/20 text-actext" : "border-border/20 bg-bgsection text-secondtext"}">${icon(t.icon, "h-4 w-4")}${esc(t.label)}</a>`;
  $("#sideNav").innerHTML =
    `<p class="px-4 pb-2 text-xs font-bold uppercase tracking-widest text-mutedtext">${creator ? "Kelola Konten" : "Menu"}</p>` +
    tabs()
      .map((t) => link(t, t.id === state.tab))
      .join("");
  $("#mobileNav").innerHTML = tabs()
    .map((t) => chip(t, t.id === state.tab))
    .join("");
}

function route() {
  const id = location.hash.replace("#", "");
  state.tab = tabs().some((t) => t.id === id) ? id : "overview";
  setupShell();
  document.title = "FlipPlay - " + tabs().find((t) => t.id === state.tab).label;
  window.scrollTo({ top: 0 });
  const token = ++renderToken;
  if (state.role === "creator") {
    if (state.tab === "overview") renderCreatorOverview(token);
    else renderMedia(state.tab, token);
  } else if (state.tab === "overview") renderUserOverview();
  else if (state.tab === "collection") renderCollection();
  else renderExplore(token);
}

/* ============================================================ CREATOR */
const allKeys = Object.keys(MEDIA);

async function renderCreatorOverview(token) {
  view.innerHTML = `
      <div class="mb-8">
        <p class="text-sm font-bold uppercase tracking-widest text-actext">Creator Studio</p>
        <h1 class="mt-1 text-3xl font-extrabold text-white">Halo, ${esc(String(state.user.name || "Creator").split(" ")[0])}</h1>
        <p class="mt-1 text-sm text-mutedtext">Kelola katalog Anime, Manga, Drama, dan Novel dari satu tempat.</p>
      </div>
      <div class="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">${allKeys.map(() => '<div class="h-44 animate-pulse rounded-2xl bg-bgsection"></div>').join("")}</div>`;

  const results = await Promise.allSettled(
    allKeys.map((k) => Api.media(k).list()),
  );
  if (token !== renderToken) return;
  results.forEach((r, i) => {
    if (r.status === "fulfilled") state.items[allKeys[i]] = r.value;
  });

  const cards = allKeys
    .map((k, i) => {
      const m = MEDIA[k],
        r = results[i];
      const ok = r.status === "fulfilled";
      const note = ok
        ? "judul terdaftar"
        : r.reason && r.reason.status === 404
          ? "endpoint belum tersedia di backend"
          : "gagal dimuat";
      return `<section class="flex flex-col rounded-2xl border border-border/10 bg-bgsection p-5 shadow-lg">
        <div class="flex items-start justify-between">
          <span class="flex h-12 w-12 items-center justify-center rounded-xl ${m.tone.soft} ${m.tone.icon}">${icon(k, "h-6 w-6")}</span>
          <span class="text-4xl font-extrabold text-white">${ok ? r.value.length : "—"}</span>
        </div>
        <h2 class="mt-4 text-lg font-bold text-white">${m.label}</h2>
        <p class="text-xs text-mutedtext">${note}</p>
        <div class="mt-auto flex gap-2 pt-5">
          <a href="#${k}" class="${ghostBtn} flex-1 !px-3 !py-2 text-xs">Kelola</a>
          <button type="button" data-quick-add="${k}" class="${primaryBtn} flex-1 !px-3 !py-2 text-xs">${icon("plus", "h-4 w-4")}Tambah</button>
        </div>
      </section>`;
    })
    .join("");

  const recent = allKeys
    .flatMap((k) => (state.items[k] || []).map((it) => ({ it, k })))
    .sort(
      (a, b) => new Date(b.it.created_at || 0) - new Date(a.it.created_at || 0),
    )
    .slice(0, 6);

  view.innerHTML = `
      <div class="mb-8">
        <p class="text-sm font-bold uppercase tracking-widest text-actext">Creator Studio</p>
        <h1 class="mt-1 text-3xl font-extrabold text-white">Halo, ${esc(String(state.user.name || "Creator").split(" ")[0])}</h1>
        <p class="mt-1 text-sm text-mutedtext">Kelola katalog Anime, Manga, Drama, dan Novel dari satu tempat.</p>
      </div>
      <div class="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">${cards}</div>
      <section class="mt-10">
        <h2 class="text-lg font-bold text-white">Terakhir ditambahkan</h2>
        ${
          recent.length
            ? `<ul class="mt-4 divide-y divide-border/10 overflow-hidden rounded-2xl border border-border/10 bg-bgsection">${recent
                .map(
                  ({ it, k }) => `
          <li class="flex items-center gap-4 p-3">
            <div class="h-14 w-10 shrink-0 overflow-hidden rounded-lg bg-primarybg">${thumb(it)}</div>
            <div class="min-w-0 flex-1"><p class="truncate font-semibold text-white">${esc(it.title)}</p>
              <p class="text-xs text-mutedtext">${fmtDate(it.created_at)}</p></div>
            <span class="rounded-full ${MEDIA[k].tone.badge} px-3 py-1 text-xs font-semibold text-white">${MEDIA[k].label}</span>
          </li>`,
                )
                .join("")}</ul>`
            : '<p class="mt-3 text-sm text-mutedtext">Belum ada konten. Mulai dengan menekan tombol Tambah pada salah satu kategori.</p>'
        }
      </section>`;
}

async function renderMedia(key, token) {
  const m = MEDIA[key];
  view.innerHTML = `
      <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p class="text-sm font-bold uppercase tracking-widest ${m.tone.text}">Kelola</p>
          <h1 class="mt-1 text-3xl font-extrabold text-white">${m.label}</h1>
          <p id="mediaCount" class="mt-1 text-sm text-mutedtext">Memuat data...</p>
        </div>
        <button type="button" data-add="${key}" class="${primaryBtn}">${icon("plus", "h-4 w-4")}Tambah ${m.label}</button>
      </div>
      <div class="relative mt-6">
        <span class="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-mutedtext">${icon("search", "h-4 w-4")}</span>
        <input id="mediaSearch" type="search" value="${esc(state.search[key] || "")}" placeholder="Cari judul atau genre ${m.label.toLowerCase()}..."
          class="${INPUT} !pl-11" aria-label="Cari ${m.label}">
      </div>
      <div id="mediaList" class="mt-6">${skeletonList()}</div>`;

  $("#mediaSearch").addEventListener("input", (e) => {
    state.search[key] = e.target.value;
    paintMediaList(key);
  });

  if (!state.items[key]) {
    try {
      state.items[key] = await Api.media(key).list();
    } catch (err) {
      if (token !== renderToken) return;
      $("#mediaCount").textContent = "";
      $("#mediaList").innerHTML = errorBox(
        err,
        `data-retry="${key}"`,
        `Backend belum menyediakan endpoint /${m.endpoint}. Pastikan route, controller, dan resource untuk ${m.label} sudah dibuat (lihat README bagian Catatan Implementasi).`,
      );
      return;
    }
  }
  if (token !== renderToken) return;
  paintMediaList(key);
  if (state.pendingAdd === key) {
    state.pendingAdd = null;
    openForm(key);
  }
}

function paintMediaList(key) {
  const m = MEDIA[key];
  const list = $("#mediaList");
  if (!list || state.tab !== key || !state.items[key]) return;
  const q = (state.search[key] || "").trim().toLowerCase();
  const all = state.items[key];
  const items = q
    ? all.filter(
        (i) =>
          (i.title || "").toLowerCase().includes(q) ||
          (i.genre || "").toLowerCase().includes(q),
      )
    : all;
  $("#mediaCount").textContent = q
    ? `${items.length} dari ${all.length} judul`
    : `${all.length} judul terdaftar`;

  if (!all.length) {
    list.innerHTML = emptyBox(
      `Belum ada ${m.label}`,
      `Tambahkan ${m.label} pertama untuk mulai mengisi katalog.`,
      `<button type="button" data-add="${key}" class="${primaryBtn}">${icon("plus", "h-4 w-4")}Tambah ${m.label}</button>`,
    );
    return;
  }
  if (!items.length) {
    list.innerHTML = emptyBox("Tidak ditemukan", "Coba kata kunci lain.");
    return;
  }

  list.innerHTML = `<ul class="space-y-3">${items
    .map(
      (it) => `
      <li class="flex items-center gap-4 rounded-2xl border border-border/10 bg-bgsection p-3 transition hover:border-actext/40 sm:p-4" data-id="${esc(it.id)}">
        <div class="h-24 w-[4.5rem] shrink-0 overflow-hidden rounded-xl bg-primarybg">${thumb(it)}</div>
        <div class="min-w-0 flex-1">
          <h3 class="truncate font-semibold text-white">${esc(it.title)}</h3>
          <p class="mt-0.5 text-xs text-mutedtext">${esc(it.genre || "-")} • ${esc(countOf(it, key))} ${m.countUnit}${it.release_year ? " • " + esc(it.release_year) : ""}</p>
          <p class="mt-1.5 line-clamp-2 text-xs leading-relaxed text-secondtext/70">${esc(it.synopsis || "Belum ada sinopsis.")}</p>
        </div>
        <div class="flex shrink-0 flex-col gap-2 sm:flex-row">
          <button type="button" data-edit="${esc(it.id)}" data-type="${key}" class="rounded-lg border border-border/30 p-2.5 text-secondtext transition hover:border-actext/50 hover:text-actext" aria-label="Edit ${esc(it.title)}" title="Edit">${icon("edit", "h-4 w-4")}</button>
          <button type="button" data-delete="${esc(it.id)}" data-type="${key}" class="rounded-lg border border-border/30 p-2.5 text-secondtext transition hover:border-rose-500/50 hover:text-rose-400" aria-label="Hapus ${esc(it.title)}" title="Hapus">${icon("trash", "h-4 w-4")}</button>
        </div>
      </li>`,
    )
    .join("")}</ul>`;
}

async function reloadMedia(key) {
  delete state.items[key];
  if (state.role === "creator" && state.tab === key)
    renderMedia(key, ++renderToken);
  else if (state.tab === "overview") renderCreatorOverview(++renderToken);
}

/* ---- form tambah / edit ---- */
function fieldHTML(name, label, control, hint = "") {
  return `<div><label for="f_${name}" class="mb-1.5 block text-sm font-medium text-secondtext">${label}</label>${control}
      ${hint ? `<p class="mt-1 text-xs text-mutedtext">${hint}</p>` : ""}
      <p data-error-for="${name}" class="mt-1 hidden text-xs text-rose-400"></p></div>`;
}

function openForm(key, item) {
  const m = MEDIA[key];
  const editing = !!item;
  const v = (f) =>
    esc(item && item[f] !== null && item[f] !== undefined ? item[f] : "");

  const modal = openModal({
    title: `${editing ? "Edit" : "Tambah"} ${m.label}`,
    size: "lg",
    html: `<form id="mediaForm" novalidate class="space-y-4 p-6">
        <div id="formBanner" class="hidden rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300" role="alert"></div>
        ${fieldHTML("title", "Judul <span class='text-rose-400'>*</span>", `<input id="f_title" name="title" type="text" maxlength="255" value="${v("title")}" placeholder="Judul ${m.label.toLowerCase()}" class="${INPUT}" autofocus>`)}
        <div class="grid gap-4 sm:grid-cols-2">
          ${fieldHTML("genre", "Genre <span class='text-rose-400'>*</span>", `<input id="f_genre" name="genre" type="text" maxlength="100" value="${v("genre")}" placeholder="Action, Romance, ..." class="${INPUT}">`)}
          ${fieldHTML(m.countField, `${m.countLabel} <span class='text-rose-400'>*</span>`, `<input id="f_${m.countField}" name="${m.countField}" type="number" min="0" step="1" value="${v(m.countField)}" placeholder="0" class="${INPUT}">`)}
        </div>
        ${m.extra ? fieldHTML(m.extra.name, m.extra.label, `<input id="f_${m.extra.name}" name="${m.extra.name}" type="text" maxlength="255" value="${v(m.extra.name)}" placeholder="${esc(m.extra.placeholder)}" class="${INPUT}">`) : ""}
        ${fieldHTML("release_year", "Tahun rilis", `<input id="f_release_year" name="release_year" type="number" min="1900" max="2100" step="1" value="${v("release_year")}" placeholder="1900 - 2100" class="${INPUT}">`)}
        ${fieldHTML("synopsis", "Sinopsis", `<textarea id="f_synopsis" name="synopsis" rows="4" placeholder="Ringkasan cerita..." class="${INPUT} resize-none">${v("synopsis")}</textarea>`)}
        ${fieldHTML(
          "file_path",
          "Thumbnail",
          `
          <div class="flex items-center gap-4 rounded-xl border border-gray-700 bg-primarybg p-3">
            <div id="thumbPreview" class="h-24 w-[4.5rem] shrink-0 overflow-hidden rounded-lg bg-bgsection">${editing ? thumb(item) : '<div class="flex h-full w-full items-center justify-center text-xs text-mutedtext">Preview</div>'}</div>
            <input id="f_file_path" name="file_path" type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              class="w-full min-w-0 text-xs text-secondtext file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-primary file:px-4 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-hover">
          </div>`,
          `JPG, JPEG, PNG, atau WEBP · maksimal 10 MB.${editing ? " Kosongkan untuk mempertahankan gambar saat ini." : ""}`,
        )}
        <div class="flex justify-end gap-3 pt-2">
          <button type="button" data-close class="${ghostBtn}">Batal</button>
          <button type="submit" id="formSubmit" class="${primaryBtn} disabled:cursor-not-allowed disabled:opacity-60">${editing ? "Simpan Perubahan" : "Tambah " + m.label}</button>
        </div>
      </form>`,
  });

  const form = $("#mediaForm", modal.root);
  const setErr = (name, msg) => {
    const input = form.elements[name];
    const out = $(`[data-error-for="${name}"]`, form);
    if (input) input.setAttribute("aria-invalid", msg ? "true" : "false");
    if (out) {
      out.textContent = msg || "";
      out.classList.toggle("hidden", !msg);
    }
  };
  const clearErrs = () => {
    $$("[data-error-for]", form).forEach((el) =>
      setErr(el.dataset.errorFor, ""),
    );
    $("#formBanner", form).classList.add("hidden");
  };

  const fileInput = form.elements.file_path;
  fileInput.addEventListener("change", () => {
    const f = fileInput.files[0];
    if (!f) return;
    const okType =
      /^image\/(jpe?g|png|webp)$/i.test(f.type) ||
      /\.(jpe?g|png|webp)$/i.test(f.name);
    if (!okType) {
      setErr("file_path", "Format harus JPG, JPEG, PNG, atau WEBP.");
      fileInput.value = "";
      return;
    }
    if (f.size > 10 * 1024 * 1024) {
      setErr("file_path", "Ukuran gambar maksimal 10 MB.");
      fileInput.value = "";
      return;
    }
    setErr("file_path", "");
    const url = URL.createObjectURL(f);
    $("#thumbPreview", form).innerHTML =
      `<img src="${url}" alt="Preview" class="h-full w-full object-cover">`;
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearErrs();
    const val = (n) => form.elements[n].value.trim();
    const cf = m.countField;
    const values = {
      title: val("title"),
      genre: val("genre"),
      synopsis: form.elements.synopsis.value.trim(),
      [cf]: val(cf),
      release_year: val("release_year"),
    };
    if (m.extra) values[m.extra.name] = val(m.extra.name);

    const errs = {};
    if (!values.title) errs.title = "Judul wajib diisi.";
    else if (values.title.length > 255)
      errs.title = "Judul maksimal 255 karakter.";
    if (!values.genre) errs.genre = "Genre wajib diisi.";
    else if (values.genre.length > 100)
      errs.genre = "Genre maksimal 100 karakter.";
    if (values[cf] === "") errs[cf] = `${m.countLabel} wajib diisi.`;
    else if (!/^\d+$/.test(values[cf]))
      errs[cf] = "Harus berupa bilangan bulat, minimal 0.";
    if (
      values.release_year !== "" &&
      !(
        /^\d{4}$/.test(values.release_year) &&
        +values.release_year >= 1900 &&
        +values.release_year <= 2100
      )
    )
      errs.release_year = "Tahun harus antara 1900 dan 2100.";
    if (Object.keys(errs).length) {
      Object.entries(errs).forEach(([k, msg]) => setErr(k, msg));
      const first = form.querySelector('[aria-invalid="true"]');
      if (first) first.focus();
      return;
    }

    const fd = new FormData();
    const file = fileInput.files[0];
    if (!editing) {
      Object.entries(values).forEach(([k, val2]) => {
        if (val2 !== "" || k === "title") fd.append(k, val2);
      });
    } else {
      // Kirim hanya field yang berubah (menghindari validasi unik judul pada data yang sama).
      Object.entries(values).forEach(([k, val2]) => {
        const old =
          item[k] === null || item[k] === undefined ? "" : String(item[k]);
        if (old === val2) return;
        if (k === "release_year" && val2 === "") return;
        fd.append(k, val2);
      });
      if (!file && ![...fd.keys()].length) {
        toast("Tidak ada perubahan untuk disimpan.", "info");
        modal.close();
        return;
      }
    }
    if (file) fd.append("file_path", file);

    const btn = $("#formSubmit", form);
    const label = btn.textContent;
    btn.disabled = true;
    btn.textContent = "Menyimpan...";
    try {
      const api = Api.media(key);
      if (editing) await api.update(item.id, fd);
      else await api.create(fd);
      toast(
        `${m.label} berhasil ${editing ? "diperbarui" : "ditambahkan"}.`,
        "success",
      );
      modal.close();
      reloadMedia(key);
    } catch (err) {
      btn.disabled = false;
      btn.textContent = label;
      let shown = false;
      if (err.errors) {
        Object.entries(err.errors).forEach(([k, msgs]) => {
          if (form.elements[k]) {
            setErr(k, [].concat(msgs)[0]);
            shown = true;
          }
        });
      }
      if (!shown || err.status !== 422) {
        const b = $("#formBanner", form);
        b.textContent =
          err.status === 404
            ? `Endpoint /${m.endpoint} tidak ditemukan di backend. Pastikan fitur ${m.label} sudah tersedia.`
            : errorText(err);
        b.classList.remove("hidden");
      }
    }
  });
}

async function deleteItem(key, id) {
  const m = MEDIA[key];
  const item = (state.items[key] || []).find(
    (i) => String(i.id) === String(id),
  );
  const ok = await confirmDialog({
    title: `Hapus ${m.label}?`,
    danger: true,
    confirmText: "Ya, hapus",
    message: `<strong class="text-white">${esc(item ? item.title : m.label)}</strong> beserta thumbnail-nya akan dihapus permanen dan tidak dapat dikembalikan.`,
  });
  if (!ok) return;
  try {
    const res = await Api.media(key).remove(id);
    toast((res && res.message) || `${m.label} berhasil dihapus.`, "success");
    reloadMedia(key);
  } catch (err) {
    toast(errorText(err), "error");
  }
}

/* ============================================================ USER */
async function loadCollections() {
  const data = await Api.collections.get(state.user.id);
  state.col = {};
  collKeys.forEach((k) => {
    const ep = MEDIA[k].endpoint;
    state.col[ep] = Array.isArray(data[ep]) ? data[ep] : [];
  });
  state.mem = membershipOf(data);
}

const colItems = (key) => colOf(key);

function renderUserOverview() {
  const first = String(state.user.name || "Member").split(" ")[0];
  const stat = (key, n) => `
      <a href="#collection" data-goto-sub="${key}" class="group flex items-center gap-4 rounded-2xl border border-border/10 bg-bgsection p-5 shadow-lg transition hover:-translate-y-1 hover:border-actext/40">
        <span class="flex h-14 w-14 items-center justify-center rounded-xl ${MEDIA[key].tone.soft} ${MEDIA[key].tone.icon}">${icon(key, "h-7 w-7")}</span>
        <div><p class="text-3xl font-extrabold text-white">${n}</p><p class="text-sm text-mutedtext">${MEDIA[key].label} di koleksi</p></div>
      </a>`;
  const recent = collKeys
    .flatMap((k) => colOf(k).map((it) => ({ it, k })))
    .slice(0, 6);
  view.innerHTML = `
      <div class="mb-8">
        <p class="text-sm font-bold uppercase tracking-widest text-actext">Dashboard Member</p>
        <h1 class="mt-1 text-3xl font-extrabold text-white">Halo, ${esc(first)}</h1>
        <p class="mt-1 text-sm text-mutedtext">Simpan anime, manga, drama, dan novel favoritmu ke koleksi pribadi.</p>
      </div>
      <div class="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">${collKeys.map((k) => stat(k, colOf(k).length)).join("")}</div>
      <section class="mt-10">
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-bold text-white">Dalam koleksimu</h2>
          <a href="#explore" class="text-sm font-semibold text-actext hover:underline">Jelajahi katalog →</a>
        </div>
        <div class="mt-4">${
          recent.length
            ? `<div class="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-6">${recent.map(({ it, k }) => posterCard(it, k)).join("")}</div>`
            : emptyBox(
                "Koleksimu masih kosong",
                "Jelajahi katalog lalu tambahkan anime, manga, drama, atau novel yang kamu suka.",
                `<a href="#explore" class="${primaryBtn}">Jelajahi sekarang</a>`,
              )
        }</div>
      </section>`;
}

function renderCollection() {
  const key = state.sub;
  const items = colItems(key);
  view.innerHTML = `
      <div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p class="text-sm font-bold uppercase tracking-widest text-actext">Koleksi Saya</p>
          <h1 class="mt-1 text-3xl font-extrabold text-white">${MEDIA[key].label} favorit</h1>
        </div>
        ${pills(
          collKeys.map((k) => ({
            id: k,
            label: MEDIA[k].label,
            count: colOf(k).length,
          })),
          key,
          "data-sub",
        )}
      </div>
      ${
        items.length
          ? `<div class="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">${items.map((it) => posterCard(it, key, collectionButton(key, it.id, true))).join("")}</div>`
          : emptyBox(
              `Belum ada ${MEDIA[key].label} di koleksi`,
              "Tambahkan dari halaman Jelajahi.",
              `<a href="#explore" class="${primaryBtn}">Jelajahi ${MEDIA[key].label}</a>`,
            )
      }`;
}

let exploreTimer = null;
async function renderExplore(token) {
  const key = state.sub;
  view.innerHTML = `
      <div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p class="text-sm font-bold uppercase tracking-widest text-actext">Jelajahi</p>
          <h1 class="mt-1 text-3xl font-extrabold text-white">Katalog ${MEDIA[key].label}</h1>
        </div>
        ${pills(
          collKeys.map((k) => ({ id: k, label: MEDIA[k].label })),
          key,
          "data-sub",
        )}
      </div>
      <div class="relative mb-6">
        <span class="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-mutedtext">${icon("search", "h-4 w-4")}</span>
        <input id="exploreSearch" type="search" value="${esc(state.explore.q)}" placeholder="Cari judul ${MEDIA[key].label.toLowerCase()}..." class="${INPUT} !pl-11" aria-label="Cari">
      </div>
      <div id="exploreGrid">${skeletonGrid()}</div>`;

  $("#exploreSearch").addEventListener("input", (e) => {
    state.explore.q = e.target.value.trim();
    clearTimeout(exploreTimer);
    exploreTimer = setTimeout(() => loadExplore(key, ++renderToken), 350);
  });
  loadExplore(key, token);
}

async function loadExplore(key, token) {
  const grid = $("#exploreGrid");
  if (!grid) return;
  try {
    state.explore[key] = await Api.media(key).list(state.explore.q);
  } catch (err) {
    if (token !== renderToken) return;
    grid.innerHTML = errorBox(err, "data-retry-explore");
    return;
  }
  if (token !== renderToken) return;
  paintExplore(key);
}

function paintExplore(key) {
  const grid = $("#exploreGrid");
  if (!grid || state.tab !== "explore") return;
  const items = state.explore[key] || [];
  grid.innerHTML = items.length
    ? `<div class="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">${items.map((it) => posterCard(it, key, collectionButton(key, it.id, state.mem[key].has(String(it.id))))).join("")}</div>`
    : emptyBox(
        "Tidak ada hasil",
        state.explore.q
          ? "Coba kata kunci lain."
          : `Belum ada ${MEDIA[key].label} di katalog.`,
      );
}

async function openDetail(key, id) {
  const found = [
    ...(state.explore[key] || []),
    ...colItems(key),
    ...(state.items[key] || []),
  ].find((i) => String(i.id) === String(id));
  const canCollect = state.role === "user" && MEDIA[key].collection;
  const action = (it) =>
    canCollect
      ? collectionButton(key, it.id, state.mem[key].has(String(it.id)), false)
      : "";
  const modal = openModal({
    title: MEDIA[key].label,
    size: "xl",
    html: found
      ? detailHTML(found, key, action(found))
      : '<div class="p-10 text-center text-sm text-mutedtext">Memuat...</div>',
  });
  try {
    const full = await Api.media(key).get(id);
    if (full && full.id !== undefined)
      modal.body.innerHTML = detailHTML(full, key, action(full));
  } catch (err) {
    if (!found)
      modal.body.innerHTML = `<div class="p-10 text-center text-sm text-rose-300">${esc(errorText(err))}</div>`;
  }
}

async function handleCollect(btn) {
  const res = await toggleCollection(btn, state.user.id, state.mem);
  if (!res) return;
  try {
    await loadCollections();
  } catch (e) {
    /* tampilan tetap memakai state lokal */
  }
  const { type: key, id } = btn.dataset;
  // Perbarui tombol yang sama di modal / grid.
  $$(`[data-collect][data-type="${key}"][data-id="${id}"]`).forEach((b) => {
    if (b.isConnected && b !== btn)
      b.outerHTML = collectionButton(
        key,
        id,
        state.mem[key].has(String(id)),
        b.dataset.compact === "true",
      );
  });
  if (btn.isConnected)
    btn.outerHTML = collectionButton(
      key,
      id,
      state.mem[key].has(String(id)),
      btn.dataset.compact === "true",
    );
  if (state.tab === "collection") renderCollection();
  else if (state.tab === "overview") renderUserOverview();
}

/* ============================================================ events */
document.addEventListener("click", (e) => {
  const t = e.target;
  const q = (sel) => t.closest(sel);

  let el;
  if ((el = q("[data-quick-add]"))) {
    state.pendingAdd = el.dataset.quickAdd;
    location.hash = "#" + el.dataset.quickAdd;
    return;
  }
  if ((el = q("[data-add]"))) {
    openForm(el.dataset.add);
    return;
  }
  if ((el = q("[data-edit]"))) {
    const key = el.dataset.type;
    const item = (state.items[key] || []).find(
      (i) => String(i.id) === el.dataset.edit,
    );
    if (item) openForm(key, item);
    return;
  }
  if ((el = q("[data-delete]"))) {
    deleteItem(el.dataset.type, el.dataset.delete);
    return;
  }
  if ((el = q("[data-retry]"))) {
    delete state.items[el.dataset.retry];
    renderMedia(el.dataset.retry, ++renderToken);
    return;
  }
  if ((el = q("[data-retry-explore]"))) {
    loadExplore(state.sub, ++renderToken);
    return;
  }
  if ((el = q("[data-sub]"))) {
    state.sub = el.dataset.sub;
    route();
    return;
  }
  if ((el = q("[data-goto-sub]"))) {
    state.sub = el.dataset.gotoSub;
    return;
  } // lanjut mengikuti href
  if ((el = q("[data-collect]"))) {
    handleCollect(el);
    return;
  }
  if ((el = q("[data-detail]"))) {
    openDetail(el.dataset.type, el.dataset.detail);
  }
});

window.addEventListener("hashchange", () => {
  if (state.user) route();
});

/* ============================================================ boot */
async function boot() {
  $("#boot").classList.remove("hidden");
  $("#bootError").classList.add("hidden");
  $("#bootError").classList.remove("flex");
  try {
    state.role = await resolveRole();
    state.user = Auth.user();
    if (!state.user)
      throw new Error("Data akun tidak ditemukan. Silakan login ulang.");
    if (state.role !== "creator" && state.role !== "user")
      throw new Error(
        state.role
          ? `Role "${state.role}" tidak dikenali oleh dashboard.`
          : "Role akun tidak dapat ditentukan dari response backend.",
      );
    if (state.role === "user") await loadCollections();
    $("#boot").classList.add("hidden");
    $("#shell").classList.remove("hidden");
    route();
  } catch (err) {
    if (err && err.status === 401) return; // sudah diarahkan ke login
    $("#boot").classList.add("hidden");
    $("#bootErrorText").textContent = errorText(err);
    $("#bootError").classList.remove("hidden");
    $("#bootError").classList.add("flex");
  }
}
$("#bootRetry").addEventListener("click", boot);

if (Auth.isLoggedIn()) boot();
else location.replace("login.html?next=dashboard.html");
