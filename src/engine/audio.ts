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

type CoreAudio = typeof import('./audio-core')['audio'];

/**
 * Zero-boot-cost lazy audio facade: keeps Howler (~113 KB) and all 15 `.wav` assets completely off the
 * Frame-1 network path and main thread until the first real user gesture (`unlock`, `toggleMute`, or `playSfx`).
 */
class LazyAudioFacade {
  private core: CoreAudio | null = null;
  private loading: Promise<CoreAudio> | null = null;
  private muted = false;
  private worldIndex = 0;
  private hiddenPaused = false;
  private warmedTracks = new Set<number>();

  private loadCore(): Promise<CoreAudio> {
    if (this.core) return Promise.resolve(this.core);
    if (!this.loading) {
      this.loading = import('./audio-core').then(({ audio: impl }) => {
        this.core = impl;
        impl.setMuted(this.muted);
        impl.setWorldTrack(this.worldIndex);
        impl.setVisibilityPaused(this.hiddenPaused);
        for (const w of this.warmedTracks) impl.warmWorldTrack(w);
        return impl;
      });
    }
    return this.loading;
  }

  unlock() {
    if (this.core) { this.core.unlock(); return; }
    void this.loadCore().then((impl) => impl.unlock());
  }

  recover() {
    this.core?.recover();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.core) {
      return this.core.toggleMute();
    }
    if (!this.muted) {
      void this.loadCore().then((impl) => {
        impl.setMuted(false);
        impl.unlock();
      });
    }
    return this.muted;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    this.core?.setMuted(muted);
  }

  isMuted() {
    return this.core ? this.core.isMuted() : this.muted;
  }

  warmWorldTrack(worldIndex: number) {
    this.warmedTracks.add(worldIndex);
    this.core?.warmWorldTrack(worldIndex);
  }

  setWorldTrack(worldIndex: number) {
    this.worldIndex = worldIndex;
    this.core?.setWorldTrack(worldIndex);
  }

  playSfx(name: SfxName) {
    if (this.muted || this.hiddenPaused) return;
    if (this.core) { this.core.playSfx(name); return; }
    void this.loadCore().then((impl) => impl.playSfx(name));
  }

  setVisibilityPaused(hidden: boolean) {
    this.hiddenPaused = hidden;
    this.core?.setVisibilityPaused(hidden);
  }
}

export const audio = new LazyAudioFacade();
