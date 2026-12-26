// Each line alternates learner moves with automatic replies.
export const courses = [
  [
    "First moves",
    "Move a pawn two squares from home to claim the center. Then use the L-shaped jump of your king’s knight to attack e5.",
    "e4 e5 Nf3",
  ],
  [
    "Develop with purpose",
    "Bring a bishop toward the vulnerable f7 pawn. Castle short by moving your king two squares toward the rook.",
    "Bc4 Bc5 O-O",
    "e4 e5 Nf3 Nc6",
  ],
  [
    "The pawn exchange",
    "Trade on d5, then gain time by attacking the exposed queen with a developing knight.",
    "exd5 Qxd5 Nc3",
    "e4 d5",
  ],
  [
    "En passant",
    "The black d-pawn just passed your pawn. Capture it on d6 immediately, as if it had advanced one square.",
    "exd6",
    "e4 a6 e5 d5",
  ],
  [
    "Finish the attack",
    "The bishop on c4 protects f7. Bring your queen there to deliver checkmate.",
    "Qxf7#",
    "e4 e5 Bc4 Nc6 Qh5 Nf6",
  ],
  [
    "The Italian Game",
    "Develop with a threat to e5, then aim the bishop at f7. Prepare d4 by supporting it with the c-pawn.",
    "Nf3 Nc6 Bc4 Bc5 c3",
    "e4 e5",
  ],
  [
    "Queen’s Gambit",
    "Challenge d5 with the c-pawn. If Black accepts, take the full center and free the bishop to recapture.",
    "c4 dxc4 e4",
    "d4 d5",
  ],
  [
    "Open Sicilian",
    "Use the king’s knight to support a central pawn break. Recapture on d4 with that knight.",
    "Nf3 d6 d4 cxd4 Nxd4",
    "e4 c5",
  ],
  [
    "Pin and pressure",
    "Pin the knight to the queen with your dark-squared bishop. Add pressure to the d5 pawn with the other knight.",
    "Bg5 Be7 Nc3",
    "d4 d5 c4 e6 Nf3 Nf6",
  ],
  [
    "Back rank",
    "Black’s own pawns trap the king. Occupy the eighth rank with your rook.",
    "Re8#",
    "",
    "6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1",
  ],
  [
    "Royal fork",
    "Check with a knight while attacking the queen. Collect the queen after the king move in this line.",
    "Nd6+ Kd7 Nxf7",
    "",
    "4k3/5q2/8/1N6/8/8/8/4K3 w - - 0 1",
  ],
  [
    "Opposition",
    "Step in front of the enemy king with one square between you. When it moves aside, outflank it on the opposite side.",
    "Ke5 Kd7 Kf6",
    "",
    "8/4k3/8/8/4K3/4P3/8/8 w - - 0 1",
  ],
  [
    "Rook behind the pawn",
    "Place your rook behind the passed a-pawn. Push it while the enemy king is too far away.",
    "Ra1 Kf6 a7 Ke7 a8=Q",
    "",
    "8/6k1/P7/8/8/8/6K1/5R2 w - - 0 1",
  ],
  [
    "Underpromotion",
    "A queen would stalemate the king. Promote to a rook, leaving the a6 escape square.",
    "c8=R",
    "",
    "8/k1P5/2K5/8/8/8/8/8 w - - 0 1",
  ],
  [
    "The opera finish",
    "Sacrifice the queen on b8 to deflect the knight, then bring the rook down the open file for mate.",
    "Qb8+ Nxb8 Rd8#",
    "e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6 Bg5 b5 Nxb5 cxb5 Bxb5+ Nbd7 O-O-O Rd8 Rxd7 Rxd7 Rd1 Qe6 Bxd7+ Nxd7",
  ],
  [
    "Smothered mate",
    "Use a double check to force the king into the corner. Give up your queen so the rook blocks the last flight square.",
    "Nh6+ Kh8 Qg8+ Rxg8 Nf7#",
    "",
    "5rk1/5Npp/8/3Q4/8/8/8/6K1 w - - 0 1",
  ],
];
courses.push(
  [
    "Stop the early queen",
    "Defend e5, bring your knight out with an attack on the queen, and watch f7. If the queen retreats to f3, block her path with your knight.",
    "Nc6 Bc4 g6 Qf3 Nf6",
    "e4 e5 Qh5",
  ],
  [
    "Punish a weak king",
    "Black’s f-pawn has left the king exposed. Offer your knight on e5, check along the diagonal, then take back the pawn with check.",
    "Nxe5 fxe5 Qh5+ g6 Qxe5+",
    "e4 e5 Nf3 f6",
  ],
  [
    "The London setup",
    "Bring your bishop out before closing the diagonal with e3. Your pawns will then support the center.",
    "Bf4 Nf6 e3",
    "d4 d5",
  ],
  [
    "Caro-Kann exchange",
    "Hit the center with d5. After the trade, take back with your c-pawn so your queen stays safe.",
    "c6 d4 d5 exd5 cxd5",
    "e4",
  ],
  [
    "Deflect the guard",
    "The rook on e8 blocks the back rank. Trade it off with check, then send the second rook in.",
    "Rxe8+ Rxe8 Rxe8#",
    "",
    "r3r1k1/5ppp/8/8/8/8/4RPPP/4R1K1 w - - 0 1",
  ],
  [
    "Queen and king",
    "Your king guards g7. Move your queen there to cover every exit without leaving her undefended.",
    "Qg7#",
    "",
    "7k/8/5KQ1/8/8/8/8/8 w - - 0 1",
  ],
  [
    "Build a ladder",
    "Use alternating rook checks to push the king onto the last rank. One rook cuts off the escape while the other gives check.",
    "Ra7+ Ke8 Rb8#",
    "",
    "8/3k4/8/8/8/8/R7/1R4K1 w - - 0 1",
  ],
  [
    "Find the pin",
    "The knight on c6 is in front of its king. Pin it with your bishop before Black can castle.",
    "Bb5",
    "e4 e5 Nf3 Nc6 d4 d6",
  ],
);
// Feedback is indexed by lesson and learner turn. A different sound plan can still miss a lesson's goal.
export const contrasts = [
  [
    "A side pawn won’t open the king’s bishop. Try a center pawn that frees it and controls d5.",
    "Bring a knight out with an attack on e5. A pawn push can’t do both.",
  ],
  [
    "The other bishop can’t see f7. Follow the diagonal starting on f1.",
    "We need to protect the king and bring a rook closer to the center in one move.",
  ],
  [
    "If we wait, Black can capture on e4. Trade the pawns while the queen has to come out.",
    "A quiet move lets the queen stay. Which knight can chase her while leaving home?",
  ],
  ["The chance to take the passing pawn disappears after this move."],
  [
    "A check isn’t enough if the king can run. Find a square the bishop protects.",
  ],
  [
    "Try attacking e5 while moving a knight out.",
    "A bishop on b5 pins a knight in some lines. Here we want direct pressure on f7.",
    "Pushing d4 now leaves the pawn without support from c3.",
  ],
  [
    "Black can hold the center unless you challenge the pawn on d5.",
    "One pawn was a good price for a second center pawn. Free the bishop on f1 too.",
  ],
  [
    "Prepare the d4 break first. Who will take back?",
    "Waiting gives Black time to develop. Open the center before then.",
    "A queen on d4 can be chased by a knight. Recapture with the knight instead.",
  ],
  [
    "The aim is to make the knight move at the cost of its queen.",
    "The pin is gone. Add another attacker to d5.",
  ],
  [
    "The king’s own pawns are a wall. A check from the side takes away the whole rank.",
  ],
  [
    "Attacking only the queen gives her time to move. Check the king too.",
    "The knight won the queen. Take her before she escapes.",
  ],
  [
    "Moving sideways gives their king room to step forward. Face it across one empty square.",
    "Their king stepped left. Go around it on the other side.",
  ],
  [
    "A rook in front of a pawn blocks its path. Get behind it.",
    "A rook move wastes a step in the race. Push the pawn.",
    "A smaller piece leaves less power to finish the game. Make a queen.",
  ],
  ["A queen covers a6 too. Leave that square open or Black has no move."],
  [
    "The knight guards d8. Drag it away with a check.",
    "The knight is gone. Use the open file immediately.",
  ],
  [
    "A single check can be blocked. Move the knight so the queen checks too.",
    "We need their rook on g8 to trap the king. Offer it something delicious.",
    "The king is boxed in. A knight check can’t be blocked.",
  ],
  [
    "The queen wants e5. Defend the pawn with a developing move.",
    "The bishop and queen both want f7. Block the queen’s diagonal with a pawn.",
    "The queen shifted to f3. Put a knight in the way.",
  ],
  [
    "The f-pawn is pinned to nothing, but moving it again opens a path to the king.",
    "The king is exposed on the diagonal from h5. Use it now.",
    "Keep checking while taking the pawn. Don’t give the king a breather.",
  ],
  [
    "The bishop belongs outside the pawn chain. Move it before e3.",
    "Protect d4 and open the diagonal for your other bishop.",
  ],
  [
    "An immediate d5 allows a queen chase. Prepare a pawn recapture first.",
    "You’ve prepared d5. Don’t let White keep both center pawns unchallenged.",
    "A queen recapture lets Nc3 gain time. Use the c-pawn.",
  ],
  [
    "Only one rook can reach the guard. Trade it off first.",
    "The last guard is on the back rank. Capture with check.",
  ],
  ["Your king only guards nearby squares. Put the queen next to both kings."],
  [
    "The rook on b1 is waiting for the last rank. Check with the other rook.",
    "The seventh rank is already sealed. Finish on the eighth.",
  ],
];

import { additions, studies } from "./curriculum.js";
courses.push(...additions, ...studies);
export const tracks = [
  [
    "First steps",
    "Beginner",
    [0, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35],
  ],
  ["Foundations", "Beginner", [1, 2, 3, 4, 9, 10, 21, 22]],
  [
    "Openings",
    "Intermediate",
    [5, 6, 7, 8, 16, 18, 19, 23, 36, 37, 38, 39, 40, 41, 42, 43],
  ],
  ["Strategy", "Intermediate", [44, 45, 46, 47]],
  ["Tactics", "Intermediate", [17, 20, 48, 49, 50, 51, 52, 53, 54, 55]],
  ["Mate patterns", "Intermediate", [56, 57, 58, 59, 60, 61, 62, 63, 64]],
  ["Defense", "Advanced", [65, 66, 67, 68]],
  ["Endgames", "Intermediate", [11, 12, 13, 69, 70, 71, 72, 73]],
  ["Calculation", "Advanced", [14, 15, 74, 75, 76, 77, 78, 79, 80, 81]],
];
export const order = tracks.flatMap(([, , ids]) => ids);
