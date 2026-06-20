import { Game } from './Game.js';

const canvas = document.getElementById('game-canvas');
const game = new Game(canvas);
game.run();

// Exposed for debugging / automated verification in the browser console.
window.__game = game;
