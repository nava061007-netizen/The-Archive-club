import { getMusicProfile, MusicMode } from './briefing';
import { StudentId } from './types';

// Musical frequencies (Hz) across F Major, D Minor, G Dorian, E Minor, and C Dorian
const NOTE = {
  C2: 65.41,
  D2: 73.42,
  Eb2: 77.78,
  E2: 82.41,
  F2: 87.31,
  Fs2: 92.5,
  G2: 98.0,
  Ab2: 103.83,
  A2: 110.0,
  Bb2: 116.54,
  B2: 123.47,
  C3: 130.81,
  Cs3: 138.59,
  D3: 146.83,
  Eb3: 155.56,
  E3: 164.81,
  F3: 174.61,
  Fs3: 185.0,
  G3: 196.0,
  Ab3: 207.65,
  A3: 220.0,
  Bb3: 233.08,
  B3: 246.94,
  C4: 261.63,
  Cs4: 277.18,
  D4: 293.66,
  Eb4: 311.13,
  E4: 329.63,
  F4: 349.23,
  Fs4: 369.99,
  G4: 392.0,
  Ab4: 415.3,
  A4: 440.0,
  Bb4: 466.16,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  Eb5: 622.25,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
  A5: 880.0,
};

// 1. HOME & COVER ("Midnight Lantern Waltz" - 64-step F Major / D Minor warm chamber strings, celesta & felt waltz)
const HOME_CHORDS: number[][] = [
  [NOTE.F3, NOTE.A3, NOTE.C4, NOTE.G4], // Fmaj9
  [NOTE.D3, NOTE.F3, NOTE.A3, NOTE.E4], // Dm9
  [NOTE.Bb2, NOTE.D3, NOTE.F3, NOTE.C4], // Bbmaj9
  [NOTE.C3, NOTE.G3, NOTE.Bb3, NOTE.E4], // C9sus4
  [NOTE.A2, NOTE.E3, NOTE.G3, NOTE.C4], // Am7
  [NOTE.D3, NOTE.A3, NOTE.C4, NOTE.F4], // Dm7
  [NOTE.G2, NOTE.D3, NOTE.F3, NOTE.Bb3], // Gm7
  [NOTE.C3, NOTE.E3, NOTE.G3, NOTE.D4], // Cadd9
];

const HOME_BASS: Array<number | null> = [
  NOTE.F2, null, NOTE.C3, null, null, NOTE.A2,
  NOTE.D2, null, NOTE.A2, null, null, NOTE.F2,
  NOTE.Bb2, null, NOTE.F2, null, null, NOTE.G2,
  NOTE.C2, null, NOTE.G2, null, NOTE.E2, null,
  NOTE.A2, null, NOTE.E3 * 0.5, null, null, NOTE.G2,
  NOTE.C2, null,
  NOTE.F2, null, NOTE.C3, null, NOTE.A2, null,
  NOTE.D2, null, NOTE.A2, null, NOTE.F2, null,
  NOTE.G2, null, NOTE.D3, null, NOTE.Bb2, null,
  NOTE.C2, null, NOTE.G2, null, NOTE.E2, null,
  NOTE.D2, null, NOTE.A2, null, NOTE.C3, null,
  NOTE.C2, null,
];

const HOME_CELESTA: Array<number | null> = [
  NOTE.C5, null, NOTE.A4, NOTE.F4, NOTE.G4, NOTE.A4,
  NOTE.E4, null, NOTE.D4, NOTE.F4, NOTE.A4, NOTE.C5,
  NOTE.D5, null, NOTE.C5, NOTE.Bb4, NOTE.A4, NOTE.G4,
  NOTE.E4, null, NOTE.G4, NOTE.C5, null, NOTE.A4,
  NOTE.G4, NOTE.E4, NOTE.C4, NOTE.E4, NOTE.G4, NOTE.A4,
  NOTE.F4, null,
  NOTE.F5, null, NOTE.E5, NOTE.C5, NOTE.D5, NOTE.A4,
  NOTE.F4, null, NOTE.A4, NOTE.C5, NOTE.D5, NOTE.E5,
  NOTE.D5, null, NOTE.Bb4, NOTE.G4, NOTE.A4, NOTE.Bb4,
  NOTE.G4, null, NOTE.E4, NOTE.G4, NOTE.C5, NOTE.D5,
  NOTE.E5, null, NOTE.D5, NOTE.C5, NOTE.A4, NOTE.G4,
  NOTE.F4, null,
];

const HOME_FELT_ARPS: Array<number | null> = [
  null, NOTE.A3, NOTE.C4, null, NOTE.F4, null,
  null, NOTE.F3, NOTE.A3, null, NOTE.E4, null,
  null, NOTE.D3, NOTE.F3, null, NOTE.C4, null,
  null, NOTE.G3, NOTE.Bb3, null, NOTE.E4, null,
  null, NOTE.E3, NOTE.G3, null, NOTE.C4, null,
  null, NOTE.C3,
  null, NOTE.A3, NOTE.C4, null, NOTE.G4, null,
  null, NOTE.A3, NOTE.D4, null, NOTE.F4, null,
  null, NOTE.D3, NOTE.Bb3, null, NOTE.F4, null,
  null, NOTE.G3, NOTE.C4, null, NOTE.E4, null,
  null, NOTE.A3, NOTE.D4, null, NOTE.E4, null,
  null, NOTE.G3,
];

// 1B. CHARACTER INTRO OVERTURE ("Archive Crew Overture" - sweeping 64-step nocturnal showcase)
const INTRO_CHORDS: number[][] = [
  [NOTE.D3, NOTE.A3, NOTE.C4, NOTE.F4], // Dm9
  [NOTE.Bb2, NOTE.F3, NOTE.A3, NOTE.D4], // Bbmaj7
  [NOTE.G2, NOTE.D3, NOTE.F3, NOTE.Bb3], // Gm7
  [NOTE.A2, NOTE.E3, NOTE.G3, NOTE.Cs4], // A7sus->A7
  [NOTE.F3, NOTE.C4, NOTE.E4, NOTE.A4], // Fmaj7
  [NOTE.C3, NOTE.G3, NOTE.Bb3, NOTE.E4], // C9sus
  [NOTE.D3, NOTE.A3, NOTE.E4, NOTE.F4], // Dm(add9)
  [NOTE.A2, NOTE.E3, NOTE.A3, NOTE.D4], // A7sus4
];

const INTRO_MELODY: Array<number | null> = [
  NOTE.A4, null, NOTE.F4, null, NOTE.D5, null, NOTE.C5, null,
  NOTE.Bb4, null, NOTE.A4, NOTE.F4, NOTE.G4, null, NOTE.A4, null,
  NOTE.Bb4, null, NOTE.D5, null, NOTE.C5, null, NOTE.Bb4, null,
  NOTE.A4, null, NOTE.G4, NOTE.E4, NOTE.Cs4, null, NOTE.E4, null,
  NOTE.F4, null, NOTE.A4, null, NOTE.C5, null, NOTE.E5, null,
  NOTE.D5, null, NOTE.C5, NOTE.Bb4, NOTE.G4, null, NOTE.C5, null,
  NOTE.A4, null, NOTE.D5, null, NOTE.F5, null, NOTE.E5, null,
  NOTE.D5, null, NOTE.C5, NOTE.A4, NOTE.A4, null, null, null,
];

// 2. BRIEFING ("Dossier Tape Underscore" - gentle D Dorian felt piano under voice)
const BRIEFING_CHORDS: number[][] = [
  [NOTE.D3, NOTE.F3, NOTE.A3, NOTE.E4],
  [NOTE.Bb2, NOTE.D3, NOTE.F3, NOTE.A3],
  [NOTE.G2, NOTE.Bb2, NOTE.D3, NOTE.F3],
  [NOTE.A2, NOTE.D3, NOTE.E3, NOTE.G3],
];

const BRIEFING_BASS: Array<number | null> = [
  NOTE.D2, null, null, null, NOTE.A2, null, null, null,
  NOTE.Bb2, null, null, null, NOTE.F2, null, null, null,
  NOTE.G2, null, null, null, NOTE.D2, null, null, null,
  NOTE.A2, null, null, null, NOTE.E3 * 0.5, null, null, null,
];

const BRIEFING_MELODY: Array<number | null> = [
  NOTE.A4, null, null, NOTE.F4, null, null, NOTE.D4, null,
  null, NOTE.E4, null, NOTE.A4, null, null, null, null,
  NOTE.G4, null, null, NOTE.F4, null, NOTE.D4, null, null,
  NOTE.E4, null, null, null, NOTE.A3, null, null, null,
];

// 3. ARTHUR [1] History & Classics ("Parchment Harpsichord" - D Minor scholarly chamber baroque)
const ARTHUR_HARPSICHORD: Array<number | null> = [
  NOTE.D4, NOTE.F4, NOTE.A4, NOTE.D5, NOTE.Cs4, NOTE.E4, NOTE.A4, NOTE.E5,
  NOTE.D4, NOTE.F4, NOTE.Bb4, NOTE.D5, NOTE.C4, NOTE.E4, NOTE.G4, NOTE.C5,
  NOTE.Bb3, NOTE.D4, NOTE.G4, NOTE.Bb4, NOTE.A3, NOTE.D4, NOTE.F4, NOTE.A4,
  NOTE.G3, NOTE.Bb3, NOTE.E4, NOTE.G4, NOTE.A3, NOTE.Cs4, NOTE.E4, NOTE.A4,
];

const ARTHUR_BASS: Array<number | null> = [
  NOTE.D2, null, null, null, NOTE.A2, null, null, null,
  NOTE.Bb2, null, null, null, NOTE.C3, null, null, null,
  NOTE.G2, null, null, null, NOTE.D2, null, null, null,
  NOTE.E2, null, null, null, NOTE.A2, null, NOTE.Cs3 * 0.5, null,
];

const ARTHUR_CELLO: Array<number | null> = [
  NOTE.A3, null, null, null, null, null, NOTE.G3, null,
  NOTE.F3, null, null, null, NOTE.E3, null, null, null,
  NOTE.D3, null, null, NOTE.F3, null, null, NOTE.A3, null,
  NOTE.G3, null, null, null, NOTE.E3, null, null, null,
];

// 4. MARCUS [2] Civil Engineering ("Ironwork & Warm Brass" - G Dorian steady mechanical builder groove)
const MARCUS_BASS: Array<number | null> = [
  NOTE.G2, null, NOTE.G2, NOTE.D3, null, NOTE.F2, NOTE.G2, null,
  NOTE.Bb2, null, NOTE.F2, NOTE.G2, null, NOTE.C3, NOTE.Bb2, null,
  NOTE.G2, null, NOTE.G2, NOTE.D3, null, NOTE.Eb2, NOTE.F2, null,
  NOTE.C3, null, NOTE.Bb2, NOTE.A2, null, NOTE.F2, NOTE.D2, null,
];

const MARCUS_BRASS: Array<number[] | null> = [
  [NOTE.G3, NOTE.D4], null, null, [NOTE.G3, NOTE.C4],
  null, null, [NOTE.F3, NOTE.C4], null,
  [NOTE.Bb3, NOTE.F4], null, null, null,
  [NOTE.A3, NOTE.D4], null, [NOTE.G3, NOTE.D4], null,
  [NOTE.G3, NOTE.D4], null, null, [NOTE.F3, NOTE.C4],
  null, null, [NOTE.Eb3, NOTE.Bb3], null,
  [NOTE.C3, NOTE.G3, NOTE.C4], null, null, null,
  [NOTE.D3, NOTE.A3, NOTE.D4], null, null, null,
];

// 5. LEO [3] Urban Scout ("Rooftop Pizzicato & Bass" - E Minor agile nocturnal sneaker)
const LEO_BASS: Array<number | null> = [
  NOTE.E2, null, NOTE.G2, null, NOTE.B2, null, NOTE.A2, NOTE.G2,
  NOTE.E2, null, NOTE.D3, null, NOTE.B2, null, NOTE.G2, null,
  NOTE.C3, null, NOTE.B2, null, NOTE.A2, null, NOTE.G2, NOTE.Fs2,
  NOTE.E2, null, NOTE.B2, null, NOTE.E3 * 0.5, null, NOTE.B2, null,
];

const LEO_PIZZ: Array<number | null> = [
  NOTE.E4, null, NOTE.G4, NOTE.B4, null, NOTE.Bb4, NOTE.A4, NOTE.G4,
  null, NOTE.E4, null, NOTE.G4, NOTE.B4, null, NOTE.D5, null,
  NOTE.C5, null, NOTE.B4, NOTE.A4, null, NOTE.G4, NOTE.Fs4, null,
  NOTE.E4, null, null, NOTE.G4, NOTE.Fs4, NOTE.E4, null, null,
];

// 6. MAYA [4] & MINI-ROVER ("Analog Rhodes Telemetry" - C Dorian clean precision synth & bell)
const MAYA_BASS: Array<number | null> = [
  NOTE.C2, null, NOTE.C3, null, NOTE.G2, null, NOTE.Bb2, null,
  NOTE.C2, null, NOTE.Eb3, null, NOTE.D3, null, NOTE.Bb2, null,
  NOTE.Ab2, null, NOTE.Eb3, null, NOTE.G2, null, NOTE.D3, null,
  NOTE.F2, null, NOTE.C3, null, NOTE.G2, null, NOTE.B2, null,
];

const MAYA_RHODES: Array<number[] | null> = [
  [NOTE.C4, NOTE.Eb4, NOTE.G4, NOTE.Bb4], null, null, null,
  null, null, [NOTE.D4, NOTE.F4, NOTE.Bb4], null,
  [NOTE.Eb4, NOTE.G4, NOTE.C5], null, null, null,
  null, null, [NOTE.D4, NOTE.G4, NOTE.Bb4], null,
  [NOTE.Ab3, NOTE.C4, NOTE.Eb4, NOTE.G4], null, null, null,
  null, null, [NOTE.G3, NOTE.B3, NOTE.D4, NOTE.F4], null,
  [NOTE.F3, NOTE.Ab3, NOTE.C4, NOTE.Eb4], null, null, null,
  [NOTE.G3, NOTE.D4, NOTE.F4], null, null, null,
];

const ROVER_MICRO_ARP: Array<number | null> = [
  NOTE.C5, NOTE.Eb5, NOTE.G5, NOTE.Bb4, NOTE.C5, NOTE.G5, NOTE.Eb5, NOTE.C5,
  NOTE.D5, NOTE.F5, NOTE.Bb4, NOTE.D5, NOTE.G5, NOTE.F5, NOTE.D5, NOTE.Bb4,
  NOTE.Ab4, NOTE.C5, NOTE.Eb5, NOTE.G5, NOTE.Eb5, NOTE.C5, NOTE.G4, NOTE.Eb5,
  NOTE.F4, NOTE.G4, NOTE.Bb4, NOTE.D5, NOTE.G5, NOTE.D5, NOTE.Bb4, NOTE.G4,
];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private musicWetSend: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private lastStepTime = 0;

  // Ambient tension bed state
  private ambActive = false;
  private ambHeat = 0;
  private ambGain: GainNode | null = null;
  private ambOscLow: OscillatorNode | null = null;
  private ambOscSub: OscillatorNode | null = null;
  private pulseTimer: number | null = null;
  private hasUserGesture = false;

  // Procedural Music Sequencer state
  private musicMode: MusicMode = 'off';
  private musicHeat = 0;
  private musicStudent: StudentId = 'history';
  private musicRoverActive = false;
  private musicDucked = false;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private musicBar = 0;
  private currentStepMs = 0;
  private currentThemeId = 'off';

  constructor() {
    if (typeof window !== 'undefined') {
      const unlock = () => {
        this.hasUserGesture = true;
        if (this.ambActive && !this.muted && !this.ambGain) {
          this.startAmbienceNodes();
          this.updateAmbienceTone();
        }
        if (this.musicMode !== 'off' && !this.muted) {
          this.syncMusicSequencer();
        }
        window.removeEventListener('pointerdown', unlock);
        window.removeEventListener('keydown', unlock);
      };
      window.addEventListener('pointerdown', unlock, { passive: true });
      window.addEventListener('keydown', unlock, { passive: true });
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.setValueAtTime(-16, this.ctx.currentTime);
        this.compressor.knee.setValueAtTime(18, this.ctx.currentTime);
        this.compressor.ratio.setValueAtTime(4, this.ctx.currentTime);
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(this.muted ? 0 : 0.85, this.ctx.currentTime);

        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.setValueAtTime(this.musicDucked ? 0.24 : 0.92, this.ctx.currentTime);
        this.musicGain.connect(this.masterGain);

        // Warm dual-tap stereo chamber echo bus for atmospheric depth
        this.musicWetSend = this.ctx.createGain();
        this.musicWetSend.gain.setValueAtTime(0.32, this.ctx.currentTime);

        const delayL = this.ctx.createDelay(1.0);
        delayL.delayTime.setValueAtTime(0.24, this.ctx.currentTime);
        const delayR = this.ctx.createDelay(1.0);
        delayR.delayTime.setValueAtTime(0.36, this.ctx.currentTime);

        const wetFilter = this.ctx.createBiquadFilter();
        wetFilter.type = 'lowpass';
        wetFilter.frequency.setValueAtTime(1150, this.ctx.currentTime);

        const feedbackGain = this.ctx.createGain();
        feedbackGain.gain.setValueAtTime(0.24, this.ctx.currentTime);

        const wetReturn = this.ctx.createGain();
        wetReturn.gain.setValueAtTime(0.45, this.ctx.currentTime);

        this.musicWetSend.connect(delayL);
        delayL.connect(delayR);
        delayL.connect(wetFilter);
        delayR.connect(wetFilter);
        wetFilter.connect(feedbackGain);
        feedbackGain.connect(delayL);
        wetFilter.connect(wetReturn);
        wetReturn.connect(this.musicGain);

        this.masterGain.connect(this.compressor);
        this.compressor.connect(this.ctx.destination);
      } catch {
        return null;
      }
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 0.5);
    const buf = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.08 * white) / 1.08;
      data[i] = white * 0.55 + last * 1.4;
    }
    this.noiseBuffer = buf;
    return buf;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.85, now, 0.04);
    }
    if (muted) {
      this.stopAmbience();
      this.stopMusicLoop();
    } else {
      if (this.ambActive) {
        this.startAmbienceNodes();
      }
      if (this.musicMode !== 'off') {
        this.syncMusicSequencer();
      }
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setVoiceDucking(ducked: boolean): void {
    this.musicDucked = ducked;
    if (!this.ctx || !this.musicGain) return;
    const profile = getMusicProfile(
      this.musicMode,
      this.musicHeat,
      this.musicStudent,
      this.musicRoverActive
    );
    const target = (ducked ? 0.24 : 0.92) * (profile.masterLevel || 0.72);
    this.musicGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.16);
  }

  setMusicMode(
    mode: MusicMode,
    heat = 0,
    activeStudent: StudentId = 'history',
    roverActive = false
  ): void {
    this.musicMode = mode;
    this.musicHeat = Math.max(0, Math.min(100, heat));
    this.musicStudent = activeStudent;
    this.musicRoverActive = roverActive;

    if (mode === 'off' || this.muted) {
      this.stopMusicLoop();
      return;
    }

    if (!this.hasUserGesture && !this.ctx) {
      return;
    }

    this.syncMusicSequencer();
  }

  private syncMusicSequencer(): void {
    if (typeof window === 'undefined' || this.muted || this.musicMode === 'off') {
      this.stopMusicLoop();
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;

    const profile = getMusicProfile(
      this.musicMode,
      this.musicHeat,
      this.musicStudent,
      this.musicRoverActive
    );
    if (this.musicGain) {
      const target = (this.musicDucked ? 0.24 : 0.92) * profile.masterLevel;
      this.musicGain.gain.setTargetAtTime(target, ctx.currentTime, 0.18);
    }

    if (
      this.musicTimer !== null &&
      this.currentStepMs === profile.stepIntervalMs &&
      this.currentThemeId === profile.themeId
    ) {
      return;
    }

    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }

    if (this.currentThemeId !== profile.themeId) {
      this.musicStep = 0;
    }
    this.currentThemeId = profile.themeId;
    this.currentStepMs = profile.stepIntervalMs;
    this.runMusicStep();
    this.musicTimer = window.setInterval(() => {
      this.runMusicStep();
    }, profile.stepIntervalMs);
  }

  private stopMusicLoop(): void {
    if (this.musicTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.currentStepMs = 0;
    this.currentThemeId = 'off';
  }

  private playMusicVoice(
    freq: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    filterHz: number,
    attack = 0.015,
    swingDelay = 0,
    sendWet = false
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain || ctx.state !== 'running') return;

    const now = ctx.currentTime + 0.014 + swingDelay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterHz, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + Math.min(attack, duration * 0.35));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    if (sendWet && this.musicWetSend) {
      gain.connect(this.musicWetSend);
    }

    osc.start(now);
    osc.stop(now + duration + 0.04);
  }

  private playFeltKey(freq: number, duration: number, gainPeak: number, swingDelay = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain || ctx.state !== 'running') return;

    const now = ctx.currentTime + 0.014 + swingDelay;
    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    oscA.type = 'sine';
    oscB.type = 'triangle';
    oscA.frequency.setValueAtTime(freq, now);
    oscB.frequency.setValueAtTime(freq * 1.0022, now); // subtle warm chorus detune

    const subMix = ctx.createGain();
    subMix.gain.setValueAtTime(0.32, now);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1450, now);
    filter.frequency.exponentialRampToValueAtTime(620, now + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    oscA.connect(filter);
    oscB.connect(subMix);
    subMix.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    if (this.musicWetSend) {
      gain.connect(this.musicWetSend);
    }

    oscA.start(now);
    oscB.start(now);
    oscA.stop(now + duration + 0.04);
    oscB.stop(now + duration + 0.04);
  }

  private playUprightBass(freq: number, duration: number, gainPeak: number, swingDelay = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain || ctx.state !== 'running') return;

    const now = ctx.currentTime + 0.014 + swingDelay;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq * 1.028, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.024);

    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq, now);

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.55, now);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(340, now);
    filter.frequency.exponentialRampToValueAtTime(180, now + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    sub.connect(subGain);
    subGain.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc.start(now);
    sub.start(now);
    osc.stop(now + duration + 0.04);
    sub.stop(now + duration + 0.04);
  }

  private playMusicBrush(
    gainPeak: number,
    freqHz: number,
    duration = 0.045,
    swingDelay = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain || ctx.state !== 'running') return;

    const now = ctx.currentTime + 0.014 + swingDelay;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freqHz, now);
    filter.Q.setValueAtTime(1.8, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    src.start(now);
    src.stop(now + duration + 0.02);
  }

  // Sparkly celesta / antique music-box chime for Home Screen midnight waltz
  private playCelestaBell(freq: number, duration: number, gainPeak: number, swingDelay = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain || ctx.state !== 'running') return;

    const now = ctx.currentTime + 0.014 + swingDelay;
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    osc.type = 'sine';
    overtone.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    overtone.frequency.setValueAtTime(freq * 2.0, now);

    const overGain = ctx.createGain();
    overGain.gain.setValueAtTime(0.22, now);
    overGain.gain.exponentialRampToValueAtTime(0.02, now + Math.min(0.18, duration * 0.4));

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    overtone.connect(overGain);
    overGain.connect(gain);
    gain.connect(this.musicGain);
    if (this.musicWetSend) {
      gain.connect(this.musicWetSend);
    }

    osc.start(now);
    overtone.start(now);
    osc.stop(now + duration + 0.04);
    overtone.stop(now + duration + 0.04);
  }

  // Crisp scholarly baroque harpsichord pluck for Arthur [1]
  private playHarpsichordPluck(freq: number, duration: number, gainPeak: number, swingDelay = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain || ctx.state !== 'running') return;

    const now = ctx.currentTime + 0.014 + swingDelay;
    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    oscA.type = 'sawtooth';
    oscB.type = 'triangle';
    oscA.frequency.setValueAtTime(freq, now);
    oscB.frequency.setValueAtTime(freq * 2.0, now);

    const oscBGain = ctx.createGain();
    oscBGain.gain.setValueAtTime(0.28, now);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3200, now);
    filter.frequency.exponentialRampToValueAtTime(750, now + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    oscA.connect(filter);
    oscB.connect(oscBGain);
    oscBGain.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    if (this.musicWetSend) {
      gain.connect(this.musicWetSend);
    }

    oscA.start(now);
    oscB.start(now);
    oscA.stop(now + duration + 0.04);
    oscB.stop(now + duration + 0.04);
  }

  // Grounded warm muted brass horn for Marcus [2]
  private playWarmBrass(freq: number, duration: number, gainPeak: number, swingDelay = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain || ctx.state !== 'running') return;

    const now = ctx.currentTime + 0.014 + swingDelay;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq * 0.992, now);
    osc.frequency.linearRampToValueAtTime(freq, now + 0.04);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.linearRampToValueAtTime(980, now + 0.06);
    filter.frequency.exponentialRampToValueAtTime(380, now + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.032);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    if (this.musicWetSend) {
      gain.connect(this.musicWetSend);
    }

    osc.start(now);
    osc.stop(now + duration + 0.04);
  }

  // Agile staccato pizzicato strings for Leo [3]
  private playPizzicato(freq: number, duration: number, gainPeak: number, swingDelay = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain || ctx.state !== 'running') return;

    const now = ctx.currentTime + 0.014 + swingDelay;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq * 1.018, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.018);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1950, now);
    filter.frequency.exponentialRampToValueAtTime(460, now + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    if (this.musicWetSend) {
      gain.connect(this.musicWetSend);
    }

    osc.start(now);
    osc.stop(now + duration + 0.04);
  }

  // Glassy electric Rhodes / clean robotics synth chime for Maya [4] & Mini-Rover
  private playAnalogRhodes(
    freq: number,
    duration: number,
    gainPeak: number,
    swingDelay = 0,
    bellMix = 0.25
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain || ctx.state !== 'running') return;

    const now = ctx.currentTime + 0.014 + swingDelay;
    const carrier = ctx.createOscillator();
    const tine = ctx.createOscillator();
    carrier.type = 'sine';
    tine.type = 'triangle';
    carrier.frequency.setValueAtTime(freq, now);
    tine.frequency.setValueAtTime(freq * 3.0, now);

    const tineGain = ctx.createGain();
    tineGain.gain.setValueAtTime(bellMix, now);
    tineGain.gain.exponentialRampToValueAtTime(0.015, now + 0.09);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    carrier.connect(gain);
    tine.connect(tineGain);
    tineGain.connect(gain);
    gain.connect(this.musicGain);
    if (this.musicWetSend) {
      gain.connect(this.musicWetSend);
    }

    carrier.start(now);
    tine.start(now);
    carrier.stop(now + duration + 0.04);
    tine.stop(now + duration + 0.04);
  }

  // Lush detuned chamber string swell for Home Cover & Character Intro Overture
  private playChamberPad(freq: number, duration: number, gainPeak: number): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain || ctx.state !== 'running') return;

    const now = ctx.currentTime + 0.015;
    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    oscA.type = 'sawtooth';
    oscB.type = 'triangle';
    oscA.frequency.setValueAtTime(freq * 0.997, now);
    oscB.frequency.setValueAtTime(freq * 1.003, now);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(340, now);
    filter.frequency.linearRampToValueAtTime(840, now + Math.min(0.6, duration * 0.35));
    filter.frequency.exponentialRampToValueAtTime(360, now + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.45, duration * 0.3));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    if (this.musicWetSend) {
      gain.connect(this.musicWetSend);
    }

    oscA.start(now);
    oscB.start(now);
    oscA.stop(now + duration + 0.05);
    oscB.stop(now + duration + 0.05);
  }

  private runMusicStep(): void {
    if (this.muted || this.musicMode === 'off') return;
    if (!this.ctx || this.ctx.state !== 'running') return;

    const step64 = this.musicStep % 64;
    const step = this.musicStep % 32;
    const profile = getMusicProfile(
      this.musicMode,
      this.musicHeat,
      this.musicStudent,
      this.musicRoverActive
    );
    const swingDelay = step % 2 === 1 ? 0.013 : 0;

    if (profile.themeId === 'menu') {
      // HOME & COVER: Warm nocturnal chamber waltz with celesta, felt piano & string swells
      if (step % 16 === 0) {
        const chordIdx = (this.musicBar * 2 + (step === 16 ? 1 : 0)) % HOME_CHORDS.length;
        HOME_CHORDS[chordIdx].forEach((freq, idx) => {
          if (idx < 3) {
            this.playChamberPad(freq, 2.75, 0.012);
          } else {
            this.playMusicVoice(freq, 2.6, 'sine', 0.016, 680, 0.32, 0, true);
          }
        });
      }
      const bassNote = HOME_BASS[step64];
      if (bassNote) {
        this.playUprightBass(bassNote, 0.62, 0.072, swingDelay);
      }
      const feltNote = HOME_FELT_ARPS[step64];
      if (feltNote) {
        this.playFeltKey(feltNote, 0.72, 0.025, swingDelay);
      }
      const chimeNote = HOME_CELESTA[step64];
      if (chimeNote) {
        this.playCelestaBell(chimeNote, 1.05, 0.044, swingDelay);
      }
      if (step % 6 === 0) {
        this.playMusicVoice(NOTE.F2, 0.14, 'sine', 0.044, 165, 0.006, 0, false);
      } else if (step % 6 === 2 || step % 6 === 4) {
        this.playMusicBrush(0.012, 2200, 0.038, swingDelay);
      }
    } else if (profile.themeId === 'intro') {
      // 4-CHARACTER INTRO CLIP: Sweeping chamber overture accented by active character's timbre
      if (step % 16 === 0) {
        const chordIdx = (this.musicBar * 2 + (step === 16 ? 1 : 0)) % INTRO_CHORDS.length;
        INTRO_CHORDS[chordIdx].forEach((freq, idx) => {
          if (idx < 3) {
            this.playChamberPad(freq, 2.85, 0.014);
          }
          this.playFeltKey(freq * (idx === 0 ? 1 : 1), 1.4, 0.022, idx * 0.035);
        });
      }
      const bassNote = HOME_BASS[step64] ?? BRIEFING_BASS[step];
      if (bassNote) {
        this.playUprightBass(bassNote, 0.56, 0.074, 0);
      }
      const leadNote = INTRO_MELODY[step64];
      if (leadNote) {
        if (this.musicStudent === 'history') {
          this.playHarpsichordPluck(leadNote, 0.45, 0.028, swingDelay * 0.5);
        } else if (this.musicStudent === 'engineer') {
          this.playWarmBrass(leadNote * 0.5, 0.65, 0.026, swingDelay);
        } else if (this.musicStudent === 'scout') {
          this.playPizzicato(leadNote, 0.34, 0.036, swingDelay);
        } else {
          this.playAnalogRhodes(leadNote, 0.68, 0.028, 0, 0.3);
        }
        this.playCelestaBell(leadNote, 0.85, 0.022, swingDelay);
      }
      if (step % 8 === 0) {
        this.playMusicVoice(NOTE.D2, 0.16, 'sine', 0.048, 170, 0.006, 0, false);
      } else if (step % 4 === 2) {
        this.playMusicBrush(0.014, 2400, 0.038, swingDelay);
      }
    } else if (profile.themeId === 'briefing') {
      // BRIEFING: Soft, unobtrusive felt piano dossier bed
      if (step % 16 === 0) {
        const chordIdx = (this.musicBar * 2 + (step === 16 ? 1 : 0)) % BRIEFING_CHORDS.length;
        BRIEFING_CHORDS[chordIdx].forEach((freq) => {
          this.playMusicVoice(freq, 3.1, 'sine', 0.016, 540, 0.4, 0, true);
        });
      }
      const bassNote = BRIEFING_BASS[step];
      if (bassNote) {
        this.playUprightBass(bassNote, 0.68, 0.06, 0);
      }
      const melodyNote = BRIEFING_MELODY[step];
      if (melodyNote) {
        this.playFeltKey(melodyNote, 0.95, 0.036, swingDelay);
      }
      if (step % 8 === 0) {
        this.playMusicVoice(NOTE.D2, 0.15, 'sine', 0.036, 150, 0.008, 0, false);
      }
    } else {
      // CHARACTER STEALTH THEMES (adapt tempo & tension to Campus Heat)
      const highTension = profile.tensionTier === 2;
      const midTension = profile.tensionTier >= 1;

      if (profile.themeId === 'history') {
        // ARTHUR [1]: Scholarly Neo-Baroque Harpsichord & Chamber Cello (D Minor)
        const bassNote = ARTHUR_BASS[step];
        if (bassNote) {
          this.playUprightBass(bassNote, 0.48, highTension ? 0.08 : 0.072, 0);
        }
        const harpNote = ARTHUR_HARPSICHORD[step];
        if (harpNote && (midTension || step % 2 === 0)) {
          this.playHarpsichordPluck(harpNote, 0.34, 0.032, swingDelay * 0.5);
        }
        const celloNote = ARTHUR_CELLO[step];
        if (celloNote) {
          this.playMusicVoice(celloNote, 1.2, 'sawtooth', 0.02, 540, 0.14, 0, true);
        }
        if (step % 8 === 0) {
          this.playMusicVoice(NOTE.D2, 0.14, 'sine', 0.048, 175, 0.006, 0, false);
        } else if (step % 4 === 2) {
          this.playMusicBrush(midTension ? 0.018 : 0.012, 2300, 0.036, swingDelay);
        }
      } else if (profile.themeId === 'engineer') {
        // MARCUS [2]: Grounded Brass & Mechanical Anvil Groove (G Dorian)
        const bassNote = MARCUS_BASS[step];
        if (bassNote) {
          this.playUprightBass(bassNote, 0.36, highTension ? 0.088 : 0.078, swingDelay);
        }
        const stab = MARCUS_BRASS[step];
        if (stab) {
          stab.forEach((f) => this.playWarmBrass(f, 0.48, 0.028, swingDelay));
        }
        // Tactile steel-wrench & woodblock mechanical rhythm
        if (step % 4 === 0) {
          this.playMusicVoice(88, 0.13, 'sine', 0.06, 185, 0.005, 0, false);
        } else if (step % 4 === 2) {
          this.playMusicVoice(420, 0.045, 'triangle', 0.022, 1600, 0.003, swingDelay, false);
          this.playMusicBrush(0.018, 1450, 0.035, swingDelay);
        } else if (midTension && step % 2 === 1) {
          this.playMusicBrush(0.011, 3100, 0.022, swingDelay);
        }
      } else if (profile.themeId === 'scout') {
        // LEO [3]: Agile Rooftop Pizzicato & Swung Walking Bass (E Minor)
        const bassNote = LEO_BASS[step];
        if (bassNote) {
          this.playUprightBass(bassNote, 0.3, highTension ? 0.086 : 0.076, swingDelay * 1.15);
        }
        const pizzNote = LEO_PIZZ[step];
        if (pizzNote) {
          this.playPizzicato(pizzNote, 0.24, 0.042, swingDelay * 1.15);
        }
        if (step % 4 === 0) {
          this.playMusicVoice(92, 0.11, 'sine', 0.052, 190, 0.004, 0, false);
        } else if (step % 2 === 1) {
          this.playMusicBrush(step % 4 === 3 ? 0.02 : 0.012, 3900, 0.028, swingDelay * 1.15);
        }
      } else {
        // MAYA [4] & MINI-ROVER: Clean Analog Rhodes Telemetry + Rover Micro-Circuit Arpeggio (C Dorian)
        const isRover = profile.themeId === 'rover';
        const bassNote = MAYA_BASS[step];
        if (bassNote) {
          this.playUprightBass(bassNote, 0.38, 0.075, 0);
        }
        const chord = MAYA_RHODES[step];
        if (chord) {
          chord.forEach((f) => this.playAnalogRhodes(f, 0.65, 0.02, 0, 0.2));
        }
        if (isRover) {
          const arpNote = ROVER_MICRO_ARP[step];
          if (arpNote) {
            this.playAnalogRhodes(arpNote, 0.18, 0.028, 0, 0.4);
          }
        } else if (step % 4 === 2) {
          const chime = ROVER_MICRO_ARP[step];
          if (chime) {
            this.playAnalogRhodes(chime, 0.42, 0.026, swingDelay, 0.25);
          }
        }
        if (step % 4 === 0) {
          this.playMusicVoice(78, 0.12, 'sine', 0.052, 170, 0.004, 0, false);
        } else if (step % 2 === 1) {
          this.playMusicBrush(isRover ? 0.015 : 0.01, 4600, 0.02, 0);
        }
      }

      if (highTension && step % 2 === 0) {
        const tensionRoot =
          profile.themeId === 'engineer'
            ? NOTE.G3
            : profile.themeId === 'scout'
              ? NOTE.E3
              : profile.themeId === 'tech' || profile.themeId === 'rover'
                ? NOTE.C3
                : NOTE.D3;
        this.playMusicVoice(tensionRoot, 0.14, 'sawtooth', 0.014, 580, 0.01, 0, true);
      }
    }

    this.musicStep = (this.musicStep + 1) % 64;
    if (this.musicStep % 32 === 0) {
      this.musicBar = (this.musicBar + 1) % 16;
    }
  }

  setAmbience(active: boolean, heat: number): void {
    this.ambActive = active;
    this.ambHeat = Math.max(0, Math.min(100, heat));

    if (!active || this.muted) {
      this.stopAmbience();
      return;
    }

    if (!this.hasUserGesture && !this.ctx) {
      return;
    }

    if (!this.ambGain) {
      this.startAmbienceNodes();
    }
    this.updateAmbienceTone();
  }

  private startAmbienceNodes(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.ambGain) return;

    const now = ctx.currentTime;
    const ambFilter = ctx.createBiquadFilter();
    ambFilter.type = 'lowpass';
    ambFilter.frequency.setValueAtTime(220, now);

    const ambGain = ctx.createGain();
    ambGain.gain.setValueAtTime(0.0001, now);
    ambGain.gain.linearRampToValueAtTime(0.026, now + 0.6);

    const oscLow = ctx.createOscillator();
    oscLow.type = 'triangle';
    oscLow.frequency.setValueAtTime(65.41, now); // C2 warm sub tunnel hum

    const oscSub = ctx.createOscillator();
    oscSub.type = 'sine';
    oscSub.frequency.setValueAtTime(98.0, now); // G2 fifth

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.45, now);

    oscLow.connect(ambFilter);
    oscSub.connect(subGain);
    subGain.connect(ambFilter);
    ambFilter.connect(ambGain);
    ambGain.connect(this.masterGain);

    oscLow.start(now);
    oscSub.start(now);

    this.ambGain = ambGain;
    this.ambOscLow = oscLow;
    this.ambOscSub = oscSub;

    if (this.pulseTimer === null && typeof window !== 'undefined') {
      this.pulseTimer = window.setInterval(() => {
        if (!this.ambActive || this.muted || !this.ctx || this.ctx.state !== 'running') return;
        if (this.ambHeat >= 25) {
          const highAlert = this.ambHeat >= 70;
          this.playTone(highAlert ? 92 : 74, 0.14, 'sine', highAlert ? 0.04 : 0.022, 52, 0, false);
          if (highAlert) {
            this.playTone(138, 0.09, 'triangle', 0.022, 98, 0.16, false);
          }
        }
      }, 900);
    }
  }

  private updateAmbienceTone(): void {
    if (!this.ctx || !this.ambGain || !this.ambOscLow || !this.ambOscSub) return;
    const now = this.ctx.currentTime;
    const tension = this.ambHeat / 100;
    this.ambGain.gain.setTargetAtTime(0.022 + tension * 0.022, now, 0.2);
    this.ambOscLow.frequency.setTargetAtTime(65.41 + tension * 6, now, 0.25);
    this.ambOscSub.frequency.setTargetAtTime(this.ambHeat >= 65 ? 92.5 : 98.0, now, 0.25);
  }

  private stopAmbience(): void {
    if (this.pulseTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.pulseTimer);
      this.pulseTimer = null;
    }
    if (!this.ctx || !this.ambGain) return;
    const now = this.ctx.currentTime;
    const gain = this.ambGain;
    const osc1 = this.ambOscLow;
    const osc2 = this.ambOscSub;
    this.ambGain = null;
    this.ambOscLow = null;
    this.ambOscSub = null;
    try {
      gain.gain.setTargetAtTime(0.0001, now, 0.08);
      osc1?.stop(now + 0.25);
      osc2?.stop(now + 0.25);
    } catch {
      // ignore cleanup errors
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.08,
    freqEnd?: number,
    delay = 0,
    withJitter = true,
    filterHz?: number
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const jitter = withJitter ? 0.94 + Math.random() * 0.12 : 1;

    osc.type = type;
    osc.frequency.setValueAtTime(freq * jitter, now);
    if (freqEnd) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd * jitter), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.014, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    if (filterHz) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterHz, now);
      osc.connect(filter);
      filter.connect(gain);
    } else {
      osc.connect(gain);
    }

    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  private playNoiseBurst(
    duration: number,
    filterType: BiquadFilterType,
    freqHz: number,
    q: number,
    gainPeak: number,
    delay = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freqHz * (0.9 + Math.random() * 0.2), now);
    filter.Q.setValueAtTime(q, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  playUiClick(): void {
    this.playTone(620, 0.045, 'triangle', 0.04, 480);
    this.playNoiseBurst(0.025, 'bandpass', 1800, 2.2, 0.025);
  }

  playBriefingOpen(): void {
    this.playNoiseBurst(0.11, 'bandpass', 1200, 1.1, 0.045, 0);
    this.playTone(220, 0.16, 'sine', 0.05, 293.66, 0.02, false);
    this.playTone(440, 0.18, 'triangle', 0.035, 440, 0.06, false, 1600);
  }

  playDossierClose(): void {
    this.hasUserGesture = true;
    // Soft cardstock brush as folder leaf sweeps across
    this.playNoiseBurst(0.14, 'bandpass', 920, 0.9, 0.06, 0.02);
    // Warm muffled folder cover thump
    this.playTone(138, 0.14, 'triangle', 0.075, 62, 0.21, false, 480);
    this.playNoiseBurst(0.055, 'lowpass', 620, 1.2, 0.065, 0.22);
    // Crisp brass clasp & ink-stamp settle
    this.playTone(540, 0.06, 'sine', 0.038, 390, 0.3, false, 1600);
    this.playNoiseBurst(0.03, 'highpass', 2400, 1.8, 0.025, 0.31);
  }

  playCoverEnter(): void {
    this.hasUserGesture = true;
    const ctx = this.ensureContext();
    if (ctx) {
      [NOTE.D4, NOTE.F4, NOTE.A4, NOTE.E5].forEach((freq, idx) => {
        this.playCelestaBell(freq, 1.2, 0.036, idx * 0.055);
      });
    }
  }

  playTapeStart(): void {
    this.playNoiseBurst(0.045, 'bandpass', 1400, 2.5, 0.06, 0);
    this.playTone(180, 0.07, 'triangle', 0.05, 260, 0.02, false);
    this.playTone(587.33, 0.14, 'sine', 0.045, 587.33, 0.06, false);
  }

  playBeatChime(beatIndex = 0): void {
    const notes = [440, 493.88, 523.25, 659.25];
    const freq = notes[beatIndex % notes.length];
    this.playTone(freq, 0.15, 'sine', 0.038, freq, 0, false, 1800);
    this.playNoiseBurst(0.025, 'highpass', 2800, 2.0, 0.02, 0);
  }

  playTapeStop(): void {
    this.playNoiseBurst(0.04, 'lowpass', 950, 1.8, 0.055, 0);
    this.playTone(260, 0.06, 'triangle', 0.04, 140, 0.01, false);
  }

  playPurchase(): void {
    this.playTone(523.25, 0.09, 'triangle', 0.065, 523.25, 0, false);
    this.playTone(659.25, 0.1, 'triangle', 0.065, 659.25, 0.06, false);
    this.playTone(783.99, 0.18, 'sine', 0.075, 783.99, 0.12, false);
  }

  playFootstep(sprinting: boolean): void {
    const now = performance.now();
    const interval = sprinting ? 195 : 325;
    if (now - this.lastStepTime < interval) return;
    this.lastStepTime = now;
    this.playNoiseBurst(
      sprinting ? 0.055 : 0.045,
      'bandpass',
      sprinting ? 820 : 540,
      1.6,
      sprinting ? 0.055 : 0.032
    );
    this.playTone(sprinting ? 132 : 96, 0.055, 'triangle', sprinting ? 0.048 : 0.026, 54);
  }

  playSwitchStudent(studentId: StudentId = 'history'): void {
    const motifMap: Record<StudentId, [number, number]> = {
      history: [440, 587.33],   // D4-A4-D5 scholarly fifth
      engineer: [293.66, 392],  // G-D grounded brass fourth
      scout: [493.88, 659.25],  // B-E nimble fifth
      tech: [523.25, 783.99],   // C-G clean chime
    };
    const [n1, n2] = motifMap[studentId] ?? motifMap.history;
    this.playTone(n1, 0.065, studentId === 'engineer' ? 'triangle' : 'sine', 0.042, n2);
    this.playNoiseBurst(0.028, 'highpass', 2200, 1.0, 0.018);
  }

  playRoverToggle(deploying = true): void {
    this.playTone(deploying ? 260 : 540, 0.16, 'sawtooth', 0.04, deploying ? 620 : 240, 0, false, 1500);
    this.playTone(deploying ? 780 : 420, 0.09, 'sine', 0.04, deploying ? 960 : 300, 0.06, false);
  }

  playToolClick(): void {
    this.playTone(640, 0.065, 'triangle', 0.055, 860, 0);
    this.playNoiseBurst(0.04, 'bandpass', 2400, 3.0, 0.04, 0.01);
  }

  playPuzzleSolved(): void {
    this.playTone(440, 0.16, 'triangle', 0.065, 440, 0, false);
    this.playTone(554.37, 0.16, 'triangle', 0.065, 554.37, 0.075, false);
    this.playTone(659.25, 0.26, 'sine', 0.08, 659.25, 0.15, false);
    this.playTone(880, 0.3, 'sine', 0.04, 880, 0.2, false);
  }

  playDecoyPing(): void {
    this.playNoiseBurst(0.03, 'highpass', 3000, 2.5, 0.035, 0);
    this.playTone(1046.5, 0.14, 'sine', 0.065, 987.77, 0.01, false);
    this.playTone(1318.5, 0.18, 'sine', 0.055, 1174.66, 0.09, false);
  }

  playGuardCurious(): void {
    this.playTone(310, 0.15, 'triangle', 0.048, 392, 0, true, 1200);
    this.playTone(466, 0.12, 'sine', 0.032, 440, 0.08, true);
  }

  playGuardAlert(): void {
    this.playTone(493.88, 0.16, 'sawtooth', 0.06, 698.46, 0, false, 1750);
    this.playTone(739.99, 0.22, 'sawtooth', 0.05, 587.33, 0.13, false, 1600);
  }

  playCrateBump(): void {
    this.playTone(135, 0.15, 'triangle', 0.11, 46, 0);
    this.playNoiseBurst(0.08, 'lowpass', 750, 1.2, 0.095, 0);
  }

  playPressPass(): void {
    this.playNoiseBurst(0.07, 'bandpass', 1500, 1.4, 0.05, 0);
    this.playTone(523.25, 0.12, 'sine', 0.06, 659.25, 0.02, false);
    this.playTone(783.99, 0.18, 'sine', 0.065, 783.99, 0.1, false);
  }

  playVictory(): void {
    const notes = [392.0, 493.88, 587.33, 783.99, 987.77];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.28, idx % 2 === 0 ? 'triangle' : 'sine', 0.075, n, idx * 0.09, false, 2600);
    });
  }

  playGameOver(): void {
    const notes = [311.13, 277.18, 246.94, 185.0];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.28, 'sawtooth', 0.055, n * 0.94, idx * 0.13, false, 950);
    });
  }
}

export const soundEngine = new SoundEngine();
