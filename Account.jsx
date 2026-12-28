import { cue, soundMove } from "./sound";
import React, { useState, useEffect, useMemo } from "react";
import { authReady, configured, request } from "./identity";
import { archive, mergeGames } from "./archive";
import { Chess } from "chess.js";
import Board, { usePlan } from "./Board";
function Match({ profile, initial, leave, opponent }) {
  const [room, set] = useState(initial),
    [msg, say] = useState(""),
    [sending, busy] = useState(false);
  const game = useMemo(() => {
    const g = new Chess();
    room.moves.forEach((m) => g.move(m));
    return g;
  }, [room.revision]);
  const plan = usePlan(game),
    side = profile.id === room.sender ? "w" : "b",
    playing = room.state === "playing";
  const previous = React.useRef(null);
  useEffect(() => {
    const old = previous.current;
    previous.current = room;
    if (!old) {
      if (playing && !room.moves.length) cue("game-start");
      return;
    }
    if (playing && room.moves.length > old.moves.length) {
      const m = game.history({ verbose: true }).at(-1);
      soundMove(m, m.color === side);
    }
    if (room.draw_by && room.draw_by !== old.draw_by) cue("drawoffer");
    if (!playing && old.state === "playing") cue("game-end");
  }, [room]);
  function update(next) {
    set((old) => (next.revision > old.revision ? next : old));
  }
  useEffect(() => {
    if (!playing && room.moves.length)
      archive({
        id: Date.parse(room.created_at),
        base: new Chess().fen(),
        moves: room.moves,
        side,
        opponent,
        stored: true,
        tab: "Friends",
        outcome: room.state,
        rows: [],
      }).catch(() => say("Game saved online only."));
    if (!playing) return;
    const tick = setInterval(() => {
      if (!document.hidden)
        request("poll", { id: room.id })
          .then(update)
          .catch(() => say("Reconnecting…"));
    }, 2500);
    return () => clearInterval(tick);
  }, [playing]);
  async function action(op, move) {
    busy(true);
    try {
      update(await request(op, { move, id: room.id, revision: room.revision }));
      say("");
    } catch (e) {
      say(e.message);
    } finally {
      busy(false);
    }
  }
  return (
    <div className="friendMatch toolStack">
      <button onClick={leave}>‹ Lobby</button>
      <b>
        vs {opponent} ·{" "}
        {playing
          ? game.turn() === side
            ? "Your turn"
            : "Waiting for opponent"
          : room.state}
      </b>
      <Board
        {...{
          game,
          plan,
          coords: true,
          enabled: playing && !sending && game.turn() === side,
          move: (m) => action("move", m),
          flip: side === "b",
        }}
      />
      {playing && (
        <div className="row">
          <button
            disabled={sending || room.draw_by === profile.id}
            onClick={() => action("offer")}
          >
            {room.draw_by === profile.id
              ? "Draw offered"
              : room.draw_by
                ? "Accept draw"
                : "Offer draw"}
          </button>
          <button
            onClick={() => confirm("Resign this game?") && action("resign")}
          >
            Resign
          </button>
        </div>
      )}
      <small>{msg}</small>
    </div>
  );
}
export default function Account() {
  const [identity, set] = useState(null),
    [lobby, display] = useState(null),
    [msg, say] = useState(""),
    [room, join] = useState(null);
  const { profile, friends = [], people = [], rooms = [] } = lobby || {};
  const name = (r) =>
    people.find(
      (p) => p.id === (r.sender === profile.id ? r.recipient : r.sender),
    )?.handle || "Opponent";
  async function load(op = "lobby", body = {}) {
    try {
      const value = await request(op, body);
      if (["register", "accept", "decline"].includes(op)) return load();
      display(value);
      say("");
    } catch (e) {
      say(e.message);
    }
  }
  useEffect(() => {
    authReady.then((v) => {
      set(v);
      if (v.user) load();
    });
  }, []);
  useEffect(() => {
    if (!profile || room) return;
    const timer = setInterval(() => {
      if (!document.hidden) load();
    }, 15000);
    return () => clearInterval(timer);
  }, [profile?.id, room]);
  async function sync() {
    say("Syncing…");
    try {
      const local = await archive(),
        remote = [];
      for (let offset = 0; ; offset += 200) {
        const rows = await request("history", { id: offset });
        remote.push(...rows.map((r) => r.game));
        if (rows.length < 200) break;
      }
      const ids = new Set(local.map((g) => g.id));
      await mergeGames(
        remote.filter((g) => !ids.has(g.id)),
        false,
      );
      const onlineIds = new Set(remote.map((g) => g.id));
      const missing = local.filter((g) => !onlineIds.has(g.id));
      for (let i = 0; i < missing.length; i += 20)
        await request("save", {
          items: missing.slice(i, i + 20).map((g) => ({ ...g, rows: [] })),
        });
      say("History synced. Open Games to review.");
    } catch (e) {
      say(e.message);
    }
  }
  useEffect(() => {
    if (profile) sync();
  }, [profile?.id]);
  if (!configured)
    return (
      <small>
        Local profile · Google sign-in and friend games need server
        configuration.
      </small>
    );
  if (!identity) return <small>Checking session…</small>;
  if (!identity.client) return <small>Account service offline</small>;
  if (!identity.user)
    return (
      <button
        className="primary"
        onClick={() =>
          identity.client.auth.signInWithOAuth({
            provider: "google",
            options: { redirectTo: location.origin + "/" },
          })
        }
      >
        Sign in with Google
      </button>
    );
  if (room)
    return (
      <Match
        profile={profile}
        initial={room}
        opponent={name(room)}
        leave={() => {
          join(null);
          load();
        }}
      />
    );
  return (
    <div className="accountLobby">
      <div className="row">
        <b>{profile ? "@" + profile.handle : identity.user.email}</b>
        <button
          onClick={async () => {
            await identity.client.auth.signOut();
            location.reload();
          }}
        >
          Sign out
        </button>
      </div>
      {lobby && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            load(profile ? "friend" : "register", {
              handle: e.target.handle.value.toLowerCase(),
            });
            e.target.reset();
          }}
        >
          <input
            name="handle"
            required
            pattern={"[A-Za-z0-9_]{3,22}"}
            minLength={3}
            maxLength={22}
            placeholder={profile ? "Friend’s handle" : "Choose a public handle"}
          />
          <button>{profile ? "Add friend" : "Create profile"}</button>
        </form>
      )}
      {profile && (
        <>
          <button onClick={sync}>Sync game history</button>
          {friends.map((f) => (
            <div className="row" key={f.id}>
              <b>{name(f)}</b>
              {f.accepted ? (
                <button onClick={() => load("invite", { id: f.id })}>
                  Invite to play
                </button>
              ) : f.recipient === profile.id ? (
                <button onClick={() => load("approve", { id: f.id })}>
                  Accept friend
                </button>
              ) : (
                <small>Pending</small>
              )}
              <button onClick={() => load("remove", { id: f.id })}>
                Remove
              </button>
            </div>
          ))}
          {rooms.map((r) => (
            <div className="row" key={r.id}>
              <b>{name(r)}</b>
              {r.state === "invited" ? (
                r.sender === profile.id ? (
                  <small>Invited</small>
                ) : (
                  <>
                    <button
                      onClick={() =>
                        load("accept", { id: r.id, revision: r.revision })
                      }
                    >
                      Accept game
                    </button>
                    <button
                      onClick={() =>
                        load("decline", { id: r.id, revision: r.revision })
                      }
                    >
                      Decline
                    </button>
                  </>
                )
              ) : (
                <button onClick={() => join(r)}>
                  {r.state === "playing" ? "Play now" : r.state}
                </button>
              )}
            </div>
          ))}
          <button onClick={() => load()}>Refresh lobby</button>
        </>
      )}
      <small>{msg}</small>
    </div>
  );
}
