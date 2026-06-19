import { distance3 } from './utils.js';

export function sphereHit(a, b) {
  const ra = a.hitRadius ?? 2;
  const rb = b.hitRadius ?? 2;
  return distance3(a.position, b.position) < ra + rb;
}

export function checkProjectileHits(projectiles, targets) {
  const hits = [];
  for (const proj of projectiles) {
    if (!proj.active) continue;
    for (const target of targets) {
      if (!target.alive) continue;
      if (proj.owner === target) continue;
      if (sphereHit(
        { position: proj.mesh.position, hitRadius: proj.hitRadius },
        { position: target.position, hitRadius: target.hitRadius }
      )) {
        hits.push({ projectile: proj, target });
        proj.deactivate();
        break;
      }
    }
  }
  return hits;
}