// A single painted backdrop doubles as the lightweight title screen before WebGL loads.
export function reef() {
  const canvas = document.createElement('canvas');
  canvas.width = 1600;
  canvas.height = 1200;
  const c = canvas.getContext('2d')!;
  c.scale(2, 2);
  let seed = 47;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  function gradient(y: number, end: number, ...colors: string[]) {
    const g = c.createLinearGradient(0, y, 0, end);
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
    return g;
  }
  function ellipse(x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient, angle = 0) {
    c.fillStyle = fill;
    c.beginPath();
    c.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
    c.fill();
  }
  function paint(path: string, fill: string | CanvasGradient) {
    c.fillStyle = fill;
    c.fill(new Path2D(path));
  }
  c.fillStyle = gradient(0, 600, '#191345', '#375297', '#147ea0', '#123169', '#0c153c');
  c.fillRect(0, 0, 800, 600);
  for (let i = 0; i < 280; i++) {
    ellipse(rand() * 800, rand() * 420, rand() * 1.6, 1.2, '#ceffff85');
  }
  c.save();
  c.translate(600, 126);
  c.rotate(-0.31);
  c.strokeStyle = '#caaeff82';
  c.lineWidth = 7;
  c.beginPath();
  c.ellipse(0, 0, 136, 21, 0, 0, 7);
  c.stroke();
  c.shadowColor = '#ac7eff';
  c.shadowBlur = 80;
  ellipse(0, 0, 73, 73, gradient(-73, 73, '#f4b5ed', '#9678e4', '#344390'));
  c.shadowBlur = 0;
  c.beginPath();
  c.ellipse(0, 0, 136, 21, 0, 0, Math.PI);
  c.stroke();
  c.restore();
  for (const side of [0, 1]) {
    c.save();
    if (side) { c.translate(800, 0); c.scale(-1, 1); }
    paint('M0 0H205Q22 120 41 393L0 420Z', '#111e4c');
    paint('M0 0H174Q10 128 30 333H0Z', '#324680');
    paint('M164 18Q40 109 34 272Q45 93 164 18', '#5dfff3');
    for (let i = 0; i < 5; i++) {
      c.fillStyle = '#77eada';
      c.fillRect(10, 195 + i * 13, 9, 6);
    }
    c.restore();
  }
  const water = gradient(0, 470, '#54e5ff48', '#1673ae45', '#07295799');
  c.fillStyle = water;
  c.fillRect(0, 0, 800, 500);
  for (let i = 0; i < 28; i++) {
    const x = rand() * 1000;
    paint('M'+x+' 0 l'+(3 + rand() * 95)+' 0 l-265 510 h-135Z', gradient(0, 510, '#68ffff18', '#86faff00'));
  }
  for (let i = 0; i < 100; i++) {
    ellipse(rand() * 800, rand() * 23, rand() * 65, rand() * 3, '#8bfff84a');
  }
  for (let layer = 0; layer < 3; layer++) {
    for (let i = 0; i < 32; i++) {
      const x = rand() * 800;
      const y = 490 + layer * 42 - rand() * 110 - Math.abs(x - 400) * 0.21;
      ellipse(x, y + 136, rand() * 85, 136, ['#15457e69', '#102e647b', '#121f54'][layer]);
    }
  }
  paint('M0 514Q153 472 341 510T800 486V600H0Z', gradient(482, 600, '#4685b4', '#353577', '#141b4b'));
  for (let i = 0; i < 470; i++) {
    ellipse(rand() * 800, 525 + rand() * 80, rand() * 6, rand() * 2, rand() > 0.5 ? '#86eceb55' : '#141f5655');
  }
  for (const side of [0, 1]) {
    c.save();
    if (side) { c.translate(800, 0); c.scale(-1, 1); }
    for (let i = 0; i < 19; i++) {
      c.save();
      const x = rand() * 210;
      c.translate(x, 549);
      c.scale(0.6 + rand(), (1.45 - x / 200) * (rand() + 0.45));
      c.rotate(rand() * 0.7 - 0.35);
      paint('M0 0Q-35 -60 -5 -112T-3 -190Q29 -157 12 -102T12 0Z',
        gradient(-190, 0, i % 2 ? '#3debc3' : '#298bbf', '#122354'));
      c.restore();
    }
    for (let i = 0; i < 9; i++) {
      c.save();
      c.translate(rand() * 190, 546);
      c.rotate(rand() - 0.5);
      const h = rand() * 126 + 60;
      for (let j = 10; j < h; j += 13) {
        const x = Math.sin(j / 30) * 11;
        ellipse(x, -j, 4, 12, '#b857ad');
        ellipse(x + 8, -j, 15, 5, '#f277b7', -0.72);
        ellipse(x - 8, -j, 13, 4, '#db60ac', 0.72);
      }
      ellipse(Math.sin(h / 30) * 11, -h, 5, 9, '#ffbbc3');
      c.restore();
    }
    for (let i = 0; i < 32; i++) {
      const x = rand() * 242, y = rand() * 62 + 523, r = 8 + rand() * 42;
      ellipse(x, y, r, r * 0.72, gradient(y - r, y + r, '#7668b8', '#1b2057', '#0a1030'));
      ellipse(x - r * 0.2, y - r * 0.48, r * 0.45, r * 0.08, '#8e8dd180', -0.25);
    }
    c.restore();
  }
  return canvas;
}
