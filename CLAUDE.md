# Project: Youssif Abdelfattah ("Youssif Morningstar") Interactive Mario Portfolio
Live: https://youssif.is-a.dev | Repo: ymorningstar/ymorningstar.github.io (GitHub Pages, base: '/')

## Non-Negotiable Architecture Rules
- Stack: Vite + React 19 + TypeScript (strict), HTML5 Canvas 60FPS (`imageSmoothingEnabled = false`), `howler`, `chess.js`, `react-chessboard`.
- Mobile-First (90% traffic, test 390x844 first): Zero horizontal page scroll, `touch-action: none; user-select: none` on canvas.
- Controls: Split-screen hold — Hold Right = move forward + AUTO-JUMP over obstacles/blocks; Hold Left = move backward + auto-jump. Desktop: ArrowLeft/Right, A/D, mouse hold left/right, Space optional jump.
- Bilingual (EN/AR): Switching to Arabic NEVER flips game canvas or scrolling (game stays permanently `dir="ltr"`). Only text/modals use natural, eloquent Arabic (`dir="rtl"` inside text containers).
- Fonts (Google Fonts): EN (`Press Start 2P`, `Syne`, `Instrument Serif`, `Plus Jakarta Sans`, `JetBrains Mono`) | AR (`Handjet`, `Cairo`, `Amiri`, `IBM Plex Sans Arabic`, `Readex Pro`).
- Audio: Howler plays `/audio/*.mp3` ON by default after the first touch/click/keypress anywhere (no start gate), with automatic Web Audio 8-bit chiptune fallback if MP3s are missing + HUD Mute button.
- 5 Fixed Cinematic Worlds (NO real-time clock/day-night changes):
  - 1-1 Origin (Super Mario World + Walter Mitty/Into the Wild)
  - 1-2 Engine Room (Blade Runner 2049 + Interstellar)
  - 1-3 Underground Pipe (Matrix + Mr. Robot — Linux & Purple Team)
  - 1-4 Showcase (Inception + Grand Budapest Hotel — Concise project glimpses + direct links)
  - 1-5 Beyond the Code (The Last of Us + Dead Poets Society + Cinema Paradiso — NEVER La La Land)
- Character Sprite: 21yo Youssif, clean-shaven (NO beard), curly dark hair, sleek dark sporty sunglasses, black leather jacket, white t-shirt, dark charcoal jeans, solid black shoes (plays pixel Violin when idle in 1-5).
- Must Include: 3 pixel cars in 1-5 (`2020 BMW i8 Roadster` copper, `1959 Chevy Impala 283` black, `1962 Pontiac Catalina Convertible` black); hidden 2500-Elo Mate-in-2 Chess Easter Egg (`8/1N2N3/2r5/3qp2R/QP2kp1K/5R2/6B1/6B1 w - - 0 1`, `1. Qa8!! Qd4 2. Re3#`) revealing `"BRILLIANT FIND"`; Finale Flagpole `"YOU MADE IT!"`; Boring Mode opening `/Youssif-Abdelfattah-CV.pdf`.
- Education: include ONLY `B.Sc. Business Information Systems — Helwan University (Sep 2023 – Sep 2027, Expected)` in World 1-1 / Credentials (user-approved 2026-12-11, replaces the old no-education rule). No other schooling. Keep files modular (<700 lines each). Always run `npm run build` before finishing a task.
