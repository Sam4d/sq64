import { PieceSet, pieceUrl } from "./pieces";
import { catStyle } from "./styles.js";
import React from "react";
import {
  Check,
  UsersRound,
  Settings2,
  BrainCircuit,
  Cpu,
  ChevronDown,
  Shuffle,
  Clock3,
  Play,
} from "lucide-react";
import { Opponent, catName } from "./Opponent";
import { Icon, Select, Rating } from "./Settings";
export function PlaySetup({
  teacher,
  invited,
  book,
  pickedOpening,
  chooseOpening,
  coached,
  show,
  engine,
  setEngine,
  elo,
  setElo,
  color,
  setColor,
  setFlip,
  setSide,
  time,
  setTime,
  inc,
  setInc,
  begin,
  reset,
  studyMode,
  loading,
}) {
  const setName = React.useContext(PieceSet);
  return (
    <>
      <div className="row">
        <h1>{coached ? "Play with " + teacher : "New game"}</h1>
        {!coached && (
          <button
            className="friendsJump"
            data-pending={invited}
            onClick={() => show("Friends")}
          >
            <UsersRound size={18} />
            Friends
          </button>
        )}
        <Icon
          title="Playing assistance"
          onClick={() => show("Playing assistance")}
        >
          <Settings2 />
        </Icon>
      </div>
      <div>
        <label>Playing style</label>
        <div className="seg">
          {["Maia", "Stockfish"].map((n, i) => (
            <button
              key={n}
              aria-pressed={engine === n}
              className={engine === n ? "picked" : ""}
              onClick={() => setEngine(n)}
            >
              {i ? <Cpu /> : <BrainCircuit />}
              {i ? "Stockfish" : "Human-like"}
            </button>
          ))}
        </div>
      </div>
      <div className="opponentSetup">
        <button
          className="matchName"
          aria-label="Choose cat"
          onClick={() => show("Choose opponent")}
        >
          <Opponent elo={elo} />
          <div>
            <small>
              {catStyle(elo)} <ChevronDown />
            </small>
            <b>{catName(elo)}</b>
          </div>
        </button>
        <Rating value={elo} onChange={setElo} />
      </div>
      <div>
        <label>Play as</label>
        <div className="choices">
          {[
            ["w", "White"],
            ["random", "Random"],
            ["b", "Black"],
          ].map(([c, l]) => (
            <button
              key={c}
              aria-label={l}
              aria-pressed={color === c}
              className={color === c ? "picked" : ""}
              onClick={() => {
                setColor(c);
                setFlip(c === "b");
                setSide(c === "b" ? "b" : "w");
              }}
            >
              {c === "random" ? (
                <Shuffle />
              ) : (
                <img src={pieceUrl(setName, c, "k")} />
              )}
              {l}
              {color === c && <Check className="choiceTick" />}
            </button>
          ))}
        </div>
      </div>
      <div className="time">
        <label>Time control</label>
        <Clock3 />
        <Select
          aria-label="Time control"
          value={time + "+" + inc}
          onChange={(e) => {
            const [minutes, bonus] = e.target.value.split("+").map(Number);
            setTime(minutes);
            setInc(bonus);
          }}
        >
          {[
            "0+0",
            "1+0",
            "1+1",
            "2+1",
            "3+0",
            "3+2",
            "5+0",
            "5+3",
            "10+0",
            "10+5",
            "15+0",
            "15+10",
            "30+0",
          ].map((v) => (
            <option key={v} value={v}>
              {v === "0+0"
                ? "Unlimited"
                : v.endsWith("+0")
                  ? parseInt(v) + " minutes"
                  : v + " sec inc"}
            </option>
          ))}
        </Select>
      </div>
      <button className="primary start" onClick={begin}>
        <Play fill="currentColor" />
        Start game{" "}
        {engine === "Maia" && typeof loading === "number" && (
          <small>Maia {loading === 100 ? "starting…" : loading + "%"}</small>
        )}
      </button>
      {coached && (
        <button
          onClick={() => {
            reset();
            studyMode(true);
          }}
        >
          Analysis board · PGN / FEN
        </button>
      )}
    </>
  );
}

import { useEffect as effect } from "react";
import { timeLeft, replyDelay } from "./rules";
import { playStock, human } from "./engine";
export function useTurns({
  waiting,
  active,
  time,
  end,
  over,
  bank,
  turn,
  stamp,
  clock,
  expire,
  game,
  premove,
  side,
  outcome,
  pre,
  commit,
  say,
  task,
  auto,
  solved,
  done,
  complete,
  cursor,
  past,
  finish,
  depth,
  elo,
  engine,
  botPace,
  warn,
}) {
  effect(() => {
    if (!active || !time || end || over || waiting) return;
    let timer;
    function tick() {
      const rest = timeLeft(bank.current[turn], stamp.current);
      clock({ ...bank.current, [turn]: rest });
      if (rest <= 0) expire();
      else
        timer = setTimeout(
          tick,
          Math.ceil((rest - Math.ceil(rest) + 1) * 1000),
        );
    }
    tick();
    return () => clearTimeout(timer);
  }, [active, time, turn, end, over, game, waiting]);
  effect(() => {
    if (!premove || turn !== side || !active || outcome) return;
    pre("");
    const candidate = game
      .moves({ square: premove.slice(0, 2), verbose: true })
      .find((m) => m.lan === premove);
    if (candidate) commit(premove, candidate);
    else say("That premove is no longer legal. Your turn.");
  }, [game, premove]);
  effect(() => {
    if (task?.drill) {
      if (auto && !outcome) {
        const due =
          performance.now() + replyDelay(Infinity, Math.random, botPace);
        let timer;
        const stop = playStock(game, 14, 2400, (m) => {
          if (m)
            timer = setTimeout(
              () => commit(m),
              Math.max(0, due - performance.now()),
            );
          else say("Engine unavailable. Restart the drill.");
        });
        return () => {
          clearTimeout(timer);
          stop?.();
        };
      }
      if (solved && !done.includes(task.name)) complete([...done, task.name]);
      return;
    }
    if (auto) {
      const id = setTimeout(() => commit(task.line[cursor]), 460);
      return () => clearTimeout(id);
    }
    if (!active || outcome || past || turn === side) return;
    let cancelled = false,
      stop,
      timer;
    const due =
      performance.now() +
      replyDelay(
        time ? timeLeft(bank.current[turn], stamp.current) : Infinity,
        Math.random,
        botPace,
      );
    const deliver = (m) => {
      if (!cancelled)
        timer = setTimeout(
          () => {
            if (m) commit(m);
            else finish("Engine unavailable");
          },
          Math.max(0, due - performance.now()),
        );
    };
    function stock() {
      stop = playStock(game, depth, elo, deliver);
    }
    // Let the board paint the drop before generating a move list.
    const launch = setTimeout(
      () => {
        if (engine === "Maia")
          human(game, elo, elo).then((m) => {
            if (cancelled) return;
            if (m) {
              warn(false);
              deliver(m);
            } else {
              warn(true);
              stock();
            }
          });
        else stock();
      },
      botPace === "Instant" || (time && bank.current[turn] < 2) ? 0 : 16,
    );
    return () => {
      clearTimeout(launch);
      cancelled = true;
      clearTimeout(timer);
      stop?.();
    };
  }, [game, active, outcome, auto, engine, botPace]);
}
