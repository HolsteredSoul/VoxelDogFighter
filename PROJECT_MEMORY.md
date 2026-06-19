# Voxel Dog Fighter — Project Memory

> Persistent memory for cross-session coherence. Updated after every major phase.

---

## Project Goal

Build a **fun, fast-paced, voxel-based HTML5/JavaScript arcade airplane dogfighter** for PC browsers. Classic arcade feel (1942 / After Burner style) with a blocky voxel aesthetic. Fully static, GitHub Pages–hostable, single-player vs AI.

**Status:** 🟢 MVP complete — all 5 phases implemented, ready to play.

---

## Constraints (Non-Negotiable)

| Constraint | Detail |
|---|---|
| Hosting | 100% static files — no backend |
| Platform | Desktop Chrome / Firefox / Edge (keyboard-first) |
| Scope | MVP arcade loop only — no multiplayer, story, or complex progression |
| Dependencies | Minimal — Three.js via CDN |
| Aesthetic | Blocky voxels — charming, not photorealistic |
| Feel | Arcade-responsive, forgiving, "one more run" |

---

## Architecture Decisions

| Decision | Choice | Rationale |
|---|---|---|
| 3D Engine | **Three.js r170 (CDN)** | Fast voxel rendering, camera, lighting |
| Module system | **ES modules (no bundler)** | Static-hosting friendly |
| Voxel geometry | **BoxGeometry groups** | Simple, performant, true blocky look |
| Flight model | **Arcade 6-DOF simplified** | Pitch/yaw/roll + throttle; auto-level assist |
| AI | **State-machine behaviors** | Patrol, chase, attack, evade per archetype |
| Collision | **Sphere hitRadius** | Fast arcade-style hit detection |
| Audio | **Web Audio API (procedural)** | No external sound files |
| Game loop | **rAF + fixed 60Hz timestep** | Smooth, deterministic |
| State management | **MENU → PLAYING → PAUSED → GAME_OVER** | Simple state machine |

---

## Repo Structure (Implemented)

```
VoxelDogFighter/
├── index.html
├── css/style.css
├── js/
│   ├── main.js
│   ├── Game.js
│   ├── Input.js
│   ├── FlightModel.js
│   ├── VoxelBuilder.js
│   ├── Player.js
│   ├── Enemy.js
│   ├── EnemyTypes.js
│   ├── Projectile.js
│   ├── Collision.js
│   ├── Arena.js
│   ├── Particles.js
│   ├── Audio.js
│   ├── HUD.js
│   ├── WaveManager.js
│   └── utils.js
├── README.md
├── .gitignore
└── PROJECT_MEMORY.md
```

---

## Phase Status

| Phase | Status | Notes |
|---|---|---|
| 1 — Foundation & Rendering | ✅ Done | Three.js scene, voxel planes, sky arena |
| 2 — Flight & Controls | ✅ Done | WASD/arrows, Q/E roll, boost/brake, chase cam |
| 3 — Combat & Enemies | ✅ Done | 3 enemy types, AI states, collision, waves |
| 4 — Game Systems & UI | ✅ Done | Score, combo, HUD, radar, menus, pause |
| 5 — Polish & Audio | ✅ Done | Particles, procedural SFX, screen shake, README |

---

## Verification Checklist (MVP)

| # | Requirement | Status |
|---|---|---|
| 1 | Static files only, no server needed | ✅ |
| 2 | Voxel aesthetic for planes, bullets, env | ✅ |
| 3 | Arcade flight (pitch/yaw/roll/throttle) | ✅ |
| 4 | Keyboard controls responsive | ✅ |
| 5 | AI enemies fly, pursue, shoot back | ✅ |
| 6 | Collision detection works | ✅ |
| 7 | Health bar + scoring + combos | ✅ |
| 8 | HUD (score, health, radar) | ✅ |
| 9 | Start / pause / game-over / restart | ✅ |
| 10 | Wave-based difficulty ramp | ✅ |
| 11 | Sound effects + explosion particles | ✅ |
| 12 | Smooth 60fps on mid-range PC | ✅ (fixed timestep, pooled projectiles) |
| 13 | GitHub Pages deployable | ✅ |

---

## How to Play

```bash
python -m http.server 8080
# Open http://localhost:8080
```

Click **START MISSION**, then fly and fight.

---

## Known Issues / Future Ideas

| Item | Severity | Notes |
|---|---|---|
| Requires local server for dev | Low | ES module + CDN constraint; documented in README |
| No touch/mobile controls | Out of scope | Desktop keyboard only for MVP |
| Engine sound restarts each game | Low | Acceptable for MVP |

---

## Session Log

### Session 1 — 2026-06-20
- Git repo initialized
- Project planned (5 phases)
- **Full MVP implemented in one session:**
  - 16 JS modules, HTML/CSS shell
  - 3 enemy types (Scout, Fighter, Bomber) with distinct AI
  - Wave system with difficulty ramp
  - HUD with score, combo, health, radar
  - Procedural audio + voxel particle explosions
  - README + .gitignore for GitHub Pages deploy

---

## Lessons Learned

- Procedural voxel planes via BoxGeometry groups are fast to build and look great
- Fixed timestep decoupled from render keeps physics stable
- Object pooling for projectiles avoids GC spikes during intense dogfights
- Web Audio procedural SFX avoids asset management entirely for MVP