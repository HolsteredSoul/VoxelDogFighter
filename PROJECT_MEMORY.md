# Voxel Dog Fighter — Project Memory

> Persistent memory for cross-session coherence. Updated after every major phase.

---

## Project Goal

Build a **fun, fast-paced, voxel-based HTML5/JavaScript arcade airplane dogfighter** for PC browsers. Classic arcade feel (1942 / After Burner style) with a blocky voxel aesthetic. Fully static, GitHub Pages–hostable, single-player vs AI. **Mouse + keyboard** control.

**Status:** 🟢 MVP complete + polished. Mouse control, control/AI corrections, bug fixes, polish, and QoL all landed and verified in-browser.

---

## Constraints (Non-Negotiable)

| Constraint | Detail |
|---|---|
| Hosting | 100% static files — no backend |
| Platform | Desktop Chrome / Firefox / Edge (mouse + keyboard) |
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
| Voxel geometry | **BoxGeometry groups, shared geo + per-instance materials** | Blocky look; per-instance mats enable hit-flash; geo shared for perf |
| Flight model | **Arcade 6-DOF, canonical convention** | `pitch+`=climb, `yaw+`=right, `roll+`=bank-right — keyboard, mouse, AI all speak it |
| Mouse control | **Virtual-stick (no pointer-lock)** | Forgiving; no browser prompt; survives focus loss; keyboard overrides per-axis |
| AI | **State-machine (patrol/chase/attack/evade)** | Steers via `atan2(-dx,-dz)` to truly face the player |
| Collision | **Sphere hit-radius (bullets, planes, obstacles)** | Fast arcade hit detection; ramming + floating-rock hazards |
| Audio | **Web Audio API (procedural) + master gain** | No assets; master bus enables global mute; engine re-starts each game |
| Persistence | **localStorage (guarded)** | Best score + settings; degrades safely if storage blocked |
| Game loop | **rAF + fixed 60Hz timestep + accumulator reset on resume** | Smooth, deterministic, no post-pause time jump |
| State management | **MENU → PLAYING → PAUSED → GAME_OVER** | Plus settings overlay, auto-pause on blur/tab-hide |

---

## Repo Structure

```
VoxelDogFighter/
├── index.html            # HUD, overlays, settings panel, favicon/meta
├── .nojekyll             # GitHub Pages: don't run Jekyll
├── css/style.css         # HUD, crosshair, vignette, popups, settings
├── js/
│   ├── main.js           # bootstrap (+ window.__game for debugging)
│   ├── Game.js           # orchestration: loop, camera, collisions, settings, score
│   ├── Input.js          # keyboard + mouse virtual-stick, settings, toggles
│   ├── FlightModel.js    # canonical arcade flight (scratch vectors)
│   ├── Player.js / Enemy.js / EnemyTypes.js
│   ├── Projectile.js / Collision.js / Arena.js / WaveManager.js
│   ├── Particles.js      # burst/explode/hitSparks/muzzle (capped)
│   ├── Audio.js          # master-gain bus, restartable engine, mute
│   ├── HUD.js            # crosshair, radar, vignette, popups, screens
│   └── utils.js          # math + guarded localStorage helpers
├── README.md / .gitignore / PROJECT_MEMORY.md
```

---

## Verification Checklist

| # | Requirement | Status |
|---|---|---|
| 1 | Static files only, no server needed to deploy | ✅ |
| 2 | Voxel aesthetic for planes, bullets, env | ✅ |
| 3 | Arcade flight (pitch/yaw/roll/throttle) | ✅ |
| 4 | **Keyboard controls correct (not mirrored/inverted)** | ✅ verified (W=climb, D=right) |
| 5 | **Mouse-aim control + keyboard backup** | ✅ verified (deadzone, invert, per-axis override) |
| 6 | AI enemies fly, **pursue** (not flee), shoot back | ✅ verified (facingDot→+1, closes distance) |
| 7 | Bombers + scouts can actually fire | ✅ verified (bomber 8 shots, scout fires+evades) |
| 8 | Collision: bullets + **planes (ram)** + **environment** | ✅ verified |
| 9 | Health + scoring + combos + **high score saved** | ✅ verified |
| 10 | HUD (score, health, radar, best, popups) | ✅ |
| 11 | Start / pause (robust) / game-over / **instant restart** | ✅ verified |
| 12 | Wave-based difficulty ramp | ✅ |
| 13 | SFX (engine **restarts each game**), explosions, mute | ✅ verified |
| 14 | Polish: hit-flash, damage vignette, muzzle, speed-FOV, low-health, on-target crosshair | ✅ |
| 15 | Settings panel persisted (sensitivity/invertY/mouse/wheel/mute) | ✅ verified |
| 16 | Smooth on mid-range PC (capped pixelRatio, scratch vectors, no material leak) | ✅ |
| 17 | GitHub Pages deployable (.nojekyll, case-safe imports, favicon) | ✅ |

---

## How to Play / Verify

```bash
python -m http.server 8080   # then open http://localhost:8080
```

`window.__game` is exposed for console debugging / automated verification (the rAF loop pauses when the tab is hidden — drive `__game.tick(performance.now())` manually to step it).

---

## Session Log

### Session 1 — 2026-06-20
- Full MVP implemented (16 JS modules, 3 enemy types, waves, HUD, procedural audio, particles).

### Session 2 — 2026-06-20 (enhancement pass)
- Ran a 6-dimension audit workflow (bugs/mouse/perf/polish/QoL/hygiene) → verified plan.
- **Controls corrected** (the headline complaint): keyboard yaw was mirrored (D turned left) and pitch inverted (W dived); fixed to a single canonical convention. Proven via in-browser Three.js math.
- **Enemy AI was flying *away* from the player** (yaw-handedness bug, missed by static review, caught empirically) — rewrote steering to face the player. Now closes distance and intercepts.
- **Added mouse-aim virtual-stick** control (deadzone + quadratic sensitivity + invert-Y), LMB fire, wheel throttle, M/Y toggles; keyboard overrides per-axis.
- **Bug fixes:** engine audio now restarts each game (was permanently silent after run 1); bombers can fire (added ATTACK tier); scouts get their fire window before evading; projectile-pool overflow re-pooled; pixelRatio re-applied on resize.
- **Collision:** plane-to-plane ramming + floating voxel-rock obstacles inside the play volume.
- **Perf:** enemy materials disposed on death (fixed GPU leak); scratch vectors across hot paths; pixelRatio capped at 1.5; particle cap.
- **QoL:** localStorage high score (+ NEW BEST), robust pause (blur/visibility auto-pause + accumulator reset), instant restart (R/Space/Enter), master-gain mute (N), settings panel persisted.
- **Polish:** enemy hit-flash, player damage vignette, muzzle flash, speed-based FOV, floating score popups, low-health warning, on-target red crosshair, idle orbiting menu camera.
- **Hygiene:** gitignore `terminals/`/`.claude/`/`.vscode/`; added `.nojekyll`, favicon, meta; README controls + branch wording updated.
- All systems verified in-browser via direct object/loop stepping (screenshots blocked: preview tab is hidden → rAF paused).

---

## Known Issues / Notes

| Item | Severity | Notes |
|---|---|---|
| Requires local server for dev | Low | ES module + CDN constraint; documented |
| No touch/mobile controls | Out of scope | Desktop mouse + keyboard only |
| Auto-pause only fires on visibility *change* | Trivial | Starting a game on an already-hidden tab won't auto-pause (rAF is paused anyway) |
| Git branch is `master`; README says `main`/`master` | Trivial | Not renamed (no commits made without request); README is branch-agnostic |

---

## Lessons Learned

- **Empirical > static review for 3D math.** The "enemies flee" bug came from a Three.js Euler-handedness mismatch (`forward = (-sinφ,0,-cosφ)`); a static audit missed it, but stepping the real `Enemy` module in-browser exposed it instantly (facingDot −0.99 → flees).
- Define **one canonical control convention** and make keyboard, mouse, and AI all produce inputs in it — fixes "mirrored controls" at the source instead of per-consumer.
- Per-instance plane materials (for hit-flash) are fine **if disposed on destroy** — that also closes the per-wave GPU leak.
- The preview tab runs hidden → `requestAnimationFrame` is paused; verify by driving `tick()` manually rather than relying on screenshots.
