/* Semua komunikasi dengan backend FliRest. */
import { API_BASE_URL } from "./config.js";

export const API_BASE = API_BASE_URL.replace(/\/+$/, "");

export const MEDIA = {
  anime: {
    key: "anime",
    label: "Anime",
    endpoint: "animes",
    collection: true,
    countField: "total_episode",
    countLabel: "Total Episode",
    countUnit: "Episode",
    tone: {
      badge: "bg-blue-600",
      text: "text-blue-300",
      soft: "bg-blue-500/15",
      icon: "text-blue-300",
    },
  },
  manga: {
    key: "manga",
    label: "Manga",
    endpoint: "mangas",
    collection: true,
    countField: "total_chapter",
    countLabel: "Total Chapter",
    countUnit: "Chapter",
    tone: {
      badge: "bg-cyan-600",
      text: "text-cyan-300",
      soft: "bg-cyan-500/15",
      icon: "text-cyan-300",
    },
  },
  drama: {
    key: "drama",
    label: "Drama",
    endpoint: "dramas",
    collection: true,
    countField: "total_episode",
    countLabel: "Total Episode",
    countUnit: "Episode",
    tone: {
      badge: "bg-teal-600",
      text: "text-teal-300",
      soft: "bg-teal-500/15",
      icon: "text-teal-300",
    },
  },
  novel: {
    key: "novel",
    label: "Novel",
    endpoint: "novels",
    collection: true,
    countField: "total_chapter",
    countLabel: "Total Chapter",
    countUnit: "Chapter",
    tone: {
      badge: "bg-indigo-600",
      text: "text-indigo-300",
      soft: "bg-indigo-500/15",
      icon: "text-indigo-300",
    },
  },
};

/* ---------- sesi login ---------- */
export const Auth = {
  token: () => localStorage.getItem("fliplay.token"),
  user: () => JSON.parse(localStorage.getItem("fliplay.user") || "null"),
  isLoggedIn: () => Boolean(Auth.token()),
  save(token, user) {
    if (token) localStorage.setItem("fliplay.token", token);
    if (user) localStorage.setItem("fliplay.user", JSON.stringify(user));
  },
  clear() {
    localStorage.removeItem("fliplay.token");
    localStorage.removeItem("fliplay.user");
  },
};

/* ---------- fetch dasar ---------- */
const MESSAGES = {
  401: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
  403: "Anda tidak memiliki akses untuk melakukan aksi ini.",
  404: "Data atau endpoint tidak ditemukan.",
  409: "Data sudah ada.",
  422: "Data yang dikirim tidak valid.",
};

function apiError(status, message, errors) {
  const error = new Error(message);
  error.status = status;
  error.errors = errors;
  return error;
}

async function request(path, { method = "GET", body, auth = true } = {}) {
  const headers = { Accept: "application/json" };
  const token = auth ? Auth.token() : null;
  if (token) headers.Authorization = `Bearer ${token}`;

  if (body && !(body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(API_BASE + path, { method, headers, body });
  } catch {
    throw apiError(
      0,
      `Tidak dapat terhubung ke server (${API_BASE}). Pastikan backend berjalan dan CORS mengizinkan origin halaman ini.`,
    );
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401 && token) {
      Auth.clear();
      const next = location.pathname.includes("dashboard")
        ? "&next=dashboard.html"
        : "";
      location.href = "login.html?expired=1" + next;
    }
    const fallback =
      MESSAGES[response.status] ||
      `Permintaan gagal (HTTP ${response.status}).`;
    throw apiError(response.status, data?.message || fallback, data?.errors);
  }

  return data;
}

/* Laravel bisa mengembalikan [..], { data: [..] }, atau { data: { data: [..] } }. */
const toList = (body) =>
  [body, body?.data, body?.data?.data].find(Array.isArray) || [];
const toItem = (body) => (body?.data !== undefined ? body.data : body);

/* ---------- endpoint ---------- */
async function authenticate(path, payload) {
  const data = await request(path, {
    method: "POST",
    body: payload,
    auth: false,
  });
  Auth.save(data.access_token, data.user);
  return data;
}

export const Api = {
  login: (email, password) => authenticate("/auth/login", { email, password }),
  register: (payload) => authenticate("/auth/register", payload),

  async me() {
    const data = await request("/auth/me");
    return data?.user || toItem(data);
  },

  async logout() {
    await request("/auth/logout", { method: "POST" }).catch(() => {});
    Auth.clear();
  },

  media(key) {
    const url = "/" + MEDIA[key].endpoint;
    return {
      list: (search) => {
        const query = search ? "?" + new URLSearchParams({ search }) : "";
        return request(url + query, { auth: false }).then(toList);
      },
      get: (id) => request(`${url}/${id}`, { auth: false }).then(toItem),
      create: (form) =>
        request(url, { method: "POST", body: form }).then(toItem),
      update: (id, form) => {
        // Laravel tidak membaca multipart pada PUT, jadi pakai POST + _method.
        form.append("_method", "PUT");
        return request(`${url}/${id}`, { method: "POST", body: form }).then(
          toItem,
        );
      },
      remove: (id) => request(`${url}/${id}`, { method: "DELETE" }),
    };
  },

  collections: {
    get: (userId) =>
      request(`/members/${userId}/collections`).then(
        (body) => toItem(body) || {},
      ),
    add: (userId, key, id) =>
      request(`/members/${userId}/${MEDIA[key].endpoint}/${id}`, {
        method: "POST",
      }),
    remove: (userId, key, id) =>
      request(`/members/${userId}/${MEDIA[key].endpoint}/${id}`, {
        method: "DELETE",
      }),
  },
};

/* ---------- role ("creator" atau "user") ---------- */
function roleOf(user) {
  const role =
    user?.role ?? user?.role_name ?? user?.roles?.[0]?.name ?? user?.roles?.[0];
  return typeof role === "string" ? role.toLowerCase() : null;
}

function roleFromToken() {
  try {
    const payload = Auth.token()
      .split(".")[1]
      .replace(/-/g, "+")
      .replace(/_/g, "/");
    return roleOf(JSON.parse(atob(payload)));
  } catch {
    return null;
  }
}

/* Urutan: data tersimpan -> /auth/me -> isi token -> cek endpoint koleksi. */
export async function resolveRole() {
  let user = Auth.user();
  let role = roleOf(user);
  if (role) return role;

  try {
    const me = await Api.me();
    user = { ...user, ...me };
    Auth.save(null, user);
    role = roleOf(me);
  } catch (error) {
    if (error.status === 401 || error.status === 0) throw error;
  }

  role = role || roleFromToken();

  if (!role && user?.id != null) {
    try {
      await Api.collections.get(user.id);
      role = "user";
    } catch (error) {
      if (error.status === 0) throw error;
      if (error.status === 403) role = "creator"; // koleksi hanya untuk role user
    }
  }

  if (role) Auth.save(null, { ...user, role });
  return role;
}
