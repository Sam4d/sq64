# Rooked

Browser chess training with Maia 3, Stockfish 19 and Saher. Run `npm ci` and `npm run dev` with Node 26. Use `npm run build` to build the Vite app and its offline worker. The production site is [Rooked](https://rooked.vercel.app/). Public game imports run through Vercel Functions without API keys.

- Play by clicking or dragging. Select Human-like to sample legal moves from Maia. Maia has a separate startup budget of 90 seconds and a four-second inference timeout. If loading or prediction fails, Saher identifies the Stockfish fallback. The model and ONNX runtime start loading on setup unless data saving is enabled. Stockfish uses a separate worker, a depth ceiling and a time budget.
- The 200–2800 slider controls a target. Stockfish uses UCI_Elo from 1320 upward. Below that floor the engine mixes in beginner moves favoring captures and checks. Maia samples moves at the selected strength independently of puzzle progress. These targets are approximate. Local puzzle scores use the Elo expected score against the puzzle rating with K = 30.
- Coach supports PGN replay, FEN positions, opening search, up to four clickable Stockfish lines scored from White’s perspective, PGN export and up to 12 alternative lines per study session. Saher uses rules for move explanations. Courses include 82 guided exercises in nine tracks with move-specific feedback. Only the teaching line is accepted, with alternate final puzzle checkmates allowed.
- Guests save progress locally. [Configure Supabase](SETUP.md) for Google and email sign-in, synced training, game history and friend invitations.

## Playing on Rooked

Open **Friends** from the game setup screen to claim a username, add another player, or send a challenge. The two-person icon opens the same lobby on phones. Accepted games appear under **Play now**. The player sending the invitation plays White. Games with friends are untimed.

In Settings, **Bot reply speed** controls the pause before a reply. Natural targets about one second. Quick targets 320–410 ms. Instant plays as soon as the bot has chosen a move. The time budget includes calculation. Slow hardware or a cold model download may take longer.

## Appearance

Club uses a charcoal interface and an olive board by default. Choose **Settings → Interface style → Swiss** for the original typographic layout. The Light and Dark controls work with both styles. Select a board palette to override automatic switching.

## Playing assistance

Open **Settings → Playing assistance** in Play or Coach. Each mode saves its own preferences. Challenge disables hints and takebacks. Friendly enables both, subject to clock rules. Guided adds move feedback, red threat arrows and green Stockfish suggestions. Choose Saher, Meowzart or Professor Claw for live feedback. Bot chat and browser speech synthesis are optional. Audio depends on browser and device support.

Red arrows show up to three captures the opposing side could make if you passed, or the source of a check. A capture can still be a bad trade. Select a piece or mark the board to hide automatic arrows. These aids apply only to games against bots.

Use **Opening** to select a line or paste a playable FEN. In Analysis, **Board tools → Play from here** opens the current position in bot setup. To test the new controls against a preview, set URL and run `node club-test.js`.

### Swiss board examples

![Brutalist Light and Brutalist Dark after 1. e4 c5 2. Nf3 d6 3. d4](docs/boards.png)

## Verification

Run `npm test` for the core suite and `npm run test:puzzles` to replay all 60,126 puzzles across 32 packs. Run `URL=http://localhost:4173 STRICT=1 node drag-test.js` to check touch and mouse handling and `URL=http://localhost:4173 node study-test.js` to check analysis and shared puzzles. Run `npx playwright install chromium`, start `npx vite preview` after building and run `node smoke.js` in a second terminal. Set URL to test a deployed site or CHROME to use an existing browser. To regenerate the data run `python3 prepare.py` with zstd installed and the five opening TSVs and Lichess CSV.zst in the parent folder. The raw files are excluded from deployment.

## Credits

- [Lichess puzzles](https://database.lichess.org/#puzzles) and [chess openings](https://github.com/lichess-org/chess-openings) under CC0. Puzzle subset selected by rating, popularity and play count.
- [Maia 3](https://github.com/CSSLab/maia3) by the Computational Social Science Lab. Supplied FP16 ONNX model with independent browser inference using the published token and move layout. See LICENSE for AGPLv3.
- [Stockfish.js 19](https://github.com/nmrugg/stockfish.js/tree/v19.0.0) lite single-threaded browser distribution under GPLv3. [Source and build instructions](https://github.com/nmrugg/stockfish.js). See public/GPL.txt.
- [Cburnett chess pieces](https://github.com/lichess-org/lila/tree/master/public/piece/cburnett) by Colin M.L. Burnett, GPL. Inter by the Inter Project Authors under SIL OFL. Saher portrait generated for Rooked.
- The app source is released under AGPLv3. Third-party assets retain their respective licenses.

## Coach and game review

Coach has the same opponent controls as Play. Choose Analysis board for two-sided play and imports. The history button opens games saved on this browser in IndexedDB. Both modes grade moves in the background. Opening a partially graded game finishes its quick review. Review also offers a longer search, retry, best continuations and annotated PGN export. Games played before saving was introduced can be reviewed by importing a PGN.

Stockfish evaluations are converted to a win probability proxy using a logistic curve with a 275 centipawn scale. Accuracy is the mean of 100 exp(−3.6 × probability loss) over scored moves. Named opening moves qualify for Book only with at most 3.5 percentage points of estimated loss. Book and forced moves are excluded. Retry checks alternative moves within 35 centipawns of the original search. Performance estimates use observed legal move likelihoods under five Maia rating hypotheses from 400 through 2600. The posterior mean is rounded to 50 and withheld below six decisions or with little separation between hypotheses. It has no competitive calibration. The opening covers the first ten move pairs and recognized lines. Endgames start at 20 or fewer points of combined non-pawn material. Brilliant flags a top move offering material to a lower-value piece while retaining an equal or better evaluation. Great flags a large gap to the second candidate. Short searches can misclassify sacrifices, misses and turning points.

Use `URL=http://localhost:4173 node review-test.js` after starting Vite preview for a mobile browser check of dark mode, Coach, review and saved games.

## Interface and result checks

New browsers default to dark mode and the Olive board and flat pieces. Saved preferences override these defaults. The evaluation bar shows Stockfish’s score from White’s perspective and follows the board orientation. A pending score displays an ellipsis. Play and Coach games hide the bar by default. Enable it in Settings. The review graph and bar use a logistic display scale. Performance scrolls inside the review area.

Move, capture, castling, check and result effects are original synthesized impacts. Saher uses original anime reaction portraits with animated eyelids, speech, a waving paw, and move-specific quips. Tap her portrait for a general training tip. Reduced-motion preferences disable the animations.

Use `URL=http://localhost:4173 node result-test.js` with the production preview to exercise victory, defeat, rematch, repetition and independent panel scrolling. The script supplies deterministic opponent replies in its browser context. The application and published engines are unchanged by the test.


## Hints and opponents

In Play, Coach, courses, puzzles and review retries, the first hint marks the moving piece. Select **Show move** to see a route, including an L-shaped turn for a knight. Analysis mode displays full lines immediately. Each 50-point rating step has a named cat and an avatar. These are cosmetic identities for the configured engine.

Choose **Plan** to tap red squares or drag arrows on the board. Repeat the gesture to remove a mark. Choose **Done** to resume play. A normal click or position change clears the marks. Right-click and right-drag also work directly on desktop. The eraser clears the board annotations. Select the opponent portrait in setup to browse 53 illustrated cats.

Run `node flat-pieces.js` to rebuild the default two-color SVGs from the supplied board reference. Polar is an original frost-blue piece set. Rebuild its SVGs with `node make-pieces.js`. The earlier Cburnett set remains under Settings → Pieces → Classic. Saher’s expression sheet was generated for Rooked. Audio impacts are synthesized in the browser.

Run `URL=http://localhost:4173 node planning-test.js` and `URL=http://localhost:4173 node performance-test.js` against the preview. For a stochastic tactical comparison on 30 fixed puzzles use `URL=http://localhost:5173 node strength-test.js` against a running Vite development server.


## Learning and offline use

- In Puzzles, choose My mistakes to replay positions from graded moves with a loss above 7.5 percentage points. These exercises are unrated. Ordinary puzzles display their own rating, and asking for a hint or making a wrong move counts as one failed attempt. Missed puzzles return after 1 day, then 3, 7 and 21 days with successful reviews. Retry missed puzzles rotates the queue.
- Filter Courses by topic, level and completion. Continue follows the filtered sequence. The 82 lessons include 34 teaching positions from the bundled Lichess collection, with puzzle IDs in curriculum.js. Lesson icons pair the existing illustrated cats with piece badges.
- Courses includes a daily goal of three distinct puzzles, an opening repertoire with custom lines in SAN, four playable endgames, and a weakness report based on graded games. The report uses board patterns and clock thresholds as practice cues. Clock data starts with games played in this version.
- Games supports up to five recent public games from [Lichess](https://lichess-org.github.io/api/) or the latest available monthly [Chess.com archive](https://www.chess.com/news/view/published-data-api), filtering out variants. Review a game to grade its moves. JSON export covers saved games, settings and progress. There is no automatic sync or JSON restore.
- Share tabs with #play, #coach, #puzzles, #courses or #games. Refresh an active game on the same tab to resume. Timed games continue counting while the page is closed. Set one premove during the opponent’s turn and tap a square to cancel.
- The first visit caches the app shell. Use the offline download in Settings for all puzzle packs, portraits and both engines. Allow roughly 38 MB of storage. Installation uses the browser’s Install or Add to Home Screen command. Public game imports require connectivity.

Run learning-test.js, mistakes-test.js, premove-test.js and game-tools-test.js with Node and URL set to the production preview. The username test also needs internet access. It runs the function locally for localhost previews.

## Measuring responsiveness

React handles menus, clocks and game state. During a drag the board moves the image directly with a CSS transform. A 64-byte square map tracks piece identity across moves, including castling and promotion. The default PNGs preload with the page.

Stockfish runs C++ compiled to WebAssembly in a dedicated worker. The worker sends the final variations and best move together. Maia runs in a separate ONNX Runtime Web worker. The Node match handler validates coordinates with chess.js and can reuse up to 32 positions per instance when the full stored history matches. The database still checks the revision on each write.

- Run `npm test` and `npm run test:interaction` for rules, move identity and input checks.
- Run `node position-benchmark.js` to compare CPU times for a fixed game. Warm results require two consecutive moves on the same server instance. These timings exclude network and database work.
- Build with `npm run build`, start `npx vite preview` and set `URL` to the preview origin. Run `node worker-test.js` to compare the original and batched Stockfish output, `STRICT=1 node drag-test.js` to measure event handling in Chromium and `node bot-pace-test.js` to measure replies. Set `CHROME` to a local Chromium executable if needed. The touch test uses 4× CPU throttling. Event timings exclude screen presentation.

## Board motion and interrupted searches

Settings → Piece movement controls moves made by tapping and engine replies. Smooth takes 180 ms, Fast takes 100 ms, and Instant removes the transition. Reduced motion overrides these preferences. A successful drag lands immediately. The separate bot reply speed controls how long the opponent waits before moving.

With the same preview URL as above, run `node motion-test.js` to check touch and mouse drops, the destination outline, the speed selector and reduced motion. Run `node search-test.js` to interrupt a depth-24 analysis and confirm that the same Stockfish worker returns the replacement depth-8 analysis. Each engine keeps only the latest pending request while waiting for the previous search to stop.
