// Signed-in state on the frontend mirrors the server session (/auth/me).
// Kept tiny: helpers to read/write the cached user between pages.

export function setSignedInUser(user) {
  localStorage.setItem("fs_user", JSON.stringify(user));
}

export function getSignedInUser() {
  try {
    return JSON.parse(localStorage.getItem("fs_user")) ?? null;
  } catch {
    return null;
  }
}

export function clearSignedInUser() {
  localStorage.removeItem("fs_user");
}
