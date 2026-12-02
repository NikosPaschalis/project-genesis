import * as THREE from 'three';

export function seeded(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function paintedTexture(seed, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  paint(ctx, seeded(seed), canvas.width);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

export function groundPaint() {
  return paintedTexture(64, (ctx, random, size) => {
    ctx.fillStyle = '#e3ded2';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 15500; i++) {
      const x = random() * size;
      const y = random() * size;
      const width = 0.45 + random() ** 3 * 5.2;
      const height = 0.4 + random() ** 2 * 1.65;
      ctx.fillStyle = random() < 0.66 ? '#3d3b33' : '#fff6db';
      ctx.globalAlpha = 0.10 + random() ** 2 * 0.30;
      ctx.fillRect(x, y, width, height);
      if (x + width > size) ctx.fillRect(x - size, y, width, height);
      if (y + height > size) ctx.fillRect(x, y - size, width, height);
    }
  });
}

export function barkPaint() {
  return paintedTexture(418, (ctx, random, size) => {
    ctx.fillStyle = '#b7a995';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 280; i++) {
      const x = random() * size;
      const y = random() * size;
      const width = 0.5 + random() ** 2 * 6;
      const length = 8 + random() ** 2 * 155;
      const bend = (random() - 0.5) * 4;
      ctx.strokeStyle = random() < 0.61 ? '#3c3431' : '#f1ded0';
      ctx.globalAlpha = 0.14 + random() * 0.35;
      ctx.lineWidth = width;
      for (const shift of [0, -size, size]) {
        ctx.beginPath();
        ctx.moveTo(x, y + shift);
        ctx.bezierCurveTo(x + bend, y + shift + length * 0.4, x - bend, y + shift + length * 0.8, x, y + shift + length);
        ctx.stroke();
      }
    }
  });
}

export function stonePaint() {
  return paintedTexture(193, (ctx, random, size) => {
    ctx.fillStyle = '#524d42';
    ctx.fillRect(0, 0, size, size);
    for (let row = 0; row < 7; row++) {
      let x = -44 + (row % 2) * 24;
      const y = row * 37 - 2;
      while (x < size) {
        const width = 29 + random() * 39;
        const gray = 122 + Math.floor(random() * 88);
        ctx.fillStyle = `rgb(${gray},${gray - 4},${gray - 12})`;
        ctx.beginPath();
        ctx.moveTo(x + 2, y + 3);
        ctx.lineTo(x + width - 5, y + 1);
        ctx.lineTo(x + width - 2, y + 8);
        ctx.lineTo(x + width - 3, y + 32);
        ctx.lineTo(x + 5, y + 35);
        ctx.lineTo(x + 1, y + 27);
        ctx.closePath();
        ctx.fill();
        x += width;
      }
    }
    for (let i = 0; i < 6500; i++) {
      ctx.fillStyle = random() < 0.65 ? '#34342826' : '#fff7de3a';
      ctx.fillRect(random() * size, random() * size, 1 + random() * 4, 1 + random());
    }
  });
}

export function paleBarkPaint() {
  return paintedTexture(929, (ctx, random, size) => {
    ctx.fillStyle = '#dfd9c0';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 300; i++) {
      const x = random() * size;
      const y = random() * size;
      const width = 3 + random() ** 2 * 34;
      const height = 0.7 + random() ** 3 * 8;
      ctx.fillStyle = random() < 0.67 ? '#574e41' : '#958875';
      ctx.globalAlpha = 0.22 + random() * 0.63;
      ctx.fillRect(x, y, width, height);
      if (x + width > size) ctx.fillRect(x - size, y, width, height);
    }
  });
}

export function plasterPaint() {
  return paintedTexture(808, (ctx, random, size) => {
    ctx.fillStyle = '#e9e1d3';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 4600; i++) {
      ctx.fillStyle = random() < 0.62 ? '#60554414' : '#fff8e23f';
      ctx.fillRect(random() * size, random() * size, 1 + random() ** 3 * 11, 0.4 + random() ** 3 * 3);
    }
    for (let i = 0; i < 34; i++) {
      const x = random() * size, y = random() * size;
      const radius = 4 + random() * 18;
      const wash = ctx.createRadialGradient(x, y, 0, x, y, radius);
      wash.addColorStop(0, '#79705b19');
      wash.addColorStop(1, '#79705b00');
      ctx.fillStyle = wash;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
  });
}
