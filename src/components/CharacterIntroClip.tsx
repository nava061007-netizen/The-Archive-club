import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  FastForward,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { soundEngine } from '../game/audio';
import { buildIntroClipBeats, getIntroBeatAtRatio } from '../game/intro';
import { StudentId } from '../game/types';
import { INTRO_VOICE_SCRIPT } from '../game/voice-scripts';
import { RoleIcon } from './SvgIcons';

interface CharacterIntroClipProps {
  muted: boolean;
  onComplete: () => void;
  onSkip: () => void;
  onToggleMute: () => void;
  onSpotlightChange?: (studentId: StudentId) => void;
}

let introAudioUrlCache: string | null = null;
let introAudioInFlight: Promise<string> | null = null;

function base64ToWavObjectUrl(base64: string, mimeType: string): string {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType || 'audio/wav' });
  return URL.createObjectURL(blob);
}

export async function getOrFetchIntroAudioUrl(signal?: AbortSignal): Promise<string> {
  if (introAudioUrlCache) return introAudioUrlCache;
  if (!introAudioInFlight) {
    introAudioInFlight = fetch('/api/intro-voice', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
    })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`Intro voice unavailable (${res.status})`);
        }
        const data = (await res.json()) as { audioBase64?: string; mimeType?: string };
        if (!data.audioBase64) {
          throw new Error('Intro audio cover returned empty payload');
        }
        const url = base64ToWavObjectUrl(data.audioBase64, data.mimeType || 'audio/wav');
        introAudioUrlCache = url;
        return url;
      })
      .finally(() => {
        introAudioInFlight = null;
      });
  }
  return introAudioInFlight;
}

export function prefetchIntroVoice(): void {
  if (typeof window === 'undefined' || introAudioUrlCache || introAudioInFlight) return;
  void getOrFetchIntroAudioUrl().catch(() => {});
}

function pickSoftMaleVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  try {
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return null;
    const preferredMale = voices.find(
      (v) =>
        v.lang.toLowerCase().startsWith('en') &&
        /daniel|arthur|oliver|ryan|matthew|guy|alex|fred|george|google uk english male/i.test(v.name)
    );
    const anyNaturalEn = voices.find(
      (v) => v.lang.toLowerCase().startsWith('en') && /natural|google|enhanced/i.test(v.name)
    );
    return (
      preferredMale ??
      anyNaturalEn ??
      voices.find((v) => v.lang.toLowerCase().startsWith('en')) ??
      voices[0]
    );
  } catch {
    return null;
  }
}

const CharacterStageAnimation: React.FC<{ studentId: StudentId | 'crew'; accentColor: string }> = ({
  studentId,
  accentColor,
}) => {
  const labelMap: Record<StudentId | 'crew', string> = {
    crew: 'Active Rig · Coordinated Four-Point Formation',
    history: 'Active Rig · Brass Cipher Lens & Press Seal',
    engineer: 'Active Rig · Acoustic Stud-Finder & Valve Wrench',
    scout: 'Active Rig · Duct Grapple & Wind-Up Decoy',
    tech: 'Active Rig · Tracked Mini-Rover Telemetry',
  };

  return (
    <div
      data-testid={`intro-anim-${studentId}`}
      className="rounded-lg border border-[#222d3a] bg-[#0e151e]/90 px-3.5 py-2.5 overflow-hidden"
    >
      <div className="flex items-center justify-between text-[11px] font-mono-num text-[#9aa6b5] mb-1.5">
        <span>{labelMap[studentId]}</span>
        <span style={{ color: accentColor }}>LIVE RIG</span>
      </div>

      <svg
        viewBox="0 0 260 56"
        className="w-full h-14 overflow-visible"
        aria-hidden="true"
      >
        {studentId === 'crew' && (
          <g>
            <line x1="20" y1="28" x2="240" y2="28" stroke="#222e3d" strokeWidth="1.5" strokeDasharray="4 4" />
            <g className="intro-astrolabe-spin">
              <circle cx="48" cy="28" r="16" fill="none" stroke="#d4a259" strokeWidth="1.2" strokeDasharray="6 4" opacity="0.8" />
              <circle cx="48" cy="28" r="10" fill="none" stroke="#f5c469" strokeWidth="1" opacity="0.55" />
            </g>
            {[
              { x: 48, color: '#d4a259', label: '1' },
              { x: 102, color: '#e69553', label: '2' },
              { x: 156, color: '#62c48c', label: '3' },
              { x: 210, color: '#6ec4db', label: '4' },
            ].map((node, idx) => (
              <g key={node.label}>
                <circle
                  cx={node.x}
                  cy="28"
                  r="11"
                  fill="none"
                  stroke={node.color}
                  strokeWidth="1.2"
                  className="intro-sonar-ring"
                  style={{ animationDelay: `${idx * 350}ms` }}
                />
                <circle cx={node.x} cy="28" r="7" fill="#131c26" stroke={node.color} strokeWidth="1.5" />
                <text
                  x={node.x}
                  y="31.5"
                  textAnchor="middle"
                  fill={node.color}
                  fontSize="9"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="700"
                >
                  {node.label}
                </text>
              </g>
            ))}
          </g>
        )}

        {studentId === 'history' && (
          <g>
            <rect x="18" y="10" width="224" height="36" rx="4" fill="#131b25" stroke="#263342" strokeWidth="1" />
            <text x="32" y="32" fill="#7f8c9d" fontSize="10" fontFamily="Fraunces, serif" letterSpacing="2">
              VERITAS · CLAVIS · IV
            </text>
            <g className="intro-astrolabe-spin">
              <circle cx="198" cy="28" r="15" fill="none" stroke="#d4a259" strokeWidth="1.2" strokeDasharray="5 3" />
            </g>
            <g className="intro-blueprint-scan">
              <circle cx="52" cy="28" r="13" fill="#d4a259" fillOpacity="0.16" stroke="#f5c469" strokeWidth="1.6" />
              <line x1="61" y1="37" x2="70" y2="46" stroke="#f5c469" strokeWidth="2.5" strokeLinecap="round" />
            </g>
          </g>
        )}

        {studentId === 'engineer' && (
          <g>
            {/* Masonry wall cross-section + hollow void reveal */}
            <rect x="18" y="11" width="160" height="34" rx="4" fill="#151d26" stroke="#2c3948" strokeWidth="1.2" />
            <line x1="58" y1="11" x2="58" y2="45" stroke="#232f3d" strokeWidth="1" />
            <line x1="98" y1="11" x2="98" y2="45" stroke="#232f3d" strokeWidth="1" />
            <line x1="138" y1="11" x2="138" y2="45" stroke="#232f3d" strokeWidth="1" />
            {/* Hollow latch sonar target */}
            <circle cx="118" cy="28" r="9" fill="none" stroke="#e69553" strokeWidth="1.4" className="intro-sonar-ring" />
            <circle cx="118" cy="28" r="4" fill="#e69553" />
            {/* Moving acoustic scan beam */}
            <g className="intro-blueprint-scan">
              <rect x="26" y="9" width="14" height="38" rx="2" fill="#e69553" fillOpacity="0.24" />
              <line x1="33" y1="7" x2="33" y2="49" stroke="#f7b377" strokeWidth="1.8" />
            </g>
            {/* Pivoting copper shoring wrench */}
            <g transform="translate(216 28)">
              <circle cx="0" cy="0" r="16" fill="#131c26" stroke="#e69553" strokeWidth="1.2" strokeOpacity="0.55" />
              <g className="intro-wrench-pivot">
                <line x1="-8" y1="8" x2="7" y2="-7" stroke="#f5b378" strokeWidth="3.2" strokeLinecap="round" />
                <circle cx="8" cy="-8" r="4.2" fill="none" stroke="#f5b378" strokeWidth="2.2" />
              </g>
            </g>
          </g>
        )}

        {studentId === 'scout' && (
          <g>
            {/* Maintenance vent tunnel */}
            <rect x="16" y="14" width="152" height="28" rx="5" fill="#111a21" stroke="#2b4238" strokeWidth="1.3" />
            <line x1="22" y1="28" x2="162" y2="28" stroke="#1e3129" strokeWidth="1.2" strokeDasharray="5 4" />
            {/* Sweeping CCTV cone above vent */}
            <g className="briefing-sensor-sweep" style={{ transformOrigin: '92px 6px' }}>
              <polygon points="92,6 68,26 116,26" fill="#ef4444" fillOpacity="0.16" />
            </g>
            {/* Nimble emerald scout gliding through vent */}
            <g className="intro-vent-glide">
              <circle cx="34" cy="28" r="7" fill="#62c48c" />
              <circle cx="37" cy="28" r="2.2" fill="#e7fff1" />
            </g>
            {/* Wind-up acoustic decoy waves */}
            <g transform="translate(214 28)">
              <circle cx="0" cy="0" r="11" fill="none" stroke="#62c48c" strokeWidth="1.4" className="intro-decoy-wave" />
              <circle
                cx="0"
                cy="0"
                r="11"
                fill="none"
                stroke="#62c48c"
                strokeWidth="1.2"
                className="intro-decoy-wave"
                style={{ animationDelay: '900ms' }}
              />
              <circle cx="0" cy="0" r="5.5" fill="#172a22" stroke="#62c48c" strokeWidth="1.6" />
              <circle cx="0" cy="0" r="2" fill="#a7f3d0" />
            </g>
          </g>
        )}

        {studentId === 'tech' && (
          <g>
            {/* Floor grate lane */}
            <rect x="16" y="16" width="164" height="26" rx="4" fill="#101922" stroke="#2c4452" strokeWidth="1.2" />
            {[36, 56, 76, 96, 116, 136, 156].map((gx) => (
              <line key={gx} x1={gx} y1="16" x2={gx} y2="42" stroke="#223744" strokeWidth="1.5" />
            ))}
            {/* Rolling Mini-Rover */}
            <g className="intro-rover-crawl">
              <polygon points="48,29 82,19 82,39" fill="#6ec4db" fillOpacity="0.22" />
              <rect x="26" y="21" width="22" height="16" rx="3" fill="#213946" stroke="#6ec4db" strokeWidth="1.5" />
              <rect x="28" y="19" width="18" height="3" rx="1" fill="#89ddf2" />
              <rect x="28" y="36" width="18" height="3" rx="1" fill="#89ddf2" />
              <circle cx="44" cy="29" r="2.2" fill="#e0f7ff" />
            </g>
            {/* Telemetry transceiver antenna */}
            <g transform="translate(216 32)">
              <circle cx="0" cy="-6" r="10" fill="none" stroke="#6ec4db" strokeWidth="1.3" className="intro-telemetry-wave" />
              <circle
                cx="0"
                cy="-6"
                r="16"
                fill="none"
                stroke="#6ec4db"
                strokeWidth="1.1"
                className="intro-telemetry-wave"
                style={{ animationDelay: '600ms' }}
              />
              <line x1="0" y1="10" x2="0" y2="-6" stroke="#89ddf2" strokeWidth="2.2" strokeLinecap="round" />
              <circle cx="0" cy="-6" r="3" fill="#89ddf2" />
            </g>
          </g>
        )}
      </svg>
    </div>
  );
};

export const CharacterIntroClip: React.FC<CharacterIntroClipProps> = ({
  muted,
  onComplete,
  onSkip,
  onToggleMute,
  onSpotlightChange,
}) => {
  const beats = useMemo(() => buildIntroClipBeats(), []);
  const [activeBeatIndex, setActiveBeatIndex] = useState(0);
  const [portraitFailed, setPortraitFailed] = useState<Record<string, boolean>>({});
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);
  const [voiceLoading, setVoiceLoading] = useState(false);
  const [usingFallbackVoice, setUsingFallbackVoice] = useState(false);
  const [clipProgress, setClipProgress] = useState(0);
  const [clipFinished, setClipFinished] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const syncIntervalRef = useRef<number | null>(null);
  const keepAliveRef = useRef<number | null>(null);
  const autoAdvanceTimerRef = useRef<number | null>(null);
  const sessionRef = useRef(0);
  const prevBeatRef = useRef(-1);
  const manualFloorRatioRef = useRef(0);
  const manualLockUntilRef = useRef(0);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const onSpotlightChangeRef = useRef(onSpotlightChange);
  onSpotlightChangeRef.current = onSpotlightChange;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const activeBeatIndexRef = useRef(activeBeatIndex);
  activeBeatIndexRef.current = activeBeatIndex;

  const stopPlayback = useCallback((duckOff = true) => {
    sessionRef.current += 1;
    setPlaying(false);
    setVoiceLoading(false);
    if (duckOff) {
      soundEngine.setVoiceDucking(false);
    }

    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }

    if (syncIntervalRef.current !== null && typeof window !== 'undefined') {
      window.clearInterval(syncIntervalRef.current);
      syncIntervalRef.current = null;
    }

    if (keepAliveRef.current !== null && typeof window !== 'undefined') {
      window.clearInterval(keepAliveRef.current);
      keepAliveRef.current = null;
    }

    if (autoAdvanceTimerRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }

    if (audioRef.current) {
      try {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
        audioRef.current.onended = null;
        audioRef.current.onerror = null;
      } catch {
        // ignore cleanup
      }
      audioRef.current = null;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }, []);

  // Notify adaptive overture when spotlight character changes
  useEffect(() => {
    const beat = beats[activeBeatIndex] ?? beats[0];
    const spotlightStudent: StudentId = beat.studentId === 'crew' ? 'history' : beat.studentId;
    onSpotlightChangeRef.current?.(spotlightStudent);

    if (prevBeatRef.current !== activeBeatIndex) {
      if (prevBeatRef.current !== -1 && beat.studentId !== 'crew' && !mutedRef.current) {
        soundEngine.playSwitchStudent(beat.studentId);
      }
      prevBeatRef.current = activeBeatIndex;
    }
  }, [activeBeatIndex, beats]);

  const finishClipAndAdvance = useCallback(() => {
    stopPlayback(true);
    setClipProgress(1);
    setClipFinished(true);
    autoAdvanceTimerRef.current = window.setTimeout(() => {
      onCompleteRef.current();
    }, 1100);
  }, [stopPlayback]);

  // Smooth timed + optional SpeechSynthesis fallback if studio TTS key isn't available
  const startFallbackClip = useCallback(
    (startIndex = 0) => {
      stopPlayback(false);
      const session = sessionRef.current + 1;
      sessionRef.current = session;
      setUsingFallbackVoice(true);
      setClipFinished(false);
      setPaused(false);
      setPlaying(true);

      const startBeat = beats[startIndex] ?? beats[0];
      const totalDurationMs = 20000;
      const startOffsetRatio = startBeat.startRatio;
      const startedAt = performance.now() - startOffsetRatio * totalDurationMs;
      setActiveBeatIndex(startIndex);
      setClipProgress(startOffsetRatio);

      if (!mutedRef.current && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          soundEngine.setVoiceDucking(true);
          const utter = new SpeechSynthesisUtterance(INTRO_VOICE_SCRIPT.plainScript);
          const voice = pickSoftMaleVoice();
          if (voice) utter.voice = voice;
          utter.lang = 'en-US';
          utter.rate = 0.96;
          utter.pitch = 0.88;
          utter.volume = 0.92;
          utter.onboundary = (ev) => {
            if (sessionRef.current !== session) return;
            if (typeof ev.charIndex === 'number') {
              const r = Math.min(0.99, ev.charIndex / Math.max(1, INTRO_VOICE_SCRIPT.plainScript.length));
              setClipProgress(r);
              setActiveBeatIndex(getIntroBeatAtRatio(beats, r));
            }
          };
          utter.onend = () => {
            if (sessionRef.current !== session) return;
            finishClipAndAdvance();
          };
          window.speechSynthesis.speak(utter);

          keepAliveRef.current = window.setInterval(() => {
            if (sessionRef.current !== session || !window.speechSynthesis.speaking) return;
            window.speechSynthesis.pause();
            window.speechSynthesis.resume();
          }, 9000);
        } catch {
          // continue visual progression
        }
      }

      syncIntervalRef.current = window.setInterval(() => {
        if (sessionRef.current !== session) return;
        const elapsed = performance.now() - startedAt;
        const ratio = Math.min(1, elapsed / totalDurationMs);
        setClipProgress(ratio);
        setActiveBeatIndex(getIntroBeatAtRatio(beats, ratio));
        if (ratio >= 1) {
          finishClipAndAdvance();
        }
      }, 180);
    },
    [beats, finishClipAndAdvance, stopPlayback]
  );

  // Studio Gemini 3.8 Flash TTS audio cover synced cleanly to the 5 visual beats
  const startStudioIntro = useCallback(
    async (startIndex = 0) => {
      if (mutedRef.current) {
        startFallbackClip(startIndex);
        return;
      }

      // If audio is already buffered & user jumps to a beat, seek immediately
      if (
        audioRef.current &&
        Number.isFinite(audioRef.current.duration) &&
        audioRef.current.duration > 0
      ) {
        const beat = beats[startIndex] ?? beats[0];
        manualFloorRatioRef.current = beat.startRatio;
        manualLockUntilRef.current = performance.now() + 800;
        setActiveBeatIndex(startIndex);
        setClipProgress(beat.startRatio);
        setClipFinished(false);
        setPaused(false);
        if (audioRef.current.paused) {
          audioRef.current.play().catch(() => {});
          setPlaying(true);
          soundEngine.setVoiceDucking(true);
        }
        try {
          audioRef.current.currentTime = audioRef.current.duration * beat.startRatio;
        } catch {
          // ignore seek error on unseekable buffer
        }
        return;
      }

      stopPlayback(false);
      const session = sessionRef.current + 1;
      sessionRef.current = session;
      const targetBeat = beats[startIndex] ?? beats[0];
      manualFloorRatioRef.current = targetBeat.startRatio;
      manualLockUntilRef.current = performance.now() + 800;
      setActiveBeatIndex(startIndex);
      setClipProgress(targetBeat.startRatio);
      setUsingFallbackVoice(false);
      setClipFinished(false);
      setPaused(false);

      try {
        let url = introAudioUrlCache;
        if (!url) {
          setVoiceLoading(true);
          url = await getOrFetchIntroAudioUrl();
        }

        if (sessionRef.current !== session) return;
        setVoiceLoading(false);

        const audio = new Audio(url);
        audio.volume = 0.96;
        audioRef.current = audio;

        const beginPlay = async () => {
          if (sessionRef.current !== session) return;
          setActiveBeatIndex(startIndex);
          setClipProgress(targetBeat.startRatio);
          setPlaying(true);
          soundEngine.setVoiceDucking(true);

          await audio.play();
          if (sessionRef.current !== session) return;
          if (Number.isFinite(audio.duration) && audio.duration > 0 && targetBeat.startRatio > 0) {
            try {
              audio.currentTime = audio.duration * targetBeat.startRatio;
            } catch {
              // ignore seek error
            }
          }

          syncIntervalRef.current = window.setInterval(() => {
            if (sessionRef.current !== session || !audioRef.current) return;
            if (performance.now() < manualLockUntilRef.current) return;
            const dur = audioRef.current.duration;
            if (Number.isFinite(dur) && dur > 0) {
              const r = Math.min(1, audioRef.current.currentTime / dur);
              if (r + 0.04 < manualFloorRatioRef.current) {
                return;
              }
              setClipProgress(r);
              setActiveBeatIndex(getIntroBeatAtRatio(beats, r));
            }
          }, 160);
        };

        audio.onended = () => {
          if (sessionRef.current !== session) return;
          finishClipAndAdvance();
        };
        audio.onerror = () => {
          if (sessionRef.current !== session) return;
          startFallbackClip(startIndex);
        };

        if (audio.readyState >= 1) {
          await beginPlay();
        } else {
          audio.onloadedmetadata = () => {
            beginPlay().catch(() => {
              if (sessionRef.current === session) {
                startFallbackClip(startIndex);
              }
            });
          };
        }
      } catch (err) {
        if (sessionRef.current !== session) return;
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setVoiceLoading(false);
        startFallbackClip(startIndex);
      }
    },
    [beats, finishClipAndAdvance, startFallbackClip, stopPlayback]
  );

  // Sync mute state on live intro audio without resetting beat position
  const prevMutedRef = useRef(muted);
  useEffect(() => {
    if (prevMutedRef.current === muted) return;
    prevMutedRef.current = muted;
    if (muted) {
      if (audioRef.current) {
        audioRef.current.muted = true;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }
      soundEngine.setVoiceDucking(false);
    } else {
      if (audioRef.current) {
        audioRef.current.muted = false;
        soundEngine.setVoiceDucking(!audioRef.current.paused);
      } else {
        void startStudioIntro(activeBeatIndexRef.current);
      }
    }
  }, [muted, startStudioIntro]);

  useEffect(() => {
    void startStudioIntro(0);
    return () => {
      stopPlayback(true);
    };
  }, [startStudioIntro, stopPlayback]);

  // Allow Escape or S to skip intro immediately; 1-4 jumps directly to character 1-4
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'KeyS') {
        e.preventDefault();
        stopPlayback(true);
        onSkip();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        const nextIdx = Math.min(beats.length - 1, activeBeatIndex + 1);
        void startStudioIntro(nextIdx);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        const prevIdx = Math.max(0, activeBeatIndex - 1);
        void startStudioIntro(prevIdx);
      } else if (e.code === 'Digit0' || e.code === 'Numpad0') {
        e.preventDefault();
        void startStudioIntro(0);
      } else if (e.code === 'Digit1' || e.code === 'Numpad1') {
        e.preventDefault();
        void startStudioIntro(1);
      } else if (e.code === 'Digit2' || e.code === 'Numpad2') {
        e.preventDefault();
        void startStudioIntro(2);
      } else if (e.code === 'Digit3' || e.code === 'Numpad3') {
        e.preventDefault();
        void startStudioIntro(3);
      } else if (e.code === 'Digit4' || e.code === 'Numpad4') {
        e.preventDefault();
        void startStudioIntro(4);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeBeatIndex, beats.length, onSkip, startStudioIntro, stopPlayback]);

  const handleTogglePause = () => {
    if (audioRef.current) {
      if (audioRef.current.paused) {
        audioRef.current.play().catch(() => {});
        setPaused(false);
        setPlaying(true);
        soundEngine.setVoiceDucking(true);
      } else {
        audioRef.current.pause();
        setPaused(true);
        setPlaying(false);
        soundEngine.setVoiceDucking(false);
      }
      return;
    }
    if (paused) {
      void startStudioIntro(activeBeatIndex);
    } else {
      stopPlayback(true);
      setPaused(true);
    }
  };

  const activeBeat = beats[activeBeatIndex] ?? beats[0];

  return (
    <div
      data-testid="intro-clip"
      className="fixed inset-0 z-30 flex flex-col justify-between bg-[#090d12] text-[#ebe5d8] overflow-y-auto select-none"
      role="region"
      aria-label="Crew Introduction Clip"
    >
      {/* Subtle Ambient Backdrop Gradient Matched to Spotlighted Character */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none transition-opacity duration-500"
        style={{
          background: `radial-gradient(circle at 28% 48%, ${activeBeat.accentColor}20 0%, rgba(9, 13, 18, 0.94) 62%, #090d12 100%)`,
        }}
      />
      <div className="dossier-grain-overlay opacity-35 pointer-events-none" aria-hidden="true" />

      {/* Top Navigation / Skip Header */}
      <header className="relative z-10 flex items-center justify-between gap-4 px-5 py-4 sm:px-10 border-b border-[#1b2430] bg-[#0b1016]/85">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-mono-num text-xs text-[#d4a259] whitespace-nowrap">
            Crew Dossier Clip
          </span>
          <span aria-hidden="true" className="text-[#455466]">
            ·
          </span>
          <span className="text-xs text-[#9aa6b5] truncate">
            {voiceLoading
              ? 'Cueing studio voice cover...'
              : usingFallbackVoice
                ? 'Guided Crew Walkthrough'
                : INTRO_VOICE_SCRIPT.speakerLabel}
          </span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute Audio (M)' : 'Mute Audio (M)'}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#293542] bg-[#131a23] hover:border-[#d4a259]/70 text-xs font-medium text-[#cbd5e1] cursor-pointer transition-colors whitespace-nowrap"
          >
            {muted ? (
              <VolumeX className="w-3.5 h-3.5 text-[#fca5a5]" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-[#d4a259]" />
            )}
            <span>{muted ? 'Muted' : 'Audio On'}</span>
          </button>

          <button
            type="button"
            data-testid="skip-intro-btn"
            onClick={() => {
              stopPlayback(true);
              soundEngine.playUiClick();
              onSkip();
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#3a495a] bg-[#17202b] hover:bg-[#212d3b] hover:border-[#d4a259] text-xs font-semibold text-[#f3ecde] cursor-pointer transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#f5c469]"
          >
            <span>Skip Intro</span>
            <FastForward className="w-3.5 h-3.5 text-[#d4a259]" />
          </button>
        </div>
      </header>

      {/* Main Two-Column Character Spotlight Stage */}
      <div className="relative z-10 flex-1 flex items-center justify-center px-5 py-5 sm:px-10">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          {/* Left Stage: Animated Portrait / Key Art Frame */}
          <div className="lg:col-span-6">
            <div
              key={activeBeat.id}
              className="intro-portrait-reveal relative aspect-[4/3] sm:aspect-square max-h-[430px] w-full mx-auto rounded-xl overflow-hidden border bg-[#111720] shadow-2xl"
              style={{ borderColor: `${activeBeat.accentColor}66` }}
            >
              {!portraitFailed[activeBeat.id] ? (
                <img
                  src={activeBeat.portraitUrl}
                  alt={`${activeBeat.name} — ${activeBeat.roleTitle}`}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setPortraitFailed((prev) => ({ ...prev, [activeBeat.id]: true }))
                  }
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#18222e] to-[#0d1218] text-[#cbd5e1] gap-3 p-6">
                  {activeBeat.studentId !== 'crew' && (
                    <RoleIcon role={activeBeat.studentId} className="w-12 h-12 text-[#d4a259]" />
                  )}
                  <span className="font-display text-2xl font-bold">{activeBeat.name}</span>
                  <span className="text-sm text-[#9aa6b5]">{activeBeat.roleTitle}</span>
                </div>
              )}

              {/* Subtle Bottom Scrim for Chapter Caption */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#090d12]/90 via-transparent to-black/25 pointer-events-none" />

              <div className="absolute top-3.5 left-3.5 flex items-center gap-2 text-xs font-mono-num bg-[#0b1016]/85 border border-[#2b3745] px-2.5 py-1 rounded">
                <span style={{ color: activeBeat.accentColor }}>
                  0{activeBeat.index + 1} / 0{beats.length}
                </span>
                <span aria-hidden="true" className="text-[#4a5a6e]">
                  ·
                </span>
                <span className="text-[#ebe5d8]">{activeBeat.keyHint}</span>
              </div>

              {/* Equalizer / Audio Cover Live Indicator */}
              <div className="absolute top-3.5 right-3.5 flex items-center gap-2 bg-[#0b1016]/85 border border-[#2b3745] px-2.5 py-1 rounded text-[11px] font-mono-num text-[#cbd5e1]">
                {voiceLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#d4a259]" />
                ) : (
                  <div className="flex items-end gap-0.5 h-3" aria-hidden="true">
                    {[0.55, 0.95, 0.7, 0.85].map((scale, barIdx) => (
                      <span
                        key={barIdx}
                        style={{
                          height: `${Math.round(scale * 100)}%`,
                          animationDelay: `${barIdx * 110}ms`,
                          backgroundColor: playing ? activeBeat.accentColor : '#536275',
                        }}
                        className={`w-[2px] rounded-full ${playing ? 'briefing-eq-bar' : ''}`}
                      />
                    ))}
                  </div>
                )}
                <span>{playing ? 'Voice Cover Live' : paused ? 'Paused' : 'Standby'}</span>
              </div>

              <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
                <p className="text-xs sm:text-sm text-[#e6dfd1] leading-relaxed">
                  {activeBeat.caption}
                </p>
              </div>
            </div>
          </div>

          {/* Right Stage: Character Profile & Tactical Breakdown */}
          <div key={`${activeBeat.id}-panel`} className="lg:col-span-6 intro-panel-enter space-y-5">
            <div className="space-y-2">
              <div className="flex items-center gap-2.5 text-xs font-mono-num">
                {activeBeat.studentId !== 'crew' && (
                  <span style={{ color: activeBeat.accentColor }}>
                    <RoleIcon role={activeBeat.studentId} className="w-4 h-4" />
                  </span>
                )}
                <span style={{ color: activeBeat.accentColor }}>{activeBeat.roleTitle}</span>
                <span aria-hidden="true" className="text-[#4a5a6e]">
                  ·
                </span>
                <span className="text-[#9aa6b5]">{activeBeat.major}</span>
              </div>

              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#f5efe2] leading-tight text-balance">
                {activeBeat.name}
              </h2>
            </div>

            <div className="border-t border-[#222d3a] pt-4 space-y-4">
              <div>
                <div className="text-xs font-mono-num text-[#9aa6b5]">
                  Primary Tool · {activeBeat.toolName}
                </div>
                <p className="mt-1 text-sm sm:text-base text-[#dfe6ef] leading-relaxed">
                  {activeBeat.toolDesc}
                </p>
              </div>

              <div className="border-t border-[#1c2632] pt-3">
                <div className="text-xs font-mono-num" style={{ color: activeBeat.accentColor }}>
                  Signature Move · {activeBeat.specialName}
                </div>
                <p className="mt-1 text-sm sm:text-base text-[#dfe6ef] leading-relaxed">
                  {activeBeat.specialDesc}
                </p>
              </div>
            </div>

            <CharacterStageAnimation studentId={activeBeat.studentId} accentColor={activeBeat.accentColor} />

            {/* Playback Controls + Direct Enter */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleTogglePause}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#324050] bg-[#151e28] hover:border-[#d4a259]/80 text-xs font-semibold text-[#ebe5d8] cursor-pointer transition-colors whitespace-nowrap"
              >
                {playing ? (
                  <>
                    <Pause className="w-3.5 h-3.5 text-[#d4a259]" />
                    <span>Pause Clip</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 text-[#d4a259]" />
                    <span>{paused ? 'Resume Clip' : 'Play Clip'}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setClipFinished(false);
                  void startStudioIntro(0);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-[#283442] bg-[#111821] hover:border-[#4b5d72] text-xs font-medium text-[#bac4d1] cursor-pointer transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Replay</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  stopPlayback(true);
                  soundEngine.playUiClick();
                  onComplete();
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#d4a259] hover:bg-[#e1b36b] text-[#0c1117] font-bold text-xs sm:text-sm cursor-pointer transition-colors whitespace-nowrap ml-auto focus-visible:outline-2 focus-visible:outline-[#f5c469]"
              >
                <span>{clipFinished ? 'Enter Expedition Hub' : 'Continue Now'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom 5-Chapter Scrub Bar */}
      <footer className="relative z-10 px-5 py-3.5 sm:px-10 border-t border-[#1b2430] bg-[#0b1016]/90">
        <div className="max-w-5xl mx-auto space-y-2.5">
          {/* Thin hairline clip progress bar */}
          <div className="w-full h-1 rounded-full bg-[#1a232e] overflow-hidden">
            <div
              className="h-full transition-all duration-200"
              style={{
                width: `${Math.round(clipProgress * 100)}%`,
                backgroundColor: activeBeat.accentColor,
              }}
            />
          </div>

          <div className="grid grid-cols-5 gap-2">
            {beats.map((beat, idx) => {
              const isActive = idx === activeBeatIndex;
              const shortLabel = beat.studentId === 'crew' ? 'Crew' : beat.name.split(' ')[0];
              return (
                <button
                  key={beat.id}
                  type="button"
                  onClick={() => void startStudioIntro(idx)}
                  className={`text-left px-2.5 py-1.5 rounded-md border text-xs transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#1a2430] border-[#d4a259] text-[#f3ecde]'
                      : 'bg-[#101720] border-[#222d3a] text-[#8d9aa9] hover:border-[#3e4e62] hover:text-[#cbd5e1]'
                  }`}
                >
                  <div className="font-mono-num text-[10px]" style={{ color: isActive ? beat.accentColor : undefined }}>
                    {beat.keyHint}
                  </div>
                  <div className="font-semibold truncate">{shortLabel}</div>
                </button>
              );
            })}
          </div>
        </div>
      </footer>
    </div>
  );
};
