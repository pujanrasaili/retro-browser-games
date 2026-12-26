<div align="center">

# Retro Browser Games

**A collection of classic arcade games built with React — pure neon nostalgia in your browser.**

[![React](https://img.shields.io/badge/React-18.2-61dafb?style=flat-square&logo=react&logoColor=white)](https://reactjs.org/)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES2022-f7df1e?style=flat-square&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![CSS3](https://img.shields.io/badge/CSS3-Animations-1572b6?style=flat-square&logo=css3)](https://developer.mozilla.org/en-US/docs/Web/CSS)
[![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)](LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen?style=flat-square)](CONTRIBUTING.md)

[ Play Now](#getting-started) · [ Report Bug](https://github.com/pujanrasaili/retro-browser-games/issues) · [ Request Feature](https://github.com/pujanrasaili/retro-browser-games/issues)

</div>

---

## Games

| Game | Status | Description |
|------|--------|-------------|
| 🐍 **Snake** | Live | Classic snake — eat food, grow longer, don't crash! Speed increases as you score. |
| 🧱 **Tetris** | Live | Stack falling tetrominoes, clear lines, survive as long as possible. Speed increases every 10 lines. |
| 💣 **Minesweeper** | Live | Uncover all safe tiles without triggering a mine. 3 difficulty levels: Easy, Medium, Hard. |
| 🏓 **Pong** | Live | Two-paddle ball game — beat the AI or play 2-player locally. First to 7 wins. |
| 🔢 **2048** | Live | Slide and merge numbered tiles to make 2048, then keep going for a higher score. Arrows, WASD or swipe. |

---

## Features

-  **5 fully playable games** — Snake, Tetris, Minesweeper, Pong, 2048
-  **No extra dependencies** — pure React + CSS, zero UI libraries
-  **Neon retro aesthetic** — glowing greens, deep blacks, pixel fonts
-  **Mobile friendly** — on-screen D-pad + swipe gesture support
-  **Persistent high scores** — saved to localStorage, survives refresh
-  **Increasing difficulty** — Snake speeds up, Tetris gets faster each level
-  **Pause / resume** — hit `Space` or `P` anytime
-  **Sound effects** — synthesized via Web Audio API, global mute button
-  **Tetris hold piece** — save a piece for later with `C` or `Shift`
-  **Snake walls mode** — toggle between wrap-around and lethal borders
-  **Milestone celebrations** — mid-game callouts for length/progress achievements

---

## Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) v16 or higher
- npm v8 or higher

### Installation

```bash
# Clone the repo
git clone https://github.com/pujanrasaili/retro-browser-games.git

# Navigate into the project
cd retro-browser-games

# Install dependencies
npm install --legacy-peer-deps

# Fix ajv module (required for react-scripts 5)
npm install ajv@^8 --legacy-peer-deps

# Start the dev server
npm start
```

The app will open at **http://localhost:3000** 

### Build for Production

```bash
npm run build
```

---

## How to Play — Snake

```
┌─────────────────────────────┐
│                             │
│   ↑  W    Move Up           │
│   ↓  S    Move Down         │
│   ←  A    Move Left         │
│   →  D    Move Right        │
│   SPACE   Pause / Resume    │
│                             │
│   Mobile: Swipe or D-pad    │
│                             │
└─────────────────────────────┘
```

**Scoring:**
-  Eat food → **+10 points**
-  Snake gets longer with every food eaten
-  Speed increases every 5 foods
-  Hit yourself → Game Over
-  **Difficulty selector**: Easy / Medium / Hard — affects starting speed and speed growth
-  **Walls mode**: hitting the border kills you; **Wrap mode**: you pass through walls
-  Hit **10, 20, 30...** length milestones for a special callout during play
-  Game over shows your **score + length + personal bests** for both

**Speed indicator** (5 dots in the score bar):
- `● ○ ○ ○ ○` = Slow
- `● ● ● ● ●` = Maximum speed — good luck!

---

## Tech Stack

| Technology | Purpose |
|------------|---------|
| **React 18** | UI framework, component architecture |
| **React Hooks** | `useState`, `useEffect`, `useCallback`, `useRef` for game loop & state |
| **CSS3** | Animations, `@keyframes`, CSS variables, `box-shadow` glow effects |
| **CSS Grid** | Game board rendering (20×20) |
| **Google Fonts** | Press Start 2P (pixel font) + Orbitron (retro sci-fi) |

**No Redux. No Tailwind. No game engine.** Just React and CSS doing heavy lifting.

---

## Project Structure

```
retro-browser-games/
├── public/
│   ├── index.html                # HTML shell with Google Fonts
│   └── manifest.json             # Web app manifest
├── src/
│   ├── games/                    # One folder per game; tests sit beside the code
│   │   ├── Snake/                # Snake.js, useSnakeGame.js, Snake.css
│   │   ├── Tetris/               # Tetris.js, useTetrisGame.js, pieces.js, Tetris.css
│   │   ├── Minesweeper/          # Minesweeper.js, useMinesweeper.js, mineUtils.js, Minesweeper.css
│   │   ├── Pong/                 # Pong.js, usePongGame.js, Pong.css
│   │   └── Game2048/             # Game2048.js, useGame2048.js, logic.js, Game2048.css
│   ├── components/
│   │   └── StatsBar.js           # Best scores for every game + reset button
│   ├── utils/
│   │   ├── sound.js              # Synthesized Web Audio sounds + mute switch
│   │   ├── formatScore.js        # Zero-padded scores, "1.2M" for huge ones
│   │   ├── formatTime.js         # Seconds to "42s" or "1:05"
│   │   └── swipeDirection.js     # Finger movement to left / right / up / down
│   ├── App.js                    # Root component + nav
│   ├── App.css                   # Global layout + header styles
│   ├── index.js                  # React entry point
│   ├── index.css                 # CSS variables + reset
│   └── setupTests.js             # Test setup (jest-dom matchers)
├── package.json
├── .gitignore
└── README.md
```

Each game is split the same way: a React component for the screen, a hook that holds the game
state, and (where it helps) a file of pure logic. 2048 keeps its rules in `logic.js` with no React
in it, which is what makes them easy to test exactly.

---

## Contributing

Contributions make this project better! Here's how:

### Adding a New Game

1. **Fork** the repo and create a branch:
   ```bash
   git checkout -b feature/tetris
   ```

2. **Create your game folder:**
   ```
   src/games/Tetris/
   ├── Tetris.js         # Component
   ├── Tetris.css        # Styles
   └── useTetrisGame.js  # Game logic hook
   ```

3. **Register it in `App.js`** — add a nav button and import the component

4. **Commit with clear messages:**
   ```bash
   git commit -m " Tetris: Add piece rotation logic"
   git commit -m " Tetris: Add line clearing and scoring"
   ```

5. **Open a Pull Request** with a short description

### Bug Reports & Feature Requests
Open an [issue](https://github.com/pujanrasaili/retro-browser-games/issues) with:
- What you expected vs what happened
- Steps to reproduce
- Browser & OS

---

## License

MIT © [pujanrasaili](https://github.com/pujanrasaili)

---

<div align="center">

**Made with 💚 and way too much `box-shadow`**

Star this repo if you had fun playing!

</div>

---

## How to Play — Tetris

```
┌─────────────────────────────┐
│                             │
│   ←  →    Move Left/Right   │
│   ↑        Rotate Piece     │
│   ↓        Soft Drop        │
│   SPACE    Hard Drop        │
│   C/SHIFT  Hold Piece       │
│   P        Pause / Resume   │
│                             │
│   Mobile: Buttons on screen │
│                             │
└─────────────────────────────┘
```

**Hold Piece:**
- Press **C** or **Shift** to pocket the current piece for later
- Swap your held piece back by pressing hold again
- You can only hold once per piece placement — the HOLD panel dims when unavailable

**Scoring:**
| Lines Cleared | Points        |
|---------------|---------------|
| 1 line        | 100 × level   |
| 2 lines       | 300 × level   |
| 3 lines       | 500 × level   |
| 4 lines (Tetris!) | 800 × level |

**Tips:**
-  The **ghost piece** shows where your piece will land
-  Speed increases every 10 lines
-  Clear 4 lines at once (Tetris!) for maximum points
-  Watch the **NEXT** preview to plan ahead

---

## How to Play — Minesweeper

```
┌─────────────────────────────┐
│                             │
│   LEFT CLICK   Reveal cell  │
│   RIGHT CLICK  Place flag   │
│   DOUBLE CLICK Auto-clear   │
│    Button    New game     │
│                             │
│   Difficulties:             │
│    Easy   9×9,  10 mines  │
│    Medium 16×16, 40 mines │
│    Hard   16×30, 99 mines │
│                             │
└─────────────────────────────┘
```

**Tips:**
-  First click is always **safe** — no mine on first click
-  Numbers show how many mines are in adjacent cells
-  Flag suspected mines with right click
-  Empty cells auto-reveal connected safe areas
-  Double-click a revealed number to instantly reveal all its neighbors, once you've flagged the correct number of mines around it

---

## How to Play — Pong

```
┌─────────────────────────────┐
│                             │
│   W          Move Up        │
│   S          Move Down      │
│   ↑ (2P)     P2 Move Up     │
│   ↓ (2P)     P2 Move Down   │
│   P          Pause / Resume │
│                             │
│   Mobile (VS CPU): Drag     │
│   anywhere to move          │
│   Mobile (2P): Touch left   │
│   half for P1, right half   │
│   for P2 — both work at once│
│                             │
└─────────────────────────────┘
```

**Modes:**
-  **VS CPU** — play against an AI opponent with 3 difficulty levels:
  -  **Easy** — slow reactions, good for learning the controls
  -  **Medium** — the default, a fair fight
  -  **Hard** — near-instant reactions, genuinely tough
-  **2 Player** — you control the left paddle (W/S), a friend controls the right (↑/↓ or right-half touch on mobile)

**Rules:**
- First to **7 points** wins the match
- Ball speed increases slightly with every paddle hit, capped so it can never move fast enough to skip through a paddle
- Where you hit the ball on your paddle affects its bounce angle — hit with the edge for sharper angles
- Reaching **6 points** triggers a pulsing MATCH POINT indicator and a distinct sound cue
- Beating the CPU is tracked permanently — check your win count on the idle screen
- Beat **Hard** difficulty for a special LEGENDARY WIN! screen

### Optional phone paddles

The normal build needs no phone service. To enable phones, build from the game root
with a pinned [Controller+ SDK](https://github.com/controller-plus/sdk) checkout beside it.
No SDK install is needed. Serve the whole output over HTTPS with JavaScript MIME types for
`.mjs`. Keep the SDK Integration License and notices with its files.

```bash
git clone --branch v0.40.5 --depth 1 https://github.com/controller-plus/sdk.git ../sdk
REACT_APP_PONG_RELAY=https://controller.plus npm run build
mkdir -p build/pong-sdk
git -C ../sdk archive 35e3a4132e9a8eced61333e1b179463ba9e55c09 src LICENSE.md | tar -xf - -C build/pong-sdk
```

1. Open **Pong → Phone controls → Connect**. Scan the computer's QR with a phone
   camera, select **Join in your browser**, then **Play** or **Skip**.
2. Match the phone number on both screens. Choose **P1 GREEN** or **P2 RED** on
   the computer. Add another phone or press **Done**. Start on the computer or phone.
   For **VS CPU**, leave P2 free. W/S, arrow keys and canvas touch still work.
3. Hold **UP** or **DOWN**. Hold **FINE** with the other thumb for smaller moves.
   A dropped controller pauses play. Rejoin with the same browser tab, then resume.
   Use **Phone controls** to disconnect a phone or end the room.

Only **Connect** or **Retry** loads the local `relay-host.mjs` and `surface.mjs`
modules and their imports. The configured origin is trusted to create the room
(`POST /relay/api/rooms`), supply the invitation and host the WebSocket relay.
There is no relay discovery or peer connection. The service sees the game name,
room and connection data, controller input and each phone's control layout.
Scores and physics stay on the computer. Phones use the service's current browser
controller, which can collect [usage counts](https://controller.plus/privacy).
Keep the invitation private. To disable, rebuild without `REACT_APP_PONG_RELAY`
and deploy the clean output.

---

## How to Play — 2048

```
┌─────────────────────────────────┐
│   ← ↑ → ↓  or  W A S D   Slide  │
│   Swipe (touch screens)  Slide  │
│   Space / Enter     Start / Keep│
└─────────────────────────────────┘
```

**Rules:**
- Each move slides **every** tile as far as it can go. Two tiles with the same number that touch
  **merge into one tile of double the value**, and that value is added to your score
- A tile merges **at most once per move**, so a row of 2 2 2 2 becomes 4 4, not 8
- After every move that changes the board, a new **2** (nine times in ten) or **4** appears in a
  random empty cell. A move that changes nothing does not add a tile
- Make a **2048** tile to win, then choose **KEEP GOING** to play on for a higher score
- The game ends when the board is full and no two neighbouring tiles match
- Your best score is saved and shown in the stats bar

**Tips:**
- Swipes need to travel a short distance (20 pixels) to count, so a plain tap on the board never moves anything
- Pressing a modifier key (Ctrl, Cmd, Alt) with an arrow or letter is treated as a browser shortcut, not a move

---

## Persistent Scores & Preferences

All best scores (Snake high score + length, Tetris high score + best lines, Minesweeper best time per difficulty, Pong CPU wins, 2048 best score) are saved to your browser's `localStorage` and survive page refreshes. They're visible at all times in the **stats bar** under the navigation menu.

Your last-selected difficulty and mode settings also persist across sessions — Snake's difficulty/walls mode, Minesweeper's difficulty, and Pong's AI difficulty are all remembered the next time you open the app.

Want to start fresh? Click the **↺** button at the end of the stats bar to reset all **best scores**. This intentionally does *not* clear your difficulty/mode preferences, since those aren't records to reset — just your last choice.

---

## Testing

This project has an automated test suite covering game logic, React hooks, and
component rendering — run it yourself with:

```bash
npm test              # watch mode
npm run test:coverage # one-off run with a coverage report
```

**670 tests, 97.9% statement coverage** as of the last measurement
(`npm run test:coverage` prints the current figures).

- **Covered**
  - **Pure logic**: score and time formatting (including bad input), swipe direction, Tetris
    piece rotation and spawning, Minesweeper board generation, flood fill and chord logic, and
    every rule of 2048 (sliding, merging, spawning, winning, game over).
  - **Each game's rules and state**: Snake (walls, wrap-around, running into yourself,
    milestones, saved settings and bests), Tetris (gravity, the line-clear flash, the TETRIS
    bonus, levelling up, holding and swapping, rotating next to a wall, the NEXT preview),
    Minesweeper (winning, losing, best times, chord clicks, the halfway celebration, damaged
    saved data), Pong (frame-by-frame physics, pausing, scoring, the CPU) and 2048 (the state
    hook, best score, keep-playing).
  - **Every screen**: counters and faces, overlays, buttons, labels, badges and the board
    itself, each rendered from scripted game state.
  - **Controls**: the keyboard handlers in Snake, Tetris, Pong and 2048, and the touch controls
    (Snake and 2048 swipes with a minimum distance so a tap never steers, Pong dragging with
    the 2-player split and multi-touch, and a canvas that is scaled or offset on screen).
  - **The shell**: every nav tab opens its own game, the stats bar and its reset button, the
    entry point (including that the app runs under React StrictMode), and the sound engine
    against a fake audio device that records what it is asked to play.

  Many of these tests were mutation-checked: deliberately breaking the code makes exactly the
  intended test fail. Where it did not, that exposed a hole in the test, which was then fixed,
  or an equivalent change that cannot be seen on screen.
- **Not covered**: a handful of rarely taken branches (for example the sound for winning on
  Hard in Minesweeper, which would need a 16x30 board of 99 mines, and Tetris's rotation nudge
  to the right). Nothing is tested on a real device: touch behavior is simulated with synthetic
  events, the `touch-action: none` CSS that stops the page scrolling cannot be exercised by the
  test environment, the sound tests check what the audio API is asked to play and not what
  anyone hears, and how things look (colors, sizes, spacing, phone layouts) is not tested at all.

Several commits document real bugs the tests caught, found by reading what the coverage run left
untested and by breaking the code on purpose:

- **Tetris**: a crash on every mount (a variable used before its declaration), and the NEXT
  preview never being used (the piece shown was thrown away and a different one appeared).
- **Snake**: a crash on reload after eating (a damaged saved difficulty), a plain tap turning the
  snake, and doubled scoring in development.
- **Pong**: one win against the CPU counted twice in development.
- **Minesweeper**: a best time of zero seconds overwritten by a slower win (in two places in the
  game and once on the win screen), and a damaged saved time crashing the screen.

(The doubled scoring in Snake and Pong came from React StrictMode, which runs state updaters
twice in development and so exposed side effects that had been placed inside them.)

## Project Stats

![Games](https://img.shields.io/badge/Games-5%20Live-39ff14?style=flat-square)
![Tests](https://img.shields.io/badge/Tests-670%20passing-39ff14?style=flat-square)
![Commits](https://img.shields.io/badge/Commits-180%2B-bf5fff?style=flat-square)
![Lines](https://img.shields.io/badge/Code-10000%2B%20lines-00f5ff?style=flat-square)
![No Dependencies](https://img.shields.io/badge/Extra%20Deps-Zero-ff4757?style=flat-square)

## Author
**Pujan Rasaili**
