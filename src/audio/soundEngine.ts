export type InteractSoundKind =
  | 'ui'
  | 'crt'
  | 'poster'
  | 'drawer'
  | 'drawer_close'
  | 'drawer_card'
  | 'window'
  | 'door'
  | 'cd_insert'
  | 'cd_pause'
  | 'cd_prev'
  | 'cd_next'
  | 'cd_button'
  | 'cipher_ok'
  | 'cipher_err';

interface SampleSpec {
  url: string;
  channel: 'cd' | 'drawer';
  maxDurationSec: number;
  fadeOutSec: number;
  gain: number;
}

const SFX_SAMPLES: Partial<Record<InteractSoundKind, SampleSpec>> = {
  cd_insert: {
    url: '/source/Music/sfx/dvdplay_sfx.mp3',
    channel: 'cd',
    maxDurationSec: 1.25,
    fadeOutSec: 0.24,
    gain: 0.62,
  },
  cd_pause: {
    url: '/source/Music/sfx/dvdpause_sfx.mp3',
    channel: 'cd',
    maxDurationSec: 0.9,
    fadeOutSec: 0.2,
    gain: 0.58,
  },
  cd_prev: {
    url: '/source/Music/sfx/lastone_sfx.mp3',
    channel: 'cd',
    maxDurationSec: 0.72,
    fadeOutSec: 0.16,
    gain: 0.58,
  },
  cd_next: {
    url: '/source/Music/sfx/nextone_sfx.mp3',
    channel: 'cd',
    maxDurationSec: 0.72,
    fadeOutSec: 0.16,
    gain: 0.58,
  },
  drawer: {
    url: '/source/Music/sfx/draweropen_sfx.mp3',
    channel: 'drawer',
    maxDurationSec: 0.9,
    fadeOutSec: 0.18,
    gain: 0.62,
  },
  drawer_close: {
    url: '/source/Music/sfx/drawerclose_sfx.mp3',
    channel: 'drawer',
    maxDurationSec: 0.85,
    fadeOutSec: 0.18,
    gain: 0.62,
  },
  drawer_card: {
    url: '/source/Music/sfx/drawer_card_sfx.mp3',
    channel: 'drawer',
    maxDurationSec: 0.7,
    fadeOutSec: 0.15,
    gain: 0.58,
  },
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private rainFilter: BiquadFilterNode | null = null;
  private rainGain: GainNode | null = null;
  private enabled = true;
  private started = false;

  private sampleBuffers = new Map<InteractSoundKind, AudioBuffer>();
  private loadingSamples = new Map<InteractSoundKind, Promise<AudioBuffer | null>>();
  private activeChannels = new Map<
    'cd' | 'drawer',
    { src: AudioBufferSourceNode; gain: GainNode }
  >();

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.enabled ? 0.85 : 0;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private async loadSample(kind: InteractSoundKind): Promise<AudioBuffer | null> {
    const cached = this.sampleBuffers.get(kind);
    if (cached) return cached;

    const existing = this.loadingSamples.get(kind);
    if (existing) return existing;

    const spec = SFX_SAMPLES[kind];
    const ctx = this.ensureContext();
    if (!spec || !ctx) return null;

    const task = fetch(spec.url)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.arrayBuffer();
      })
      .then((buf) => ctx.decodeAudioData(buf))
      .then((decoded) => {
        this.sampleBuffers.set(kind, decoded);
        return decoded;
      })
      .catch(() => null);

    this.loadingSamples.set(kind, task);
    return task;
  }

  private preloadSfx(): void {
    (Object.keys(SFX_SAMPLES) as InteractSoundKind[]).forEach((kind) => {
      void this.loadSample(kind);
    });
  }

  private playBufferWithEnvelope(buffer: AudioBuffer, spec: SampleSpec): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain || !this.enabled) return;

    // Smoothly duck out previous active SFX on the same channel so rapid clicks stay clean
    const prev = this.activeChannels.get(spec.channel);
    const now = ctx.currentTime;
    if (prev) {
      try {
        prev.gain.gain.cancelScheduledValues(now);
        prev.gain.gain.setValueAtTime(prev.gain.gain.value, now);
        prev.gain.gain.linearRampToValueAtTime(0.0001, now + 0.045);
        prev.src.stop(now + 0.05);
      } catch {
        // Already stopped
      }
    }

    const playDur = Math.max(0.18, Math.min(buffer.duration, spec.maxDurationSec));
    const fadeStart = Math.max(now + 0.025, now + playDur - spec.fadeOutSec);

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(spec.gain, now + 0.015);
    gain.gain.setValueAtTime(spec.gain, fadeStart);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + playDur);

    src.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
    src.stop(now + playDur + 0.02);

    this.activeChannels.set(spec.channel, { src, gain });
    src.onended = () => {
      if (this.activeChannels.get(spec.channel)?.src === src) {
        this.activeChannels.delete(spec.channel);
      }
    };
  }

  public unlockAndStartAmbience(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    this.preloadSfx();
    if (this.started) return;
    this.started = true;

    // Generate 3-second seamless brown/pink noise buffer for muffled studio rain
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.03 * white) / 1.03;
      data[i] = lastOut * 2.4;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    this.rainFilter = ctx.createBiquadFilter();
    this.rainFilter.type = 'bandpass';
    this.rainFilter.frequency.value = 720;
    this.rainFilter.Q.value = 0.65;

    this.rainGain = ctx.createGain();
    this.rainGain.gain.value = 0.045;

    noise.connect(this.rainFilter);
    this.rainFilter.connect(this.rainGain);
    this.rainGain.connect(this.masterGain);
    noise.start();
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    const ctx = this.ctx;
    if (ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(next ? 0.85 : 0, ctx.currentTime, 0.06);
    }
    if (next && !this.started) {
      this.unlockAndStartAmbience();
    }
  }

  public setRainMood(mode: number): void {
    if (!this.ctx || !this.rainFilter || !this.rainGain) return;
    const freqs = [720, 460, 300, 980];
    const gains = [0.045, 0.032, 0.018, 0.052];
    this.rainFilter.frequency.setTargetAtTime(freqs[mode % 4], this.ctx.currentTime, 0.35);
    this.rainGain.gain.setTargetAtTime(gains[mode % 4], this.ctx.currentTime, 0.35);
  }

  public playHoverTick(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(220, ctx.currentTime + 0.025);

    gain.gain.setValueAtTime(0.025, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.028);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start();
    osc.stop(ctx.currentTime + 0.03);
  }

  public playInteract(kind: InteractSoundKind): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const sampleSpec = SFX_SAMPLES[kind];
    if (sampleSpec) {
      const cached = this.sampleBuffers.get(kind);
      if (cached) {
        this.playBufferWithEnvelope(cached, sampleSpec);
      } else {
        void this.loadSample(kind).then((decoded) => {
          if (decoded && this.enabled) {
            this.playBufferWithEnvelope(decoded, sampleSpec);
          }
        });
      }
      return;
    }

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (kind === 'cd_button') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1420, now);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.035);
      gain.gain.setValueAtTime(0.075, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);
    } else if (kind === 'cipher_ok') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(783.99, now + 0.11);
      osc.frequency.exponentialRampToValueAtTime(1046.5, now + 0.24);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
    } else if (kind === 'cipher_err') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.linearRampToValueAtTime(110, now + 0.18);
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
    } else if (kind === 'crt') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(120, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.25);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
    } else if (kind === 'poster') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.14);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    } else if (kind === 'window') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(392, now);
      osc.frequency.exponentialRampToValueAtTime(587.33, now + 0.45);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
    } else if (kind === 'door') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(98, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.55);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(480, now);
      osc.frequency.exponentialRampToValueAtTime(360, now + 0.08);
      gain.gain.setValueAtTime(0.035, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    }

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.6);
  }
}

export const soundEngine = new SoundEngine();
