import { buildSculptedCar } from './carBuilder.js';

const BOT_PRESETS = [
  { color: 0xdc2626, finish: 'metallic', rimColor: 0xf59e0b, lane: -5.4, baseSpeed: 42 },
  { color: 0x0284c7, finish: 'metallic', rimColor: 0xcbd5e1, lane: -2.2, baseSpeed: 46 },
  { color: 0xf59e0b, finish: 'chrome',   rimColor: 0x18181b, lane: 1.8,  baseSpeed: 49 },
  { color: 0x059669, finish: 'matte',    rimColor: 0xcbd5e1, lane: 4.8,  baseSpeed: 44 },
  { color: 0xe2e8f0, finish: 'metallic', rimColor: 0x18181b, lane: -0.4, baseSpeed: 51 }
];

export class BotManager {
  constructor(scene) {
    this.scene = scene;
    this.bots = [];
    this._init();
  }

  _init() {
    BOT_PRESETS.forEach((p, idx) => {
      const car = buildSculptedCar({
        color: p.color,
        finish: p.finish,
        rimColor: p.rimColor,
        hasWing: idx % 2 === 0,
        isPlayer: false
      });
      this.scene.add(car.mesh);
      this.bots.push({
        car,
        lane: p.lane,
        targetLane: p.lane,
        x: p.lane,
        z: -18 - idx * 24,
        speed: p.baseSpeed,
        baseSpeed: p.baseSpeed,
        laneTimer: 1.5 + Math.random() * 2.5
      });
    });
  }

  reset() {
    this.bots.forEach((b, idx) => {
      const p = BOT_PRESETS[idx];
      b.x = p.lane;
      b.targetLane = p.lane;
      b.z = -18 - idx * 24;
      b.speed = p.baseSpeed;
      b.car.mesh.position.set(b.x, 0, b.z);
      b.car.mesh.rotation.set(0, 0, 0);
      b.car.mesh.visible = true;
    });
  }

  setVisible(visible) {
    for (const b of this.bots) b.car.mesh.visible = visible;
  }

  update(dt, playerZ) {
    const lanes = [-5.5, -2.0, 2.0, 5.5];
    for (const b of this.bots) {
      b.laneTimer -= dt;
      if (b.laneTimer <= 0) {
        b.laneTimer = 2.0 + Math.random() * 2.8;
        b.targetLane = lanes[Math.floor(Math.random() * lanes.length)];
      }

      // Dynamic rubber-banding so race stays tight and exciting
      const gap = b.z - playerZ; // negative = bot ahead
      let targetSpeed = b.baseSpeed;
      if (gap < -130) targetSpeed = b.baseSpeed * 0.72;
      if (gap > 60) targetSpeed = b.baseSpeed * 1.18;

      b.speed += (targetSpeed - b.speed) * Math.min(1, dt * 1.8);
      b.x += (b.targetLane - b.x) * Math.min(1, dt * 2.4);
      b.z -= b.speed * dt;

      const bank = (b.targetLane - b.x) * -0.05;
      b.car.mesh.position.set(b.x, 0, b.z);
      b.car.mesh.rotation.y = bank;
      b.car.spinWheels(b.speed * dt);
    }
  }

  checkCollision(playerX, playerZ) {
    for (const b of this.bots) {
      const dx = Math.abs(playerX - b.x);
      const dz = Math.abs(playerZ - b.z);
      if (dx < 1.95 && dz < 4.4) {
        const pushDir = playerX >= b.x ? 1 : -1;
        return { hit: true, pushDir, bot: b };
      }
    }
    return { hit: false, pushDir: 0, bot: null };
  }

  getPlayerPosition(playerZ) {
    let ahead = 0;
    for (const b of this.bots) {
      if (b.z < playerZ) ahead++;
    }
    return { pos: ahead + 1, total: this.bots.length + 1 };
  }
}
