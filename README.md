# sq64

Browser chess training with Maia 3, Stockfish 19 and Saher. Run `npm ci` and `npm run dev` with Node 26. Use `npm run build` for a static Vite deployment. No API keys are required.

- Play by clicking or dragging. Select Human-like to sample legal moves from Maia. Stockfish covers a turn if Maia fails or needs over 950 ms. The model and ONNX runtime start loading on setup unless data saving is enabled. Stockfish uses a separate worker, a depth ceiling and a time budget.
- The 200–2800 slider controls a target. Stockfish uses UCI_Elo from 1320 upward. Below that floor the engine mixes in beginner moves favoring captures and checks. Maia samples moves at the selected strength independently of puzzle progress. These targets are approximate. Local puzzle scores use the Elo expected score against the puzzle rating with K = 30.
- Coach supports PGN replay, FEN positions, opening search, best moves and principal variations scored from the side to move. Saher uses rules for move explanations. Courses include 16 guided exercises. Only the teaching line is accepted, with alternate final puzzle checkmates allowed.
- Progress and settings live in local storage on one browser. There is no account service or cross-device sync.

## Verification

Run `npm test` to replay the bundled lines. Run `npx playwright install chromium`, start `npx vite preview` after building and run `node smoke.js` in a second terminal. Set URL to test a deployed site or CHROME to use an existing browser. To regenerate the data run `python3 prepare.py` with zstd installed and the five opening TSVs and Lichess CSV.zst in the parent folder. The raw files are excluded from deployment.

## Credits

- [Lichess puzzles](https://database.lichess.org/#puzzles) and [chess openings](https://github.com/lichess-org/chess-openings) under CC0. Puzzle subset selected by rating, popularity and play count.
- [Maia 3](https://github.com/CSSLab/maia3) by the Computational Social Science Lab. Supplied FP16 ONNX model with independent browser inference using the published token and move layout. See LICENSE for AGPLv3.
- [Stockfish.js 19](https://github.com/nmrugg/stockfish.js/tree/v19.0.0) lite single-threaded browser distribution under GPLv3. [Source and build instructions](https://github.com/nmrugg/stockfish.js). See public/GPL.txt.
- [Cburnett chess pieces](https://github.com/lichess-org/lila/tree/master/public/piece/cburnett) by Colin M.L. Burnett, GPL. Inter by the Inter Project Authors under SIL OFL. Saher portrait generated for sq64.
- The app source is released under AGPLv3. Third-party assets retain their respective licenses.

## Coach and game review

Coach has the same opponent controls as Play. Choose Analysis board for two-sided play and imports. The history button opens games saved on this browser in IndexedDB. Both modes grade moves in the background. Opening a partially graded game finishes its quick review. Review also offers a longer search, retry, best continuations and annotated PGN export. Games played before saving was introduced can be reviewed by importing a PGN.

Stockfish evaluations are converted to a win probability proxy using a logistic curve with a 275 centipawn scale. Accuracy is the mean of 100 exp(−3.6 × probability loss) over scored moves. Book and forced moves are excluded. Performance estimates use observed legal move likelihoods under five Maia rating hypotheses from 400 through 2600. The posterior mean is rounded to 50 and withheld below six decisions or with little separation between hypotheses. It has no competitive calibration. The opening covers the first ten move pairs and recognized lines. Endgames start at 20 or fewer points of combined non-pawn material. Brilliant flags a top move offering material to a lower-value piece while retaining an equal or better evaluation. Great flags a large gap to the second candidate. Short searches can misclassify sacrifices, misses and turning points.

Use `URL=http://localhost:4173 node review-test.js` after starting Vite preview for a mobile browser check of dark mode, Coach, review and saved games.

## Interface and result checks

New browsers default to dark mode and the Olive board and flat pieces. Saved preferences override these defaults. The evaluation bar shows Stockfish’s score from White’s perspective and follows the board orientation. A pending score displays an ellipsis. Use Settings to hide the bar during training games. The review graph and bar use a logistic display scale. Performance scrolls inside the review area.

Move, capture, castling, check and result effects are original synthesized impacts. Saher uses original anime reaction portraits, expression changes and a library of move-specific quips. Reduced-motion preferences disable the animations.

Use `URL=http://localhost:4173 node result-test.js` with the production preview to exercise victory, defeat, rematch, repetition and independent panel scrolling. The script supplies deterministic opponent replies in its browser context. The application and published engines are unchanged by the test.


## Hints and opponents

In Play, Coach, courses, puzzles and review retries, the first hint marks the moving piece. Select **Show move** to see a route, including an L-shaped turn for a knight. Analysis mode displays full lines immediately. Each 50-point rating step has a named cat and an avatar. These are cosmetic identities for the configured engine.

Choose **Plan** to tap red squares or drag arrows on the board. Repeat the gesture to remove a mark. Choose **Done** to resume play. A normal click or position change clears the marks. Right-click and right-drag also work directly on desktop. The eraser clears the board annotations. Select the opponent portrait in setup to browse 53 illustrated cats.

Run `node flat-pieces.js` to rebuild the default two-color SVGs from the supplied board reference. Polar is an original frost-blue piece set. Rebuild its SVGs with `node make-pieces.js`. The earlier Cburnett set remains under Settings → Pieces → Classic. Saher’s expression sheet was generated for sq64. Audio impacts are synthesized in the browser.

Run `URL=http://localhost:4173 node planning-test.js` and `URL=http://localhost:4173 node performance-test.js` against the preview. For a stochastic tactical comparison on 30 fixed puzzles use `URL=http://localhost:5173 node strength-test.js` against a running Vite development server.
