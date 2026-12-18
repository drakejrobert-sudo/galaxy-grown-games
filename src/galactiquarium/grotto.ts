import { tank } from './definitions';

// Paint once. Keep logical coordinates for the Beacon additions on the same canvas.
export function grotto() {
  const canvas = document.createElement('canvas');
  canvas.width = tank.width * 2;
  canvas.height = tank.height * 2;
  const c = canvas.getContext('2d')!;
  c.scale(2, 2);
  let seed = 143;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  function wash(top: number, bottom: number, ...colors: string[]) {
    const g = c.createLinearGradient(0, top, 0, bottom);
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  }
  function paint(path: string, color: string | CanvasGradient) {
    c.fillStyle = color;
    c.fill(new Path2D(path));
  }
  function disc(x: number, y: number, r: number, color: string | CanvasGradient) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  function halo(x: number, y: number, r: number, color: string) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color + '75');
    g.addColorStop(1, color + '00');
    disc(x, y, r, g);
  }
  c.fillStyle = wash(0, 600, '#20133f', '#624598', '#345c9c', '#183869', '#0b0d30');
  c.fillRect(0, 0, 800, 600);
  halo(490, 154, 285, '#65bbff');
  for (let i = 0; i < 510; i++) disc(rand()*800, rand()*340, rand()**3*1.5 + 0.3, '#e2faff93');

  // A banded world, its little moon and the sunlit limb beyond the arch.
  c.save();
  c.translate(475, 149);
  c.rotate(-0.36);
  halo(0, -36, 155, '#ffafe5');
  disc(0, 0, 84, wash(-84, 84, '#ffdaec', '#e698d1', '#9465be', '#684fa5'));
  c.clip();
  for (let i = 0; i < 54; i++) {
    const y = rand()*168-84;
    paint(`M-90 ${y} q75 24 180 2 v${rand()*6} q-110 22 -180 0`, '#ffcfeb30');
  }
  disc(-17, 25, 94, wash(-84, 84, '#40358127', '#343886bd', '#323880'));
  c.restore();
  disc(354, 136, 16, wash(120,152,'#eed6ff','#866ec5','#534898'));
  for (let i = 0; i < 32; i++) {
    const x = rand()*850;
    paint(`M${x} 28 h${4+rand()*42} l-250 450 h-90Z`, wash(28,460,'#91def519','#68dfff00'));
  }
  // Distant mineral spires fade into the central swimming lane.
  for (let i = 0; i < 65; i++) {
    const x = rand()*800;
    const y = 530 - rand()*(95 + Math.abs(x-400)*0.58);
    paint(`M${x-48} 600 L${x-18} ${y+28} l26 -28 25 37 9 300Z`, wash(y,550,'#29376870','#161840'));
  }
  c.fillStyle = wash(110, 545, '#2452ad00','#14428e58','#20356a');
  c.fillRect(0, 0, 800, 545);

  function crystal(x: number, y: number, size: number, angle: number, blue: boolean) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(size/100, size/100);
    const edge = blue ? '#8cecff' : '#fac1ff';
    const core = blue ? '#37afde' : '#aa74fc';
    halo(0,-75,48,core);
    paint('M-16 0L-18 -71L2 -100L19 -68L14 0Z', wash(-100,0,edge,core,'#302574'));
    paint('M2 -100L-6 -64L-18 -71Z',edge);
    paint('M2 -100L-6 -64L19 -68Z','#ffffff69');
    paint('M19 -68L-6 -64L-3 0H14Z','#30156166');
    paint('M-6 -64L-3 0L-9 -33Z M-18 -71L-16 -33L-15 -70Z',edge);
    paint('M-16 -27L18 -55L16 -42L-16 -19Z','#ffe8ff2e');
    c.restore();
  }
  for (const side of [0,1]) {
    c.save();
    if (side) { c.translate(800,0); c.scale(-1,1); }
    // Faceted vault with a luminous seam following the rock strata.
    paint('M0 0H405V39L312 49L221 102L129 228L54 423L0 510Z', '#745bb1');
    paint('M0 0H405V32L308 44L217 95L121 220L48 420L0 510Z', '#252052');
    for (let i = 0; i < 25; i++) {
      const t = i/24 * Math.PI/2;
      const x = 400 - 357*Math.cos(t), y = 420 - 385*Math.sin(t);
      c.save();
      c.translate(x,y);
      c.rotate(t);
      c.translate(rand()*28-18, 0);
      c.scale(0.7+rand()*0.6, 0.86+rand()*0.46);
      const d = 30 + rand()*72;
      paint(`M0 0L-24 42L-170 54V-45L-${d} -48L-14 -33Z`, wash(-40,36,'#383572','#171437'));
      paint(`M0 0L-24 42L-${d} 44L-37 16Z`, '#37336a');
      paint(`M0 0L-37 16L-${d} -48L-14 -33Z`, '#31285e');
      paint('M0 0L-37 16L-15 5L-22 -8L-12 4Z', '#82c8ed');
      if (i%3 === side && i < 22) crystal(-20,6,34+rand()*52, Math.PI/2+rand()*0.5, i%2===0);
      c.restore();
    }
    c.restore();
  }
  for (let i = 0; i < 3; i++) {
    c.save();
    c.translate(0, i*27);
    paint('M0 409Q173 547 380 503T800 421V600H0Z',wash(451,600,['#514889','#343362','#161331'][i],'#100e29'));
    c.restore();
  }
  // Striations and scattered mica give the shelf scale without bright pickup-sized dots.
  for (let i = 0; i < 580; i++) {
    const x = rand()*800;
    const y = 515 - 0.0005*(x-380)**2 + rand()*100;
    paint(`M${x} ${y} l${rand()*19} ${(365-x)/85} l-6 2Z`, i%3 ? '#100e343d' : '#cb9dff47');
  }
  for (const side of [0,1]) {
    c.save();
    if (side) { c.translate(800,0); c.scale(-1,1); }
    for (let i=0; i<28; i++) {
      const x = rand()*204;
      crystal(x, 487+x*0.48, (35+rand()*120)*(1-x/310), rand()*0.85-0.24, i%3===0);
    }
    for (let i=0; i<95; i++) {
      const x=rand()*340, y=500+x*0.31+rand()*90;
      c.save();
      c.translate(x,y);
      const size = rand()+0.35;
      c.scale(size,size);
      paint('M-30 0L-17 -18L4 -24L29 -11L36 9L9 22L-29 15Z',wash(-24,9,'#49407b','#161334'));
      paint('M-30 0L-17 -18L4 -24L29 -11L6 -20L-15 -15Z','#8b76c8');
      c.restore();
    }
    c.restore();
  }
  for (let i=0; i<230; i++) disc(rand()*800,rand()*600,rand()*1.45,'#bafaff67');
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
