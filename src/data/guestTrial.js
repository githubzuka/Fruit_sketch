// Guest trial: a visitor who is not signed in can try drawing 3 fruits before
// being asked to create an account. Stored in localStorage so it survives
// reloads but is per-device (a signed-in account has its own DB allowance).
//
// When a guest hits Submit we also stash the pending drawing (strokes, fruit
// and mode) so that right after they sign up / sign in their drawing is
// automatically analysed and tracked in their profile.

const KEY = "fs_guest_draws";
const PENDING_KEY = "fs_pending_drawing";
export const GUEST_DRAW_LIMIT = 3;

export function getGuestDraws() {
  try {
    const raw = localStorage.getItem(KEY);
    const n = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

export function addGuestDraw() {
  const next = Math.min(GUEST_DRAW_LIMIT, getGuestDraws() + 1);
  try {
    localStorage.setItem(KEY, String(next));
  } catch {
    /* ignore storage errors */
  }
  return next;
}

export function guestRemaining() {
  return Math.max(0, GUEST_DRAW_LIMIT - getGuestDraws());
}

export function resetGuestDraws() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

export function savePendingDrawing(payload) {
  try {
    localStorage.setItem(PENDING_KEY, JSON.stringify(payload));
  } catch {
    /* ignore */
  }
}

export function getPendingDrawing() {
  try {
    const raw = localStorage.getItem(PENDING_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearPendingDrawing() {
  try {
    localStorage.removeItem(PENDING_KEY);
  } catch {
    /* ignore */
  }
}
