export const ENEMY_TYPES = {
  scout: {
    type: 'scout',
    health: 30,
    speed: 55,
    minSpeed: 35,
    maxSpeed: 70,
    damage: 8,
    fireRate: 0.5,
    scoreValue: 100,
    projectileColor: 0xff6644,
    pitchRate: 2.5,
    yawRate: 2.0,
    rollRate: 3.5,
    behavior: 'strafe',
  },
  fighter: {
    type: 'fighter',
    health: 60,
    speed: 42,
    minSpeed: 28,
    maxSpeed: 55,
    damage: 12,
    fireRate: 0.35,
    scoreValue: 250,
    projectileColor: 0xcc66ff,
    pitchRate: 1.6,
    yawRate: 1.4,
    rollRate: 2.5,
    behavior: 'pursue',
  },
  bomber: {
    type: 'bomber',
    health: 120,
    speed: 28,
    minSpeed: 20,
    maxSpeed: 38,
    damage: 18,
    fireRate: 0.7,
    scoreValue: 500,
    projectileColor: 0xffaa22,
    pitchRate: 1.0,
    yawRate: 0.8,
    rollRate: 1.5,
    behavior: 'patrol',
  },
};

export function pickEnemyType(wave) {
  const roll = Math.random();
  if (wave >= 5 && roll < 0.2) return 'bomber';
  if (wave >= 3 && roll < 0.45) return 'fighter';
  if (roll < 0.55) return 'scout';
  return 'fighter';
}