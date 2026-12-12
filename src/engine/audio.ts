import { Howl, Howler } from 'howler';

export type TrackName = 'overworld' | 'underground' | 'art-theme';
export type SfxName = 'jump' | 'coin' | 'pipe' | 'flagpole' | 'secret';
type SoundName = TrackName | SfxName;
interface SoundEntry { howl: Howl; failed: boolean; alternate: boolean }

const TRACKS: readonly TrackName[] = ['overworld', 'underground', 'art-theme'];
const SFX: readonly SfxName[] = ['jump', 'coin', 'pipe', 'flagpole', 'secret'];
const midi = (note: number) => 440 * 2 ** ((note - 69) / 12);
const MUSIC: Record<TrackName, { lead: number[]; bass: number[]; step: number }> = {
  overworld: {
    lead: [76, 0, 79, 83, 79, 76, 74, 0, 72, 76, 79, 0, 77, 76, 74, 0, 76, 79, 81, 79, 76, 74, 72, 0, 74, 76, 77, 76, 74, 72, 71, 0],
    bass: [48, 55, 52, 55, 48, 55, 52, 55, 45, 52, 48, 52, 43, 50, 47, 50], step: 0.115,
  },
  underground: {
    lead: [72, 0, 67, 0, 63, 67, 70, 0, 68, 0, 65, 63, 62, 0, 67, 0],
    bass: [36, 43, 39, 43, 36, 43, 39, 43, 34, 41, 38, 41, 35, 42, 38, 42], step: 0.16,
  },
  'art-theme': {
    lead: [69, 72, 76, 79, 77, 76, 72, 0, 67, 71, 74, 77, 76, 74, 71, 0, 65, 69, 72, 76, 74, 72, 69, 0, 67, 69, 71, 74, 72, 71, 69, 0],
    bass: [45, 52, 48, 52, 43, 50, 47, 50, 41, 48, 45, 48, 43, 50, 47, 50], step: 0.19,
  },
};

/** Howler handles real recordings; a tiny NES-style synth covers every missing file. */
export class AudioEngine {
  private sounds = new Map<SoundName, SoundEntry>();
  private muted = false;
  private started = false;
  private track: TrackName = 'overworld';
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private scheduler: ReturnType<typeof setInterval> | null = null;
  private synthTrack: TrackName | null = null;
  private nextNote = 0;
  private noteIndex = 0;

  constructor() {
    for (const name of [...TRACKS, ...SFX]) this.sounds.set(name, this.load(name, TRACKS.includes(name as TrackName)));
  }

  /** Call synchronously from the PRESS START pointer/click handler. */
  unlock() {
    this.started = true;
    Howler.mute(this.muted);
    if (Howler.ctx) void Howler.ctx.resume().catch(() => undefined);
    this.ensureSynth();
    if (this.context) void this.context.resume().catch(() => undefined);
    this.syncMusic();
  }

  toggleMute() {
    this.muted = !this.muted;
    Howler.mute(this.muted);
    if (this.master && this.context) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.3, this.context.currentTime, 0.015);
    return this.muted;
  }

  isMuted() { return this.muted; }

  setWorldTrack(worldIndex: number) {
    const next: TrackName = worldIndex === 2 ? 'underground' : worldIndex >= 3 ? 'art-theme' : 'overworld';
    if (next === this.track) { this.syncMusic(); return; }
    this.sounds.get(this.track)?.howl.stop();
    this.stopSynth();
    this.track = next;
    this.syncMusic();
  }

  playSfx(name: SfxName) {
    if (!this.started) return;
    const sound = this.sounds.get(name);
    if (sound && !sound.failed && sound.howl.state() === 'loaded') sound.howl.play();
    else this.synthSfx(name);
  }

  destroy() {
    this.stopSynth();
    for (const sound of this.sounds.values()) sound.howl.unload();
    this.sounds.clear();
    if (this.context) void this.context.close();
    this.context = null;
    this.master = null;
  }

  private load(name: SoundName, loop: boolean, alternate = false) {
    const entry = {} as SoundEntry;
    entry.alternate = alternate;
    entry.failed = false;
    entry.howl = new Howl({
      src: [`/audio/${name}.${alternate ? 'wav' : 'mp3'}`],
      format: [alternate ? 'wav' : 'mp3'],
      loop,
      volume: loop ? 0.42 : 0.7,
      preload: true,
      onload: () => { entry.failed = false; if (this.isCurrentTrack(name)) this.syncMusic(); },
      onloaderror: () => {
        entry.failed = true;
        entry.howl.unload();
        if (!alternate) this.sounds.set(name, this.load(name, loop, true));
        else if (this.isCurrentTrack(name)) this.syncMusic();
      },
    });
    return entry;
  }

  private isCurrentTrack(name: SoundName): name is TrackName {
    return TRACKS.includes(name as TrackName) && name === this.track;
  }

  private syncMusic() {
    if (!this.started) return;
    const sound = this.sounds.get(this.track);
    if (sound && !sound.failed && sound.howl.state() === 'loaded') {
      this.stopSynth();
      if (!sound.howl.playing()) sound.howl.play();
    } else this.startSynth(this.track);
  }

  private ensureSynth() {
    if (this.context) return;
    this.context = new AudioContext();
    this.master = this.context.createGain();
    this.master.gain.value = this.muted ? 0 : 0.3;
    this.master.connect(this.context.destination);
  }

  private startSynth(track: TrackName) {
    this.ensureSynth();
    if (this.synthTrack === track) return;
    this.stopSynth();
    this.synthTrack = track;
    this.noteIndex = 0;
    this.nextNote = this.context?.currentTime ?? 0;
    this.scheduler = setInterval(() => this.scheduleMusic(), 45);
    this.scheduleMusic();
  }

  private stopSynth() {
    if (this.scheduler) clearInterval(this.scheduler);
    this.scheduler = null;
    this.synthTrack = null;
  }

  private scheduleMusic() {
    if (!this.context || !this.synthTrack) return;
    const music = MUSIC[this.synthTrack];
    while (this.nextNote < this.context.currentTime + 0.14) {
      const i = this.noteIndex;
      const lead = music.lead[i % music.lead.length];
      const bass = music.bass[i % music.bass.length];
      if (lead) this.tone(midi(lead), this.nextNote, music.step * 0.78, 'square', 0.12);
      if (bass) this.tone(midi(bass), this.nextNote, music.step * 0.9, 'triangle', 0.22);
      if (i % 2 === 0) this.hiss(this.nextNote, i % 4 === 0 ? 0.07 : 0.025, 0.035);
      this.nextNote += music.step;
      this.noteIndex += 1;
    }
  }

  private tone(frequency: number, at: number, duration: number, type: OscillatorType, volume: number, endFrequency?: number) {
    if (!this.context || !this.master) return;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, at);
    if (endFrequency) oscillator.frequency.exponentialRampToValueAtTime(endFrequency, at + duration);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    oscillator.connect(gain).connect(this.master);
    oscillator.start(at);
    oscillator.stop(at + duration + 0.02);
  }

  private hiss(at: number, duration: number, volume: number) {
    if (!this.context || !this.master) return;
    if (!this.noise) {
      this.noise = this.context.createBuffer(1, this.context.sampleRate, this.context.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    const source = this.context.createBufferSource();
    const gain = this.context.createGain();
    source.buffer = this.noise;
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    source.connect(gain).connect(this.master);
    source.start(at);
    source.stop(at + duration);
  }

  private synthSfx(name: SfxName) {
    this.ensureSynth();
    if (!this.context) return;
    if (this.context.state === 'suspended') void this.context.resume().catch(() => undefined);
    const now = this.context.currentTime;
    if (name === 'jump') this.tone(170, now, 0.2, 'square', 0.24, 720);
    if (name === 'coin') { this.tone(988, now, 0.075, 'square', 0.22); this.tone(1319, now + 0.075, 0.24, 'square', 0.22); }
    if (name === 'pipe') for (let i = 0; i < 7; i++) this.tone(330 - i * 24, now + i * 0.055, 0.065, 'square', 0.17);
    if (name === 'flagpole') [60, 64, 67, 72, 76, 79, 84].forEach((note, i) => this.tone(midi(note), now + i * 0.09, 0.14, 'square', 0.17));
    if (name === 'secret') [72, 76, 79, 84, 79, 84].forEach((note, i) => this.tone(midi(note), now + i * 0.085, 0.16, i % 2 ? 'triangle' : 'square', 0.18));
  }
}

export const audio = new AudioEngine();
