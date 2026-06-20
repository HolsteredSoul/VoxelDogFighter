import { distance3 } from './utils.js';

export function spheresOverlap(posA, rA, posB, rB) {
  return distance3(posA, posB) < rA + rB;
}

export function checkProjectileHits(projectiles, targets) {
  const hits = [];
  for (const proj of projectiles) {
    if (!proj.active) continue;
    const pp = proj.mesh.position;
    const pr = proj.hitRadius;
    for (const target of targets) {
      if (!target.alive) continue;
      if (proj.owner === target) continue;
      if (distance3(pp, target.position) < pr + (target.hitRadius ?? 2)) {
        hits.push({ projectile: proj, target });
        proj.deactivate();
        break;
      }
    }
  }
  return hits;
}
