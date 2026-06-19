import * as THREE from 'three';
import { buildCloudCluster } from './VoxelBuilder.js';
import { rand } from './utils.js';

export class Arena {
  constructor(scene) {
    this.scene = scene;
    this.bounds = { x: 400, y: 200, z: 400 };
    this._buildSky();
    this._buildGround();
    this._buildClouds();
    this._buildIslands();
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