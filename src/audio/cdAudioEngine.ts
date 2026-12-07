import { MUSIC_TRACKS, type MusicTrack } from '../data/music';

export interface CdPlaybackTelemetry {
  paused: boolean;
  currentTime: number;
  readyState: number;
  src: string;
  error: number | null;
}

class CdAudioEngine {
  private audio: HTMLAudioElement | null = null;
  private trackIndex = 0;
  private playing = false;
  private muted = false;
  private rampRaf: number | null = null;
  private onTrackAutoAdvance?: (nextIndex: number) => void;

  private ensureAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.audio) {
      const el = new Audio();
      el.preload = 'auto';
      el.volume = this.muted ? 0 : 0.72;
      el.addEventListener('ended', () => {
        const nextIdx = (this.trackIndex + 1) % MUSIC_TRACKS.length;
        this.playTrack(nextIdx, 180);
        this.onTrackAutoAdvance?.(nextIdx);
      });
      this.audio = el;
    }
    return this.audio;
  }

  public setOnAutoAdvance(cb: (nextIndex: number) => void): void {
    this.onTrackAutoAdvance = cb;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.cancelVolumeRamp();
    if (this.audio) {
      this.audio.volume = muted ? 0 : 0.72;
    }
  }

  private cancelVolumeRamp(): void {
    if (this.rampRaf !== null) {
      window.cancelAnimationFrame(this.rampRaf);
      this.rampRaf = null;
    }
  }

  private rampInVolume(el: HTMLAudioElement, targetVol: number, durationMs: number): void {
    this.cancelVolumeRamp();
    if (this.muted || durationMs <= 0) {
      el.volume = this.muted ? 0 : targetVol;
      return;
    }
    const start = performance.now();
    el.volume = 0.04;
    const tick = () => {
      const t = Math.min(1, (performance.now() - start) / durationMs);
      if (this.muted) {
        el.volume = 0;
        this.rampRaf = null;
        return;
      }
      el.volume = 0.04 + (targetVol - 0.04) * t;
      if (t < 1 && this.playing) {
        this.rampRaf = window.requestAnimationFrame(tick);
      } else {
        this.rampRaf = null;
      }
    };
    this.rampRaf = window.requestAnimationFrame(tick);
  }

  public getCurrentTrack(): MusicTrack {
    return MUSIC_TRACKS[this.trackIndex] ?? MUSIC_TRACKS[0];
  }

  public getTelemetry(): CdPlaybackTelemetry {
    const el = this.audio;
    return {
      paused: el ? el.paused : true,
      currentTime: el ? el.currentTime : 0,
      readyState: el ? el.readyState : 0,
      src: el ? el.currentSrc || el.src : '',
      error: el?.error ? el.error.code : null,
    };
  }

  public selectTrack(index: number, autoPlay = this.playing): void {
    if (autoPlay) {
      this.playTrack(index, 140);
      return;
    }
    const len = MUSIC_TRACKS.length;
    const normalized = ((index % len) + len) % len;
    const track = MUSIC_TRACKS[normalized];
    if (!track) return;

    const el = this.ensureAudio();
    this.trackIndex = normalized;
    if (!el) return;

    if (el.getAttribute('data-track-id') !== track.id) {
      el.src = track.audioSrc;
      el.setAttribute('data-track-id', track.id);
      el.currentTime = 0;
      el.load();
    }
  }

  public playTrack(index = this.trackIndex, fadeInMs = 240): void {
    const len = MUSIC_TRACKS.length;
    const normalized = ((index % len) + len) % len;
    const track = MUSIC_TRACKS[normalized];
    if (!track) return;

    const el = this.ensureAudio();
    this.trackIndex = normalized;
    if (!el) return;

    const needsSrc = el.getAttribute('data-track-id') !== track.id;
    if (needsSrc) {
      el.src = track.audioSrc;
      el.setAttribute('data-track-id', track.id);
      el.currentTime = 0;
      el.load();
    }

    this.playing = true;
    this.rampInVolume(el, 0.72, fadeInMs);
    const playPromise = el.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch((err) => {
        console.warn('[CdAudioEngine] playback error:', err);
      });
    }
  }

  public pause(): void {
    this.playing = false;
    this.cancelVolumeRamp();
    this.audio?.pause();
  }

  public stop(): void {
    this.playing = false;
    this.cancelVolumeRamp();
    if (this.audio) {
      this.audio.pause();
      this.audio.currentTime = 0;
    }
  }
}

export const cdAudioEngine = new CdAudioEngine();
