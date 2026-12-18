import voidRush from './assets/void-rush.mp3?url';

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
  from: number, to: number, volume: number, attack = 0.012, shape: OscillatorType = 'sine') {
  const wave = ctx.createOscillator();
  wave.type = shape;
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
  return secondCycle(ctx, length, rate);
}

async function secondCycle(ctx: OfflineAudioContext, length: number, rate: number) {
  const rendered = await ctx.startRendering();
  const loop = ctx.createBuffer(1, length, rate);
  loop.copyToChannel(rendered.getChannelData(0).subarray(length), 0);
  return loop;
}

// Starlight Through Glass — two answering phrases in 6/8. Render the preceding
// cycle as well so the pads and trailing glass echoes wrap across the downbeat.
async function starlightThroughGlass() {
  const rate = 24000, eighth = 0.4;
  const harmony = [
    [38, 57, 60, 65, 76], [34, 53, 57, 62, 72],
    [41, 55, 60, 64, 69], [36, 55, 62, 65, 69],
    [38, 53, 60, 64, 69], [31, 53, 58, 62, 69],
    [34, 53, 57, 62, 72], [33, 52, 55, 62, 71],
  ];
  const phrases = [
    [81, 0, 76, 77, 0, 72], [74, 0, 0, 0, 69, 72],
    [79, 0, 76, 0, 0, 69], [67, 0, 0, 0, 0, 0],
    [81, 0, 84, 88, 0, 84], [82, 0, 77, 0, 74, 0],
    [76, 77, 0, 81, 0, 72], [74, 0, 0, 0, 0, 0],
  ];
  const length = rate * eighth * 6 * harmony.length * 2;
  const ctx = new OfflineAudioContext(1, length * 2, rate);
  const out = ctx.destination;
  for (let bar = 0; bar < harmony.length * 4; bar++) {
    const i = bar % harmony.length;
    const time = bar * 6 * eighth;
    const answer = bar % 16 >= 8;
    const [bass, ...chord] = harmony[i];
    voice(ctx, out, time, 3.8, hz(bass), hz(bass), 0.09, 0.41);
    chord.forEach((note, n) => {
      const f = hz(note);
      voice(ctx, out, time + n*0.08, 5.6, f, f, 0.042, 1.24);
      voice(ctx, out, time + n*0.08, 4.9, f*1.004, f, 0.024, 1.45);
    });
    voice(ctx, out, time, 0.38, 133, 49, 0.063);
    voice(ctx, out, time + 3*eighth, 0.19, 420, 249, 0.024);
    phrases[i].forEach((note, step) => {
      if (!note) return;
      const at = time + step * eighth;
      const f = hz(answer && step === 0 ? note - 12 : note);
      voice(ctx, out, at, 2.8, f, f, 0.072, 0.024);
      voice(ctx, out, at, 0.8, f*2.71, f*2.71, 0.012);
      voice(ctx, out, at + 0.6, 2, f, f, 0.021, 0.065);
      if (answer) voice(ctx, out, at + 1.2, 2, f*1.5, f*1.5, 0.012, 0.15);
    });
  }
  return secondCycle(ctx, length, rate);
}

const tracks = { windowSeat, starlightThroughGlass };
type Track = keyof typeof tracks;
export function soundtrack() {
  let track: Track = 'windowSeat';
  let ctx: AudioContext | undefined;
  let music: AudioBufferSourceNode | undefined;
  const rendered: Partial<Record<Track, Promise<AudioBuffer>>> = {};
  let mix: GainNode | undefined;
  let battle: Promise<AudioBuffer> | undefined;
  let chase: AudioBufferSourceNode | undefined;
  let fighting = false;
  function prepareCombat() {
    const ctxForDecode = ctx;
    if (!ctxForDecode) return;
    try {
      battle ??= fetch(voidRush).then(response => {
        if (!response.ok) throw new Error('Battle audio unavailable');
        return response.arrayBuffer();
      }).then(bytes => ctxForDecode.decodeAudioData(bytes)).catch(error => {
        battle = undefined;
        throw error;
      });
      void battle.catch(() => { /* The calm track remains available. */ });
    } catch { /* Keep normal audio when offline synthesis is unavailable. */ }
  }
  function switchScore() {
    const audio = ctx, calm = mix;
    if (!audio || !calm || !fighting || chase) return;
    prepareCombat();
    void battle?.then(buffer => {
      if (ctx !== audio || !fighting || chase) return;
      const source = audio.createBufferSource(), loudness = audio.createGain();
      source.buffer = buffer;
      source.loop = true;
      source.connect(loudness).connect(audio.destination);
      const now = audio.currentTime;
      loudness.gain.value = 0;
      loudness.gain.setTargetAtTime(0.72, now, 0.026);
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
  function resume(selected = track) {
    track = selected;
    active = true;
    if (muted) return;
    try {
      if (!ctx) {
        const audio = ctx = new AudioContext();
        mix = audio.createGain();
        mix.connect(audio.destination);
        const loop = rendered[track] ??= tracks[track]();
        void loop.then(buffer => {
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
    prepareCombat,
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
    cue(kind: 'drop' | 'eat' | 'alert' | 'plasma' | 'hit' | 'victory') {
      if (!ctx || muted || !active || ctx.state !== 'running') return;
      const t = ctx.currentTime;
      if (kind === 'alert') {
        for (const dt of [0, 0.27, 0.54]) voice(ctx, ctx.destination, t + dt, 0.22, 330, 660, 0.11);
      } else if (kind === 'plasma') voice(ctx, ctx.destination, t, 0.10, 1060, 175, 0.075, 0.006, 'triangle');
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
