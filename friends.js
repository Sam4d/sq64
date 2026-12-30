// Only signed-in players open a socket. Server-side row policies limit the feed
// to games and requests involving this player. Polls cover offline/reconnects.
import { authReady } from "./identity";
const listeners = new Set();
export function watchFriends(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export function connectFriends() {
  authReady.then(({ user, client }) => {
    if (!user) return;
    const channel = client.channel("rooked-" + user.id);
    for (const table of ["sq_matches", "sq_links"]) {
      for (const event of ["INSERT", "UPDATE"]) {
        channel.on(
          "postgres_changes",
          { schema: "public", table, event },
          ({ new: row }) => {
            if (row.sender !== user.id && row.recipient !== user.id) return;
            for (const fn of listeners)
              fn(table, row, row.recipient === user.id);
          },
        );
      }
    }
    channel.subscribe();
  });
}
