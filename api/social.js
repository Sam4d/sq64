import { requirePlayer } from "../utils/supabase/middleware.js";
import { url } from "../utils/supabase/server.js";
import { createClient } from "@supabase/supabase-js";
import { changeMatch, matchArchive } from "../online.js";
import { checkGame } from "../imports.js";
export default async function social(req, res) {
  const user = await requirePlayer(req, res);
  if (!user) return;
  const secret =
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !secret)
    return res
      .status(503)
      .json({ error: "Friends and game history aren’t connected yet." });
  const db = createClient(url, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const me = user.id;
  try {
    const { op, id, move, revision, items } = req.body;
    const handle =
      typeof req.body.handle === "string"
        ? req.body.handle.trim().replace(/^@/, "").toLowerCase()
        : "";
    if (
      ["friend", "challenge", "register"].includes(op) &&
      !/^[a-z0-9_]{3,22}$/.test(handle)
    )
      return res
        .status(400)
        .json({ error: "Use 3–22 letters, numbers or underscores." });
    const get = async (q) => {
      const { data, error } = await q;
      if (error) throw error;
      return data;
    };
    const profiles = () => db.from("sq_profiles"),
      links = () => db.from("sq_links"),
      matches = () => db.from("sq_matches"),
      history = () => db.from("sq_history");
    const mine = "sender.eq." + me + ",recipient.eq." + me;
    const send = (data) => res.status(200).json(data);
    // Polling a game needs only the authenticated player and the two participants.
    if (op === "poll")
      return send(await get(matches().select().eq("id", id).or(mine).single()));
    if (
      ["accept", "decline", "move", "offer", "resign", "cancel"].includes(op)
    ) {
      const match = await get(
        matches().select().eq("id", id).or(mine).single(),
      );

      if (revision !== match.revision)
        return res
          .status(409)
          .json({ error: "Game changed. Refresh and retry." });
      const next = changeMatch(match, me, op, move);
      const updated = await get(
        matches()
          .update(next)
          .eq("id", id)
          .eq("revision", revision)
          .select()
          .single(),
      );
      // A player may be offline when the opponent resigns or delivers mate.
      if (updated.state !== "playing" && updated.moves.length) {
        try {
          const players = [updated.sender, updated.recipient];
          const names = await get(profiles().select().in("id", players));
          await get(
            history().upsert(
              players.map((owner, i) => {
                const game = matchArchive(
                  updated,
                  i === 0 ? "w" : "b",
                  names.find((p) => p.id === players[1 - i]).handle,
                );
                return { owner, local_id: game.id, game };
              }),
            ),
          );
        } catch {
          // The move is committed. Clients can still archive from the room.
          console.warn("Match saved but history sync failed");
        }
      }
      return send(updated);
    }
    const profile = await get(profiles().select().eq("id", me).maybeSingle());
    if (!profile) {
      if (op === "register") await get(profiles().insert({ id: me, handle }));
      return send({ profile: null });
    }
    async function challenge(recipient) {
      const open = await get(
        matches()
          .select("sender,recipient,state")
          .or(mine)
          .in("state", ["invited", "playing"]),
      );
      if (open.some((r) => r.sender === recipient || r.recipient === recipient))
        throw Error("already-open");
      if (
        open.filter((r) => r.sender === me && r.state === "invited").length >=
        10
      )
        throw Error("too-many");
      await get(matches().insert({ sender: me, recipient }));
    }
    if (op === "save") {
      if (!Array.isArray(items) || items.length > 20) throw Error();
      const rows = items.map((g) => ({
        owner: me,
        local_id: g.id,
        game: checkGame(g),
      }));
      if (rows.length) await get(history().upsert(rows));
    } else if (op === "delete") {
      await get(history().delete().eq("owner", me).eq("local_id", id));
    } else if (op === "history")
      return send(
        await get(
          history()
            .select("game")
            .eq("owner", me)
            .order("local_id", { ascending: false })
            .range(Number(id) || 0, (Number(id) || 0) + 199),
        ),
      );
    else if (op === "friend" || op === "challenge") {
      const person = await get(
        profiles().select("id").eq("handle", handle).maybeSingle(),
      );
      if (!person)
        return res.status(404).json({ error: "No player has that username." });
      if (person.id === me)
        return res
          .status(400)
          .json({ error: "Enter another player’s username." });
      if (op === "friend")
        await get(links().insert({ sender: me, recipient: person.id }));
      else await challenge(person.id);
    } else if (op === "approve")
      await get(
        links().update({ accepted: true }).eq("id", id).eq("recipient", me),
      );
    else if (op === "remove") await get(links().delete().eq("id", id).or(mine));
    else if (op === "invite") {
      const link = await get(
        links().select().eq("id", id).eq("accepted", true).or(mine).single(),
      );
      await challenge(link.sender === me ? link.recipient : link.sender);
    }
    if (["save", "delete"].includes(op)) return send({ ok: true });
    const [friends, rooms] = await Promise.all([
      get(links().select().or(mine)),
      get(
        matches()
          .select()
          .or(mine)
          .neq("state", "declined")
          .order("created_at", { ascending: false }),
      ),
    ]);
    const ids = [
      ...new Set(
        [...rooms, ...friends].map((r) =>
          r.sender === me ? r.recipient : r.sender,
        ),
      ),
    ];
    const people = ids.length
      ? await get(profiles().select().in("id", ids))
      : [];
    return send({ profile, friends, rooms, people });
  } catch (e) {
    if (e.message === "already-open")
      return res.status(409).json({
        error: "You already have a game or challenge with that player.",
      });
    if (e.message === "too-many")
      return res
        .status(429)
        .json({ error: "Cancel an invitation before sending another." });
    return res.status(400).json({
      error:
        e.code === "PGRST205"
          ? "Friends and game history aren’t connected yet."
          : e.code === "23505"
            ? req.body.op === "register"
              ? "That username is taken. Choose another."
              : "You already have a request with that player."
            : "Action unavailable. Check the name or refresh the lobby.",
    });
  }
}
