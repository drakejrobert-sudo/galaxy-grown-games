import { tank } from './definitions';

export function grotto() {
  const canvas = document.createElement('canvas');
  canvas.width = tank.width;
  canvas.height = tank.height;
  const ctx = canvas.getContext('2d')!;
  const water = ctx.createRadialGradient(400, 220, 40, 400, 270, 530);
  water.addColorStop(0, '#254875');
  water.addColorStop(0.6, '#172b54');
  water.addColorStop(1, '#100f28');
  ctx.fillStyle = water;
  ctx.fillRect(0, 0, tank.width, tank.height);
  for (const [offset, color] of [[0, '#211e3a'], [45, '#14162d']] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(800, 0);
    for (let i = 12; i >= 0; i--) {
      const x = i * 67;
      ctx.lineTo(x, 10 + Math.abs(400 - x) / 7 + (i * 53 % 82) - offset);
    }
    ctx.fill();
  }
  ctx.fillStyle = '#15172f';
  ctx.beginPath();
  ctx.moveTo(0, 510);
  for (let i = 0; i <= 10; i++) ctx.lineTo(i * 80, 512 + (i * 41 % 62));
  ctx.lineTo(800, 600);
  ctx.lineTo(0, 600);
  ctx.fill();
  for (let i = 0; i < 18; i++) {
    const x = i % 2 ? 24 + i * 17 % 142 : 776 - i * 23 % 151;
    const y = 550 + i * 19 % 36;
    const height = 22 + i * 31 % 82;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(i * 2) * 0.38);
    ctx.fillStyle = i % 3 ? '#5265a6' : '#715598';
    ctx.beginPath();
    ctx.moveTo(-9, 0);
    ctx.lineTo(-13, -height * 0.72);
    ctx.lineTo(0, -height);
    ctx.lineTo(10, -height * 0.73);
    ctx.lineTo(10, 0);
    ctx.fill();
    ctx.fillStyle = '#a6b6f2';
    ctx.fill(new Path2D(`M0 0V${-height}L10 ${-height * 0.73}L6 0Z`));
    ctx.restore();
  }
  return canvas;
}

export function beacon(ctx: CanvasRenderingContext2D, part: number) {
  ctx.save();
  ctx.translate(400, 545);
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4;
  if (part === 1) {
    ctx.fillStyle = '#5a6995';
    ctx.strokeStyle = '#a7b6e2';
    const base = new Path2D('M-82 0L-57 -25H57L82 0L60 21H-60Z');
    ctx.fill(base);
    ctx.stroke(base);
    ctx.fillStyle = '#293457';
    ctx.fill(new Path2D('M-60 0L-43 -14H43L60 0L42 8H-42Z'));
  } else if (part === 2) {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      ctx.fillStyle = '#384d81';
      ctx.strokeStyle = '#859ed5';
      const support = new Path2D('M38 -5L61 -62L47 -93L34 -69L27 -12Z');
      ctx.fill(support);
      ctx.stroke(support);
      ctx.restore();
    }
  } else {
    const glow = ctx.createRadialGradient(0, -58, 4, 0, -58, 104);
    glow.addColorStop(0, '#c19aff91');
    glow.addColorStop(1, '#c19aff00');
    ctx.fillStyle = glow;
    ctx.fillRect(-104, -162, 208, 208);
    const prism = new Path2D('M0 -113L36 -74L24 -32L0 -18L-24 -32L-36 -74Z');
    ctx.fillStyle = '#a998ff';
    ctx.strokeStyle = '#e6e9ff';
    ctx.fill(prism);
    ctx.stroke(prism);
    ctx.fillStyle = '#e1fcff';
    ctx.fill(new Path2D('M0 -113L8 -72L0 -18L-12 -70Z'));
    ctx.strokeStyle = '#8ae7ff';
    ctx.stroke(new Path2D('M-19 -56L19 -56M0 -132V-145M-50 -92L-62 -100M50 -92L62 -100'));
  }
  ctx.restore();
}
