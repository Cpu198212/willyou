type Listener = (on: boolean) => void;

const BPM = 64;
const LOOP = 32;

const MELODY: [number, number][] = [
  [76, 1],
  [79, 1],
  [81, 2],
  [79, 1],
  [76, 1],
  [74, 2],
  [72, 1],
  [74, 1],
  [76, 1],
  [79, 1],
  [81, 2],
  [79, 2],
  [76, 1],
  [74, 1],
  [72, 2],
  [74, 1],
  [76, 1],
  [79, 2],
  [81, 1],
  [79, 1],
  [76, 1],
  [74, 1],
  [72, 4],
];

const CHORDS = [
  [60, 64, 67, 71],
  [57, 60, 64, 67],
  [53, 57, 60, 64],
  [55, 59, 62, 67],
];

const listeners = new Set<Listener>();

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let wet: GainNode | null = null;
let dry: GainNode | null = null;
let timer = 0;
let playing = false;
let userPaused = false;
let nextTime = 0;
let beatCursor = 0;
const melodyAt = new Map<number, [number, number]>();

function buildMelodyMap() {
  if (melodyAt.size) return;
  let beat = 0;
  for (const [midi, length] of MELODY) {
    melodyAt.set(beat, [midi, length]);
    beat += length;
  }
}

function midiToHz(midi: number) {
  return 440 * 2 ** ((midi - 69) / 12);
}

function emit() {
  for (const listener of listeners) listener(playing);
}

function ensure() {
  if (ctx) return;
  const Ctx = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return;
  ctx = new Ctx();
  master = ctx.createGain();
  master.gain.value = 0;
  dry = ctx.createGain();
  dry.gain.value = 0.72;
  wet = ctx.createGain();
  wet.gain.value = 0.28;
  const convolver = ctx.createConvolver();
  convolver.buffer = impulse(ctx, 1.6);
  dry.connect(master);
  wet.connect(convolver);
  convolver.connect(master);
  master.connect(ctx.destination);
  buildMelodyMap();
}

function impulse(context: AudioContext, seconds: number) {
  const length = Math.floor(context.sampleRate * seconds);
  const buffer = context.createBuffer(2, length, context.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 2.6;
    }
  }
  return buffer;
}

function tone(when: number, midi: number, seconds: number, kind: OscillatorType, peak: number) {
  if (!ctx || !dry || !wet) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = kind;
  osc.frequency.value = midiToHz(midi);
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(peak, when + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + seconds);
  osc.connect(gain);
  gain.connect(dry);
  gain.connect(wet);
  osc.start(when);
  osc.stop(when + seconds + 0.05);
}

function schedule() {
  if (!ctx || !playing) return;
  const beat = 60 / BPM;
  const horizon = ctx.currentTime + 0.4;
  while (nextTime < horizon) {
    const at = beatCursor % LOOP;
    const note = melodyAt.get(at);
    if (note) tone(nextTime, note[0], note[1] * beat * 0.95, "triangle", 0.07);
    if (at % 8 === 0) {
      const chord = CHORDS[Math.floor(at / 8) % CHORDS.length];
      for (const midi of chord) tone(nextTime, midi, beat * 7.4, "sine", 0.018);
    }
    nextTime += beat;
    beatCursor += 1;
  }
}

function ramp(value: number) {
  if (!ctx || !master) return;
  const now = ctx.currentTime;
  master.gain.cancelScheduledValues(now);
  master.gain.setValueAtTime(master.gain.value, now);
  master.gain.linearRampToValueAtTime(value, now + 0.35);
}

export function musicIsOn() {
  return playing;
}

export function subscribeMusic(listener: Listener) {
  listeners.add(listener);
  listener(playing);
  return () => {
    listeners.delete(listener);
  };
}

function begin() {
  ensure();
  if (!ctx) return;
  void ctx.resume();
  playing = true;
  nextTime = Math.max(ctx.currentTime + 0.06, nextTime);
  schedule();
  if (!timer) timer = window.setInterval(schedule, 120);
  ramp(0.9);
  emit();
}

export function startMusic() {
  if (playing || userPaused) return;
  begin();
}

export function toggleMusic() {
  if (playing) {
    userPaused = true;
    playing = false;
    if (timer) {
      window.clearInterval(timer);
      timer = 0;
    }
    ramp(0);
    emit();
    return;
  }
  userPaused = false;
  begin();
}

export function bindMusicUnlock() {
  const unlock = () => {
    if (!userPaused) startMusic();
  };
  window.addEventListener("pointerdown", unlock);
  return () => window.removeEventListener("pointerdown", unlock);
}
