import { CanvasTexture, SRGBColorSpace } from 'three';

export function makeBoughMap() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ink = canvas.getContext('2d');
  let state = 8817;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const palette = ['#1d4136', '#285143', '#3e664e', '#607955', '#7d8e60'];
  const stem = t => ({ x: 255 + 27 * t - 39 * t * t, y: 501 - 458 * t });

  function line(a, b, color, width) {
    ink.beginPath();
    ink.moveTo(a.x, a.y);
    ink.lineTo(b.x, b.y);
    ink.strokeStyle = color;
    ink.lineWidth = width;
    ink.stroke();
  }

  function twig(a, b, density, shade) {
    line(a, b, '#625a38', Math.max(1.7, density * 0.17));
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const length = Math.hypot(dx, dy);
    for (let i = 0; i <= density; i++) {
      const t = 0.12 + 0.85 * i / density;
      const at = { x: a.x + dx * t, y: a.y + dy * t };
      for (const direction of [-1, 1]) {
        const reach = (0.32 + Math.sin(Math.PI * t) * 0.68) * (18 + random() * 18);
        const advance = 13 + random() * 19;
        const end = {
          x: at.x + (dx * advance - direction * dy * reach) / length,
          y: at.y + (dy * advance + direction * dx * reach) / length,
        };
        const width = 2.2 + random() * 3.5;
        const d = Math.hypot(end.x - at.x, end.y - at.y);
        ink.beginPath();
        ink.moveTo(at.x, at.y);
        ink.lineTo(at.x - (end.y - at.y) / d * width, at.y + (end.x - at.x) / d * width);
        ink.lineTo(end.x, end.y);
        ink.lineTo(at.x + (end.y - at.y) / d * width, at.y - (end.x - at.x) / d * width);
        ink.fillStyle = palette[Math.min(palette.length - 1, shade + Math.floor(random() * 3))];
        ink.fill();
      }
    }
  }

  ink.lineCap = 'round';
  for (let i = 0; i < 15; i++) {
    const t = 0.15 + i * 0.052;
    const at = stem(t);
    const side = i % 2 ? 1 : -1;
    const reach = Math.sin(Math.PI * (t + 0.025)) * (84 + 97 * random());
    const end = { x: at.x + side * reach, y: at.y - 44 - random() * 53 };
    const fork = { x: at.x + side * reach * 0.42, y: at.y + (end.y - at.y) * 0.42 };
    twig(at, end, 16, i < 8 ? 0 : 1);
    twig(fork, { x: fork.x + side * reach * 0.45, y: fork.y - 64 - random() * 20 }, 12, 1);
  }
  twig(stem(0.06), stem(0.61), 31, 0);
  twig(stem(0.55), stem(1), 27, 1);
  line(stem(0), stem(0.19), '#7a654b', 5.3);

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
