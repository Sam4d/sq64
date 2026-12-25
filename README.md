# sq64

Browser chess training with Maia 3, Stockfish 19 and Saher. Run `npm ci` and `npm run dev` with Node 26. Use `npm run build` for a static Vite deployment. No API keys are required.

- Play by clicking or dragging. Select Human-like to sample legal moves from Maia. Stockfish takes over if the model fails to load. The first human-style reply downloads the model and ONNX runtime. Stockfish uses a separate worker, a depth ceiling and a time budget.
- The 200–2800 slider controls a target. The mapping to Stockfish skill and Maia sampling is approximate and has not been benchmarked as a rating. The puzzle rating is a local training score that changes by 15 after a first mistake or an unassisted solution.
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
