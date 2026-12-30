import { ClubIcon } from "./ClubIcon";
import React from "react";
import {
  Menu,
  UsersRound,
  Moon,
  Sun,
  History,
  Puzzle,
  GraduationCap,
  BookOpen,
  Settings,
  Volume2,
  VolumeX,
  UserRound,
  ChessKnight,
} from "lucide-react";
import { Icon } from "./Settings";
import { unlock } from "./sound";

export const nav = {
  Play: ChessKnight,
  Puzzles: Puzzle,
  Coach: GraduationCap,
  Courses: BookOpen,
};

// Keep the navigation tree out of clock ticks and board updates.
export const Navigation = React.memo(function Navigation({
  actions,
  tab,
  inGame,
  modal,
  report,
  puzzle,
  menu,
  expand,
  show,
  night,
  dark,
  sound,
  mute,
  playerInitial,
  invited,
  showFriends,
}) {
  return (
    <>
      {" "}
      <div className="mobileBar" inert={!!modal || menu}>
        <Icon title="Navigation" onClick={() => expand(true)}>
          <Menu />
        </Icon>
        <button
          className="logo"
          aria-label="Rooked home"
          onClick={() => actions.current.navigate("Play")}
        >
          <img src="/mark.svg" />
          {report
            ? "Game review"
            : puzzle
              ? "Puzzles"
              : tab === "Play"
                ? "rooked"
                : tab}
        </button>
        {showFriends && (
          <button
            className="icon mobileFriends friendsJump"
            data-pending={invited}
            aria-label="Friends"
            title="Friends"
            onClick={() => show("Friends")}
          >
            <UsersRound />
          </button>
        )}
        <Icon title="Settings" onClick={() => show("Settings")}>
          <Settings />
        </Icon>
      </div>
      <div className="phoneNav" hidden={inGame} inert={!!modal || menu}>
        {Object.entries(nav).map(([name, I]) => (
          <button
            key={name}
            aria-current={name === tab ? "page" : undefined}
            onClick={() => actions.current.navigate(name)}
          >
            <ClubIcon name={name} />
            {name}
          </button>
        ))}
        <button onClick={() => actions.current.historyList()}>
          <ClubIcon name="Games" />
          Games
        </button>
      </div>
      {menu && (
        <button
          className="shade"
          aria-label="Close navigation"
          onClick={() => expand(false)}
        />
      )}
      <header
        inert={!!modal}
        onClick={(e) => {
          if (e.target.closest("button")) expand(false);
        }}
      >
        <div className="bar">
          <button
            className="logo"
            onClick={() => actions.current.navigate("Play")}
          >
            <img src="/mark.svg" alt="" />
            rooked
          </button>
          <nav>
            {Object.entries(nav).map(([name, I]) => (
              <button
                key={name}
                aria-label={name}
                title={name}
                aria-current={tab === name ? "page" : undefined}
                className={tab === name ? "current" : ""}
                onClick={() => actions.current.navigate(name)}
              >
                <ClubIcon name={name} />
                <span>{name}</span>
              </button>
            ))}
          </nav>
          <div className="tools">
            <Icon
              title="Saved games"
              onClick={() => actions.current.historyList()}
            >
              <History />
            </Icon>
            <Icon
              title={night ? "Light mode" : "Dark mode"}
              onClick={() => dark(!night)}
            >
              {night ? <Sun /> : <Moon />}
            </Icon>
            <Icon
              title={sound ? "Mute" : "Unmute"}
              onClick={() => {
                if (!sound) unlock();
                mute(!sound);
              }}
            >
              {sound ? <Volume2 /> : <VolumeX />}
            </Icon>
            <Icon title="Settings" onClick={() => show("Settings")}>
              <Settings />
            </Icon>
            <button
              className="profile"
              aria-label="Profile"
              title={
                playerInitial ? "Your progress" : "Sign in to save progress"
              }
              onClick={() => show("Your progress")}
            >
              {playerInitial ? (
                <span className="playerInitial">{playerInitial}</span>
              ) : (
                <UserRound />
              )}
            </button>
          </div>
        </div>
      </header>
    </>
  );
});
