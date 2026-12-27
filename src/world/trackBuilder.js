import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { createAsphaltPBR, createBuildingFacade } from '../core/textures.js';
import { Performance } from '../core/performance.js';

export const ROAD_WIDTH = 17;
export const RACE_DISTANCE = 1500; // meters

export class TrackBuilder {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.asphaltPBR = createAsphaltPBR();
    this.facadeTex = createBuildingFacade();
    this.reflector = null;
    this.archMesh = null;
    this.finishZ = -RACE_DISTANCE;
  }

  build(track) {
    this.clear();

    const len = 2000;
    const midZ = -len / 2 + 120;

    // 1. REAL PLANAR REFLECTION LAYER (Reflector placed right under translucent wet asphalt)
    const refSize = Math.round(512 * Performance.config.reflectScale);
    const refGeo = new THREE.PlaneGeometry(ROAD_WIDTH, len);
    this.reflector = new Reflector(refGeo, {
      clipBias: 0.004,
      textureWidth: Math.max(256, refSize),
      textureHeight: Math.max(256, refSize),
      color: 0x3b4252
    });
    this.reflector.rotation.x = -Math.PI / 2;
    this.reflector.position.set(0, -0.02, midZ);
    this.group.add(this.reflector);

    // 2. PBR Wet Asphalt Surface blended transparently over planar mirror
    const roadMat = new THREE.MeshPhysicalMaterial({
      color: track.roadTint,
      map: this.asphaltPBR.map,
      roughnessMap: this.asphaltPBR.roughnessMap,
      bumpMap: this.asphaltPBR.bumpMap,
      bumpScale: 0.035,
      metalness: 0.25,
      roughness: 0.42,
      clearcoat: 0.9,
      clearcoatRoughness: 0.14,
      transparent: true,
      opacity: 0.78
    });

    const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, len), roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.0, midZ);
    road.receiveShadow = true;
    this.group.add(road);

    // Outer ground apron so horizon feels vast
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x090c14,
      roughness: 0.95,
      metalness: 0.05
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, len + 200), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -0.08, midZ);
    ground.receiveShadow = true;
    this.group.add(ground);

    // Crisp painted lane markings
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    const edgeMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    for (const side of [-1, 1]) {
      const edge = new THREE.Mesh(new THREE.PlaneGeometry(0.18, len), edgeMat);
      edge.rotation.x = -Math.PI / 2;
      edge.position.set(side * (ROAD_WIDTH / 2 - 0.6), 0.015, midZ);
      this.group.add(edge);
    }
    const dashGeo = new THREE.PlaneGeometry(0.16, 4.5);
    for (let z = 80; z > -len + 120; z -= 14) {
      for (const lx of [-3.1, 3.1]) {
        const dash = new THREE.Mesh(dashGeo, lineMat);
        dash.rotation.x = -Math.PI / 2;
        dash.position.set(lx, 0.015, z);
        this.group.add(dash);
      }
    }

    // Alternating Race Kerbs & Guardrails
    const kerbGeo = new THREE.BoxGeometry(0.75, 0.14, 5.2);
    const kerbMatA = new THREE.MeshStandardMaterial({ color: track.kerbA, roughness: 0.55 });
    const kerbMatB = new THREE.MeshStandardMaterial({ color: track.kerbB, roughness: 0.55 });
    const railMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.78,
      roughness: 0.35
    });

    for (let i = 0; i < 240; i++) {
      const z = 80 - i * 8;
      const mat = i % 2 === 0 ? kerbMatA : kerbMatB;
      for (const side of [-1, 1]) {
        const kerb = new THREE.Mesh(kerbGeo, mat);
        kerb.position.set(side * (ROAD_WIDTH / 2 + 0.35), 0.06, z);
        kerb.receiveShadow = true;
        this.group.add(kerb);
      }
    }

    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.75, len), railMat);
      rail.position.set(side * (ROAD_WIDTH / 2 + 1.05), 0.42, midZ);
      rail.castShadow = true;
      rail.receiveShadow = true;
      this.group.add(rail);
    }

    // Volumetric Streetlamps (poles + emissive bulb + additive haze cones)
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.4 });
    const bulbMat = new THREE.MeshBasicMaterial({ color: track.lampColor });
    const beamGeo = new THREE.ConeGeometry(4.2, 8.2, 16, 1, true);
    const beamMat = new THREE.MeshBasicMaterial({
      color: track.lampColor,
      transparent: true,
      opacity: 0.065,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });

    for (let z = 60; z > -len + 160; z -= 34) {
      for (const side of [-1, 1]) {
        const px = side * (ROAD_WIDTH / 2 + 1.6);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 7.6, 8), poleMat);
        pole.position.set(px, 3.8, z);
        this.group.add(pole);

        const arm = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.14), poleMat);
        arm.position.set(px - side * 1.15, 7.5, z);
        this.group.add(arm);

        const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.12, 0.3), bulbMat);
        bulb.position.set(px - side * 2.1, 7.42, z);
        this.group.add(bulb);

        // Volumetric fog light shaft
        const beam = new THREE.Mesh(beamGeo, beamMat);
        beam.position.set(px - side * 2.1, 3.3, z);
        this.group.add(beam);
      }
    }

    // City Skyline Buildings
    const bMat = new THREE.MeshStandardMaterial({
      map: this.facadeTex,
      roughness: 0.45,
      metalness: 0.35
    });
    for (let z = 40; z > -len + 200; z -= 30) {
      for (const side of [-1, 1]) {
        if (track.hasOcean && side === 1) continue; // Mumbai Marine Drive open Arabian Sea
        const w = 10 + Math.random() * 14;
        const h = 18 + Math.random() * 52;
        const d = 12 + Math.random() * 14;
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bMat);
        b.position.set(side * (ROAD_WIDTH / 2 + 12 + w * 0.55), h * 0.5 - 0.1, z);
        this.group.add(b);
      }
    }

    // Mumbai Marine Drive Ocean Plane
    if (track.hasOcean) {
      const seaMat = new THREE.MeshPhysicalMaterial({
        color: 0x0a2540,
        metalness: 0.65,
        roughness: 0.14,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08
      });
      const sea = new THREE.Mesh(new THREE.PlaneGeometry(160, len), seaMat);
      sea.rotation.x = -Math.PI / 2;
      sea.position.set(ROAD_WIDTH / 2 + 84, -0.35, midZ);
      this.group.add(sea);
    }

    // New Delhi India Gate Sandstone Landmark Arch
    if (track.hasArch) {
      this._addIndiaGate(-680);
    }

    // Tokyo Wangan Neon Highway Gantries
    if (track.id === 'tokyo') {
      const neonMat = new THREE.MeshBasicMaterial({ color: 0xec4899 });
      const cyanMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      for (let z = -120; z > -1500; z -= 220) {
        const gantry = new THREE.Mesh(
          new THREE.BoxGeometry(ROAD_WIDTH + 4, 1.2, 0.8),
          (Math.abs(z) / 220) % 2 === 0 ? neonMat : cyanMat
        );
        gantry.position.set(0, 8.6, z);
        this.group.add(gantry);
      }
    }

    // Start / Finish Checkered Gantry
    this._addFinishGate(this.finishZ, track.lampColor);
  }

  _addIndiaGate(z) {
    const stone = new THREE.MeshStandardMaterial({
      color: 0xc29269,
      roughness: 0.78,
      metalness: 0.05
    });
    const g = new THREE.Group();
    const pillarL = new THREE.Mesh(new THREE.BoxGeometry(7, 30, 8), stone);
    pillarL.position.set(-14, 15, 0);
    const pillarR = new THREE.Mesh(new THREE.BoxGeometry(7, 30, 8), stone);
    pillarR.position.set(14, 15, 0);
    const crown = new THREE.Mesh(new THREE.BoxGeometry(38, 9, 9), stone);
    crown.position.set(0, 32, 0);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(41, 2.4, 10.5), stone);
    cap.position.set(0, 37.5, 0);
    g.add(pillarL, pillarR, crown, cap);
    g.position.set(0, 0, z);
    this.group.add(g);
  }

  _addFinishGate(z, color) {
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.3 });
    const barMat = new THREE.MeshBasicMaterial({ color });
    for (const side of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.9, 9, 0.9), pillarMat);
      p.position.set(side * (ROAD_WIDTH / 2 + 1.2), 4.5, z);
      this.group.add(p);
    }
    const top = new THREE.Mesh(new THREE.BoxGeometry(ROAD_WIDTH + 3.4, 1.1, 0.7), barMat);
    top.position.set(0, 8.8, z);
    this.group.add(top);
  }

  setARVisible(arOn) {
    if (this.reflector) this.reflector.visible = !arOn;
  }

  clear() {
    while (this.group.children.length > 0) {
      const obj = this.group.children.pop();
      if (obj.geometry) obj.geometry.dispose();
    }
    this.reflector = null;
  }
}
