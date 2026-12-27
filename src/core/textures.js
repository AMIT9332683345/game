import * as THREE from 'three';

function makeCanvas(size = 512) {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  return { c, ctx: c.getContext('2d') };
}

export function createAsphaltPBR() {
  const size = 512;
  const alb = makeCanvas(size);
  const rgh = makeCanvas(size);
  const bmp = makeCanvas(size);

  alb.ctx.fillStyle = '#1b1f27';
  alb.ctx.fillRect(0, 0, size, size);
  rgh.ctx.fillStyle = '#888888';
  rgh.ctx.fillRect(0, 0, size, size);
  bmp.ctx.fillStyle = '#808080';
  bmp.ctx.fillRect(0, 0, size, size);

  // Mineral aggregate grain + wet puddle roughness patches
  for (let i = 0; i < 18000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const v = 18 + Math.floor(Math.random() * 44);
    alb.ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    alb.ctx.fillRect(x, y, 2, 2);
    const bv = 100 + Math.floor(Math.random() * 90);
    bmp.ctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bmp.ctx.fillRect(x, y, 2, 2);
  }
  // Glossy wet puddle zones (dark in roughness map = mirror smooth!)
  for (let p = 0; p < 14; p++) {
    const px = Math.random() * size, py = Math.random() * size, rad = 35 + Math.random() * 75;
    const g = rgh.ctx.createRadialGradient(px, py, 6, px, py, rad);
    g.addColorStop(0, 'rgba(12,12,12,0.9)');
    g.addColorStop(1, 'rgba(12,12,12,0)');
    rgh.ctx.fillStyle = g;
    rgh.ctx.beginPath(); rgh.ctx.arc(px, py, rad, 0, Math.PI * 2); rgh.ctx.fill();
  }

  const wrap = (cv, repeatY = 18) => {
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, repeatY);
    t.anisotropy = 8;
    return t;
  };
  return {
    map: wrap(alb.c),
    roughnessMap: wrap(rgh.c),
    bumpMap: wrap(bmp.c)
  };
}

export function createCarbonTexture() {
  const { c, ctx } = makeCanvas(64);
  ctx.fillStyle = '#0e1116'; ctx.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 64; y += 8) {
    for (let x = 0; x < 64; x += 8) {
      ctx.fillStyle = ((x + y) / 8) % 2 === 0 ? '#1b202a' : '#090b0f';
      ctx.fillRect(x, y, 8, 4);
      ctx.fillStyle = ((x + y) / 8) % 2 === 0 ? '#090b0f' : '#242b38';
      ctx.fillRect(x, y + 4, 8, 4);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(6, 6);
  return t;
}

export function createBuildingFacade() {
  const { c, ctx } = makeCanvas(256);
  ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 256, 256);
  for (let y = 10; y < 250; y += 22) {
    for (let x = 10; x < 246; x += 18) {
      const lit = Math.random();
      ctx.fillStyle = lit > 0.78 ? '#fde68a' : lit > 0.62 ? '#7dd3fc' : '#1e293b';
      ctx.globalAlpha = lit > 0.62 ? 0.8 : 0.4;
      ctx.fillRect(x, y, 10, 12);
    }
  }
  ctx.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
