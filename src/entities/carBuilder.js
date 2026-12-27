import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { createCarbonTexture } from '../core/textures.js';

const carbonTex = createCarbonTexture();

function makeWheel(rimMat, tireMat, radius = 0.36, width = 0.28) {
  const g = new THREE.Group();

  const tire = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, width, 28),
    tireMat
  );
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = true;
  tire.receiveShadow = true;
  g.add(tire);

  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.66, radius * 0.66, width + 0.015, 22),
    rimMat
  );
  barrel.rotation.z = Math.PI / 2;
  g.add(barrel);

  // Brake disc + caliper
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.5, radius * 0.5, 0.04, 18),
    new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.9, roughness: 0.3 })
  );
  disc.rotation.z = Math.PI / 2;
  g.add(disc);

  const caliper = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.16, 0.12),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.4, roughness: 0.35 })
  );
  caliper.position.set(0.05, 0.04, radius * 0.34);
  g.add(caliper);

  // Multi-spoke rim star
  for (let i = 0; i < 6; i++) {
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.03, radius * 1.18, 0.042),
      rimMat
    );
    spoke.rotation.x = (i * Math.PI) / 3;
    g.add(spoke);
  }

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.075, width + 0.04, 14),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.85, roughness: 0.2 })
  );
  hub.rotation.z = Math.PI / 2;
  g.add(hub);

  return g;
}

export function buildSculptedCar(options = {}) {
  const {
    color = 0x1e293b,
    finish = 'metallic',
    rimColor = 0xcbd5e1,
    hasWing = true,
    isPlayer = false
  } = options;

  const root = new THREE.Group();
  const visualGroup = new THREE.Group();
  root.add(visualGroup);

  const paintMat = new THREE.MeshPhysicalMaterial({
    color,
    metalness: finish === 'chrome' ? 1.0 : finish === 'matte' ? 0.22 : 0.78,
    roughness: finish === 'chrome' ? 0.05 : finish === 'matte' ? 0.56 : 0.18,
    clearcoat: finish === 'matte' ? 0.08 : 1.0,
    clearcoatRoughness: finish === 'matte' ? 0.5 : 0.06,
    envMapIntensity: finish === 'chrome' ? 1.8 : 1.25
  });

  const carbonMat = new THREE.MeshPhysicalMaterial({
    map: carbonTex,
    color: 0x222732,
    metalness: 0.35,
    roughness: 0.28,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x060b14,
    metalness: 0.1,
    roughness: 0.04,
    transmission: 0.08,
    reflectivity: 1.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02
  });

  const rimMat = new THREE.MeshStandardMaterial({
    color: rimColor,
    metalness: 0.92,
    roughness: 0.2
  });

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x111317,
    metalness: 0.05,
    roughness: 0.82
  });

  // Sculpted side-profile silhouette extruded smoothly along width
  const profile = new THREE.Shape();
  profile.moveTo(-2.15, 0.22);
  profile.lineTo(-2.22, 0.62);
  profile.quadraticCurveTo(-2.18, 0.86, -1.78, 0.92);
  profile.lineTo(-0.98, 0.98);
  profile.quadraticCurveTo(-0.42, 1.32, 0.18, 1.28);
  profile.quadraticCurveTo(0.88, 1.22, 1.35, 0.88);
  profile.quadraticCurveTo(1.98, 0.78, 2.24, 0.44);
  profile.lineTo(2.22, 0.22);
  profile.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(profile, {
    depth: 1.72,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.08,
    bevelSegments: 4,
    curveSegments: 18
  });
  bodyGeo.center();
  // Rotate so car faces -Z
  bodyGeo.rotateY(Math.PI / 2);

  const bodyMesh = new THREE.Mesh(bodyGeo, paintMat);
  bodyMesh.position.y = 0.66;
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  visualGroup.add(bodyMesh);

  // Tinted aerodynamic canopy / greenhouse
  const cabinProfile = new THREE.Shape();
  cabinProfile.moveTo(-1.02, 0.92);
  cabinProfile.quadraticCurveTo(-0.45, 1.30, 0.16, 1.26);
  cabinProfile.quadraticCurveTo(0.82, 1.18, 1.24, 0.88);
  cabinProfile.lineTo(-1.02, 0.88);
  cabinProfile.closePath();

  const cabinGeo = new THREE.ExtrudeGeometry(cabinProfile, {
    depth: 1.36,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.04,
    bevelSegments: 3
  });
  cabinGeo.center();
  cabinGeo.rotateY(Math.PI / 2);
  const cabinMesh = new THREE.Mesh(cabinGeo, glassMat);
  cabinMesh.position.set(0, 1.04, 0.06);
  visualGroup.add(cabinMesh);

  // Carbon front splitter & rear diffuser
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.07, 0.46), carbonMat);
  splitter.position.set(0, 0.22, -2.18);
  splitter.castShadow = true;
  visualGroup.add(splitter);

  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.2, 0.32), carbonMat);
  diffuser.position.set(0, 0.26, 2.2);
  visualGroup.add(diffuser);

  // Side skirts & sculpted air intakes
  for (const side of [-1, 1]) {
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 2.7), carbonMat);
    skirt.position.set(side * 1.0, 0.24, 0.0);
    visualGroup.add(skirt);

    const intake = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.36, 0.9), carbonMat);
    intake.position.set(side * 0.97, 0.58, 0.45);
    visualGroup.add(intake);

    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.18), paintMat);
    mirror.position.set(side * 0.98, 0.96, -0.58);
    visualGroup.add(mirror);
  }

  // Dual titanium exhaust pipes
  for (const x of [-0.36, 0.36]) {
    const exhaust = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.075, 0.18, 14),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.95, roughness: 0.18 })
    );
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(x, 0.32, 2.34);
    visualGroup.add(exhaust);
  }

  // Adjustable Carbon GT Rear Wing
  const wingGroup = new THREE.Group();
  const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.06, 0.34), carbonMat);
  wingBlade.position.set(0, 1.18, 1.98);
  wingBlade.rotation.x = 0.08;
  wingBlade.castShadow = true;
  wingGroup.add(wingBlade);
  for (const side of [-1, 1]) {
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.22), carbonMat);
    pylon.position.set(side * 0.58, 1.0, 1.94);
    wingGroup.add(pylon);
    const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.42), paintMat);
    endplate.position.set(side * 0.97, 1.17, 1.98);
    wingGroup.add(endplate);
  }
  wingGroup.visible = hasWing;
  visualGroup.add(wingGroup);

  // LED Headlight blade & taillight lightbar
  const headMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
  for (const side of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.075, 0.12), headMat);
    hl.position.set(side * 0.64, 0.62, -2.23);
    visualGroup.add(hl);
  }

  const tailMat = new THREE.MeshBasicMaterial({ color: 0xff2a3a });
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.075, 0.08), tailMat);
  tailBar.position.set(0, 0.72, 2.28);
  visualGroup.add(tailBar);

  // Volumetric headlight light-cone beams (additive glow)
  if (isPlayer) {
    const coneGeo = new THREE.ConeGeometry(1.35, 16, 20, 1, true);
    coneGeo.translate(0, -8, 0);
    coneGeo.rotateX(Math.PI / 2);
    const coneMat = new THREE.MeshBasicMaterial({
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.07,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
    for (const side of [-1, 1]) {
      const beam = new THREE.Mesh(coneGeo, coneMat);
      beam.position.set(side * 0.62, 0.56, -2.28);
      visualGroup.add(beam);
    }

    // Real dynamic headlight bounce light
    const spot = new THREE.SpotLight(0xe0f2fe, 4.5, 42, Math.PI / 6, 0.65, 1.4);
    spot.position.set(0, 0.85, -2.1);
    spot.target.position.set(0, 0, -24);
    root.add(spot);
    root.add(spot.target);
  }

  // Wheels
  const wheels = [];
  const wheelCoords = [
    [-0.96, 0.36, -1.36],
    [0.96, 0.36, -1.36],
    [-0.98, 0.36, 1.32],
    [0.98, 0.36, 1.32]
  ];
  for (const [wx, wy, wz] of wheelCoords) {
    const w = makeWheel(rimMat, tireMat);
    w.position.set(wx, wy, wz);
    visualGroup.add(w);
    wheels.push(w);
  }

  // Nitro flame cones (hidden unless nitro active)
  const flameGroup = new THREE.Group();
  const flameGeo = new THREE.ConeGeometry(0.11, 1.25, 10);
  flameGeo.rotateX(Math.PI / 2);
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  for (const x of [-0.36, 0.36]) {
    const f = new THREE.Mesh(flameGeo, flameMat);
    f.position.set(x, 0.32, 3.0);
    flameGroup.add(f);
  }
  flameGroup.visible = false;
  root.add(flameGroup);

  const api = {
    mesh: root,
    wheels,
    wingGroup,
    flameGroup,
    paintMat,
    rimMat,
    usingGLB: false,
    setPaint(hex) {
      paintMat.color.set(hex);
    },
    setFinish(mode) {
      paintMat.metalness = mode === 'chrome' ? 1.0 : mode === 'matte' ? 0.22 : 0.78;
      paintMat.roughness = mode === 'chrome' ? 0.05 : mode === 'matte' ? 0.56 : 0.18;
      paintMat.clearcoat = mode === 'matte' ? 0.08 : 1.0;
      paintMat.clearcoatRoughness = mode === 'matte' ? 0.5 : 0.06;
      paintMat.envMapIntensity = mode === 'chrome' ? 1.8 : 1.25;
      paintMat.needsUpdate = true;
    },
    setRimColor(hex) {
      rimMat.color.set(hex);
    },
    setWing(on) {
      wingGroup.visible = on;
    },
    setNitro(active) {
      flameGroup.visible = active;
      if (active) {
        const s = 0.85 + Math.random() * 0.45;
        flameGroup.scale.set(1, 1, s);
      }
    },
    spinWheels(distDelta) {
      for (const w of wheels) w.rotation.x -= distDelta * 1.4;
    }
  };

  // Optional external .glb hypercar override for player
  if (isPlayer) {
    tryLoadPlayerGLB(root, visualGroup, api);
  }

  return api;
}

async function tryLoadPlayerGLB(root, fallbackGroup, api) {
  const url = '/assets/models/player_car.glb';
  try {
    const res = await fetch(url, { method: 'HEAD' });
    if (!res.ok || res.headers.get('content-type')?.includes('text/html')) return;
    const loader = new GLTFLoader();
    loader.load(
      url,
      (gltf) => {
        const model = gltf.scene;
        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        box.getSize(size);
        const scale = 4.5 / Math.max(size.z, size.x, 0.01);
        model.scale.setScalar(scale);

        // Re-center vertically onto ground
        const scaledBox = new THREE.Box3().setFromObject(model);
        const center = new THREE.Vector3();
        scaledBox.getCenter(center);
        model.position.x -= center.x;
        model.position.z -= center.z;
        model.position.y -= scaledBox.min.y;

        model.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });

        fallbackGroup.visible = false;
        root.add(model);
        api.usingGLB = true;
      },
      undefined,
      () => {}
    );
  } catch (_) {
    // Use sculpted procedural PBR car
  }
}
