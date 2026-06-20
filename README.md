# Voxel Dog Fighter

Arcade-style 3D voxel airplane dogfighting game for the browser. Fly with **mouse + keyboard**, shoot, score — classic arcade feel with a blocky aesthetic.

## Play Locally

ES modules require a local server (browsers block `file://` imports):

```bash
# Python
python -m http.server 8080

# Node (npx)
npx serve .

# VS Code Live Server extension also works
```

Open `http://localhost:8080` in Chrome, Firefox, or Edge.

## GitHub Pages

1. Push this repo to GitHub
2. **Settings → Pages → Source**: deploy from your default branch (`main`/`master`), root `/`
3. Game will be live at `https://<username>.github.io/VoxelDogFighter/`

No build step required — pure static files. (`.nojekyll` keeps GitHub Pages from touching the asset paths.)

## Controls

Aim with the **mouse** (move toward where you want to fly) and fire with the **left button** — or use the keyboard. Both work at once; pressing a keyboard direction overrides the mouse on that axis.

| Input | Action |
|---|---|
| Mouse | Aim / steer toward the cursor |
| Left mouse / Space | Fire |
| Mouse wheel | Throttle (enable in Settings) |
| W / ↑ | Pitch up (climb) |
| S / ↓ | Pitch down (dive) |
| A / ← | Yaw left |
| D / → | Yaw right |
| Q / E | Roll left / right |
| Shift | Boost |
| Ctrl | Brake |
| P / Esc | Pause |
| R | Restart (on game-over) |
| M | Toggle mouse steering |
| Y | Invert mouse Y |
| N | Mute |

A **Settings** panel (menu or pause) tunes mouse sensitivity, invert-Y, mouse steering, wheel throttle, and mute — all saved to your browser. Your **best score** is saved too.

## Gameplay

Survive escalating waves of voxel fighters. Three enemy archetypes — **Scout** (fast strafers), **Fighter** (relentless pursuers), and **Bomber** (heavy bruisers). Chain kills for a score **combo** multiplier. Watch for **ramming** and the floating voxel rocks — collisions hurt.

## Tech

- **Three.js** (CDN) for 3D rendering
- **ES modules** — no bundler
- **Web Audio API** — procedural sound effects
- Fully static, no backend

## License

MIT
