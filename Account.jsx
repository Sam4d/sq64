import { GoogleButton, googleClientId } from "./GoogleButton";
import { playUci } from "./coordinates.js";
import { watchFriends } from "./friends";
import { timeline } from "./analysis";
import { matchArchive } from "./online.js";
import { watchSync, syncProgress, guestAvailable, copyGuest } from "./progress";
import { cue, soundMove } from "./sound";
import React, { useState, useEffect, useMemo } from "react";
import { accountIdentity, configured, request, returning } from "./identity";
import { archive, mergeGames } from "./archive";
import { Chess } from "chess.js";
import Board, { usePlan } from "./Board";
const startFen = new Chess().fen();
function Match({ profile, initial, leave, opponent }) {
  const [room, set] = useState(initial),
    [msg, say] = useState(""),
    [sending, busy] = useState(false);
  const [pending, preview] = useState(null);
  const previousLine = React.useRef([]);
  const line = useMemo(
    () => timeline(startFen, room.moves, previousLine.current),
    [room.moves],
  );
  useEffect(() => {
    previousLine.current = line;
  }, [line]);
  const visible = useMemo(
    () =>
      pending && room.revision === pending.revision
        ? [...line, pending.move]
        : line,
    [line, pending, room.revision],
  );
  const game = useMemo(
    () => new Chess(visible.at(-1)?.after || startFen),
    [visible],
  );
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
      const m = line.at(-1);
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
      archive(matchArchive(room, side, opponent)).catch(() =>
        say("Game saved online only."),
      );
    if (!playing) return;
    let stopped = false,
      polling = false;
    async function poll() {
      if (stopped || polling || document.hidden) return;
      polling = true;
      try {
        const fresh = await request("poll", { id: room.id });
        if (!stopped) {
          update(fresh);
          say((old) => (old === "Reconnecting…" ? "" : old));
        }
      } catch {
        if (!stopped) say("Reconnecting…");
      } finally {
        polling = false;
      }
    }
    const unwatch = watchFriends((table, next) => {
      if (table === "sq_matches" && next.id === room.id) update(next);
    });
    const tick = setInterval(poll, game.turn() === side ? 3500 : 1100);
    document.addEventListener("visibilitychange", poll);
    return () => {
      unwatch();
      stopped = true;
      clearInterval(tick);
      document.removeEventListener("visibilitychange", poll);
    };
  }, [playing, room.revision]);
  async function action(op, move, candidate) {
    if (sending) return;
    if (op === "move") {
      preview({
        revision: room.revision,
        move: candidate ?? playUci(new Chess(game.fen()), move),
      });
    }
    busy(true);
    try {
      update(await request(op, { move, id: room.id, revision: room.revision }));
      say("");
    } catch (e) {
      say(e.message);
      try {
        update(await request("poll", { id: room.id }));
      } catch {
        say("Reconnecting…");
      }
    } finally {
      preview(null);
      busy(false);
    }
  }
  return (
    <div className="friendMatch">
      <div className="row matchTop">
        <button onClick={leave}>‹ Lobby</button>
        <b>@{opponent}</b>
      </div>
      <b role="status">
        {side === "w" ? "White" : "Black"} ·{" "}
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
          moves: visible,
          move: (m, candidate) => action("move", m, candidate),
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
export default function Account({ friendsOnly = false }) {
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
  const latest = React.useRef(0),
    waiting = React.useRef(false);
  const [submitting, setSubmitting] = useState(false);
  async function load(op = "lobby", body = {}, quiet = false) {
    if (quiet && waiting.current) return;
    waiting.current = true;
    const ticket = ++latest.current;
    try {
      const value = await request(op, body);
      if (ticket !== latest.current) return;
      if (op === "accept") {
        join(value);
        return;
      }
      if (["register", "decline", "cancel"].includes(op)) return load();
      display(value);
      if (!quiet) say("");
      return true;
    } catch (e) {
      if (ticket === latest.current && !quiet) say(e.message);
    } finally {
      if (ticket === latest.current) waiting.current = false;
    }
  }
  useEffect(() => {
    accountIdentity().then((v) => {
      set(v);
      if (v.user) load();
    });
  }, []);
  useEffect(() => {
    if (!profile || room || submitting) return;
    const refresh = () => {
      if (!document.hidden) load("lobby", {}, true);
    };
    const unwatch = watchFriends(refresh);
    const timer = setInterval(refresh, 4500);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      unwatch();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [profile?.id, room, submitting]);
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
    if (profile && !friendsOnly) sync();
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
        {googleClientId ? (
          <GoogleButton
            client={identity.client}
            {...{ working, workingSet, say }}
          />
        ) : (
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
                  e.message ||
                    "Couldn't start Google sign-in. Please try again.",
                );
              } finally {
                workingSet(false);
              }
            }}
          >
            Sign in with Google
          </button>
        )}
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
      {!friendsOnly && (
        <div className="row">
          <small role="status">{syncState}</small>
          <button onClick={() => (profile ? sync() : syncProgress())}>
            Sync now
          </button>
        </div>
      )}
      {!friendsOnly && guest && (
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
        <form
          className="usernameForm"
          onSubmit={async (e) => {
            e.preventDefault();
            if (submitting) return;
            const form = e.currentTarget;
            const op = profile
              ? e.nativeEvent.submitter?.value || "challenge"
              : "register";
            setSubmitting(true);
            try {
              if (
                await load(op, {
                  handle: form.elements.handle.value
                    .trim()
                    .replace(/^@/, "")
                    .toLowerCase(),
                })
              )
                form.reset();
            } finally {
              setSubmitting(false);
            }
          }}
        >
          <label htmlFor="playerName">
            {profile ? "Play someone" : "Choose your username"}
          </label>
          <input
            id="playerName"
            name="handle"
            required
            aria-label={profile ? "Player username" : "Your username"}
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            pattern="@?[A-Za-z0-9_]{3,22}"
            maxLength={23}
            title="3–22 letters, numbers or underscores"
            placeholder={profile ? "@username" : "Your public username"}
          />
          {!profile && (
            <small>
              3–22 letters, numbers or underscores. Names are public and saved
              in lowercase.
            </small>
          )}
          <button disabled={submitting} className="primary" value="challenge">
            {profile ? "Challenge" : "Claim username"}
          </button>
          {profile && (
            <button disabled={submitting} value="friend">
              Add friend
            </button>
          )}
        </form>
      )}
      <small role="status">{msg}</small>
      {profile && !friends.length && !rooms.length && (
        <small>
          Enter a username to play now or send a friend request. Share @
          {profile.handle} so others can find you.
        </small>
      )}
      {profile && (
        <>
          {rooms.length > 0 && <b>Games</b>}
          {rooms.map((r) => (
            <div className="row matchRow" key={r.id}>
              <b>@{name(r)}</b>
              {r.state === "invited" ? (
                r.sender === profile.id ? (
                  <>
                    <small>Invited</small>
                    <button
                      onClick={() =>
                        load("cancel", { id: r.id, revision: r.revision })
                      }
                    >
                      Withdraw
                    </button>
                  </>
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
          {!!friends.length && <b>Friends</b>}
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
          <button onClick={() => load()}>Refresh lobby</button>
        </>
      )}
    </div>
  );
}
