// Talks to the Flask image-upload backend (Cloudinary + MongoDB).
// Reads VITE_API_URL (Vite's prefix) and falls back to REACT_APP_API_URL
// (used in some hosting dashboards).
// In a production build (e.g. Vercel) the default is same-origin "/api", which
// vercel.json rewrites to the deployed Flask API (see vercel.json) — the browser
// never makes a cross-origin request, so CORS and third-party cookies are not
// needed. In local dev the default is localhost:5000, whose cookie is same-site.
//
// An env value that lacks a scheme (e.g. "fruitsketch-api.onrender.com") would
// resolve as a relative path and 404, so it counts as unset unless it is either
// an absolute http(s) URL or a root-relative path ("/api").
function resolveApiUrl(raw) {
  const value = String(raw ?? "").trim().replace(/\/+$/, "");
  if (!value) return null;
  if (/^https?:\/\//i.test(value) || value.startsWith("/")) return value;
  return null;
}

const RAW_API_URL =
  resolveApiUrl(import.meta.env.VITE_API_URL) ??
  resolveApiUrl(import.meta.env.REACT_APP_API_URL) ??
  "/api";
const API_BASE = RAW_API_URL;

export { API_BASE };

// Session cookies so /auth/me and admin routes work.
const FETCH_OPTS = { credentials: "include" };

// A Render free-tier API sleeps after 15 min idle and its first request can
// take 20-50s to wake. Without a timeout the whole UI would sit on the
// skeletons that long. Abort after this and let the app fall back to its
// cached state (signed-out) so the page is always usable.
const FETCH_TIMEOUT_MS = 12000;

function withTimeout(init = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  return {
    init: { ...init, signal: controller.signal },
    done: () => clearTimeout(timer),
  };
}

async function apiFetch(url, init) {
  const { init: timedInit, done } = withTimeout(init);
  try {
    return await fetch(url, timedInit);
  } catch (err) {
    if (err.name === "AbortError") throw new Error("The server is waking up — please try again.");
    throw new Error("Can’t reach the server. Check that the backend is running.");
  } finally {
    done();
  }
}

async function handle(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const down = res.status >= 500 ? "Can’t reach the server. Check that the backend is running." : null;
    throw new Error(data.error || down || `Request failed (${res.status})`);
  }
  return data;
}

export async function fetchObjects() {
  return handle(await apiFetch(`${API_BASE}/objects`, FETCH_OPTS));
}

/** Extracts a real reference image URL for a typed object name (before creating it). */
export async function fetchObjectPreview(name) {
  const params = new URLSearchParams({ name });
  return handle(await apiFetch(`${API_BASE}/objects/preview-image?${params.toString()}`, FETCH_OPTS));
}

export async function fetchContributors() {
  return handle(await apiFetch(`${API_BASE}/contributors`, FETCH_OPTS));
}

export async function createObject(name, referenceFile) {
  const body = new FormData();
  body.append("name", name);
  if (referenceFile) body.append("reference", referenceFile);
  return handle(await apiFetch(`${API_BASE}/objects`, { method: "POST", credentials: "include", body }));
}

export async function submitDrawing({ object, blob }) {
  const body = new FormData();
  body.append("object", object);
  body.append("image", blob, `${object}-sketch.png`);
  return handle(await apiFetch(`${API_BASE}/drawings`, { method: "POST", credentials: "include", body }));
}

export async function predictSketch(blob) {
  const body = new FormData();
  body.append("image", blob, "sketch.png");
  return handle(await apiFetch(`${API_BASE}/predict`, { method: "POST", credentials: "include", body }));
}

export async function signUp({ name, email, password, role = "user", childEmail = "" }) {
  return handle(await apiFetch(`${API_BASE}/auth/signup`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, password, role, child_email: childEmail }),
  }));
}

export async function logIn({ email, password }) {
  return handle(await apiFetch(`${API_BASE}/auth/login`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  }));
}

export async function logOut() {
  return handle(await apiFetch(`${API_BASE}/auth/logout`, { method: "POST", credentials: "include" }));
}

export async function fetchMe() {
  const res = await apiFetch(`${API_BASE}/auth/me`, FETCH_OPTS);
  if (!res.ok) throw new Error(`Request failed (${res.status})`);
  return res.json();
}
export const getMe = fetchMe;

export async function fetchAdminOverview() {
  return handle(await apiFetch(`${API_BASE}/admin/overview`, FETCH_OPTS));
}

export async function fetchAdminUser(email) {
  return handle(await apiFetch(`${API_BASE}/admin/user/${encodeURIComponent(email)}`, FETCH_OPTS));
}

export async function deleteAdminUser(email) {
  return handle(await apiFetch(`${API_BASE}/admin/user/${encodeURIComponent(email)}`, {
    method: "DELETE", credentials: "include",
  }));
}

export async function featureContributor(name, featured) {
  return handle(await apiFetch(`${API_BASE}/admin/feature-contributor`, {
    method: "POST", credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, featured }),
  }));
}

export async function featureImage(id, featured) {
  return handle(await apiFetch(`${API_BASE}/admin/feature-image`, {
    method: "POST", credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, featured }),
  }));
}

export async function fetchProfile() {
  return handle(await apiFetch(`${API_BASE}/profile`, FETCH_OPTS));
}

export async function fetchDrawingUsage() {
  return handle(await apiFetch(`${API_BASE}/drawings/usage`, FETCH_OPTS));
}

/** Records one completed drawing in a mode along with its AI prediction report & image. */
export async function recordDrawingUsage(mode, { imageBlob = null, report = null } = {}) {
  if (imageBlob || report) {
    const body = new FormData();
    body.append("mode", mode);
    if (report) body.append("report", JSON.stringify(report));
    if (imageBlob) body.append("image", imageBlob, `${report?.target_fruit || "fruit"}-${mode}.png`);
    return handle(await apiFetch(`${API_BASE}/drawings/usage`, {
      method: "POST",
      credentials: "include",
      body,
    }));
  }
  return handle(await apiFetch(`${API_BASE}/drawings/usage`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mode }),
  }));
}

export const IMAGES_PER_DATASET = 5;
export const DATASETS_FOR_TOP_CONTRIBUTOR = 3;
// Signed-in accounts are unlimited; guests get GUEST_DRAW_LIMIT (3) drawings
// in src/data/guestTrial.js. DRAWINGS_PER_MODE is kept for older imports.
export const DRAWINGS_PER_MODE = null;
export const DRAWING_MODES = ["practice", "test", "bonus"];
