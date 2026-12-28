/* Katalog publik Anime / Manga (data dari backend FliRest). */
import {
  MEDIA,
  Auth,
  Api,
  $,
  esc,
  openModal,
  posterCard,
  detailHTML,
  collectionButton,
  toggleCollection,
  membershipOf,
  errorText,
  resolveRole,
  icon,
} from "./app.js";

const key = document.body.dataset.resource;
const m = MEDIA[key];
const grid = $("#grid");
const stateBox = $("#state");
const hint = $("#memberHint");

let items = [];
let selectedGenre = "";
let role = null; // "user" | "creator" | null (tamu)
let mem = {
  anime: new Set(),
  manga: new Set(),
  drama: new Set(),
  novel: new Set(),
};
let timer = null;
let seq = 0;

const isMember = () => role === "user";

function action(it, compact) {
  if (isMember())
    return collectionButton(key, it.id, mem[key].has(String(it.id)), compact);
  if (role === "creator")
    return compact
      ? ""
      : `<a href="dashboard.html#${key}" class="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-hover">Kelola di dashboard</a>`;
  return `<a href="login.html" class="inline-flex w-full items-center justify-center rounded-xl border border-border/30 px-3 py-2 text-xs font-semibold text-secondtext transition hover:border-actext/50 hover:text-actext ${compact ? "" : "sm:w-auto sm:px-5 sm:py-2.5 sm:text-sm"}">Login</a>`;
}

function genreValues(item) {
  const value = item && item.genre;
  if (Array.isArray(value))
    return value.map((v) => String(v).trim()).filter(Boolean);
  if (value == null) return [];
  // Backend umumnya menyimpan genre sebagai teks; dukung juga beberapa genre dipisah koma/titik koma.
  return String(value)
    .split(/[;,]/)
    .map((v) => v.trim())
    .filter(Boolean);
}

function updateGenreOptions() {
  const select = $("#genreFilter");
  if (!select) return;
  const genres = [
    ...new Map(
      items
        .flatMap(genreValues)
        .map((genre) => [genre.toLocaleLowerCase("id-ID"), genre]),
    ).values(),
  ].sort((a, b) => a.localeCompare(b, "id-ID"));
  const exists = genres.some(
    (genre) =>
      genre.toLocaleLowerCase("id-ID") ===
      selectedGenre.toLocaleLowerCase("id-ID"),
  );
  if (selectedGenre && !exists) selectedGenre = "";
  select.innerHTML =
    '<option value="">Semua genre</option>' +
    genres
      .map(
        (genre) =>
          `<option value="${esc(genre)}" ${genre.toLocaleLowerCase("id-ID") === selectedGenre.toLocaleLowerCase("id-ID") ? "selected" : ""}>${esc(genre)}</option>`,
      )
      .join("");
  select.value = selectedGenre;
}

function paint() {
  stateBox.innerHTML = "";
  updateGenreOptions();
  const visibleItems = selectedGenre
    ? items.filter((it) =>
        genreValues(it).some(
          (genre) =>
            genre.toLocaleLowerCase("id-ID") ===
            selectedGenre.toLocaleLowerCase("id-ID"),
        ),
      )
    : items;
  if (!visibleItems.length) {
    const q = $("#searchInput").value.trim();
    const filtered = Boolean(selectedGenre);
    const title = filtered
      ? `Tidak ada ${m.label.toLowerCase()} dengan genre ${esc(selectedGenre)}`
      : q
        ? m.label + " tidak ditemukan"
        : "Belum ada " + m.label;
    const message = filtered
      ? "Pilih genre lain atau gunakan Semua genre."
      : q
        ? "Coba kata kunci lain."
        : "Katalog akan terisi setelah creator menambahkan konten.";
    stateBox.innerHTML = `<div class="rounded-2xl border border-dashed border-border/30 bg-bgsection/40 px-6 py-16 text-center">
        <p class="text-lg font-bold text-white">${title}</p>
        <p class="mt-1 text-sm text-mutedtext">${message}</p></div>`;
    grid.innerHTML = "";
    return;
  }
  grid.innerHTML = visibleItems
    .map((it) => posterCard(it, key, action(it, true)))
    .join("");
}

async function load() {
  const my = ++seq;
  grid.innerHTML = "";
  stateBox.innerHTML = `<div class="flex flex-col items-center py-20"><div class="h-12 w-12 animate-spin rounded-full border-4 border-actext border-t-transparent"></div>
      <p class="mt-4 animate-pulse text-sm text-mutedtext">Memuat ${m.label.toLowerCase()}...</p></div>`;
  try {
    const data = await Api.media(key).list($("#searchInput").value.trim());
    if (my !== seq) return;
    items = data;
    paint();
  } catch (err) {
    if (my !== seq) return;
    stateBox.innerHTML = `<div class="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-8 text-center">
        <p class="text-lg font-bold text-rose-300">Gagal memuat data</p>
        <p class="mt-1 text-sm text-rose-200/80">${esc(errorText(err))}</p>
        <button id="retry" class="mt-4 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500">Coba lagi</button></div>`;
    $("#retry").addEventListener("click", load);
  }
}

async function initSession() {
  if (!Auth.isLoggedIn()) return;
  try {
    role = await resolveRole();
    if (role === "user") {
      mem = membershipOf(await Api.collections.get(Auth.user().id));
      hint.innerHTML = `Kamu masuk sebagai member. Tekan <strong>Tambah ke koleksi</strong> pada judul favoritmu. <a href="dashboard.html#collection" class="font-semibold underline">Lihat koleksi</a>`;
      hint.classList.remove("hidden");
    }
  } catch (e) {
    role = null;
  }
  if (items.length) paint();
}

$("#searchInput").addEventListener("input", () => {
  clearTimeout(timer);
  timer = setTimeout(load, 350);
});
$("#genreFilter").addEventListener("change", (event) => {
  selectedGenre = event.target.value;
  paint();
});

document.addEventListener("click", async (e) => {
  const collect = e.target.closest("[data-collect]");
  if (collect) {
    if (!(await toggleCollection(collect, Auth.user().id, mem))) return;
    const id = collect.dataset.id;
    document
      .querySelectorAll(`[data-collect][data-type="${key}"][data-id="${id}"]`)
      .forEach((b) => {
        b.outerHTML = collectionButton(
          key,
          id,
          mem[key].has(String(id)),
          b.dataset.compact === "true",
        );
      });
    return;
  }
  const d = e.target.closest("[data-detail]");
  if (!d) return;
  const id = d.dataset.detail;
  const found = items.find((i) => String(i.id) === String(id));
  const modal = openModal({
    title: m.label,
    size: "xl",
    html: found
      ? detailHTML(found, key, action(found, false))
      : '<div class="p-10 text-center text-sm text-mutedtext">Memuat...</div>',
  });
  try {
    const full = await Api.media(key).get(id);
    if (full && full.id !== undefined)
      modal.body.innerHTML = detailHTML(full, key, action(full, false));
  } catch (err) {
    if (!found)
      modal.body.innerHTML = `<div class="p-10 text-center text-sm text-rose-300">${esc(errorText(err))}</div>`;
  }
});

load();
initSession();
