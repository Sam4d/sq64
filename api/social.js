import { requirePlayer } from "../utils/supabase/middleware.js";
import { url } from "../utils/supabase/server.js";
import { createClient } from "@supabase/supabase-js";
import { changeMatch } from "../online.js";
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
    const { op, handle, id, move, revision, items } = req.body;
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
    const profile = await get(profiles().select().eq("id", me).maybeSingle());
    if (!profile) {
      if (op === "register" && /^[a-z0-9_]{3,22}$/.test(handle))
        await get(profiles().insert({ id: me, handle }));
      return send({ profile: null });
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
    else if (op === "friend") {
      if (!/^[a-z0-9_]{3,22}$/.test(handle)) throw Error();
      const person = await get(
        profiles().select("id").eq("handle", handle).maybeSingle(),
      );
      if (!person)
        return res.status(404).json({ error: "No player has that handle." });
      if (person.id === me)
        return res
          .status(400)
          .json({ error: "Enter another player’s handle." });
      await get(links().insert({ sender: me, recipient: person.id }));
    } else if (op === "approve")
      await get(
        links().update({ accepted: true }).eq("id", id).eq("recipient", me),
      );
    else if (op === "remove") await get(links().delete().eq("id", id).or(mine));
    else if (op === "invite") {
      const link = await get(
        links().select().eq("id", id).eq("accepted", true).or(mine).single(),
      );
      await get(
        matches().insert({
          sender: me,
          recipient: link.sender === me ? link.recipient : link.sender,
        }),
      );
    } else if (
      ["accept", "decline", "move", "offer", "resign", "poll"].includes(op)
    ) {
      const match = await get(
        matches().select().eq("id", id).or(mine).single(),
      );
      if (op === "poll") return send(match);
      if (revision !== match.revision) throw Error();
      const next = changeMatch(match, me, op, move);
      return send(
        await get(
          matches()
            .update(next)
            .eq("id", id)
            .eq("revision", revision)
            .select()
            .single(),
        ),
      );
    }
    if (["save", "delete"].includes(op)) return send({ ok: true });
    const friends = await get(links().select().or(mine));
    const rooms = await get(
      matches()
        .select()
        .or(mine)
        .neq("state", "declined")
        .order("created_at", { ascending: false }),
    );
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
    return res.status(400).json({
      error:
        e.code === "PGRST205"
          ? "Friends and game history aren’t connected yet."
          : e.code === "23505"
            ? "Name or request already exists."
            : "Action unavailable. Check the name or refresh the lobby.",
    });
  }
}
