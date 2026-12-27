import './style.css';
import { TRACKS } from './config/tracks.js';
import { Performance } from './core/performance.js';
import { SoundEngine } from './core/audio.js';
import { RenderEngine } from './core/engine.js';
import { buildSculptedCar } from './entities/carBuilder.js';
import { BotManager } from './entities/botAI.js';
import { TrackBuilder, ROAD_WIDTH, RACE_DISTANCE } from './world/trackBuilder.js';
import { InputController } from './controls/input.js';

// Register offline-first Service Worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

// Auto-detect hardware quality tier
const initialTier = Performance.detect();
const qualityBtn = document.getElementById('qualityBtn');
qualityBtn.textContent = initialTier.label;

// Core Three.js Systems
const engine = new RenderEngine(document.getElementById('webglRoot'));
const trackBuilder = new TrackBuilder(engine.scene);
const bots = new BotManager(engine.scene);

const playerCar = buildSculptedCar({
  color: '#1e293b',
  finish: 'metallic',
  rimColor: '#cbd5e1',
  hasWing: true,
  isPlayer: true
});
engine.scene.add(playerCar.mesh);

// Game State
const state = {
  mode: 'garage', // 'garage' | 'racing' | 'finished'
  trackId: 'delhi',
  camMode: 0, // 0 = chase, 1 = low dramatic, 2 = hood
  x: 0,
  z: 0,
  speed: 0,
  nitro: 100,
  raceTime: 0,
  garageAngle: 0.65,
  crashCooldown: 0
};

// DOM References
const arVideo = document.getElementById('arVideo');
const arBtn = document.getElementById('arBtn');
const camBtn = document.getElementById('camBtn');
const soundBtn = document.getElementById('soundBtn');
const garageBtn = document.getElementById('garageBtn');
const lobbyPanel = document.getElementById('lobbyPanel');
const raceHud = document.getElementById('raceHud');
const pcHint = document.getElementById('pcHint');
const mobileCtrl = document.getElementById('mobileCtrl');
const finishModal = document.getElementById('finishModal');
const finishTitle = document.getElementById('finishTitle');
const finishStats = document.getElementById('finishStats');
const hudTrackName = document.getElementById('hudTrackName');
const hudSpeed = document.getElementById('hudSpeed');
const hudNitro = document.getElementById('hudNitro');
const hudPos = document.getElementById('hudPos');
const hudDist = document.getElementById('hudDist');
const fpsBadge = document.getElementById('fpsBadge');

// Input Controller
const input = new InputController({
  onCameraCycle: () => {
    state.camMode = (state.camMode + 1) % 3;
    SoundEngine.click();
  },
  onARChange: (enabled) => {
    arBtn.textContent = enabled ? 'AR: ON' : 'AR: OFF';
    arBtn.classList.toggle('accent', enabled);
    engine.setARMode(enabled, TRACKS[state.trackId]);
    trackBuilder.setARVisible(enabled);
  }
});

// Load Track
async function selectTrack(id) {
  state.trackId = id;
  const track = TRACKS[id];
  hudTrackName.textContent = track.name;
  trackBuilder.build(track);
  trackBuilder.setARVisible(input.arActive);
  await engine.applyTrackEnvironment(track);
}

// Mode Switches
function enterGarage() {
  state.mode = 'garage';
  state.x = 0;
  state.z = 0;
  state.speed = 0;
  state.nitro = 100;
  playerCar.mesh.position.set(0, 0, 0);
  playerCar.mesh.rotation.set(0, 0, 0);
  playerCar.setNitro(false);
  bots.setVisible(false);

  lobbyPanel.classList.remove('hidden');
  raceHud.classList.add('hidden');
  garageBtn.classList.add('hidden');
  finishModal.classList.add('hidden');
  mobileCtrl.classList.add('hidden');
  pcHint.classList.remove('hidden');
  input.reset();
}

function startRace() {
  SoundEngine.unlock();
  SoundEngine.click();
  state.mode = 'racing';
  state.x = 0;
  state.z = 0;
  state.speed = 0;
  state.nitro = 100;
  state.raceTime = 0;
  state.crashCooldown = 0;

  playerCar.mesh.position.set(0, 0, 0);
  playerCar.mesh.rotation.set(0, 0, 0);
  bots.reset();

  lobbyPanel.classList.add('hidden');
  finishModal.classList.add('hidden');
  raceHud.classList.remove('hidden');
  garageBtn.classList.remove('hidden');

  if (Performance.isMobile) {
    mobileCtrl.classList.remove('hidden');
    pcHint.classList.add('hidden');
    if (!input.arActive) {
      input.bindGyro();
    }
  } else {
    mobileCtrl.classList.add('hidden');
    pcHint.classList.remove('hidden');
  }
}

function finishRace() {
  state.mode = 'finished';
  playerCar.setNitro(false);
  const rank = bots.getPlayerPosition(state.z);
  const suffix = rank.pos === 1 ? 'st' : rank.pos === 2 ? 'nd' : rank.pos === 3 ? 'rd' : 'th';
  finishTitle.textContent = `${rank.pos}${suffix} Place!`;
  finishStats.textContent = `${TRACKS[state.trackId].name} • ${state.raceTime.toFixed(1)}s • ${RACE_DISTANCE}m`;
  finishModal.classList.remove('hidden');
  mobileCtrl.classList.add('hidden');
  SoundEngine.tone(520, 0.22, 'triangle', 0.12, 780);
}

// UI Bindings
document.querySelectorAll('#trackSelect .opt-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#trackSelect .opt-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    SoundEngine.unlock();
    SoundEngine.click();
    selectTrack(btn.dataset.track);
  });
});

document.querySelectorAll('#paintRow .swatch').forEach((sw) => {
  sw.addEventListener('click', () => {
    document.querySelectorAll('#paintRow .swatch').forEach((s) => s.classList.remove('active'));
    sw.classList.add('active');
    playerCar.setPaint(sw.dataset.color);
    SoundEngine.unlock();
    SoundEngine.click();
  });
});

document.querySelectorAll('#finishRow .opt-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#finishRow .opt-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    playerCar.setFinish(btn.dataset.finish);
    SoundEngine.unlock();
    SoundEngine.click();
  });
});

document.querySelectorAll('#rimRow .opt-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#rimRow .opt-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    playerCar.setRimColor(btn.dataset.rim);
    SoundEngine.unlock();
    SoundEngine.click();
  });
});

const wingBtn = document.getElementById('wingBtn');
let wingOn = true;
wingBtn.addEventListener('click', () => {
  wingOn = !wingOn;
  wingBtn.textContent = wingOn ? 'ON' : 'OFF';
  wingBtn.classList.toggle('on', wingOn);
  playerCar.setWing(wingOn);
  SoundEngine.unlock();
  SoundEngine.click();
});

document.getElementById('raceBtn').addEventListener('click', startRace);
document.getElementById('replayBtn').addEventListener('click', startRace);
document.getElementById('backGarageBtn').addEventListener('click', enterGarage);
garageBtn.addEventListener('click', enterGarage);

camBtn.addEventListener('click', () => {
  state.camMode = (state.camMode + 1) % 3;
  SoundEngine.unlock();
  SoundEngine.click();
});

qualityBtn.addEventListener('click', () => {
  const tier = Performance.cycle();
  qualityBtn.textContent = tier.label;
  engine.applyQuality();
  trackBuilder.build(TRACKS[state.trackId]);
  trackBuilder.setARVisible(input.arActive);
  SoundEngine.unlock();
  SoundEngine.click();
});

soundBtn.addEventListener('click', () => {
  SoundEngine.muted = !SoundEngine.muted;
  soundBtn.textContent = SoundEngine.muted ? 'MUTE' : 'SFX';
});

arBtn.addEventListener('click', async () => {
  SoundEngine.unlock();
  const ok = await input.toggleAR(arVideo);
  if (!ok && !input.arActive) {
    arBtn.textContent = 'AR N/A';
    setTimeout(() => { arBtn.textContent = 'AR: OFF'; }, 1400);
  }
});

// Boot Sequence
selectTrack('delhi');
enterGarage();

// Main Simulation Loop
let lastTime = performance.now();
let fpsAcc = 0;
let fpsFrames = 0;

function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  // Live FPS Counter
  fpsAcc += dt;
  fpsFrames++;
  if (fpsAcc >= 0.5) {
    fpsBadge.textContent = `${Math.round(fpsFrames / fpsAcc)} FPS`;
    fpsAcc = 0;
    fpsFrames = 0;
  }

  if (state.mode === 'garage') {
    state.garageAngle += dt * 0.28;
    const rad = 6.2;
    engine.camera.position.set(
      Math.sin(state.garageAngle) * rad,
      2.15,
      Math.cos(state.garageAngle) * rad
    );
    engine.camera.lookAt(0, 0.72, 0);
    engine.followLight(0);
  } else if (state.mode === 'racing') {
    state.raceTime += dt;
    if (state.crashCooldown > 0) state.crashCooldown -= dt;

    const gas = input.keys.gas;
    const brake = input.keys.brake;
    const usingNitro = input.keys.nitro && state.nitro > 4;
    const steer = input.getSteerAxis();

    const maxSpeed = usingNitro ? 86 : 64;
    const accel = usingNitro ? 42 : 24;

    if (gas || usingNitro) {
      state.speed += accel * dt;
    } else if (brake) {
      state.speed -= 42 * dt;
    } else {
      state.speed -= 14 * dt;
    }

    state.speed = Math.max(0, Math.min(maxSpeed, state.speed));
    if (usingNitro) {
      state.nitro = Math.max(0, state.nitro - 28 * dt);
      if (Math.random() < 0.08) SoundEngine.nitro();
    } else {
      state.nitro = Math.min(100, state.nitro + 8 * dt);
    }

    // Steering response scales with speed
    const steerFactor = Math.min(1, state.speed / 16);
    state.x += steer * 13.5 * steerFactor * dt;
    const maxOffset = ROAD_WIDTH / 2 - 1.3;
    if (Math.abs(state.x) > maxOffset) {
      state.x = Math.sign(state.x) * maxOffset;
      state.speed *= 0.98;
    }

    state.z -= state.speed * dt;
    playerCar.mesh.position.set(state.x, 0, state.z);
    playerCar.mesh.rotation.y = -steer * 0.14 * steerFactor;
    playerCar.mesh.rotation.z = steer * 0.045 * steerFactor;
    playerCar.spinWheels(state.speed * dt);
    playerCar.setNitro(usingNitro);

    bots.update(dt, state.z);

    // Collision handling
    const hit = bots.checkCollision(state.x, state.z);
    if (hit.hit && state.crashCooldown <= 0) {
      state.crashCooldown = 0.55;
      state.speed *= 0.62;
      state.x += hit.pushDir * 1.4;
      SoundEngine.crash();
    }

    // Camera rigs
    const targetFov = usingNitro ? 72 : 56 + (state.speed / 64) * 10;
    engine.camera.fov += (targetFov - engine.camera.fov) * Math.min(1, dt * 6);
    engine.camera.updateProjectionMatrix();

    if (state.camMode === 0) {
      engine.camera.position.lerp(
        engine.camera.position.clone().set(state.x * 0.72, 3.05, state.z + 8.4),
        0.16
      );
      engine.camera.lookAt(state.x * 0.85, 0.9, state.z - 18);
    } else if (state.camMode === 1) {
      engine.camera.position.lerp(
        engine.camera.position.clone().set(state.x * 0.9, 1.55, state.z + 6.2),
        0.2
      );
      engine.camera.lookAt(state.x, 0.85, state.z - 22);
    } else {
      engine.camera.position.set(state.x, 1.28, state.z - 0.8);
      engine.camera.lookAt(state.x, 1.05, state.z - 30);
    }

    engine.followLight(state.z);

    // Telemetry HUD
    const kmh = Math.round(state.speed * 3.8);
    const dist = Math.min(RACE_DISTANCE, Math.round(Math.abs(state.z)));
    const rank = bots.getPlayerPosition(state.z);
    hudSpeed.textContent = kmh;
    hudNitro.style.width = `${state.nitro}%`;
    hudPos.textContent = `${rank.pos}/${rank.total}`;
    hudDist.textContent = `${dist}/${RACE_DISTANCE}m`;

    if (Math.abs(state.z) >= RACE_DISTANCE) {
      finishRace();
    }
  } else {
    // Victory slow orbit
    state.garageAngle += dt * 0.35;
    engine.camera.position.set(
      state.x + Math.sin(state.garageAngle) * 7,
      2.4,
      state.z + Math.cos(state.garageAngle) * 7
    );
    engine.camera.lookAt(state.x, 0.8, state.z);
  }

  engine.render();
}

requestAnimationFrame(tick);
