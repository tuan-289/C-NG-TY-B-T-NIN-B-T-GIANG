/**
 * VipAudioEngine — Real Vietnamese Multi-Character Voice TTS + Ceremonial SFX Engine.
 *
 * Guarantees REAL audible Vietnamese speech (NEVER English fallback):
 * 1. Primary: Server-side `/api/tts/vi` (verified Vietnamese audio/mpeg) shaped via
 *    Web Audio API per-character vocal profiles (distinct male VIP, crisp sales, deep Chairman).
 * 2. Fallback: Native browser `vi-VN` SpeechSynthesis voices (e.g. NamMinh / HoaiMy) if available.
 * 3. Synchronized non-overlapping queue, real Pause/Resume (never replays completed lines),
 *    Volume control, Mute, Replay, and Web Audio Fireworks + Celebration Fanfare + EV Startup SFX!
 */

import { VipBirthdayMusicMood } from '../types';

export type VipSpeakerId = 'vip' | 'sales' | 'chairman' | 'narrator' | 'celebration' | 'mu_staff';

export interface VipDialogueLine {
  id: string;
  speaker: VipSpeakerId;
  speakerName: string;
  speakerRole: string;
  text: string;
}

export interface VipAudioState {
  currentLine: VipDialogueLine | null;
  isSpeaking: boolean;
  muted: boolean;
  volume: number;
  subtitlesEnabled: boolean;
  engineLabel: string;
  lastError: string;
  musicEnabled: boolean;
  musicVolume: number;
  musicPaused: boolean;
  musicMood: VipBirthdayMusicMood;
  musicPlaying: boolean;
  musicDucked: boolean;
}

interface VoiceProfile {
  detuneCents: number;
  playbackRate: number;
  lowFreq: number;
  lowGain: number;
  midFreq: number;
  midGain: number;
  speechPitch: number;
  speechRate: number;
  preferGender: 'male' | 'female';
}

const SPEAKER_PROFILES: Record<VipSpeakerId, VoiceProfile> = {
  // Lê Trung Hiếu — Giọng nam tiếng Việt tự nhiên, nhịp trò chuyện gọn gàng
  vip: {
    detuneCents: -145,
    playbackRate: 1.13,
    lowFreq: 210,
    lowGain: 3.8,
    midFreq: 1650,
    midGain: 1.6,
    speechPitch: 0.95,
    speechRate: 1.05,
    preferGender: 'male'
  },
  // Nhân viên tư vấn — Giọng tiếng Việt sáng rõ, chuyên nghiệp, tự nhiên
  sales: {
    detuneCents: 65,
    playbackRate: 1.04,
    lowFreq: 260,
    lowGain: -1.4,
    midFreq: 2450,
    midGain: 2.8,
    speechPitch: 1.06,
    speechRate: 1.06,
    preferGender: 'female'
  },
  // Chủ tịch Nguyễn Anh Tuấn — Giọng nam trầm ấm, vui vẻ, tự nhiên, tốc độ bình thường rõ từng chữ
  chairman: {
    detuneCents: -178,
    playbackRate: 1.09,
    lowFreq: 180,
    lowGain: 4.8,
    midFreq: 1450,
    midGain: 2.2,
    speechPitch: 0.91,
    speechRate: 1.0,
    preferGender: 'male'
  },
  // Giọng dẫn chuyện hài hước (dùng cho kết tình huống bất ngờ)
  narrator: {
    detuneCents: -50,
    playbackRate: 1.09,
    lowFreq: 220,
    lowGain: 2.0,
    midFreq: 2000,
    midGain: 2.4,
    speechPitch: 1.02,
    speechRate: 1.05,
    preferGender: 'male'
  },
  // MC Chúc mừng bàn giao xe VIP — Giọng tiếng Việt tươi vui, truyền cảm, tốc độ bình thường
  celebration: {
    detuneCents: 30,
    playbackRate: 1.02,
    lowFreq: 220,
    lowGain: 1.2,
    midFreq: 2300,
    midGain: 2.6,
    speechPitch: 1.06,
    speechRate: 1.01,
    preferGender: 'female'
  },
  // Nhân viên chúc mừng fan Manchester United (Mai Danh Đức) — Giọng nam trẻ trung, hào hứng, vui tươi!
  mu_staff: {
    detuneCents: -72,
    playbackRate: 1.07,
    lowFreq: 215,
    lowGain: 2.2,
    midFreq: 2250,
    midGain: 3.1,
    speechPitch: 1.04,
    speechRate: 1.04,
    preferGender: 'male'
  }
};

// === PUBLIC-DOMAIN "HAPPY BIRTHDAY TO YOU" (1893) POLYPHONIC SCORE IN F MAJOR ===
interface MusicNoteEvent {
  beat: number;
  dur: number;
  freq: number;
  vel: number;
}
interface MusicChordEvent {
  beat: number;
  dur: number;
  bass: number;
  notes: number[];
}

const NOTE_HZ: Record<string, number> = {
  C2: 65.41, G2: 98.0, A2: 110.0, Bb2: 116.54, F2: 87.31,
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, Bb3: 233.08, B3: 246.94,
  C4: 261.63, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, Bb4: 466.16, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0
};

const HAPPY_BIRTHDAY_LOOP_BEATS = 26;
const HAPPY_BIRTHDAY_MELODY: MusicNoteEvent[] = [
  // "Hap-py Birth-day to you"
  { beat: 0.0, dur: 0.72, freq: NOTE_HZ.C4, vel: 0.86 },
  { beat: 0.75, dur: 0.25, freq: NOTE_HZ.C4, vel: 0.78 },
  { beat: 1.0, dur: 0.95, freq: NOTE_HZ.D4, vel: 0.96 },
  { beat: 2.0, dur: 0.95, freq: NOTE_HZ.C4, vel: 0.92 },
  { beat: 3.0, dur: 0.95, freq: NOTE_HZ.F4, vel: 1.0 },
  { beat: 4.0, dur: 1.85, freq: NOTE_HZ.E4, vel: 0.94 },
  // "Hap-py Birth-day to you"
  { beat: 6.0, dur: 0.72, freq: NOTE_HZ.C4, vel: 0.86 },
  { beat: 6.75, dur: 0.25, freq: NOTE_HZ.C4, vel: 0.78 },
  { beat: 7.0, dur: 0.95, freq: NOTE_HZ.D4, vel: 0.96 },
  { beat: 8.0, dur: 0.95, freq: NOTE_HZ.C4, vel: 0.92 },
  { beat: 9.0, dur: 0.95, freq: NOTE_HZ.G4, vel: 1.0 },
  { beat: 10.0, dur: 1.85, freq: NOTE_HZ.F4, vel: 0.96 },
  // "Hap-py Birth-day dear Thầy Hiếu"
  { beat: 12.0, dur: 0.72, freq: NOTE_HZ.C4, vel: 0.88 },
  { beat: 12.75, dur: 0.25, freq: NOTE_HZ.C4, vel: 0.82 },
  { beat: 13.0, dur: 0.95, freq: NOTE_HZ.C5, vel: 1.05 },
  { beat: 14.0, dur: 0.95, freq: NOTE_HZ.A4, vel: 0.98 },
  { beat: 15.0, dur: 0.95, freq: NOTE_HZ.F4, vel: 0.94 },
  { beat: 16.0, dur: 0.95, freq: NOTE_HZ.E4, vel: 0.92 },
  { beat: 17.0, dur: 1.15, freq: NOTE_HZ.D4, vel: 0.9 },
  // "Hap-py Birth-day to you!"
  { beat: 18.25, dur: 0.5, freq: NOTE_HZ.Bb4, vel: 0.94 },
  { beat: 18.75, dur: 0.25, freq: NOTE_HZ.Bb4, vel: 0.88 },
  { beat: 19.0, dur: 0.95, freq: NOTE_HZ.A4, vel: 1.0 },
  { beat: 20.0, dur: 0.95, freq: NOTE_HZ.F4, vel: 0.95 },
  { beat: 21.0, dur: 0.95, freq: NOTE_HZ.G4, vel: 1.0 },
  { beat: 22.0, dur: 2.4, freq: NOTE_HZ.F4, vel: 1.04 },
  // Joyful sparkling turnaround shimmer before smooth loop
  { beat: 24.5, dur: 0.35, freq: NOTE_HZ.A4, vel: 0.55 },
  { beat: 25.0, dur: 0.35, freq: NOTE_HZ.C5, vel: 0.62 },
  { beat: 25.5, dur: 0.4, freq: NOTE_HZ.F5, vel: 0.58 }
];

const HAPPY_BIRTHDAY_CHORDS: MusicChordEvent[] = [
  { beat: 1.0, dur: 3.0, bass: NOTE_HZ.F2, notes: [NOTE_HZ.F3, NOTE_HZ.A3, NOTE_HZ.C4, NOTE_HZ.E4] },
  { beat: 4.0, dur: 3.0, bass: NOTE_HZ.C2, notes: [NOTE_HZ.E3, NOTE_HZ.G3, NOTE_HZ.Bb3, NOTE_HZ.C4] },
  { beat: 7.0, dur: 3.0, bass: NOTE_HZ.C2, notes: [NOTE_HZ.E3, NOTE_HZ.G3, NOTE_HZ.Bb3, NOTE_HZ.D4] },
  { beat: 10.0, dur: 3.0, bass: NOTE_HZ.F2, notes: [NOTE_HZ.F3, NOTE_HZ.A3, NOTE_HZ.C4, NOTE_HZ.E4] },
  { beat: 13.0, dur: 3.0, bass: NOTE_HZ.F2, notes: [NOTE_HZ.F3, NOTE_HZ.A3, NOTE_HZ.C4, NOTE_HZ.Eb4] },
  { beat: 16.0, dur: 3.0, bass: NOTE_HZ.Bb2, notes: [NOTE_HZ.D3, NOTE_HZ.F3, NOTE_HZ.A3, NOTE_HZ.Bb3] },
  { beat: 19.0, dur: 2.0, bass: NOTE_HZ.C2, notes: [NOTE_HZ.F3, NOTE_HZ.A3, NOTE_HZ.C4] },
  { beat: 21.0, dur: 1.0, bass: NOTE_HZ.C2, notes: [NOTE_HZ.E3, NOTE_HZ.G3, NOTE_HZ.Bb3] },
  { beat: 22.0, dur: 3.8, bass: NOTE_HZ.F2, notes: [NOTE_HZ.F3, NOTE_HZ.A3, NOTE_HZ.C4, NOTE_HZ.G4] }
];

// === ORIGINAL COPYRIGHT-CLEAN FOOTBALL STADIUM ANTHEM GROOVE (16 BEATS, C MAJOR) ===
const STADIUM_LOOP_BEATS = 16;
const STADIUM_MELODY: MusicNoteEvent[] = [
  { beat: 0.0, dur: 0.85, freq: NOTE_HZ.G4, vel: 0.9 },
  { beat: 1.0, dur: 0.85, freq: NOTE_HZ.C5, vel: 1.0 },
  { beat: 2.0, dur: 0.85, freq: NOTE_HZ.D5, vel: 0.96 },
  { beat: 3.0, dur: 0.9, freq: NOTE_HZ.E5, vel: 1.05 },
  { beat: 4.0, dur: 0.85, freq: NOTE_HZ.D5, vel: 0.94 },
  { beat: 5.0, dur: 0.85, freq: NOTE_HZ.C5, vel: 0.92 },
  { beat: 6.0, dur: 1.75, freq: NOTE_HZ.G4, vel: 0.95 },
  { beat: 8.0, dur: 0.85, freq: NOTE_HZ.A4, vel: 0.94 },
  { beat: 9.0, dur: 0.85, freq: NOTE_HZ.C5, vel: 0.98 },
  { beat: 10.0, dur: 0.85, freq: NOTE_HZ.D5, vel: 1.0 },
  { beat: 11.0, dur: 0.9, freq: NOTE_HZ.E5, vel: 1.06 },
  { beat: 12.0, dur: 1.75, freq: NOTE_HZ.G5, vel: 1.08 },
  { beat: 14.0, dur: 0.85, freq: NOTE_HZ.E5, vel: 0.96 },
  { beat: 15.0, dur: 0.85, freq: NOTE_HZ.D5, vel: 0.92 }
];
const STADIUM_CHORDS: MusicChordEvent[] = [
  { beat: 0.0, dur: 4.0, bass: NOTE_HZ.C2, notes: [NOTE_HZ.C3, NOTE_HZ.E3, NOTE_HZ.G3, NOTE_HZ.C4] },
  { beat: 4.0, dur: 4.0, bass: NOTE_HZ.G2, notes: [NOTE_HZ.D3, NOTE_HZ.G3, NOTE_HZ.B3, NOTE_HZ.D4] },
  { beat: 8.0, dur: 4.0, bass: NOTE_HZ.A2, notes: [NOTE_HZ.C3, NOTE_HZ.E3, NOTE_HZ.A3, NOTE_HZ.C4] },
  { beat: 12.0, dur: 4.0, bass: NOTE_HZ.F2, notes: [NOTE_HZ.C3, NOTE_HZ.F3, NOTE_HZ.A3, NOTE_HZ.C4] }
];

class VipAudioEngineImpl {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private activeSource: AudioBufferSourceNode | null = null;
  private activeHtmlAudio: HTMLAudioElement | null = null;
  private queue: VipDialogueLine[] = [];
  private completedIds = new Set<string>();
  private lastPlayedBatch: VipDialogueLine[] = [];
  private running = false;
  private paused = false;
  private cancelToken = 0;
  private listeners = new Set<(state: VipAudioState) => void>();
  private pauseResolvers: Array<() => void> = [];
  private audioBufferCache = new Map<string, AudioBuffer>();
  private prefetchingTexts = new Set<string>();

  // Single-track Birthday Music Synthesizer state (mutex token prevents overlapping music!)
  private musicTimerId: number | null = null;
  private musicToken = 0;
  private musicLoopStartTime = 0;
  private musicScheduledUpToBeat = -0.01;
  private musicBpm = 116;

  public state: VipAudioState = {
    currentLine: null,
    isSpeaking: false,
    muted: false,
    volume: 0.9,
    subtitlesEnabled: true,
    engineLabel: 'Tiếng Việt MP3 + Nhạc Sinh Nhật Web Audio',
    lastError: '',
    musicEnabled: true,
    musicVolume: 0.68,
    musicPaused: false,
    musicMood: 'off',
    musicPlaying: false,
    musicDucked: false
  };

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.state.muted ? 0 : this.state.volume;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0;
      this.musicGain.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended' && !this.paused) {
      this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
    this.updateMusicGain(false);
  }

  public subscribe(fn: (state: VipAudioState) => void): () => void {
    this.listeners.add(fn);
    fn({ ...this.state });
    return () => this.listeners.delete(fn);
  }

  private emit() {
    const snap = { ...this.state };
    this.listeners.forEach((fn) => fn(snap));
  }

  private updateMusicGain(emitChange = true) {
    const active =
      !this.state.muted &&
      this.state.musicEnabled &&
      !this.state.musicPaused &&
      !this.paused &&
      this.state.musicMood !== 'off';
    const ducked = active && this.state.isSpeaking;
    const prevDucked = this.state.musicDucked;
    const prevPlaying = this.state.musicPlaying;
    this.state.musicDucked = ducked;
    this.state.musicPlaying = active;

    if (this.musicGain && this.ctx) {
      const target = !active
        ? 0.0001
        : ducked
        ? Math.max(0.02, this.state.musicVolume * 0.16)
        : Math.max(0.02, this.state.musicVolume * 0.72);
      const timeConst = ducked ? 0.16 : 0.36;
      try {
        this.musicGain.gain.setTargetAtTime(target, this.ctx.currentTime, timeConst);
      } catch {
        this.musicGain.gain.value = target;
      }
    }
    if (emitChange && (prevDucked !== ducked || prevPlaying !== active)) {
      this.emit();
    }
  }

  public setMuted(muted: boolean) {
    this.state.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.state.volume, this.ctx.currentTime, 0.04);
    }
    if (this.activeHtmlAudio) {
      this.activeHtmlAudio.volume = muted ? 0 : this.state.volume;
    }
    if (muted && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    this.updateMusicGain(false);
    this.emit();
  }

  public setVolume(vol: number) {
    this.state.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx && !this.state.muted) {
      this.masterGain.gain.setTargetAtTime(this.state.volume, this.ctx.currentTime, 0.04);
    }
    if (this.activeHtmlAudio && !this.state.muted) {
      this.activeHtmlAudio.volume = this.state.volume;
    }
    this.emit();
  }

  public setMusicEnabled(enabled: boolean) {
    this.state.musicEnabled = enabled;
    if (!enabled) {
      this.clearMusicScheduler();
    } else if (this.state.musicMood !== 'off' && !this.state.musicPaused && !this.paused) {
      this.startMusicScheduler(this.state.musicMood);
    }
    this.updateMusicGain(false);
    this.emit();
  }

  public setMusicVolume(vol: number) {
    this.state.musicVolume = Math.max(0, Math.min(1, vol));
    this.updateMusicGain(false);
    this.emit();
  }

  public setMusicPaused(paused: boolean) {
    this.state.musicPaused = paused;
    if (paused) {
      this.clearMusicScheduler();
    } else if (this.state.musicEnabled && this.state.musicMood !== 'off' && !this.paused) {
      this.startMusicScheduler(this.state.musicMood);
    }
    this.updateMusicGain(false);
    this.emit();
  }

  /**
   * Switch single-track Birthday background music cleanly without EVER overlapping two tracks!
   * Automatically ducks when Chairman / staff / VIP speaks and swells smoothly afterward.
   */
  public setBirthdayMusicMood(mood: VipBirthdayMusicMood) {
    if (mood === 'off') {
      this.stopBirthdayMusic();
      return;
    }
    const changed = this.state.musicMood !== mood;
    this.state.musicMood = mood;
    if (this.state.musicEnabled && !this.state.musicPaused && !this.paused) {
      if (changed || this.musicTimerId === null) {
        this.startMusicScheduler(mood);
      }
    }
    this.updateMusicGain(false);
    this.emit();
  }

  public stopBirthdayMusic() {
    this.musicToken += 1;
    this.clearMusicScheduler();
    this.state.musicMood = 'off';
    this.state.musicPlaying = false;
    this.state.musicDucked = false;
    if (this.musicGain && this.ctx) {
      try {
        this.musicGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
      } catch {
        this.musicGain.gain.value = 0;
      }
    }
    this.emit();
  }

  private clearMusicScheduler() {
    if (this.musicTimerId !== null) {
      window.clearInterval(this.musicTimerId);
      this.musicTimerId = null;
    }
  }

  private startMusicScheduler(mood: VipBirthdayMusicMood) {
    if (mood === 'off') return;
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain) return;

    // Strict single-track mutex: stop any prior loop before starting!
    this.clearMusicScheduler();
    this.musicToken += 1;
    const token = this.musicToken;

    this.musicBpm =
      mood === 'gentle'
        ? 96
        : mood === 'upbeat_celebration'
        ? 128
        : mood === 'stadium_anthem'
        ? 122
        : 114;

    const loopBeats = mood === 'stadium_anthem' ? STADIUM_LOOP_BEATS : HAPPY_BIRTHDAY_LOOP_BEATS;
    this.musicLoopStartTime = ctx.currentTime + 0.06;
    this.musicScheduledUpToBeat = -0.01;

    const scheduleTick = () => {
      if (
        token !== this.musicToken ||
        !this.ctx ||
        !this.musicGain ||
        this.paused ||
        this.state.musicPaused ||
        !this.state.musicEnabled ||
        this.state.musicMood === 'off'
      ) {
        return;
      }
      if (this.ctx.state === 'suspended') return;

      const secPerBeat = 60 / this.musicBpm;
      const now = this.ctx.currentTime;
      const lookAheadSec = 0.28;
      let curBeat = (now - this.musicLoopStartTime) / secPerBeat;

      // Wrap cleanly to next loop cycle when finished
      if (curBeat >= loopBeats) {
        const loopsPassed = Math.floor(curBeat / loopBeats);
        this.musicLoopStartTime += loopsPassed * loopBeats * secPerBeat;
        this.musicScheduledUpToBeat -= loopsPassed * loopBeats;
        curBeat -= loopsPassed * loopBeats;
      }

      const horizonBeat = Math.min(loopBeats, curBeat + lookAheadSec / secPerBeat);
      if (horizonBeat <= this.musicScheduledUpToBeat) return;

      const fromBeat = this.musicScheduledUpToBeat;
      this.musicScheduledUpToBeat = horizonBeat;

      const melody = mood === 'stadium_anthem' ? STADIUM_MELODY : HAPPY_BIRTHDAY_MELODY;
      const chords = mood === 'stadium_anthem' ? STADIUM_CHORDS : HAPPY_BIRTHDAY_CHORDS;

      // 1. Schedule Melody Notes (Warm Electric Piano + Shimmer Bell / Organ)
      for (const n of melody) {
        if (n.beat > fromBeat && n.beat <= horizonBeat) {
          const t = this.musicLoopStartTime + n.beat * secPerBeat;
          const durSec = Math.max(0.14, n.dur * secPerBeat * 0.94);
          this.playMusicMelodyNote(t, n.freq, durSec, n.vel, mood);
        }
      }

      // 2. Schedule Rich Chords + Warm Bass
      for (const ch of chords) {
        if (ch.beat > fromBeat && ch.beat <= horizonBeat) {
          const t = this.musicLoopStartTime + ch.beat * secPerBeat;
          const durSec = Math.max(0.4, ch.dur * secPerBeat * 0.95);
          this.playMusicChord(t, ch.bass, ch.notes, durSec, mood);
        }
      }

      // 3. Schedule Light Party / Stadium Percussion on integer beats
      if (mood !== 'gentle') {
        const firstInt = Math.max(0, Math.floor(fromBeat) + 1);
        const lastInt = Math.floor(horizonBeat);
        for (let b = firstInt; b <= lastInt; b++) {
          if (b >= loopBeats) break;
          const t = this.musicLoopStartTime + b * secPerBeat;
          this.playMusicPercussion(t, b, mood);
        }
      }
    };

    scheduleTick();
    this.musicTimerId = window.setInterval(scheduleTick, 85);
  }

  /** Studio-warm Rhodes electric piano + sparkling celesta bell / stadium brass synth */
  private playMusicMelodyNote(
    startTime: number,
    freq: number,
    durSec: number,
    vel: number,
    mood: VipBirthdayMusicMood
  ) {
    if (!this.ctx || !this.musicGain) return;
    const ctx = this.ctx;

    // Warm main voice (Rhodes triangle/sine blend for birthday; bright brassy sawtooth-filtered for stadium)
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filt = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    if (mood === 'gentle') {
      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, startTime);
      osc2.frequency.setValueAtTime(freq * 2, startTime); // delicate music-box bell harmonic
      filt.type = 'lowpass';
      filt.frequency.value = 2600;
    } else if (mood === 'stadium_anthem') {
      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, startTime);
      osc2.frequency.setValueAtTime(freq * 0.5, startTime); // stadium organ octave fullness
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(1900, startTime);
      filt.frequency.exponentialRampToValueAtTime(950, startTime + durSec);
    } else {
      osc1.type = 'triangle';
      osc2.type = 'sine';
      osc1.frequency.setValueAtTime(freq, startTime);
      osc2.frequency.setValueAtTime(freq * 2, startTime); // sparkling celebratory glockenspiel shimmer
      filt.type = 'lowpass';
      filt.frequency.value = mood === 'upbeat_celebration' ? 3600 : 2900;
    }

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.value = mood === 'gentle' ? 0.24 : mood === 'stadium_anthem' ? 0.42 : 0.28;

    const peak = (mood === 'gentle' ? 0.16 : mood === 'upbeat_celebration' ? 0.21 : 0.19) * vel;
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peak, startTime + 0.018);
    gain.gain.exponentialRampToValueAtTime(peak * 0.45, startTime + Math.min(0.24, durSec * 0.5));
    gain.gain.exponentialRampToValueAtTime(0.0006, startTime + durSec + 0.08);

    osc1.connect(filt);
    osc2.connect(overtoneGain);
    overtoneGain.connect(filt);
    filt.connect(gain);
    gain.connect(this.musicGain);

    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(startTime + durSec + 0.12);
    osc2.stop(startTime + durSec + 0.12);
  }

  /** Warm bass + soft polyphonic harmony pad */
  private playMusicChord(
    startTime: number,
    bassFreq: number,
    chordNotes: number[],
    durSec: number,
    mood: VipBirthdayMusicMood
  ) {
    if (!this.ctx || !this.musicGain) return;
    const ctx = this.ctx;

    // Warm upright/electric bass foundation
    const bassOsc = ctx.createOscillator();
    const bassGain = ctx.createGain();
    bassOsc.type = 'triangle';
    bassOsc.frequency.setValueAtTime(bassFreq, startTime);
    const bassPeak = mood === 'gentle' ? 0.11 : mood === 'stadium_anthem' ? 0.2 : 0.16;
    bassGain.gain.setValueAtTime(0.0001, startTime);
    bassGain.gain.linearRampToValueAtTime(bassPeak, startTime + 0.03);
    bassGain.gain.exponentialRampToValueAtTime(0.0008, startTime + durSec);
    bassOsc.connect(bassGain);
    bassGain.connect(this.musicGain);
    bassOsc.start(startTime);
    bassOsc.stop(startTime + durSec + 0.05);

    // Warm harmony pad voicing
    const padFilt = ctx.createBiquadFilter();
    padFilt.type = 'lowpass';
    padFilt.frequency.value = mood === 'gentle' ? 1100 : mood === 'stadium_anthem' ? 1500 : 1400;
    const padGain = ctx.createGain();
    const padPeak = mood === 'gentle' ? 0.036 : mood === 'upbeat_celebration' ? 0.054 : 0.046;
    padGain.gain.setValueAtTime(0.0001, startTime);
    padGain.gain.linearRampToValueAtTime(padPeak, startTime + 0.08);
    padGain.gain.exponentialRampToValueAtTime(0.0006, startTime + durSec + 0.08);
    padFilt.connect(padGain);
    padGain.connect(this.musicGain);

    for (const f of chordNotes) {
      const o = ctx.createOscillator();
      o.type = mood === 'stadium_anthem' ? 'sawtooth' : 'sine';
      o.frequency.setValueAtTime(f, startTime);
      o.connect(padFilt);
      o.start(startTime);
      o.stop(startTime + durSec + 0.1);
    }
  }

  /** Light celebratory kick / brushed tambourine / stadium stomp-clap groove */
  private playMusicPercussion(startTime: number, beatIndex: number, mood: VipBirthdayMusicMood) {
    if (!this.ctx || !this.musicGain) return;
    const ctx = this.ctx;
    const isStadium = mood === 'stadium_anthem';
    const isDownbeat = isStadium ? beatIndex % 4 === 0 || beatIndex % 4 === 2 : beatIndex % 3 === 1;
    const isClapBeat = isStadium ? beatIndex % 4 === 1 || beatIndex % 4 === 3 : beatIndex % 3 === 2 || beatIndex % 3 === 0;

    if (isDownbeat) {
      const kick = ctx.createOscillator();
      const kg = ctx.createGain();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(isStadium ? 128 : 112, startTime);
      kick.frequency.exponentialRampToValueAtTime(42, startTime + 0.12);
      kg.gain.setValueAtTime(isStadium ? 0.22 : mood === 'upbeat_celebration' ? 0.16 : 0.11, startTime);
      kg.gain.exponentialRampToValueAtTime(0.001, startTime + 0.15);
      kick.connect(kg);
      kg.connect(this.musicGain);
      kick.start(startTime);
      kick.stop(startTime + 0.16);
    }

    if (isClapBeat) {
      const len = Math.floor(ctx.sampleRate * 0.055);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.4);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = isStadium ? 1650 : 3800;
      bp.Q.value = isStadium ? 1.1 : 1.8;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(isStadium ? 0.11 : mood === 'upbeat_celebration' ? 0.065 : 0.04, startTime);
      ng.gain.exponentialRampToValueAtTime(0.001, startTime + 0.055);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(this.musicGain);
      src.start(startTime);
    }
  }

  public setSubtitlesEnabled(enabled: boolean) {
    this.state.subtitlesEnabled = enabled;
    this.emit();
  }

  public pause() {
    this.paused = true;
    this.clearMusicScheduler();
    if (this.activeHtmlAudio && !this.activeHtmlAudio.paused) {
      this.activeHtmlAudio.pause();
    }
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => undefined);
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis.speaking) {
      window.speechSynthesis.pause();
    }
    this.updateMusicGain(false);
    this.emit();
  }

  public resume() {
    this.paused = false;
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => undefined);
    }
    if (this.activeHtmlAudio && this.activeHtmlAudio.paused && this.state.isSpeaking) {
      this.activeHtmlAudio.play().catch(() => undefined);
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
    if (this.state.musicEnabled && !this.state.musicPaused && this.state.musicMood !== 'off') {
      this.startMusicScheduler(this.state.musicMood);
    }
    const resolvers = this.pauseResolvers.splice(0);
    resolvers.forEach((r) => r());
    this.updateMusicGain(false);
    this.emit();
  }

  public stopAll(clearCompleted = false, stopMusic = false) {
    this.cancelToken += 1;
    this.queue = [];
    this.paused = false;
    if (clearCompleted) this.completedIds.clear();
    if (stopMusic) {
      this.stopBirthdayMusic();
    }
    if (this.activeSource) {
      try {
        this.activeSource.onended = null;
        this.activeSource.stop();
        this.activeSource.disconnect();
      } catch {
        // ignore
      }
      this.activeSource = null;
    }
    if (this.activeHtmlAudio) {
      try {
        this.activeHtmlAudio.onended = null;
        this.activeHtmlAudio.onerror = null;
        this.activeHtmlAudio.pause();
        this.activeHtmlAudio.src = '';
      } catch {
        // ignore
      }
      this.activeHtmlAudio = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    const resolvers = this.pauseResolvers.splice(0);
    resolvers.forEach((r) => r());
    this.running = false;
    this.state.currentLine = null;
    this.state.isSpeaking = false;
    this.updateMusicGain(false);
    this.emit();
  }

  /** Pre-decode next dialogue line's MP3 in the background so multi-paragraph speeches have ZERO gap! */
  public prefetchText(text: string) {
    const clean = text.trim();
    if (!clean || this.audioBufferCache.has(clean) || this.prefetchingTexts.has(clean)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.prefetchingTexts.add(clean);
    fetch(`/api/tts/vi?text=${encodeURIComponent(clean)}`)
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((arr) => (arr && this.ctx ? this.ctx.decodeAudioData(arr.slice(0)) : null))
      .then((decoded) => {
        if (decoded) this.audioBufferCache.set(clean, decoded);
      })
      .catch(() => undefined)
      .finally(() => {
        this.prefetchingTexts.delete(clean);
      });
  }

  public resetCompleted() {
    this.completedIds.clear();
  }

  private async waitIfPaused(token: number): Promise<boolean> {
    if (token !== this.cancelToken) return false;
    if (!this.paused) return true;
    await new Promise<void>((resolve) => {
      this.pauseResolvers.push(resolve);
    });
    return token === this.cancelToken;
  }

  private async sleepPausable(ms: number, token: number): Promise<boolean> {
    const slice = 80;
    let remaining = ms;
    while (remaining > 0) {
      if (!(await this.waitIfPaused(token))) return false;
      const step = Math.min(slice, remaining);
      await new Promise((r) => setTimeout(r, step));
      if (token !== this.cancelToken) return false;
      if (!this.paused) remaining -= step;
    }
    return token === this.cancelToken;
  }

  /** Queue dialogue lines strictly in order without ever overlapping or repeating completed lines */
  public enqueueDialogue(lines: VipDialogueLine[], opts?: { forceReplay?: boolean; onDone?: () => void }) {
    const toQueue = lines.filter((l) => opts?.forceReplay || !this.completedIds.has(l.id));
    if (toQueue.length === 0) {
      opts?.onDone?.();
      return;
    }
    this.lastPlayedBatch = lines;
    // Interrupt previous batch cleanly if starting a new stage batch
    this.stopAll(false);
    const token = this.cancelToken;
    this.queue = [...toQueue];
    this.processQueue(token, opts?.onDone);
  }

  public replayLastDialogue() {
    if (this.lastPlayedBatch.length === 0) return;
    this.enqueueDialogue(this.lastPlayedBatch, { forceReplay: true });
  }

  private async processQueue(token: number, onDone?: () => void) {
    if (this.running) return;
    this.running = true;

    while (this.queue.length > 0) {
      if (!(await this.waitIfPaused(token))) {
        this.running = false;
        this.updateMusicGain(true);
        return;
      }
      const line = this.queue.shift()!;
      // Pre-fetch next paragraph's Vietnamese MP3 while current line speaks for seamless zero-gap delivery!
      if (this.queue.length > 0) {
        this.prefetchText(this.queue[0].text);
      }

      this.state.currentLine = line;
      this.state.isSpeaking = true;
      this.state.lastError = '';
      this.updateMusicGain(false);
      this.emit();

      await this.playLine(line, token);
      if (token !== this.cancelToken) {
        this.running = false;
        this.updateMusicGain(true);
        return;
      }

      this.completedIds.add(line.id);
      this.state.isSpeaking = false;
      this.updateMusicGain(false);
      this.emit();

      // Crisp natural conversational beat between speakers / paragraphs
      if (!(await this.sleepPausable(190, token))) {
        this.running = false;
        this.updateMusicGain(true);
        return;
      }
    }

    if (token === this.cancelToken) {
      this.state.currentLine = null;
      this.state.isSpeaking = false;
      this.running = false;
      this.updateMusicGain(false);
      this.emit();
      onDone?.();
    }
  }

  private pickNativeVietnameseVoice(preferGender: 'male' | 'female'): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const all = window.speechSynthesis.getVoices() || [];
    const viVoices = all.filter((v) => {
      const lang = (v.lang || '').toLowerCase();
      const name = (v.name || '').toLowerCase();
      return lang === 'vi-vn' || lang.startsWith('vi-') || lang === 'vi' || name.includes('vietnam');
    });
    if (viVoices.length === 0) return null;

    if (preferGender === 'male') {
      const male = viVoices.find((v) => /namminh|nam|an\b|male/i.test(v.name));
      if (male) return male;
    } else {
      const female = viVoices.find((v) => /hoaimy|my\b|linh|female|google/i.test(v.name));
      if (female) return female;
    }
    return viVoices[0];
  }

  private async playLine(line: VipDialogueLine, token: number): Promise<void> {
    const profile = SPEAKER_PROFILES[line.speaker];

    // Always estimate readable subtitle duration if muted so the cinematic movie still paces naturally!
    const estDurationMs = Math.max(2200, Math.min(7200, line.text.length * 64));
    if (this.state.muted) {
      await this.sleepPausable(estDurationMs, token);
      return;
    }

    // Tier 1: If browser has BOTH distinct native Vietnamese neural voices (e.g. Microsoft Edge NamMinh + HoaiMy)
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const all = window.speechSynthesis.getVoices() || [];
      const viVoices = all.filter((v) => (v.lang || '').toLowerCase().startsWith('vi'));
      const hasMale = viVoices.some((v) => /namminh|nam\b|an\b/i.test(v.name));
      const hasFemale = viVoices.some((v) => /hoaimy|linh|nu|female/i.test(v.name));
      if (hasMale && hasFemale) {
        const chosen = this.pickNativeVietnameseVoice(profile.preferGender);
        if (chosen) {
          this.state.engineLabel = `Giọng Neural Trình duyệt (${chosen.name})`;
          this.emit();
          const ok = await this.speakViaBrowserSpeech(line.text, chosen, profile, token);
          if (ok) return;
        }
      }
    }

    // Tier 2 (Primary Cross-Browser Guaranteed Vietnamese Audio): Server /api/tts/vi MP3 + Web Audio Character Vocal EQ/Detune!
    const okServer = await this.speakViaServerMp3(line, profile, token);
    if (okServer) return;

    // Tier 3: Any single native vi-VN browser voice if server unreachable (NEVER English!)
    const anyVi = this.pickNativeVietnameseVoice(profile.preferGender);
    if (anyVi) {
      this.state.engineLabel = `Giọng Tiếng Việt (${anyVi.name})`;
      this.emit();
      await this.speakViaBrowserSpeech(line.text, anyVi, profile, token);
      return;
    }

    // Honest subtitle-timed fallback if completely offline and no vi-VN voice installed
    this.state.lastError = 'Không kết nối được dịch vụ giọng nói tiếng Việt; đang đồng bộ phụ đề tiếng Việt.';
    this.emit();
    await this.sleepPausable(estDurationMs, token);
  }

  private async speakViaServerMp3(line: VipDialogueLine, profile: VoiceProfile, token: number): Promise<boolean> {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return false;

    try {
      let decoded = this.audioBufferCache.get(line.text);
      if (!decoded) {
        const res = await fetch(`/api/tts/vi?text=${encodeURIComponent(line.text)}`);
        if (!res.ok) return false;
        const arr = await res.arrayBuffer();
        if (token !== this.cancelToken) return false;
        decoded = await ctx.decodeAudioData(arr.slice(0));
        this.audioBufferCache.set(line.text, decoded);
      }

      if (!(await this.waitIfPaused(token))) return false;
      if (ctx.state === 'suspended') {
        await ctx.resume().catch(() => undefined);
      }

      const source = ctx.createBufferSource();
      source.buffer = decoded;
      source.playbackRate.value = profile.playbackRate;
      source.detune.value = profile.detuneCents;

      // Vocal formant & tone shaping so Male VIP, Sales Consultant, and Chairman sound distinctly different!
      const lowFilter = ctx.createBiquadFilter();
      lowFilter.type = 'lowshelf';
      lowFilter.frequency.value = profile.lowFreq;
      lowFilter.gain.value = profile.lowGain;

      const midFilter = ctx.createBiquadFilter();
      midFilter.type = 'peaking';
      midFilter.frequency.value = profile.midFreq;
      midFilter.Q.value = 1.2;
      midFilter.gain.value = profile.midGain;

      source.connect(lowFilter);
      lowFilter.connect(midFilter);
      midFilter.connect(this.masterGain);

      this.activeSource = source;
      this.state.engineLabel = 'Tiếng Việt MP3 + Bộ xử lý 3 giọng nhân vật';
      this.emit();

      await new Promise<void>((resolve) => {
        source.onended = () => {
          if (this.activeSource === source) this.activeSource = null;
          try {
            source.disconnect();
            lowFilter.disconnect();
            midFilter.disconnect();
          } catch {
            // ignore
          }
          resolve();
        };
        source.start(0);
      });
      return true;
    } catch {
      // Fallback: direct HTML5 Audio playback from /api/tts/vi so speakers always play Vietnamese MP3!
      return this.speakViaHtmlAudioElement(line, profile, token);
    }
  }

  private async speakViaHtmlAudioElement(line: VipDialogueLine, profile: VoiceProfile, token: number): Promise<boolean> {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return false;
    try {
      const voiceParam = profile.preferGender === 'female' ? 'female_clear' : 'male_leader';
      const url = `/api/tts/vi?text=${encodeURIComponent(line.text)}&voice=${voiceParam}`;
      const audio = new Audio(url);
      audio.volume = this.state.muted ? 0 : this.state.volume;
      audio.playbackRate = Math.max(0.85, Math.min(1.2, profile.speechRate));
      this.activeHtmlAudio = audio;
      this.state.engineLabel = 'Tiếng Việt MP3 (HTML5 Audio)';
      this.emit();

      const ok = await new Promise<boolean>((resolve) => {
        audio.onended = () => {
          if (this.activeHtmlAudio === audio) this.activeHtmlAudio = null;
          resolve(token === this.cancelToken);
        };
        audio.onerror = () => {
          if (this.activeHtmlAudio === audio) this.activeHtmlAudio = null;
          resolve(false);
        };
        audio.play().catch(() => {
          if (this.activeHtmlAudio === audio) this.activeHtmlAudio = null;
          resolve(false);
        });
      });
      return ok;
    } catch {
      return false;
    }
  }

  private speakViaBrowserSpeech(
    text: string,
    voice: SpeechSynthesisVoice,
    profile: VoiceProfile,
    token: number
  ): Promise<boolean> {
    return new Promise((resolve) => {
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.voice = voice;
        u.lang = 'vi-VN';
        u.pitch = profile.speechPitch;
        u.rate = profile.speechRate;
        u.volume = this.state.muted ? 0 : this.state.volume;
        u.onend = () => resolve(token === this.cancelToken);
        u.onerror = () => resolve(false);
        window.speechSynthesis.speak(u);
      } catch {
        resolve(false);
      }
    });
  }

  // === PROCEDURAL CEREMONIAL SFX (Web Audio API — zero external asset failures!) ===

  /** Realistic multi-layered firework rocket whistle + deep boom + crackling sparkles */
  public playFireworkBurst(intensity = 1.0) {
    if (this.state.muted || this.paused) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const t0 = ctx.currentTime;

    // 1. Sub-bass explosion thump
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, t0);
    osc.frequency.exponentialRampToValueAtTime(32, t0 + 0.42);
    oscGain.gain.setValueAtTime(0.36 * intensity, t0);
    oscGain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.55);
    osc.connect(oscGain);
    oscGain.connect(this.masterGain);
    osc.start(t0);
    osc.stop(t0 + 0.58);

    // 2. Sparkling high-frequency crackle noise tail
    const len = Math.floor(ctx.sampleRate * 0.9);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.pow(1 - i / len, 1.8);
      const crackle = Math.random() > 0.92 ? 1.0 : 0.25;
      data[i] = (Math.random() * 2 - 1) * env * crackle;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1800 + Math.random() * 1400;
    bp.Q.value = 0.8;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.24 * intensity, t0 + 0.03);
    nGain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.92);
    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(this.masterGain);
    noise.start(t0 + 0.02);
  }

  /** Luxury Automotive Reveal Celebration Fanfare & Shimmer Chords */
  public playCeremonyFanfare() {
    if (this.state.muted || this.paused) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const chords = [
      { time: 0.0, freqs: [261.63, 329.63, 392.0, 493.88, 587.33], dur: 1.6 }, // Cmaj9
      { time: 1.4, freqs: [349.23, 440.0, 523.25, 659.25], dur: 1.6 }, // Fmaj7
      { time: 2.8, freqs: [392.0, 493.88, 587.33, 659.25], dur: 1.5 }, // G6
      { time: 4.1, freqs: [261.63, 392.0, 523.25, 659.25, 783.99], dur: 2.8 } // Grand C major finale
    ];

    for (const ch of chords) {
      for (const freq of ch.freqs) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + ch.time);
        gain.gain.setValueAtTime(0.0001, now + ch.time);
        gain.gain.linearRampToValueAtTime(0.048, now + ch.time + 0.14);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + ch.time + ch.dur);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now + ch.time);
        osc.stop(now + ch.time + ch.dur + 0.05);
      }
    }
  }

  /** Cheerful sparkle arpeggio + gentle celebratory applause for the Special Delivery Greeting */
  public playCelebrationApplauseAndSparkle() {
    if (this.state.muted || this.paused) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    // 1. Bright golden-cyan celebratory chime arpeggio
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.065;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.065, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.65);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.7);
    });

    // 2. Soft celebratory crowd applause texture (gentle level so Vietnamese voice stays 100% clear)
    for (let c = 0; c < 14; c++) {
      const t = now + 0.15 + c * 0.14 + Math.random() * 0.05;
      const len = Math.floor(ctx.sampleRate * 0.065);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1100 + Math.random() * 900;
      bp.Q.value = 1.4;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.055, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
      noise.connect(bp);
      bp.connect(ng);
      ng.connect(this.masterGain);
      noise.start(t);
    }
  }

  /** Futuristic EV Power-On Chime when Lê Trung Hiếu starts the purchased vehicle */
  public playEvStartSound() {
    if (this.state.muted || this.paused) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    // Ascending electric chime
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.09);
      g.gain.setValueAtTime(0.0001, now + i * 0.09);
      g.gain.linearRampToValueAtTime(0.09, now + i * 0.09 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.55);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.6);
    });

    // Subtle futuristic EV inverter hum sweep
    const hum = ctx.createOscillator();
    const hg = ctx.createGain();
    hum.type = 'sine';
    hum.frequency.setValueAtTime(95, now + 0.25);
    hum.frequency.exponentialRampToValueAtTime(210, now + 1.8);
    hg.gain.setValueAtTime(0.0001, now + 0.25);
    hg.gain.linearRampToValueAtTime(0.055, now + 0.7);
    hg.gain.exponentialRampToValueAtTime(0.001, now + 2.2);
    hum.connect(hg);
    hg.connect(this.masterGain);
    hum.start(now + 0.25);
    hum.stop(now + 2.25);
  }

  /** Playful cartoon warning alert beeps right before the comedy gag */
  public playComedyWarningBeep() {
    if (this.state.muted || this.paused) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    [0, 0.24, 0.48].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(760 + idx * 140, now + offset);
      osc.frequency.exponentialRampToValueAtTime(520 + idx * 120, now + offset + 0.16);
      g.gain.setValueAtTime(0.001, now + offset);
      g.gain.linearRampToValueAtTime(0.16, now + offset + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.19);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now + offset);
      osc.stop(now + offset + 0.2);
    });

    // Comedic downward cartoon slide whistle at the end
    const slide = ctx.createOscillator();
    const sg = ctx.createGain();
    slide.type = 'sine';
    slide.frequency.setValueAtTime(1180, now + 0.72);
    slide.frequency.exponentialRampToValueAtTime(310, now + 1.18);
    sg.gain.setValueAtTime(0.001, now + 0.72);
    sg.gain.linearRampToValueAtTime(0.12, now + 0.76);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 1.22);
    slide.connect(sg);
    sg.connect(this.masterGain);
    slide.start(now + 0.72);
    slide.stop(now + 1.25);
  }

  /** Stylized funny cartoon pop/boom + comic spring boing (lighthearted, zero horror!) */
  public playCartoonExplosionSfx() {
    if (this.state.muted || this.paused) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const t0 = ctx.currentTime;

    // 1. Punchy cartoon "POOF-BOOM!" bass pop
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(180, t0);
    osc.frequency.exponentialRampToValueAtTime(42, t0 + 0.36);
    og.gain.setValueAtTime(0.38, t0);
    og.gain.exponentialRampToValueAtTime(0.001, t0 + 0.48);
    osc.connect(og);
    og.connect(this.masterGain);
    osc.start(t0);
    osc.stop(t0 + 0.5);

    // 2. Soft bright comic smoke puff whoosh
    const len = Math.floor(ctx.sampleRate * 0.75);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.6);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2200, t0);
    lp.frequency.exponentialRampToValueAtTime(380, t0 + 0.7);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.24, t0);
    ng.gain.exponentialRampToValueAtTime(0.001, t0 + 0.74);
    noise.connect(lp);
    lp.connect(ng);
    ng.connect(this.masterGain);
    noise.start(t0);

    // 3. Hilarious cartoon spring "BOING!" bounce right after the pop!
    const boing = ctx.createOscillator();
    const bg = ctx.createGain();
    boing.type = 'sawtooth';
    boing.frequency.setValueAtTime(190, t0 + 0.24);
    boing.frequency.linearRampToValueAtTime(520, t0 + 0.42);
    boing.frequency.linearRampToValueAtTime(260, t0 + 0.58);
    boing.frequency.linearRampToValueAtTime(430, t0 + 0.72);
    const blp = ctx.createBiquadFilter();
    blp.type = 'lowpass';
    blp.frequency.value = 1400;
    bg.gain.setValueAtTime(0.001, t0 + 0.24);
    bg.gain.linearRampToValueAtTime(0.11, t0 + 0.28);
    bg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.85);
    boing.connect(blp);
    blp.connect(bg);
    bg.connect(this.masterGain);
    boing.start(t0 + 0.24);
    boing.stop(t0 + 0.88);
  }

  /** Classic humorous cartoon "Wah-Wah-Waaah" comedy brass gag + cheerful chime */
  public playComedyPunchlineSfx() {
    if (this.state.muted || this.paused) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const notes = [
      { start: 0.0, dur: 0.26, f0: 311.13, f1: 302 }, // Eb4
      { start: 0.28, dur: 0.26, f0: 293.66, f1: 285 }, // D4
      { start: 0.56, dur: 0.26, f0: 277.18, f1: 268 }, // Db4
      { start: 0.84, dur: 0.72, f0: 261.63, f1: 238 }  // C4 comic wobble drop!
    ];

    for (const n of notes) {
      const osc = ctx.createOscillator();
      const filt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(n.f0, now + n.start);
      osc.frequency.linearRampToValueAtTime(n.f1, now + n.start + n.dur);
      filt.type = 'bandpass';
      filt.frequency.value = 920;
      filt.Q.value = 2.0;
      g.gain.setValueAtTime(0.001, now + n.start);
      g.gain.linearRampToValueAtTime(0.14, now + n.start + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + n.start + n.dur);
      osc.connect(filt);
      filt.connect(g);
      g.connect(this.masterGain);
      osc.start(now + n.start);
      osc.stop(now + n.start + n.dur + 0.04);
    }
  }

  /** Natural gentle breath whoosh + warm magical sparkle when Thầy Hiếu blows out the birthday candles */
  public playCandleBlowSfx() {
    if (this.state.muted || this.paused) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const t0 = ctx.currentTime;

    // 1. Soft airy breath whoosh
    const len = Math.floor(ctx.sampleRate * 1.15);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const u = i / len;
      const env = Math.sin(u * Math.PI) * Math.pow(1 - u * 0.5, 1.2);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(680, t0);
    bp.frequency.exponentialRampToValueAtTime(340, t0 + 1.1);
    bp.Q.value = 1.6;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.18, t0);
    ng.gain.exponentialRampToValueAtTime(0.001, t0 + 1.15);
    noise.connect(bp);
    bp.connect(ng);
    ng.connect(this.masterGain);
    noise.start(t0);

    // 2. Magical descending-then-ascending chime glissando as candles turn into wish smoke
    [783.99, 987.77, 1174.66, 1567.98].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const st = t0 + 0.55 + i * 0.09;
      osc.frequency.setValueAtTime(freq, st);
      g.gain.setValueAtTime(0.0001, st);
      g.gain.linearRampToValueAtTime(0.055, st + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0006, st + 0.55);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(st);
      osc.stop(st + 0.6);
    });
  }

  /** Energetic football stadium cheer + crisp referee celebration whistle for the Manchester United tribute */
  public playStadiumCheerSfx() {
    if (this.state.muted || this.paused) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const t0 = ctx.currentTime;

    // 1. Crisp celebratory whistle trill
    const whistle = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const wg = ctx.createGain();
    whistle.type = 'sine';
    whistle.frequency.setValueAtTime(2850, t0);
    lfo.frequency.value = 34;
    lfoGain.gain.value = 140;
    lfo.connect(lfoGain);
    lfoGain.connect(whistle.frequency);
    wg.gain.setValueAtTime(0.001, t0);
    wg.gain.linearRampToValueAtTime(0.09, t0 + 0.04);
    wg.gain.setValueAtTime(0.08, t0 + 0.36);
    wg.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.52);
    whistle.connect(wg);
    wg.connect(this.masterGain);
    whistle.start(t0);
    lfo.start(t0);
    whistle.stop(t0 + 0.55);
    lfo.stop(t0 + 0.55);

    // 2. Warm stadium crowd roar swell
    const len = Math.floor(ctx.sampleRate * 2.2);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const u = i / len;
      const swell = Math.sin(u * Math.PI);
      d[i] = (Math.random() * 2 - 1) * swell;
    }
    const roar = ctx.createBufferSource();
    roar.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 920;
    bp.Q.value = 0.7;
    const rg = ctx.createGain();
    rg.gain.setValueAtTime(0.001, t0 + 0.12);
    rg.gain.linearRampToValueAtTime(0.11, t0 + 0.65);
    rg.gain.exponentialRampToValueAtTime(0.001, t0 + 2.3);
    roar.connect(bp);
    bp.connect(rg);
    rg.connect(this.masterGain);
    roar.start(t0 + 0.12);
  }

  /** Crisp camera shutter click & flash ping during the souvenir group photo finale */
  public playCameraShutterFlashSfx() {
    if (this.state.muted || this.paused) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const t0 = ctx.currentTime;

    // Two rapid mechanical DSLR shutter clicks
    [0, 0.065].forEach((off) => {
      const len = Math.floor(ctx.sampleRate * 0.032);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.0);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1800;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.16, t0 + off);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + off + 0.032);
      src.connect(hp);
      hp.connect(g);
      g.connect(this.masterGain!);
      src.start(t0 + off);
    });

    // Subtle flash capacitor chime
    const ping = ctx.createOscillator();
    const pg = ctx.createGain();
    ping.type = 'sine';
    ping.frequency.setValueAtTime(1760, t0 + 0.08);
    ping.frequency.exponentialRampToValueAtTime(2480, t0 + 0.22);
    pg.gain.setValueAtTime(0.035, t0 + 0.08);
    pg.gain.exponentialRampToValueAtTime(0.0005, t0 + 0.28);
    ping.connect(pg);
    pg.connect(this.masterGain);
    ping.start(t0 + 0.08);
    ping.stop(t0 + 0.3);
  }
}

export const vipAudioEngine = new VipAudioEngineImpl();
