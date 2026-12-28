import { createContext } from "react";

export const PieceSet = createContext("icy_sea");
export function pieceUrl(set, color, type) {
  return set === "icy_sea"
    ? "/icy_sea/" + color + type.toLowerCase() + ".png"
    : "/" + set + "/" + color + type.toUpperCase() + ".svg";
}
