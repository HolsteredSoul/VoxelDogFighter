import * as THREE from 'three';

const boxGeo = new THREE.BoxGeometry(1, 1, 1);

export function buildVoxelPlane(type = 'player') {
  const group = new THREE.Group();
  const configs = PLANE_CONFIGS[type] || PLANE_CONFIGS.player;

  for (const block of configs.blocks) {
    const mat = new THREE.MeshLambertMaterial({ color: block.color });
    const mesh = new THREE.Mesh(boxGeo, mat);
    mesh.position.set(block.x, block.y, block.z);
    mesh.scale.set(block.sx || 1, block.sy || 1, block.sz || 1);
    mesh.castShadow = true;
    group.add(mesh);
  }

  group.userData.hitRadius = configs.hitRadius;
  return group;
}

export function buildProjectileMesh(color = 0xffee00) {
  const mat = new THREE.MeshBasicMaterial({ color });
  const mesh = new THREE.Mesh(boxGeo, mat);
  mesh.scale.set(0.3, 0.3, 0.8);
  return mesh;
}

export function buildCloudCluster() {
  const group = new THREE.Group();
  const count = 4 + Math.floor(Math.random() * 4);
  for (let i = 0; i < count; i++) {
    const mat = new THREE.MeshLambertMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.85
    });
    const mesh = new THREE.Mesh(boxGeo, mat);
    const s = 3 + Math.random() * 5;
    mesh.scale.set(s, s * 0.5, s * 0.8);
    mesh.position.set(
      (Math.random() - 0.5) * 20,
      (Math.random() - 0.5) * 4,
      (Math.random() - 0.5) * 15
    );
    group.add(mesh);
  }
  return group;
}

const PLANE_CONFIGS = {
  player: {
    hitRadius: 2.5,
    blocks: [
      { x: 0, y: 0, z: 0, sx: 1.5, sy: 1, sz: 4, color: 0x2288cc },
      { x: 0, y: 0.3, z: -1.5, sx: 1, sy: 0.8, sz: 1.5, color: 0x44aaee },
      { x: -2.5, y: 0, z: 0.5, sx: 3, sy: 0.3, sz: 1.2, color: 0x1166aa },
      { x: 2.5, y: 0, z: 0.5, sx: 3, sy: 0.3, sz: 1.2, color: 0x1166aa },
      { x: 0, y: 0.5, z: 1.8, sx: 0.8, sy: 0.8, sz: 0.8, color: 0xffcc00 },
      { x: 0, y: -0.3, z: 2, sx: 1.2, sy: 0.5, sz: 0.6, color: 0xdd3333 },
    ]
  },
  scout: {
    hitRadius: 2,
    blocks: [
      { x: 0, y: 0, z: 0, sx: 1, sy: 0.8, sz: 3, color: 0xcc4444 },
      { x: -1.8, y: 0, z: 0, sx: 2.5, sy: 0.2, sz: 0.8, color: 0xaa2222 },
      { x: 1.8, y: 0, z: 0, sx: 2.5, sy: 0.2, sz: 0.8, color: 0xaa2222 },
      { x: 0, y: 0.3, z: -1, sx: 0.6, sy: 0.6, sz: 0.6, color: 0xff6666 },
    ]
  },
  fighter: {
    hitRadius: 2.5,
    blocks: [
      { x: 0, y: 0, z: 0, sx: 1.5, sy: 1, sz: 3.5, color: 0x8844cc },
      { x: -2.2, y: 0, z: 0.3, sx: 2.8, sy: 0.3, sz: 1, color: 0x6622aa },
      { x: 2.2, y: 0, z: 0.3, sx: 2.8, sy: 0.3, sz: 1, color: 0x6622aa },
      { x: 0, y: 0.4, z: -1.2, sx: 0.8, sy: 0.7, sz: 0.8, color: 0xcc88ff },
      { x: 0, y: -0.2, z: 1.5, sx: 1, sy: 0.4, sz: 0.5, color: 0xff4444 },
    ]
  },
  bomber: {
    hitRadius: 3.5,
    blocks: [
      { x: 0, y: 0, z: 0, sx: 2.5, sy: 1.5, sz: 5, color: 0x446633 },
      { x: -3.5, y: 0, z: 0.5, sx: 4, sy: 0.4, sz: 1.5, color: 0x334422 },
      { x: 3.5, y: 0, z: 0.5, sx: 4, sy: 0.4, sz: 1.5, color: 0x334422 },
      { x: 0, y: 0.8, z: -1.5, sx: 1.2, sy: 1, sz: 1.2, color: 0x88aa66 },
      { x: 0, y: -0.5, z: 2.5, sx: 1.5, sy: 0.6, sz: 0.8, color: 0xdd6622 },
      { x: -1, y: 0.5, z: 1, sx: 0.8, sy: 0.8, sz: 0.8, color: 0xffaa00 },
      { x: 1, y: 0.5, z: 1, sx: 0.8, sy: 0.8, sz: 0.8, color: 0xffaa00 },
    ]
  }
};