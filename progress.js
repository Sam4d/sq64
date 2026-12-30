// Only learning data travels between devices. Preferences and clocks stay local.
export const defaults = {
  rating: 1000,
  ratingLog: [],
  placement: 0,
  done: [],
  seen: [],
  missed: [],
  daily: {},
  schedule: {},
  repertoire: [],
  puzzleBatch: 0,
};
let prefix = "",
  client,
  owner,
  timer,
  pending,
  status = "Local only";
const listeners = new Set();
const changeStatus = (s) => {
  status = s;
  for (const fn of listeners) fn(s);
};
export function watchSync(fn) {
  listeners.add(fn);
  fn(status);
  return () => listeners.delete(fn);
}
export const storageKey = (k) =>
  prefix && (Object.hasOwn(defaults, k) || k === "live") ? prefix + k : k;
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const union = (a, b) => [...new Set([...a, ...b])];
function clean(data) {
  const result = {};
  for (const [k, d] of Object.entries(defaults)) {
    const v = data?.[k];
    if (Array.isArray(d))
      result[k] = Array.isArray(v) ? v.filter((x) => typeof x === "string") : d;
    else if (k === "daily" || k === "schedule") {
      result[k] = Object.fromEntries(
        Object.entries(v || {}).filter(([id, x]) =>
          k === "daily"
            ? /^\d{4}-\d\d-\d\d$/.test(id) &&
              Array.isArray(x) &&
              x.every((p) => typeof p === "string")
            : Number.isFinite(x?.due) && Number.isInteger(x?.streak),
        ),
      );
    } else
      result[k] =
        Number.isInteger(v) &&
        v <= (k === "rating" ? 2800 : 10000) &&
        v >= (k === "rating" ? 200 : 0)
          ? v
          : d;
  }
  return result;
}
function read(k) {
  try {
    return JSON.parse(localStorage.getItem(k));
  } catch {
    return null;
  }
}
function snapshot() {
  return clean(
    Object.fromEntries(
      Object.keys(defaults).map((k) => [k, read(storageKey(k))]),
    ),
  );
}
// Compare against this device's last successful sync. Unchanged fields never
// overwrite another device's work. Preserve intentional removals on both sides.
export function mergeProgress(base, local, remote) {
  const b = clean(base),
    l = clean(local),
    r = clean(remote),
    out = { ...r };
  for (const k in defaults) {
    if (equal(b[k], l[k])) continue;
    if (equal(b[k], r[k])) {
      out[k] = l[k];
      continue;
    }
    if (k === "seen" || k === "done") out[k] = union(r[k], l[k]);
    else if (k === "missed" || k === "repertoire") {
      const removed = new Set(
        b[k].filter((x) => !l[k].includes(x) || !r[k].includes(x)),
      );
      out[k] = union(r[k], l[k]).filter((x) => !removed.has(x));
    } else if (k === "ratingLog") out[k] = union(r[k], l[k]).sort().slice(-365);
    else if (k === "daily" || k === "schedule") {
      out[k] = { ...r[k] };
      for (const [id, v] of Object.entries(l[k]))
        if (!equal(b[k][id], v))
          out[k][id] = k === "daily" ? union(r[k][id] || [], v) : v;
    } else out[k] = l[k];
  }
  return out;
}
function apply(now, final) {
  for (const k in defaults)
    if (!equal(now[k], final[k])) {
      localStorage.setItem(storageKey(k), JSON.stringify(final[k]));
      window.dispatchEvent(
        new CustomEvent("sq64-restore", {
          detail: { key: k, value: final[k] },
        }),
      );
    }
}
function guest() {
  return clean(
    Object.fromEntries(Object.keys(defaults).map((k) => [k, read(k)])),
  );
}
export function guestAvailable() {
  if (!owner) return false;
  const g = guest();
  return Boolean(
    g.done.length ||
    g.seen.length ||
    g.repertoire.length ||
    g.missed.length ||
    g.placement ||
    g.rating !== defaults.rating ||
    g.ratingLog.length ||
    Object.keys(g.schedule).length ||
    Object.keys(g.daily).length,
  );
}
export async function copyGuest() {
  if (!owner) return false;
  await syncProgress();
  const now = snapshot(),
    other = guest();
  const merged = mergeProgress(defaults, now, other);
  // A player with existing puzzle activity keeps their account rating.
  if (now.seen.length || now.missed.length || now.rating !== 1000) {
    merged.rating = now.rating;
    merged.ratingLog = now.ratingLog;
  }
  merged.placement = Math.max(now.placement, other.placement);
  apply(now, merged);
  // Keep the imported copy even when the network is unavailable.
  return (await syncProgress()) ? "synced" : "local";
}
async function exchange() {
  changeStatus("Syncing…");
  for (let i = 0; i < 3; i++) {
    const table = () => client.from("sq_progress");
    const { data, error } = await table()
      .select("progress,revision")
      .eq("owner", owner)
      .maybeSingle();
    if (error) throw error;
    const local = snapshot(),
      remote = clean(data?.progress),
      baseKey = prefix + "synced";
    const merged = mergeProgress(read(baseKey), local, remote);
    if (!data || !equal(merged, remote)) {
      const row = { progress: merged, revision: (data?.revision || 0) + 1 };
      const write = data
        ? table().update(row).eq("owner", owner).eq("revision", data.revision)
        : table().insert({ ...row, owner });
      const saved = await write.select("revision");
      if (saved.error?.code === "23505") continue;
      if (saved.error) throw saved.error;
      if (!saved.data.length) continue;
    }
    // Do not lose changes made while a write was in flight.
    const now = snapshot();
    const final = mergeProgress(local, now, merged);
    apply(now, final);
    localStorage.setItem(baseKey, JSON.stringify(merged));
    if (!equal(now, local)) continue;
    changeStatus("Progress synced");
    return true;
  }
  throw Error();
}
export function syncProgress() {
  if (!owner) return Promise.resolve(false);
  if (!pending)
    pending = exchange()
      .catch((error) => {
        changeStatus(
          error?.code === "PGRST205"
            ? "Saved on this device · Cloud storage isn’t set up yet"
            : "Saved here · Sync paused",
        );
        return false;
      })
      .finally(() => {
        pending = null;
      });
  return pending;
}
export function changed(k) {
  if (!owner || !Object.hasOwn(defaults, k)) return;
  changeStatus("Saved here · Sync pending");
  clearTimeout(timer);
  timer = setTimeout(syncProgress, 900);
}
export function startProgress(session) {
  if (!session.user) return;
  owner = session.user.id;
  prefix = "sq64:" + owner + ":";
  client = session.client;
  window.addEventListener("online", syncProgress);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden || status === "Saved here · Sync pending")
      syncProgress();
  });
}
