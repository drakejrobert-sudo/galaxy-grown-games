// "Window Seat" — original eight-bar electric piano, bass, brushes and distant bells.
// Render once outside the live graph. Loop the buffer on the audio clock, never the UI clock.
const beat = 60 / 72;
const bars = [
  [41, 57, 60, 64, 67], [41, 55, 60, 64, 69],
  [40, 55, 59, 62, 67], [45, 55, 60, 64, 71],
  [38, 53, 57, 60, 64], [43, 53, 57, 60, 64],
  [36, 52, 55, 59, 62], [36, 55, 57, 62, 64],
];
const melody = [76, 72, 74, 71, 69, 72, 67, 64];
const hz = (note: number) => 440 * 2 ** ((note - 69) / 12);

function voice(ctx: BaseAudioContext, out: AudioNode, at: number, duration: number,
  from: number, to: number, volume: number, attack = 0.012) {
  const wave = ctx.createOscillator();
  const gain = ctx.createGain();
  wave.frequency.setValueAtTime(from, at);
  wave.frequency.exponentialRampToValueAtTime(to, at + duration * 0.7);
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(volume, at + attack);
  gain.gain.exponentialRampToValueAtTime(0.00001, at + duration);
  wave.connect(gain).connect(out);
  wave.start(at);
  wave.stop(at + duration);
}

async function windowSeat() {
  const rate = 24000;
  const length = Math.round(beat * 4 * bars.length * rate);
  // Render a second cycle to wrap sustained notes across the seam.
  const ctx = new OfflineAudioContext(1, length * 2, rate);
  const brush = ctx.createBuffer(1, 2400, rate);
  const samples = brush.getChannelData(0);
  let seed = 15;
  for (let i = 0; i < samples.length; i++) {
    seed = seed * 16807 % 2147483647;
    samples[i] = (seed / 2147483647 - 0.5) * Math.exp(-i / 450);
  }
  const filter = ctx.createBiquadFilter();
  filter.frequency.value = 3500;
  filter.connect(ctx.destination);
  for (let bar = 0; bar < 2 * bars.length; bar++) {
    const index = bar % bars.length;
    const [bass, ...chord] = bars[index];
    const time = bar * beat * 4;
    const note = (offset: number, n: number, volume: number, duration: number) =>
      voice(ctx, filter, time + beat * offset, duration, hz(n), hz(n - 0.06), volume, 0.035);
    note(0, bass, 0.11, 3.2);
    note(2.58, bass + 12, 0.05, 1.3);
    chord.forEach((n, i) => {
      note(i * 0.025, n, 0.055, 5);
      note(1.57 + i * 0.024, n, 0.028, 2.8);
    });
    note(2, melody[index], 0.05, 2.7);
    note(2.75, melody[index], 0.014, 2.4);
    if (index % 2 === 0) note(3.55, chord[1] + 12, 0.031, 2);
    for (const offset of [0, 2.55]) voice(ctx, filter, time + offset * beat, 0.32, 108, 41, 0.12);
    for (const offset of [0.58, 1.04, 2.58, 3.04, 3.58]) {
      const noise = ctx.createBufferSource();
      const gain = ctx.createGain();
      gain.gain.value = offset % 1 < 0.1 ? 0.115 : 0.04;
      noise.buffer = brush;
      noise.connect(gain).connect(filter);
      noise.start(time + beat * offset);
    }
  }
  const rendered = await ctx.startRendering();
  const loop = ctx.createBuffer(1, length, rate);
  loop.copyToChannel(rendered.getChannelData(0).subarray(length), 0);
  return loop;
}

const tracks = { windowSeat };
export function soundtrack(track: keyof typeof tracks) {
  let ctx: AudioContext | undefined;
  let music: AudioBufferSourceNode | undefined;
  let rendered: Promise<AudioBuffer> | undefined;
  let muted = false;
  let active = false;
  function resume() {
    active = true;
    if (muted) return;
    try {
      if (!ctx) {
        const audio = ctx = new AudioContext();
        rendered ??= tracks[track]();
        void rendered.then(buffer => {
          if (ctx !== audio) return;
          music = audio.createBufferSource();
          music.buffer = buffer;
          music.loop = true;
          music.connect(audio.destination);
          music.start();
        }).catch(() => { /* Effects still work without offline rendering. */ });
      }
      void ctx.resume().catch(() => {});
    } catch { /* Restricted browsers can play silently. */ }
  }
  function suspend() {
    if (ctx) void ctx.suspend().catch(() => {});
  }
  return {
    resume,
    pause() { active = false; suspend(); },
    toggle() {
      muted = !muted;
      if (muted) suspend();
      else if (active) resume();
      return muted;
    },
    cue(kind: 'drop' | 'eat') {
      if (!ctx || muted || !active || ctx.state !== 'running') return;
      const t = ctx.currentTime;
      if (kind === 'drop') {
        voice(ctx, ctx.destination, t, 0.23, 520, 155, 0.18);
      } else {
        voice(ctx, ctx.destination, t, 0.16, 390, 525, 0.12);
        voice(ctx, ctx.destination, t + 0.075, 0.21, 585, 780, 0.095);
      }
    },
    close() {
      active = false;
      music?.stop();
      music = undefined;
      if (ctx) void ctx.close().catch(() => {});
      ctx = undefined;
    },
  };
}
