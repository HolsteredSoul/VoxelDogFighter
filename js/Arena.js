import * as THREE from 'three';
import { buildCloudCluster } from './VoxelBuilder.js';
import { rand } from './utils.js';

export class Arena {
  constructor(scene) {
    this.scene = scene;
    this.bounds = { x: 400, y: 200, z: 400 };
    this.obstacles = [];
    this._buildSky();
    this._buildGround();
    this._buildClouds();
    this._buildIslands();
    this._buildObstacles();
  }

  _buildSky() {
    this.scene.background = new THREE.Color(0x4488cc);
    this.scene.fog = new THREE.Fog(0x88bbee, 150, 500);

    const ambient = new THREE.AmbientLight(0x8899bb, 0.6);
    this.scene.add(ambient);

    const sun = new THREE.DirectionalLight(0xffffee, 1.2);
    sun.position.set(80, 120, 60);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 300;
    sun.shadow.camera.left = -100;
    sun.shadow.camera.right = 100;
    sun.shadow.camera.top = 100;
    sun.shadow.camera.bottom = -100;
    this.scene.add(sun);
  }

  _buildGround() {
    const geo = new THREE.PlaneGeometry(800, 800, 40, 40);
    const mat = new THREE.MeshLambertMaterial({ color: 0x3a7d44 });
    const ground = new THREE.Mesh(geo, mat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -80;
    ground.receiveShadow = true;
    this.scene.add(ground);

    const grid = new THREE.GridHelper(800, 40, 0x2a5d34, 0x2a5d34);
    grid.position.y = -79.5;
    this.scene.add(grid);
  }

  _buildClouds() {
    this.clouds = [];
    for (let i = 0; i < 30; i++) {
      const cloud = buildCloudCluster();
      cloud.position.set(
        rand(-this.bounds.x, this.bounds.x),
        rand(20, 80),
        rand(-this.bounds.z, this.bounds.z)
      );
      this.scene.add(cloud);
      this.clouds.push(cloud);
    }
  }

  _buildIslands() {
    const islandMat = new THREE.MeshLambertMaterial({ color: 0x5a8a3a });
    const rockMat = new THREE.MeshLambertMaterial({ color: 0x6b5b4a });
    for (let i = 0; i < 8; i++) {
      const island = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(
        rand(15, 30), rand(4, 10), rand(15, 30)
      ), islandMat);
      base.position.y = rand(2, 5);
      island.add(base);

      for (let j = 0; j < 3; j++) {
        const rock = new THREE.Mesh(new THREE.BoxGeometry(
          rand(3, 8), rand(3, 12), rand(3, 8)
        ), rockMat);
        rock.position.set(rand(-8, 8), base.position.y + rand(4, 10), rand(-8, 8));
        island.add(rock);
      }

      island.position.set(
        rand(-300, 300),
        rand(-60, -30),
        rand(-300, 300)
      );
      this.scene.add(island);
    }
  }

  // Floating voxel rocks placed INSIDE the flight volume so they are real
  // hazards (the decorative islands above sit below the play area). Each
  // exposes a position + sphere radius for collision in Game.
  _buildObstacles() {
    const rockMat = new THREE.MeshLambertMaterial({ color: 0x7a6a55 });
    const mossMat = new THREE.MeshLambertMaterial({ color: 0x5a8a3a });
    let placed = 0;
    let guard = 0;
    while (placed < 6 && guard++ < 60) {
      const x = rand(-260, 260);
      const z = rand(-260, 260);
      const y = rand(30, 90);
      // Keep a clear bubble around the spawn point (0,40,0).
      if (Math.hypot(x, y - 40, z) < 90) continue;

      const group = new THREE.Group();
      const w = rand(10, 18), h = rand(10, 20), d = rand(10, 18);
      const core = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), rockMat);
      core.castShadow = true;
      group.add(core);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, rand(2, 4), d * 0.9), mossMat);
      cap.position.y = h / 2;
      group.add(cap);
      for (let j = 0; j < 2; j++) {
        const chunk = new THREE.Mesh(
          new THREE.BoxGeometry(rand(3, 6), rand(3, 8), rand(3, 6)), rockMat
        );
        chunk.position.set(rand(-w / 2, w / 2), rand(-h / 2, 0), rand(-d / 2, d / 2));
        group.add(chunk);
      }
      group.position.set(x, y, z);
      this.scene.add(group);

      this.obstacles.push({ position: group.position, radius: Math.max(w, d) * 0.5 + 2 });
      placed++;
    }
  }

  getObstacles() {
    return this.obstacles;
  }

  clampPosition(pos) {
    pos.x = THREE.MathUtils.clamp(pos.x, -this.bounds.x, this.bounds.x);
    pos.y = THREE.MathUtils.clamp(pos.y, 5, this.bounds.y);
    pos.z = THREE.MathUtils.clamp(pos.z, -this.bounds.z, this.bounds.z);
  }

  update(dt) {
    for (const cloud of this.clouds) {
      cloud.position.x += dt * 2;
      if (cloud.position.x > this.bounds.x + 30) {
        cloud.position.x = -this.bounds.x - 30;
      }
    }
  }
}