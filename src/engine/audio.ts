import { Howl, Howler } from 'howler';

export type TrackName = 'world-1' | 'world-2' | 'world-3' | 'world-4' | 'world-5';
export type SfxName =
  | 'jump'
  | 'coin'
  | 'pipe'
  | 'flagpole'
  | 'secret'
  | 'bump'
  | 'powerup-appears'
  | 'powerup'
  | 'oneup'
  | 'fireworks'
  | 'vine'
  | 'stomp'
  | 'kick'
  | 'pause'
  | 'stage-clear';

const TRACKS: readonly TrackName[] = ['world-1', 'world-2', 'world-3', 'world-4', 'world-5'];
const MUSIC_VOLUME = 0.36;
const CROSSFADE_MS = 650;

const SFX_SPEC: Record<SfxName, { volume: number; cooldownMs: number }> = {
  jump: { volume: 0.42, cooldownMs: 110 },
  coin: { volume: 0.55, cooldownMs: 65 },
  pipe: { volume: 0.56, cooldownMs: 360 },
  secret: { volume: 0.56, cooldownMs: 260 },
  bump: { volume: 0.5, cooldownMs: 110 },
  'powerup-appears': { volume: 0.48, cooldownMs: 420 },
  powerup: { volume: 0.5, cooldownMs: 350 },
  oneup: { volume: 0.58, cooldownMs: 500 },
  flagpole: { volume: 0.56, cooldownMs: 800 },
  fireworks: { volume: 0.42, cooldownMs: 190 },
  vine: { volume: 0.34, cooldownMs: 420 },
  stomp: { volume: 0.18, cooldownMs: 160 },
  kick: { volume: 0.28, cooldownMs: 90 },
  pause: { volume: 0.24, cooldownMs: 120 },
  'stage-clear': { volume: 0.52, cooldownMs: 1800 },
};

const EAGER_SFX: readonly SfxName[] = [
  'jump', 'coin', 'bump', 'pipe', 'stomp', 'kick', 'pause', 'vine', 'powerup', 'powerup-appears', 'oneup', 'secret',
];

/**
 * Bulletproof Howler audio engine:
 * - 15 authentic NES Super Mario Bros. WAV SFX (zero procedural oscillators)
 * - 5 custom-looped MP3 world soundtracks (`html5: true`, `loop: true`, `preload: false`)
 * - Synchronous user-gesture playback + `playerror` recovery + AudioContext auto-resume
 *   so audio never hangs or silently fails on iOS Safari, Android Chrome, or desktop browsers.
 */
export class AudioEngine {
  private tracks = new Map<TrackName, Howl>();
  private sfx = new Map<SfxName, Howl>();
  private lastPlayed = new Map<SfxName, number>();
  private fadeTimers = new Map<TrackName, number>();
  private volumeSettleTimers = new Map<TrackName, number>();
  private warmed = new Set<TrackName>();
  private muted = false;
  private started = false;
  private sfxWarmed = false;
  private playBlocked = false;
  private hiddenPaused = false;
  private currentTrack: TrackName = 'world-1';

  constructor() {
    for (const name of TRACKS) {
      const howl = new Howl({
        src: [`/audio/${name}.mp3`],
        format: ['mp3'],
        html5: true,
        loop: true,
        preload: false,
        volume: MUSIC_VOLUME,
        onplayerror: () => {
          this.playBlocked = true;
          howl.once('unlock', () => {
            this.playBlocked = false;
            if (this.currentTrack === name && !this.muted && !this.hiddenPaused) {
              this.startTrack(name, 260, true);
            }
          });
        },
        onloaderror: () => {
          this.warmed.delete(name);
        },
      });
      this.tracks.set(name, howl);
    }

    for (const name of Object.keys(SFX_SPEC) as SfxName[]) {
      const spec = SFX_SPEC[name];
      const howl = new Howl({
        src: [`/audio/${name}.wav`],
        format: ['wav'],
        // Decode short WAV SFX into Web Audio memory up-front so the very first jump/coin never stutters.
        preload: true,
        volume: spec.volume,
        onplayerror: () => {
          if (Howler.ctx && Howler.ctx.state === 'suspended') {
            void Howler.ctx.resume().catch(() => undefined);
          }
        },
      });
      this.sfx.set(name, howl);
    }
  }

  /**
   * Safe to call synchronously on every user gesture (`pointerdown`, `touchstart`, `keydown`).
   * Fast O(1) no-op once unlocked and playing; automatically recovers from mobile autoplay locks
   * or suspended AudioContext states.
   */
  unlock() {
    if (Howler.ctx && Howler.ctx.state === 'suspended') {
      void Howler.ctx.resume().catch(() => undefined);
    }

    if (!this.sfxWarmed) {
      this.sfxWarmed = true;
      for (const name of EAGER_SFX) this.warmSfx(name);
    }

    if (!this.started) {
      this.started = true;
      Howler.mute(this.muted);
      if (!this.muted && !this.hiddenPaused) {
        this.startTrack(this.currentTrack, 320, true);
      }
      return;
    }

    if (!this.muted && !this.hiddenPaused) {
      const active = this.tracks.get(this.currentTrack);
      if (this.playBlocked || (active && !active.playing())) {
        this.playBlocked = false;
        this.startTrack(this.currentTrack, 240, true);
      }
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    Howler.mute(this.muted);
    if (!this.muted) {
      this.started = true;
      if (Howler.ctx && Howler.ctx.state === 'suspended') {
        void Howler.ctx.resume().catch(() => undefined);
      }
      if (!this.sfxWarmed) {
        this.sfxWarmed = true;
        for (const name of EAGER_SFX) this.warmSfx(name);
      }
      if (!this.hiddenPaused) {
        this.playBlocked = false;
        this.startTrack(this.currentTrack, 240, true);
      }
    }
    return this.muted;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    Howler.mute(this.muted);
  }

  isMuted() {
    return this.muted;
  }

  /** Lazily warm `world-(N+1).mp3` once Youssif passes 55% of the current world. */
  warmWorldTrack(worldIndex: number) {
    const name = TRACKS[worldIndex];
    if (!name || this.warmed.has(name)) return;
    this.warmed.add(name);
    const howl = this.tracks.get(name);
    if (howl && howl.state() === 'unloaded') howl.load();
  }

  /** Smooth 650ms crossfade between worlds during Warp Pipe transitions. */
  setWorldTrack(worldIndex: number) {
    const next = TRACKS[Math.max(0, Math.min(worldIndex, TRACKS.length - 1))] ?? 'world-1';
    if (next === this.currentTrack) {
      if (this.started && !this.muted && !this.hiddenPaused) this.ensureCurrentPlaying();
      return;
    }
    const prev = this.currentTrack;
    this.currentTrack = next;
    if (!this.started) return;
    this.fadeOutTrack(prev, CROSSFADE_MS);
    if (!this.muted && !this.hiddenPaused) this.startTrack(next, CROSSFADE_MS, false);
  }

  /** Plays an authentic NES WAV SFX with gentle per-sound cooldown throttling and zero silent drops. */
  playSfx(name: SfxName) {
    if (this.muted || this.hiddenPaused) return;
    if (!this.started) this.unlock();
    if (Howler.ctx && Howler.ctx.state === 'suspended') {
      void Howler.ctx.resume().catch(() => undefined);
    }

    const spec = SFX_SPEC[name];
    const now = performance.now();
    const last = this.lastPlayed.get(name) ?? 0;
    if (now - last < spec.cooldownMs) return;
    this.lastPlayed.set(name, now);

    const howl = this.sfx.get(name);
    if (!howl) return;
    const state = howl.state();
    if (state === 'loaded') {
      howl.volume(spec.volume);
      howl.play();
      return;
    }
    howl.once('load', () => {
      if (!this.muted && !this.hiddenPaused) {
        howl.volume(spec.volume);
        howl.play();
      }
    });
    if (state === 'unloaded') howl.load();
  }

  /** Cleanly pauses/resumes soundtrack when the browser tab is hidden/shown. */
  setVisibilityPaused(hidden: boolean) {
    if (this.hiddenPaused === hidden) return;
    this.hiddenPaused = hidden;
    const howl = this.tracks.get(this.currentTrack);
    if (!howl || !this.started) return;
    if (hidden) {
      if (howl.playing()) howl.pause();
    } else if (!this.muted) {
      if (Howler.ctx && Howler.ctx.state === 'suspended') {
        void Howler.ctx.resume().catch(() => undefined);
      }
      this.ensureCurrentPlaying();
    }
  }

  destroy() {
    for (const timer of this.fadeTimers.values()) window.clearTimeout(timer);
    for (const timer of this.volumeSettleTimers.values()) window.clearTimeout(timer);
    this.fadeTimers.clear();
    this.volumeSettleTimers.clear();
    for (const howl of this.tracks.values()) howl.unload();
    for (const howl of this.sfx.values()) howl.unload();
    this.tracks.clear();
    this.sfx.clear();
  }

  private warmSfx(name: SfxName) {
    const howl = this.sfx.get(name);
    if (howl && howl.state() === 'unloaded') howl.load();
  }

  private clearTimers(name: TrackName) {
    const fadeT = this.fadeTimers.get(name);
    if (fadeT !== undefined) {
      window.clearTimeout(fadeT);
      this.fadeTimers.delete(name);
    }
    const settleT = this.volumeSettleTimers.get(name);
    if (settleT !== undefined) {
      window.clearTimeout(settleT);
      this.volumeSettleTimers.delete(name);
    }
  }

  private fadeOutTrack(name: TrackName, durationMs: number) {
    const howl = this.tracks.get(name);
    if (!howl) return;
    this.clearTimers(name);
    howl.off('fade');
    if (!howl.playing()) return;
    const fromVol = typeof howl.volume() === 'number' ? (howl.volume() as number) : MUSIC_VOLUME;
    howl.fade(fromVol, 0, durationMs);
    const timer = window.setTimeout(() => {
      this.fadeTimers.delete(name);
      if (this.currentTrack !== name) {
        howl.stop();
        howl.volume(MUSIC_VOLUME);
      }
    }, durationMs + 50);
    this.fadeTimers.set(name, timer);
  }

  /**
   * Starts a track synchronously inside the user gesture when `direct = true` so iOS Safari /
   * Android Chrome never reject HTML5 audio playback, then ramps smoothly to `MUSIC_VOLUME`.
   */
  private startTrack(name: TrackName, fadeInMs: number, direct: boolean) {
    const howl = this.tracks.get(name);
    if (!howl || this.muted || this.hiddenPaused) return;
    this.clearTimers(name);
    howl.off('fade');
    this.warmed.add(name);

    // Stop any other tracks that may still be lingering from rapid transitions
    for (const [otherName, otherHowl] of this.tracks) {
      if (otherName !== name && !this.fadeTimers.has(otherName) && otherHowl.playing()) {
        otherHowl.stop();
        otherHowl.volume(MUSIC_VOLUME);
      }
    }

    const rampVolume = () => {
      if (this.currentTrack !== name || this.hiddenPaused || this.muted) return;
      const startVol = fadeInMs > 0 ? 0.02 : MUSIC_VOLUME;
      if (fadeInMs > 0) {
        howl.volume(startVol);
        howl.fade(startVol, MUSIC_VOLUME, fadeInMs);
        // Safety settle: guarantees track never gets stuck below MUSIC_VOLUME if a browser drops a fade tick
        const settle = window.setTimeout(() => {
          this.volumeSettleTimers.delete(name);
          if (this.currentTrack === name && !this.muted && !this.hiddenPaused && howl.playing()) {
            howl.volume(MUSIC_VOLUME);
          }
        }, fadeInMs + 90);
        this.volumeSettleTimers.set(name, settle);
      } else {
        howl.volume(MUSIC_VOLUME);
      }
    };

    if (howl.playing()) {
      const cur = typeof howl.volume() === 'number' ? (howl.volume() as number) : MUSIC_VOLUME;
      if (cur < MUSIC_VOLUME - 0.02) {
        howl.fade(Math.max(0.02, cur), MUSIC_VOLUME, fadeInMs);
      } else {
        howl.volume(MUSIC_VOLUME);
      }
      return;
    }

    // Calling play() synchronously preserves the mobile user gesture token even when state is 'unloaded'
    if (direct || howl.state() === 'loaded') {
      howl.volume(fadeInMs > 0 ? 0.02 : MUSIC_VOLUME);
      howl.once('play', rampVolume);
      howl.play();
      return;
    }

    howl.once('load', () => {
      if (this.currentTrack !== name || this.hiddenPaused || this.muted) return;
      if (!howl.playing()) {
        howl.volume(fadeInMs > 0 ? 0.02 : MUSIC_VOLUME);
        howl.once('play', rampVolume);
        howl.play();
      }
    });
    if (howl.state() === 'unloaded') howl.load();
  }

  private ensureCurrentPlaying() {
    const howl = this.tracks.get(this.currentTrack);
    if (!howl || this.muted || this.hiddenPaused) return;
    if (!howl.playing()) {
      this.startTrack(this.currentTrack, 240, true);
    } else {
      const cur = typeof howl.volume() === 'number' ? (howl.volume() as number) : MUSIC_VOLUME;
      if (cur < MUSIC_VOLUME - 0.04) howl.volume(MUSIC_VOLUME);
    }
  }
}

export const audio = new AudioEngine();
