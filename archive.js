import { authReady, request } from "./identity";
const pending = new Map();
async function cloud(game) {
  const { user } = await authReady;
  if (!user) return;
  clearTimeout(pending.get(game.id));
  pending.set(
    game.id,
    setTimeout(async () => {
      pending.delete(game.id);
      try {
        if (game.moves?.length)
          await request("save", { items: [{ ...game, rows: [] }] });
        else await request("delete", { id: game.id });
      } catch {
        window.dispatchEvent(new Event("sync-error"));
      }
    }, 650),
  );
}
const database = authReady.then(
  ({ user }) =>
    new Promise((resolve, reject) => {
      const request = indexedDB.open(user ? "sq64-" + user.id : "sq64", 1);
      request.onupgradeneeded = () =>
        request.result.createObjectStore("games", { keyPath: "id" });
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    }),
);
export async function archive(game) {
  const db = await database;
  return new Promise((resolve, reject) => {
    const tx = db.transaction("games", game ? "readwrite" : "readonly");
    const store = tx.objectStore("games");
    const query = game
      ? game.moves.length
        ? store.put(game)
        : store.delete(game.id)
      : store.getAll();
    tx.oncomplete = () => {
      if (game) cloud(game);
      resolve(query.result);
    };
    tx.onabort = () => reject(tx.error);
  });
}
// An archived snapshot must never overwrite newer moves in a live game.
export async function cacheReview(data, rows) {
  const db = await database;
  const store = db.transaction("games", "readwrite").objectStore("games");
  const request = store.get(data.id);
  request.onsuccess = () => {
    const game = request.result;
    if (game && game.moves.join(" ") === data.moves.join(" "))
      store.put({ ...game, rows });
  };
}
export async function removeGame(id) {
  const db = await database;
  return new Promise((resolve, reject) => {
    const tx = db.transaction("games", "readwrite");
    tx.objectStore("games").delete(id);
    tx.oncomplete = () => {
      cloud({ id });
      resolve();
    };
    tx.onabort = () => reject(tx.error);
  });
}
export async function mergeGames(games, sync = true) {
  const db = await database;
  return new Promise((resolve, reject) => {
    const tx = db.transaction("games", "readwrite");
    const store = tx.objectStore("games");
    for (const game of games) store.add(game);
    tx.oncomplete = () => {
      if (sync) games.forEach(cloud);
      resolve();
    };
    tx.onabort = () => reject(tx.error);
  });
}
