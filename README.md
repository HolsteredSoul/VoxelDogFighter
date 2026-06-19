# Voxel Dog Fighter

Arcade-style 3D voxel airplane dogfighting game for the browser. Fly, shoot, score — classic arcade feel with a blocky aesthetic.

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
2. Go to **Settings → Pages → Source**: deploy from `main` branch, root `/`
3. Game will be live at `https://<username>.github.io/VoxelDogFighter/`

No build step required — pure static files.

## Controls

| Key | Action |
|---|---|
| W / ↑ | Pitch up |
| S / ↓ | Pitch down |
| A / ← | Yaw left |
| D / → | Yaw right |
| Q / E | Roll left / right |
| Shift | Boost |
| Ctrl | Brake |
| Space | Fire |
| P | Pause |

## Tech

- **Three.js** (CDN) for 3D rendering
- **ES modules** — no bundler
- **Web Audio API** — procedural sound effects
- Fully static, no backend

## License

MIT