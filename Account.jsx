import { watchSync, syncProgress, guestAvailable, copyGuest } from "./progress";
import { cue, soundMove } from "./sound";
import React, { useState, useEffect, useMemo } from "react";
import { accountIdentity, configured, request, returning } from "./identity";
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
  const [working, workingSet] = useState(false);
  const [syncState, setSyncState] = useState("");
  const [guest, offerGuest] = useState(guestAvailable);
  useEffect(() => watchSync(setSyncState), []);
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
      if (op === "accept") {
        join(value);
        return;
      }
      if (["register", "decline"].includes(op)) return load();
      display(value);
      say("");
    } catch (e) {
      say(e.message);
    }
  }
  useEffect(() => {
    accountIdentity().then((v) => {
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
    await syncProgress();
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
      <div className="localStatus">
        <b>Guest profile</b>
        <small>
          Progress is saved on this device. Google sign-in and friends aren’t
          connected on this site yet.
        </small>
      </div>
    );
  if (!identity) return <small>Checking session…</small>;
  if (!identity.client) return <small>Account service offline</small>;
  if (!identity.user)
    return (
      <div className="localStatus">
        <button
          className="primary"
          disabled={working}
          onClick={async () => {
            workingSet(true);
            try {
              const { signIn } = await import("./utils/supabase/client");
              await signIn(identity.client);
            } catch (e) {
              say(
                e.message || "Couldn't start Google sign-in. Please try again.",
              );
            } finally {
              workingSet(false);
            }
          }}
        >
          Sign in with Google
        </button>
        <form
          className="emailLink"
          onSubmit={async (e) => {
            e.preventDefault();
            const email = e.currentTarget.elements.email.value.trim();
            workingSet(true);
            try {
              const { sendLink } = await import("./utils/supabase/client");
              await sendLink(identity.client, email);
              say(
                "Open the sign-in link in this browser. Check your spam folder if it’s missing.",
              );
            } catch (e) {
              say(
                e.message || "Couldn’t send a sign-in link. Try again later.",
              );
            } finally {
              workingSet(false);
            }
          }}
        >
          <input
            type="email"
            name="email"
            required
            aria-label="Email address"
            autoComplete="email"
            placeholder="Email address"
          />
          <button disabled={working} type="submit">
            Email me a link
          </button>
        </form>
        <small role="status">
          {msg ||
            (returning
              ? "Sign-in was interrupted. Please try again."
              : "Sign in to save training. You can copy your guest progress after signing in.")}
        </small>
      </div>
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
        <b className="accountName">
          {profile ? "@" + profile.handle : identity.user.email}
        </b>
        <button
          onClick={async () => {
            if (
              !(await syncProgress()) &&
              !confirm(
                "Progress is still on this device. Sign out before syncing?",
              )
            )
              return;
            const { error } = await identity.client.auth.signOut({
              scope: "local",
            });
            if (error) say("Unable to sign out. Try again.");
            else location.reload();
          }}
        >
          Sign out
        </button>
      </div>
      <div className="row">
        <small role="status">{syncState}</small>
        <button onClick={() => (profile ? sync() : syncProgress())}>
          Sync now
        </button>
      </div>
      {guest && (
        <button
          onClick={async () => {
            if (
              !confirm(
                "Copy this browser’s guest lessons, puzzles and repertoire to your account? The guest copy will stay here.",
              )
            )
              return;
            const copied = await copyGuest();
            if (copied) {
              offerGuest(false);
              say(
                copied === "synced"
                  ? "Guest training copied."
                  : "Copied to this account on this device. Cloud sync pending.",
              );
            } else say("Unable to sync right now. Please try again.");
          }}
        >
          Copy guest training to account
        </button>
      )}
      {lobby && (
        <b>
          {profile
            ? "Friends · " + friends.filter((f) => f.accepted).length
            : "Choose a public player name"}
        </b>
      )}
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
            aria-label={profile ? "Friend’s handle" : "Your handle"}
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
          {!friends.length && (
            <small>
              Add a friend by their player name to invite them to a game.
            </small>
          )}
          {friends.map((f) => (
            <div className="row" key={f.id}>
              <b>{name(f)}</b>
              {f.accepted &&
              rooms.some(
                (r) =>
                  [r.sender, r.recipient].includes(
                    f.sender === profile.id ? f.recipient : f.sender,
                  ) && ["invited", "playing"].includes(r.state),
              ) ? (
                <small>Game open</small>
              ) : f.accepted ? (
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
                {f.accepted
                  ? "Remove"
                  : f.sender === profile.id
                    ? "Cancel"
                    : "Decline"}
              </button>
            </div>
          ))}
          {rooms.length > 0 && <b>Games with friends</b>}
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
