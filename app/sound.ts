export type SoundCue = "emit" | "build" | "upgrade" | "correct" | "streak" | "wrong" | "cycle" | "basis";
export type Tone = { frequency: number; delay: number; duration: number; level: number; type: OscillatorType };
export const SOUND_KEY = "eigenforge-sound";
export const DEFAULT_SOUND = { enabled: true, volume: 0.25, unavailable: false };
type Preferences = typeof DEFAULT_SOUND;

// One pentatonic palette, no recordings or remote assets.
export function soundTones(cue: SoundCue, variant = 0): Tone[] {
  const motif = {
    emit: [523.25, 587.33, 659.25, 783.99, 880],
    build: [392, 587.33, 783.99],
    upgrade: [523.25, 659.25, 880],
    correct: [659.25, 783.99],
    streak: [523.25, 659.25, 783.99, 1046.5],
    wrong: [196, 174.61],
    cycle: [392, 523.25, 659.25, 783.99, 1046.5],
    basis: [783.99, 659.25, 523.25, 392, 523.25, 659.25, 783.99, 1046.5],
  }[cue];
  const notes = cue === "emit" ? [motif[Math.abs(variant) % motif.length]] : motif;
  const step = cue === "basis" ? 0.12 : cue === "wrong" ? 0.09 : 0.07;
  return notes.map((frequency, i) => ({
    frequency, delay: i * step,
    duration: cue === "emit" ? 0.11 : cue === "basis" ? 0.32 : 0.22,
    level: cue === "emit" ? 0.12 : cue === "wrong" ? 0.09 : 0.13,
    type: cue === "wrong" ? "triangle" : "sine",
  }));
}

export function readSound(raw: string | null): Preferences {
  try {
    const saved = JSON.parse(raw ?? "null");
    return { ...DEFAULT_SOUND,
      enabled: typeof saved?.enabled === "boolean" ? saved.enabled : DEFAULT_SOUND.enabled,
      volume: typeof saved?.volume === "number" && Number.isFinite(saved.volume)
        ? Math.max(0, Math.min(1, saved.volume)) : DEFAULT_SOUND.volume };
  } catch { return { ...DEFAULT_SOUND }; }
}

type Environment = {
  create: () => AudioContext;
  hidden: () => boolean;
  read: () => string | null;
  write: (raw: string) => void;
};

export class SoundEngine {
  private prefs: Preferences = DEFAULT_SOUND;
  private listeners = new Set<() => void>();
  private context?: AudioContext;
  private master?: GainNode;
  private voices = new Set<{ oscillator: OscillatorNode; gain: GainNode }>();
  private epoch = 0;
  private lastEmit = -Infinity;
  private variant = 0;
  private env: Environment;
  constructor(env: Environment) { this.env = env; }
  snapshot = () => this.prefs;
  subscribe = (fn: () => void) => { this.listeners.add(fn); return () => { this.listeners.delete(fn); }; };
  private notify() { this.listeners.forEach(fn => fn()); }
  load() {
    try { this.prefs = readSound(this.env.read()); } catch { this.prefs = { ...DEFAULT_SOUND }; }
    this.stop();
    if (this.master && this.context) this.master.gain.setTargetAtTime(
      this.prefs.enabled ? this.prefs.volume ** 2 : 0, this.context.currentTime, 0.015);
    this.notify();
  }
  set(patch: Partial<Pick<Preferences, "enabled" | "volume">>) {
    this.prefs = readSound(JSON.stringify({ ...this.prefs, ...patch }));
    if (!this.prefs.enabled || !this.prefs.volume) this.stop();
    this.master?.gain.setTargetAtTime(this.prefs.enabled ? this.prefs.volume ** 2 : 0, this.context!.currentTime, 0.015);
    try { this.env.write(JSON.stringify(this.prefs)); } catch { /* Private browsing must not block playing. */ }
    this.notify();
  }
  stop = () => {
    this.epoch++;
    this.lastEmit = -Infinity;
    for (const voice of this.voices) {
      try { voice.oscillator.stop(); } catch { /* Already ended. */ }
      voice.oscillator.disconnect();
      voice.gain.disconnect();
    }
    this.voices.clear();
  };
  background = () => {
    this.stop();
    this.context?.suspend().catch(() => {});
  };
  private fail() {
    this.stop();
    this.prefs = { ...this.prefs, unavailable: true };
    this.notify();
  }
  // Called directly from a click/tap, never from a game tick or React updater.
  play = (cue: SoundCue) => {
    if (!this.prefs.enabled || !this.prefs.volume || this.env.hidden()) return;
    try {
      if (!this.context || this.context.state === "closed") {
        this.context = this.env.create();
        this.master = this.context.createGain();
        this.master.gain.value = this.prefs.volume ** 2;
        this.master.connect(this.context.destination);
      }
      const context = this.context;
      if (cue === "emit" && context.currentTime - this.lastEmit < 0.09) return;
      if (cue === "emit") this.lastEmit = context.currentTime;
      const epoch = this.epoch;
      const tones = soundTones(cue, this.variant++);
      const schedule = () => {
        if (epoch !== this.epoch || this.env.hidden() || !this.prefs.enabled || !this.prefs.volume) return;
        if (this.prefs.unavailable) {
          this.prefs = { ...this.prefs, unavailable: false };
          this.notify();
        }
        // Bound polyphony even when keys/taps repeat rapidly.
        if (this.voices.size + tones.length > 32) return;
        for (const tone of tones) {
          const oscillator = context.createOscillator(), gain = context.createGain();
          const start = context.currentTime + 0.008 + tone.delay;
          const end = start + tone.duration;
          oscillator.type = tone.type;
          oscillator.frequency.value = tone.frequency;
          gain.gain.setValueAtTime(0, start);
          gain.gain.linearRampToValueAtTime(tone.level, start + 0.006);
          gain.gain.exponentialRampToValueAtTime(0.0001, end);
          oscillator.connect(gain); gain.connect(this.master!);
          const voice = { oscillator, gain };
          this.voices.add(voice);
          oscillator.onended = () => {
            oscillator.disconnect(); gain.disconnect(); this.voices.delete(voice);
          };
          oscillator.start(start); oscillator.stop(end + 0.01);
        }
      };
      if (context.state !== "running") {
        void context.resume().then(() => { try { schedule(); } catch { this.fail(); } }, () => this.fail());
      } else schedule();
    } catch { this.fail(); }
  };
}

export const sound = new SoundEngine({
  create: () => {
    const Audio = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Audio) throw new Error("Audio indisponible");
    return new Audio();
  },
  hidden: () => typeof document === "undefined" || document.hidden,
  read: () => localStorage.getItem(SOUND_KEY),
  write: raw => localStorage.setItem(SOUND_KEY, raw),
});
