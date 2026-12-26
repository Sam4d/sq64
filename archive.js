const database = new Promise((resolve, reject) => {
  const request = indexedDB.open("sq64", 1);
  request.onupgradeneeded = () =>
    request.result.createObjectStore("games", { keyPath: "id" });
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});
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
    tx.oncomplete = () => resolve(query.result);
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
    tx.oncomplete = resolve;
    tx.onabort = () => reject(tx.error);
  });
}
