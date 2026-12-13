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

// "Riptide" — original eight-bar 144 BPM chase. A syncopated low pulse,
// octave jumps and an answering triplet figure build toward the turnaround.
async function riptide() {
  const pulse = 60 / 144, rate = 24000;
  const roots = [38, 38, 34, 36, 38, 41, 34, 33];
  const length = Math.round(pulse * 4 * roots.length * rate);
  const ctx = new OfflineAudioContext(1, length * 2, rate);
  const out = ctx.destination;
  for (let bar = 0; bar < roots.length * 2; bar++) {
    const index = bar % roots.length, root = roots[index];
    const at = (offset: number) => (bar * 4 + offset) * pulse;
    for (const offset of [0, 1.5, 2, 3.5]) voice(ctx, out, at(offset), 0.22, 165, 40, 0.22, 0.004);
    for (const offset of [1, 3]) {
      voice(ctx, out, at(offset), 0.15, 335, 105, 0.13, 0.003);
      voice(ctx, out, at(offset), 0.08, 1380, 280, 0.055, 0.003);
    }
    for (const [i, interval] of [0, 12, 7, 0, 12, 7, 19, 12].entries()) {
      const pitch = hz(root + interval);
      voice(ctx, out, at(i / 2), 0.38, pitch, pitch, 0.15);
      voice(ctx, out, at(i / 2), 0.19, pitch * 2.01, pitch * 2, 0.045);
    }
    const phrase = index === 7 ? [76, 77, 76, 73, 69, 73]
      : index % 2 ? [81, 77, 76, 74] : [74, 76, 77, 81];
    phrase.forEach((n, i) => {
      const t = at(i < 3 ? i * 0.75 : 2.5 + (i - 3) / 3);
      voice(ctx, out, t, 0.55, hz(n - 0.15), hz(n), 0.075);
      voice(ctx, out, t + pulse * 0.375, 0.32, hz(n - 12), hz(n - 12), 0.04);
    });
  }
  const buffer = await ctx.startRendering();
  const loop = ctx.createBuffer(1, length, rate);
  loop.copyToChannel(buffer.getChannelData(0).subarray(length), 0);
  return loop;
}

const tracks = { windowSeat };
export function soundtrack(track: keyof typeof tracks) {
  let ctx: AudioContext | undefined;
  let music: AudioBufferSourceNode | undefined;
  let rendered: Promise<AudioBuffer> | undefined;
  let mix: GainNode | undefined;
  let battle: Promise<AudioBuffer> | undefined;
  let chase: AudioBufferSourceNode | undefined;
  let fighting = false;
  function switchScore() {
    const audio = ctx, calm = mix;
    if (!audio || !calm || !fighting || chase) return;
    battle ??= riptide();
    void battle.then(buffer => {
      if (ctx !== audio || !fighting || chase) return;
      const source = audio.createBufferSource(), loudness = audio.createGain();
      source.buffer = buffer;
      source.loop = true;
      source.connect(loudness).connect(audio.destination);
      const now = audio.currentTime;
      loudness.gain.value = 0;
      loudness.gain.setTargetAtTime(1, now, 0.05);
      source.start();
      calm.gain.setTargetAtTime(0, now, 0.06);
      chase = source;
      source.onended = () => { source.disconnect(); loudness.disconnect(); };
      fadeOut = () => {
        loudness.gain.setTargetAtTime(0, audio.currentTime, 0.08);
        source.stop(audio.currentTime + 0.45);
      };
    }).catch(() => { /* Keep the reef music if the chase cannot render. */ });
  }
  let fadeOut: (() => void) | undefined;
  let muted = false;
  let override = false;
  function playback(enabled: boolean) {
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (!session || (!enabled && !override)) return;
    try {
      session.type = enabled ? 'playback' : 'auto';
      override = enabled;
    } catch { /* Optional browser audio session support. */ }
  }
  let active = false;
  function resume() {
    active = true;
    if (muted) return;
    try {
      if (!ctx) {
        const audio = ctx = new AudioContext();
        mix = audio.createGain();
        mix.connect(audio.destination);
        rendered ??= tracks[track]();
        void rendered.then(buffer => {
          if (ctx !== audio) return;
          music = audio.createBufferSource();
          music.buffer = buffer;
          music.loop = true;
          music.connect(mix!);
          music.start();
        }).catch(() => { /* Effects still work without offline rendering. */ });
      }
      switchScore();
      void ctx.resume().catch(() => {});
    } catch { /* Restricted browsers can play silently. */ }
  }
  function suspend() {
    if (ctx) void ctx.suspend().catch(() => {});
  }
  return {
    resume,
    pause() { active = false; suspend(); },
    combat(active: boolean) {
      fighting = active;
      if (active) switchScore();
      else {
        fadeOut?.();
        fadeOut = undefined;
        chase = undefined;
        if (ctx && mix) mix.gain.setTargetAtTime(1, ctx.currentTime, 0.12);
      }
    },
    toggle() {
      muted = !muted;
      playback(!muted);
      if (muted) suspend();
      else if (active) resume();
      return muted;
    },
    cue(kind: 'drop' | 'eat' | 'alert' | 'laser' | 'hit' | 'victory') {
      if (!ctx || muted || !active || ctx.state !== 'running') return;
      const t = ctx.currentTime;
      if (kind === 'alert') {
        for (const dt of [0, 0.27, 0.54]) voice(ctx, ctx.destination, t + dt, 0.22, 330, 660, 0.11);
      } else if (kind === 'laser') voice(ctx, ctx.destination, t, 0.11, 1280, 230, 0.09);
      else if (kind === 'hit') voice(ctx, ctx.destination, t, 0.15, 200, 55, 0.16);
      else if (kind === 'victory') {
        for (const [i, note] of [67, 71, 74, 79].entries())
          voice(ctx, ctx.destination, t + 0.09 * i, 0.42, hz(note), hz(note), 0.12);
      } else if (kind === 'drop') {
        voice(ctx, ctx.destination, t, 0.23, 520, 155, 0.18);
      } else {
        voice(ctx, ctx.destination, t, 0.16, 390, 525, 0.12);
        voice(ctx, ctx.destination, t + 0.075, 0.21, 585, 780, 0.095);
      }
    },
    close() {
      active = false;
      playback(false);
      fighting = false;
      chase?.stop();
      chase = fadeOut = mix = undefined;
      music?.stop();
      music = undefined;
      if (ctx) void ctx.close().catch(() => {});
      ctx = undefined;
    },
  };
}
