// Paint behind live fish and pickups only when the player installs a component.
export function incubator(c: CanvasRenderingContext2D, parts: number) {
  c.save();
  c.translate(400, 495);
  function oval(y: number, rx: number, ry: number, fill: string | CanvasGradient, edge: string, width = 3) {
    c.beginPath();
    c.ellipse(0, y, rx, ry, 0, 0, Math.PI * 2);
    c.fillStyle = fill;
    c.fill();
    c.lineWidth = width;
    c.strokeStyle = edge;
    c.stroke();
  }
  function glow(radius: number, color: string) {
    const light = c.createRadialGradient(0, -24, 0, 0, -24, radius);
    light.addColorStop(0, color);
    light.addColorStop(1, color.slice(0, 7) + '00');
    c.fillStyle = light;
    c.fillRect(-radius, -24 - radius, 2 * radius, 2 * radius);
  }
  if (parts === 1) {
    // Containment shell with a glass dome and luminous cradle.
    oval(48, 105, 16, '#10144388', 'transparent');
    const glass = c.createLinearGradient(-60, -70, 65, 20);
    glass.addColorStop(0, '#a4ffffa8');
    glass.addColorStop(0.45, '#418bea40');
    glass.addColorStop(1, '#183171ce');
    oval(-13, 66, 75, glass, '#7fe9ff', 4);
    oval(31, 89, 21, '#15183d', '#6f89cb', 6);
    oval(18, 84, 19, '#273b71', '#94cdf7', 5);
    oval(16, 67, 13, '#122254', '#55fbf0');
    for (let i = -2; i <= 2; i++) {
      c.fillStyle = '#60ffe5';
      c.fillRect(i * 23 - 6, 41 - i * i, 12, 4);
    }
    c.lineCap = 'round';
    c.strokeStyle = '#edffffbf';
    c.lineWidth = 7;
    c.beginPath();
    c.arc(2, -21, 54, 3.56, 4.08);
    c.stroke();
  }
  if (parts === 2) {
    // The stellar core powers both banks of reef lights.
    glow(146, '#5cfffab0');
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      c.shadowBlur = 20;
      c.shadowColor = '#25ffef';
      c.strokeStyle = '#9bfffa';
      c.lineWidth = 4;
      c.stroke(new Path2D('M86 34L142 34L162 14H220L258 -24H322'));
      for (const [x, y] of [[141,34],[220,14],[322,-24]]) {
        c.beginPath();
        c.arc(x, y, 7, 0, Math.PI * 2);
        c.fillStyle = '#dcffff';
        c.fill();
      }
      c.restore();
    }
    oval(-26, 32, 37, '#15b4c8', '#beffff', 4);
    oval(-26, 23, 28, '#63ffed', '#11e6ea');
    c.fillStyle = '#f3ffff';
    c.fill(new Path2D('M0 -51L6 -32L19 -26L6 -20L0 -1L-6 -20L-19 -26L-6 -32Z'));
  }
  if (parts === 3) {
    // Crown the core and project the hatching matrix out into open water.
    glow(205, '#ff98ebe0');
    c.shadowColor = '#ff62d4';
    c.shadowBlur = 16;
    c.lineWidth = 4;
    c.strokeStyle = '#fff5bc';
    c.stroke(new Path2D('M-123 10L-86 -83L0 -147L86 -83L123 10M-86 -83H86M0 -147V-88'));
    for (const [x, y] of [[-123,10],[-86,-83],[0,-147],[86,-83],[123,10]]) {
      c.save();
      c.translate(x, y);
      c.rotate(Math.PI / 4);
      c.fillStyle = '#fff8e4';
      c.fillRect(-8, -8, 16, 16);
      c.restore();
    }
    oval(-24, 33, 42, '#fff1bf', '#fffceb', 4);
    c.fillStyle = '#482975';
    c.fill(new Path2D('M-15 -20Q-3 -48 17 -29Q19 -13 -7 -15L-19 -5Z'));
    oval(-29, 3, 3, '#ffffff', 'transparent');
  }
  c.restore();
}
