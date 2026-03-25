# KitchenSink — Football Tactic Animator

**Live Demo:** [kitchensink-gold.vercel.app](https://kitchensink-gold.vercel.app)

A real-time football pitch visualizer where you draw animated plays like a coach. Drag players into position, draw their movement paths freehand, hit play, and watch your tactical idea come to life. Then share it with a link.

---

## Features

- **Interactive 2D Pitch** — Full football pitch rendered with HTML5 Canvas (penalty areas, center circle, corner arcs, grass stripes)
- **Drag & Drop Players** — 22 player tokens (11 home in white, 11 away in red) that you drag to any position
- **Freehand Path Drawing** — Draw curved movement paths for any player by clicking and dragging
- **Ball Path** — Separate tool for drawing the ball's trajectory
- **Animated Playback** — Hit Play and watch all players and the ball animate along their paths simultaneously
- **Formation Presets** — Load 4-3-3, 4-4-2, or 3-5-2 formations with one click
- **Save & Share** — Save your tactic to the database, get a unique shareable link, auto-copied to clipboard
- **Playback Page** — Anyone with the link can watch the animated tactic
- **Keyboard Shortcuts** — 1/2/3 to switch tools, Space to play/stop, Esc to deselect

---

## Tech Stack

| Layer | Technology | Why |
|-------|-----------|-----|
| **Canvas Rendering** | HTML5 Canvas API | Direct pixel-level control for drawing the pitch, players, and animated paths. No SVG DOM overhead — everything is drawn imperatively |
| **Framework** | Next.js 14 | Dynamic imports for the Canvas component (`ssr: false`), file-based routing for the share page |
| **Language** | TypeScript | Strict types for `PlayerToken`, `BallPath`, `Point` — prevents coordinate bugs in the canvas math |
| **Styling** | Tailwind CSS v4 | Toolbar and layout styling. The pitch itself is pure Canvas — Tailwind handles everything around it |
| **Database** | Supabase | Stores saved tactics as serialized JSON. The `tactics` table holds player positions, paths, and ball data |
| **Deployment** | Vercel | Static pages + dynamic share route |

---

## Architecture

```
src/
├── app/
│   ├── page.tsx              # Main editor: toolbar + canvas + playback controls
│   └── play/[id]/page.tsx    # Shared tactic viewer (read-only playback)
├── components/
│   └── TacticCanvas.tsx      # The Canvas component — all rendering + interaction logic
└── lib/
    ├── types.ts              # PlayerToken, BallPath, Point, Formation interfaces
    ├── pitch.ts              # Canvas pitch drawing (lines, arcs, areas, stripes)
    ├── formations.ts         # 3 formation presets with 22-player coordinates
    └── supabase.ts           # Database client
```

### Canvas Rendering Pipeline

Every frame:
```
1. Clear canvas
2. Draw pitch background + grass stripes
3. Draw pitch markings (boundaries, center, penalty areas, goals, arcs)
4. If NOT playing:
   │  Draw all player movement paths (dashed lines + arrowheads)
   │  Draw ball path (dashed gold line)
5. For each player:
   │  If playing → interpolate position along path at current progress %
   │  Draw player circle (white=home, red=away)
   │  Draw position label text
   │  If selected → draw teal glow ring
6. If playing → interpolate ball position and draw gold circle
```

### Path Interpolation Algorithm

```typescript
// Given: start position, array of path points, progress (0 to 1)
// Returns: interpolated position at that progress

const allPoints = [startPos, ...pathPoints];
const segmentIndex = floor(progress * totalSegments);
const segmentProgress = (progress * totalSegments) - segmentIndex;

return {
  x: from.x + (to.x - from.x) * segmentProgress,
  y: from.y + (to.y - from.y) * segmentProgress,
};
```

This gives smooth linear interpolation across any number of path segments, where all players animate at the same rate regardless of path complexity.

### Coordinate System

All positions use **percentage-based coordinates** (0-100), not pixels:
- `toPixel(pct, canvasSize)` — converts % to px for rendering
- `toPct(px, canvasSize)` — converts px to % for storage

This makes tactics **resolution-independent** — a tactic created on a 1200px canvas renders identically on a 600px phone screen.

---

## Key Engineering Decisions

### Percentage Coordinates Over Pixels
Player positions and paths are stored as percentages (0-100), not pixel values. This means saved tactics render correctly at any canvas size — critical for the share page which might be viewed on different screen sizes.

### Path Simplification
Freehand drawing at 60fps generates hundreds of points per second. The `simplifyPath` function samples every 8th point on mouse-up, keeping paths smooth enough for animation while reducing storage size by ~87%.

### requestAnimationFrame Playback
The animation uses `requestAnimationFrame` with a performance.now() timestamp for frame-accurate timing. Progress is calculated as `elapsed / duration`, ensuring smooth 60fps playback regardless of frame drops.

### Formation Presets as Data
Formations are pure data objects (position label + x/y coordinates), not hardcoded UI. Adding a new formation is just adding an object to the array — no component changes needed.

---

## Challenges & Solutions

| Challenge | What Happened | How I Solved It |
|-----------|--------------|-----------------|
| **Canvas + React** | Canvas is imperative (draw commands), React is declarative (state → render). They don't naturally mix | Used `useEffect` to sync React state to Canvas. Every state change triggers a full redraw. Dynamic import with `ssr: false` prevents server-side errors |
| **Freehand smoothness** | Raw mouse events at 60fps created jagged paths with too many points | Path simplification: sample every 8th point on mouse-up. Keeps visual smoothness while reducing point count |
| **Multi-player animation** | All 22 players + ball need to animate simultaneously along different-length paths | Unified progress variable (0→1) with per-entity path interpolation. Each player calculates its own position from the same timestamp |
| **Pitch proportions** | Football pitch must maintain correct proportions at any window size | Responsive container width with fixed 3:2 aspect ratio (`height = width * 0.667`). All pitch markings use relative coordinates |
| **Hit testing for player selection** | Clicking on a 16px circle requires pixel-accurate detection in percentage coordinates | Convert click position to percentages, compute distance to each player in percentage space with a threshold |

---

## Running Locally

```bash
git clone https://github.com/DhanrajB7/kitchensink.git
cd kitchensink
npm install
cp .env.example .env.local
# Add Supabase URL and anon key
# Run supabase-schema.sql in Supabase SQL Editor
npm run dev
```

---

## What I Would Add Next

- **Curved bezier paths** — Replace linear segments with smooth bezier curves
- **GIF export** — Capture the animation frame-by-frame and encode as GIF
- **Touch support** — Enable drawing and dragging on mobile/tablet
- **Player labels editor** — Rename players (e.g., "Vinícius", "Bellingham")
- **Multiple phases** — Chain multiple tactical phases into a sequence
- **Undo/redo** — Command pattern for path and position changes

---

## Built With

Next.js 14 &bull; TypeScript &bull; HTML5 Canvas &bull; Tailwind CSS v4 &bull; Supabase &bull; Vercel

Built by [Dhanraj Bhalala](https://github.com/DhanrajB7)
