import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Play, RotateCcw, Square, Volume2, VolumeX } from 'lucide-react';
import { soundEngine } from '../game/audio';
import { buildBriefingBeats, getStageVoiceScript } from '../game/briefing';
import { getStageRiskLevel, STAGES } from '../game/stages';
import { CompletedMissionRecord } from '../game/types';
import { BriefingDiorama } from './BriefingDiorama';

interface MissionBriefingProps {
  stageId: number;
  clubFunds: number;
  muted: boolean;
  closing?: boolean;
  completedMissions?: CompletedMissionRecord[];
  onStartMission: () => void;
  onOpenPrep: () => void;
  onBack: () => void;
  onToggleMute: () => void;
}

// Client-side object URL cache so replays & reopening a wing are instant
const audioUrlCache = new Map<number, string>();

function base64ToWavObjectUrl(base64: string, mimeType: string): string {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType || 'audio/wav' });
  return URL.createObjectURL(blob);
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

export const MissionBriefing: React.FC<MissionBriefingProps> = ({
  stageId,
  clubFunds,
  muted,
  closing = false,
  completedMissions = [],
  onStartMission,
  onOpenPrep,
  onBack,
  onToggleMute,
}) => {
  const stage = STAGES.find((s) => s.id === stageId) ?? STAGES[0];
  const [imgFailed, setImgFailed] = useState(false);
  const [activeBeatIndex, setActiveBeatIndex] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const [voiceLoading, setVoiceLoading] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const risk = getStageRiskLevel(stage);
  const beats = useMemo(() => buildBriefingBeats(stage), [stage]);
  const voiceScript = useMemo(() => getStageVoiceScript(stage.id), [stage.id]);

  const speakingRef = useRef(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const syncIntervalRef = useRef<number | null>(null);
  const keepAliveRef = useRef<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const playbackSessionRef = useRef(0);

  const stopVoiceNarration = useCallback((playClick = false) => {
    playbackSessionRef.current += 1;
    speakingRef.current = false;
    setSpeaking(false);
    setVoiceLoading(false);
    soundEngine.setVoiceDucking(false);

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

    if (audioRef.current) {
      try {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
        audioRef.current.onended = null;
        audioRef.current.onerror = null;
      } catch {
        // ignore cleanup errors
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

    if (playClick) {
      soundEngine.playTapeStop();
    }
  }, []);

  const syncBeatFromRatio = useCallback(
    (ratio: number) => {
      let nextIdx = 0;
      for (let i = beats.length - 1; i >= 0; i--) {
        if (ratio >= beats[i].startRatio) {
          nextIdx = i;
          break;
        }
      }
      setActiveBeatIndex(nextIdx);
    },
    [beats]
  );

  // Explicit single-utterance uninterrupted browser speech fallback (only used if user clicks fallback or studio key missing)
  const playUninterruptedBrowserVoice = useCallback(
    (announceStart = true) => {
      if (muted) return;
      stopVoiceNarration(false);

      const session = playbackSessionRef.current + 1;
      playbackSessionRef.current = session;
      speakingRef.current = true;
      setSpeaking(true);
      setVoiceError(null);
      setActiveBeatIndex(0);
      soundEngine.setVoiceDucking(true);

      if (announceStart) {
        soundEngine.playTapeStart();
      }

      const canUseSpeech =
        typeof window !== 'undefined' &&
        'speechSynthesis' in window &&
        typeof SpeechSynthesisUtterance !== 'undefined';

      const totalChars = Math.max(1, voiceScript.plainScript.length);
      let completed = false;
      const finish = () => {
        if (completed || playbackSessionRef.current !== session) return;
        completed = true;
        stopVoiceNarration(true);
      };

      if (canUseSpeech) {
        try {
          const utterance = new SpeechSynthesisUtterance(voiceScript.plainScript);
          const voice = pickSoftMaleVoice();
          if (voice) utterance.voice = voice;
          utterance.lang = 'en-US';
          utterance.rate = 0.93;
          utterance.pitch = 0.88; // softer, gentler male timbre
          utterance.volume = 0.92;

          utterance.onboundary = (event) => {
            if (playbackSessionRef.current !== session) return;
            if (typeof event.charIndex === 'number') {
              syncBeatFromRatio(event.charIndex / totalChars);
            }
          };
          utterance.onend = () => {
            if (playbackSessionRef.current !== session) return;
            finish();
          };
          utterance.onerror = () => {
            if (playbackSessionRef.current !== session) return;
            finish();
          };

          window.speechSynthesis.speak(utterance);

          // Prevent Chrome's 15-second SpeechSynthesis stall without cutting sentences
          keepAliveRef.current = window.setInterval(() => {
            if (playbackSessionRef.current !== session || !window.speechSynthesis.speaking) return;
            window.speechSynthesis.pause();
            window.speechSynthesis.resume();
          }, 9000);
        } catch {
          // Visual beat progression continues gracefully
        }
      }

      // Smooth visual diorama beat sync across ~24s estimated natural reading duration
      const startedAt = performance.now();
      const approxDurationMs = 23000;
      syncIntervalRef.current = window.setInterval(() => {
        if (playbackSessionRef.current !== session) return;
        const elapsed = performance.now() - startedAt;
        const ratio = Math.min(0.99, elapsed / approxDurationMs);
        if (!canUseSpeech || window.speechSynthesis.getVoices().length === 0) {
          syncBeatFromRatio(ratio);
          if (elapsed >= approxDurationMs) {
            finish();
          }
        }
      }, 280);
    },
    [muted, stopVoiceNarration, syncBeatFromRatio, voiceScript.plainScript]
  );

  // Primary uninterrupted studio-dubbed voice via /api/briefing-voice (Gemini 3.8 Flash TTS)
  const playStudioVoice = useCallback(
    async (startBeatIndex = 0, announceStart = true) => {
      if (muted) return;

      // If audio is already loaded & paused/playing and user clicked a beat tab, seek seamlessly!
      if (audioRef.current && Number.isFinite(audioRef.current.duration) && audioRef.current.duration > 0) {
        const targetBeat = beats[startBeatIndex] ?? beats[0];
        audioRef.current.currentTime = audioRef.current.duration * targetBeat.startRatio;
        setActiveBeatIndex(startBeatIndex);
        if (audioRef.current.paused) {
          audioRef.current.play().catch(() => {});
        }
        return;
      }

      stopVoiceNarration(false);
      const session = playbackSessionRef.current + 1;
      playbackSessionRef.current = session;
      setVoiceError(null);

      if (announceStart) {
        soundEngine.playTapeStart();
      }

      try {
        let objectUrl = audioUrlCache.get(stage.id);
        if (!objectUrl) {
          setVoiceLoading(true);
          const controller = new AbortController();
          abortRef.current = controller;

          const res = await fetch('/api/briefing-voice', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ stageId: stage.id }),
            signal: controller.signal,
          });

          if (!res.ok) {
            let errMsg = `Voice service unavailable (${res.status}).`;
            try {
              const data = (await res.json()) as { error?: string };
              if (data.error) errMsg = data.error;
            } catch {
              // keep status message
            }
            throw new Error(errMsg);
          }

          const data = (await res.json()) as { audioBase64?: string; mimeType?: string };
          if (!data.audioBase64) {
            throw new Error('Studio voice returned empty audio.');
          }
          objectUrl = base64ToWavObjectUrl(data.audioBase64, data.mimeType || 'audio/wav');
          audioUrlCache.set(stage.id, objectUrl);
        }

        if (playbackSessionRef.current !== session || muted) return;

        setVoiceLoading(false);
        const audio = new Audio(objectUrl);
        audio.volume = 0.96;
        audioRef.current = audio;

        const targetBeat = beats[startBeatIndex] ?? beats[0];
        const startAudio = async () => {
          if (playbackSessionRef.current !== session || muted) return;
          if (Number.isFinite(audio.duration) && audio.duration > 0 && targetBeat.startRatio > 0) {
            audio.currentTime = audio.duration * targetBeat.startRatio;
          }
          setActiveBeatIndex(startBeatIndex);
          speakingRef.current = true;
          setSpeaking(true);
          soundEngine.setVoiceDucking(true);

          syncIntervalRef.current = window.setInterval(() => {
            if (playbackSessionRef.current !== session || !audioRef.current) return;
            const dur = audioRef.current.duration;
            if (Number.isFinite(dur) && dur > 0) {
              syncBeatFromRatio(audioRef.current.currentTime / dur);
            }
          }, 220);

          await audio.play();
        };

        audio.onended = () => {
          if (playbackSessionRef.current !== session) return;
          stopVoiceNarration(true);
        };
        audio.onerror = () => {
          if (playbackSessionRef.current !== session) return;
          setVoiceError('Unable to play studio voice audio.');
          stopVoiceNarration(false);
        };

        if (audio.readyState >= 1) {
          await startAudio();
        } else {
          audio.onloadedmetadata = () => {
            startAudio().catch(() => {
              if (playbackSessionRef.current === session) {
                setVoiceError('Click Play Voice Briefing to start dubbed audio.');
                stopVoiceNarration(false);
              }
            });
          };
        }
      } catch (err) {
        if (playbackSessionRef.current !== session) return;
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setVoiceLoading(false);
        setSpeaking(false);
        speakingRef.current = false;
        soundEngine.setVoiceDucking(false);
        setVoiceError(
          err instanceof Error ? err.message : 'Unable to reach studio voice service.'
        );
      }
    },
    [beats, muted, stage.id, stopVoiceNarration, syncBeatFromRatio]
  );

  // Auto-begin studio dubbed voice when opened unmuted, and clean up on unmount/mute/closing
  useEffect(() => {
    setActiveBeatIndex(0);
    setImgFailed(false);
    setVoiceError(null);
    if (!muted && !closing) {
      void playStudioVoice(0, false);
    } else {
      stopVoiceNarration(false);
    }
    return () => {
      stopVoiceNarration(false);
    };
  }, [stageId, muted, closing, playStudioVoice, stopVoiceNarration]);

  const activeBeat = beats[activeBeatIndex] ?? beats[0];

  const riskColors =
    risk.bars === 4
      ? {
          bg: 'bg-[#2a121f]/95',
          border: 'border-[#e05666]',
          text: 'text-[#fecdd3]',
          barActive: '#fb7185',
        }
      : risk.bars === 3
        ? {
            bg: 'bg-[#2b1418]/95',
            border: 'border-[#c94a4a]',
            text: 'text-[#fca5a5]',
            barActive: '#ef4444',
          }
        : risk.bars === 2
          ? {
              bg: 'bg-[#291e10]/95',
              border: 'border-[#d98a2b]',
              text: 'text-[#fcd34d]',
              barActive: '#f59e0b',
            }
          : {
              bg: 'bg-[#12261f]/95',
              border: 'border-[#3d9978]',
              text: 'text-[#86efac]',
              barActive: '#57b894',
            };

  const fragilityLabel =
    stage.fragilityMultiplier >= 1.5
      ? 'Extreme Glass Fragility'
      : stage.fragilityMultiplier > 1.3
        ? 'Extreme Fragility'
        : stage.fragilityMultiplier > 1.1
          ? 'Delicate Handling'
          : 'Standard Care';

  return (
    <div
      className={`fixed inset-0 z-30 flex items-center justify-center bg-[#090d11]/96 p-3 sm:p-6 transition-opacity duration-300 ${
        closing ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={`Mission Briefing: ${stage.title}`}
    >
      <div
        className={`${
          closing ? 'dossier-sheet-tuck' : 'modal-enter'
        } relative w-full max-w-3xl max-h-[92vh] rounded-xl bg-[#121922] border border-[#344150] text-[#ebe5d8] overflow-hidden flex flex-col shadow-2xl`}
      >
        <div className="relative z-10 overflow-y-auto overflow-x-hidden flex-1 dossier-scroll">
          {/* Prominent Classified Location Reconnaissance Photo */}
          <div className="relative w-full min-h-[188px] sm:min-h-[208px] bg-[#0d131a] overflow-hidden border-b border-[#25313d] flex flex-col justify-between gap-6 sm:gap-8 p-4 sm:px-6 sm:py-4">
            {!imgFailed ? (
              <img
                src={stage.reconPhoto}
                alt={`Classified reconnaissance photograph of ${stage.title} (${stage.year})`}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="absolute inset-0 w-full h-full object-cover object-center"
              />
            ) : (
              <div className="absolute inset-0 w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#17212c] to-[#0d1218] text-[#9aa6b5] gap-2">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="w-8 h-8 text-[#d4a259]"
                  aria-hidden="true"
                >
                  <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.6" />
                  <circle cx="12" cy="12" r="3.5" stroke="currentColor" strokeWidth="1.6" />
                </svg>
                <span className="text-xs font-mono-num">{stage.location} · Recon Plate</span>
              </div>
            )}

            {/* Measured contrast scrim & subtle aged vignette flicker */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#121922] via-[#121922]/45 to-black/50 pointer-events-none" />
            <div className="dossier-photo-flicker pointer-events-none" aria-hidden="true" />

            {/* Classified Stamp & Valuation Row (in normal flow so it never overlaps title) */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono-num text-[10px] sm:text-[11px] tracking-[0.16em] sm:tracking-[0.22em] text-[#f5c469] uppercase border border-[#d4a259]/70 bg-[#0d1218]/85 px-2.5 py-1 rounded-sm whitespace-nowrap">
                Classified · Club Recon File 0{stage.id}
              </span>
              <span className="font-mono-num text-xs text-[#dfd7c8] bg-[#0d1218]/85 px-2.5 py-1 rounded-sm whitespace-nowrap">
                Valuation ${stage.artifactBaseValue}
              </span>
            </div>

            {/* Expedition Title & Risk Level Row */}
            <div className="relative z-10 flex flex-wrap items-end justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-mono-num text-[#d4a259]">
                  <span>{stage.subtitle}</span>
                  <span aria-hidden="true">·</span>
                  <span>{stage.location}</span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#f3ecde] text-balance mt-0.5">
                  {stage.title}
                </h2>
              </div>

              {/* Distinct Risk Level Badge */}
              <div
                data-testid="mission-risk-badge"
                className={`flex items-center gap-2.5 px-3 py-1.5 rounded-md border shrink-0 ${riskColors.bg} ${riskColors.border}`}
              >
                <svg
                  viewBox="0 0 22 16"
                  className="w-5 h-3.5 shrink-0"
                  aria-hidden="true"
                >
                  <rect
                    x="1"
                    y="11"
                    width="3.2"
                    height="4"
                    rx="0.7"
                    fill={risk.bars >= 1 ? riskColors.barActive : '#334155'}
                  />
                  <rect
                    x="6.2"
                    y="8"
                    width="3.2"
                    height="7"
                    rx="0.7"
                    fill={risk.bars >= 2 ? riskColors.barActive : '#334155'}
                  />
                  <rect
                    x="11.4"
                    y="5"
                    width="3.2"
                    height="10"
                    rx="0.7"
                    fill={risk.bars >= 3 ? riskColors.barActive : '#334155'}
                  />
                  <rect
                    x="16.6"
                    y="2"
                    width="3.2"
                    height="13"
                    rx="0.7"
                    fill={risk.bars >= 4 ? riskColors.barActive : '#334155'}
                  />
                </svg>
                <div className="leading-tight">
                  <div className="text-[10px] font-mono-num uppercase tracking-wider text-[#cbd5e1]">
                    Risk Level
                  </div>
                  <div className={`text-xs font-bold font-mono-num whitespace-nowrap ${riskColors.text}`}>
                    {risk.tier}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="p-4 sm:px-6 sm:py-4 space-y-4">
            {/* Voice Briefing Controls + Animated Tactical Diorama */}
            <section className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-semibold tracking-wider text-[#9aa6b5] uppercase">
                    Audio & Animated Briefing
                  </h3>
                  <span className="font-mono-num text-[11px] text-[#d4a259]">
                    · {voiceScript.speakerLabel}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-testid="voice-briefing-toggle"
                    disabled={muted || voiceLoading}
                    onClick={() => {
                      if (speaking) {
                        stopVoiceNarration(true);
                      } else {
                        void playStudioVoice(activeBeatIndex, true);
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                      speaking
                        ? 'bg-[#2a2114] border-[#d4a259] text-[#f5c469]'
                        : 'bg-[#18212b] border-[#324050] hover:border-[#d4a259] text-[#ebe5d8]'
                    }`}
                  >
                    {voiceLoading ? (
                      <>
                        <Loader2 className="w-3 h-3 animate-spin" />
                        <span>Preparing Voice...</span>
                      </>
                    ) : speaking ? (
                      <>
                        <Square className="w-3 h-3 fill-current" />
                        <span>Stop Voice</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3 h-3 fill-current" />
                        <span>Play Voice Briefing</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    aria-label="Replay voice briefing from start"
                    disabled={muted || voiceLoading}
                    onClick={() => {
                      stopVoiceNarration(false);
                      void playStudioVoice(0, true);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#141c24] hover:bg-[#1c2632] border border-[#2c3846] text-xs text-[#cbd5e1] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Replay</span>
                  </button>

                  <button
                    type="button"
                    aria-label={muted ? 'Unmute Music & Voice' : 'Mute Music & Voice'}
                    onClick={onToggleMute}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#141c24] hover:bg-[#1c2632] border border-[#2c3846] text-xs text-[#cbd5e1] transition-colors cursor-pointer"
                  >
                    {muted ? (
                      <VolumeX className="w-3.5 h-3.5 text-[#fca5a5]" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 text-[#d4a259]" />
                    )}
                    <span>{muted ? 'Muted' : 'Audio On'}</span>
                  </button>
                </div>
              </div>

              {voiceError && (
                <div
                  role="status"
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#5e4228] bg-[#211810] px-3 py-2 text-xs text-[#f5d0a9]"
                >
                  <span>{voiceError}</span>
                  <button
                    type="button"
                    disabled={muted}
                    onClick={() => playUninterruptedBrowserVoice(true)}
                    className="px-2.5 py-1 rounded bg-[#2f2317] hover:bg-[#3d2e1e] border border-[#8f683a] text-[#fde68a] font-semibold cursor-pointer whitespace-nowrap disabled:opacity-50"
                  >
                    Use Device Voice
                  </button>
                </div>
              )}

              <BriefingDiorama
                stageId={stage.id}
                activeBeat={activeBeat}
                speaking={speaking && !muted}
                beats={beats}
                onSelectBeat={(idx) => {
                  setActiveBeatIndex(idx);
                  if (!muted && audioRef.current) {
                    void playStudioVoice(idx, false);
                  }
                }}
              />
            </section>

            {/* Narrative Flavor Text */}
            <section className="space-y-1 border-t border-[#25313d] pt-3.5">
              <h3 className="text-xs font-semibold tracking-wider text-[#9aa6b5] uppercase">
                Field Dossier
              </h3>
              <p className="font-display text-[15px] text-[#e8e1d3] leading-relaxed max-w-[70ch]">
                {stage.narrativeBriefing}
              </p>
            </section>

            {/* Objective Summary & Active Threats */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 border-t border-[#25313d] pt-3.5">
              <section className="md:col-span-8 space-y-2.5">
                <h3 className="text-xs font-semibold tracking-wider text-[#9aa6b5] uppercase">
                  Objective Summary
                </h3>
                <ol className="space-y-2 text-sm text-[#cfd7e3]">
                  {stage.objectiveSummary.map((step, idx) => (
                    <li key={idx} className="flex items-start gap-3 leading-snug">
                      <span className="font-mono-num text-xs font-bold text-[#d4a259] mt-0.5 shrink-0">
                        0{idx + 1}.
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </section>

              <aside className="md:col-span-4 space-y-3.5 md:border-l md:border-[#25313d] md:pl-5">
                <div className="space-y-0.5">
                  <div className="text-xs font-semibold tracking-wider text-[#9aa6b5] uppercase">
                    Target Relic
                  </div>
                  <div className="text-sm font-semibold text-[#f3ecde]">{stage.artifactName}</div>
                  <div className="text-xs text-[#9aa6b5]">{fragilityLabel}</div>
                </div>

                <div className="space-y-1">
                  <div className="text-xs font-semibold tracking-wider text-[#9aa6b5] uppercase">
                    Active Risks · {risk.summary}
                  </div>
                  <p className="text-xs text-[#cbd5e1] leading-relaxed">
                    {stage.hazards.join(' · ')}
                  </p>
                </div>

                <div className="space-y-0.5 pt-0.5">
                  <div className="text-[11px] text-[#9aa6b5]">Club Grant Balance</div>
                  <div className="font-mono-num text-sm font-bold text-[#ebe5d8]">${clubFunds}</div>
                </div>
              </aside>
            </div>

            {/* Historical Log of Past Completed Missions */}
            <section className="border-t border-[#25313d] pt-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold tracking-wider text-[#9aa6b5] uppercase">
                  Historical Log
                </h3>
                <span
                  data-testid="historical-log-count"
                  className="font-mono-num text-[11px] text-[#d4a259]"
                >
                  {completedMissions.length}{' '}
                  {completedMissions.length === 1 ? 'Success' : 'Successes'} Logged
                </span>
              </div>

              <div
                data-testid="historical-log-list"
                tabIndex={0}
                aria-label="Historical log of completed missions"
                className="max-h-36 overflow-y-auto pr-1 space-y-2 dossier-scroll focus-visible:outline-2 focus-visible:outline-[#f5c469] rounded-lg"
              >
                {completedMissions.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-[#2c3947] bg-[#0e141b]/75 px-4 py-3 text-xs text-[#9aa6b5] leading-relaxed">
                    No completed expeditions recorded in the club ledger yet. Extract a relic intact after curfew to log its recovery outcome, condition, and legacy here.
                  </div>
                ) : (
                  <ul className="space-y-2">
                    {completedMissions.map((entry) => (
                      <li
                        key={entry.id}
                        className="rounded-lg border border-[#273442] bg-[#0e141b]/90 px-3.5 py-3 space-y-1.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2 min-w-0">
                            <span className="font-mono-num text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#18232e] border border-[#324354] text-[#d4a259] shrink-0">
                              Wing 0{entry.stageId}
                            </span>
                            <span className="text-sm font-semibold text-[#f3ecde] truncate">
                              {entry.stageTitle}
                            </span>
                          </div>
                          <span className="font-mono-num text-xs font-semibold text-[#57b894] whitespace-nowrap shrink-0">
                            +${entry.grantEarned} Grant
                          </span>
                        </div>

                        <p className="text-xs text-[#cfd7e3] leading-relaxed">
                          {entry.outcomeSummary}
                        </p>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono-num text-[#9aa6b5]">
                          <span>Relic {entry.artifactCondition}%</span>
                          <span aria-hidden="true">·</span>
                          <span>Heat {entry.finalHeat}%</span>
                          <span aria-hidden="true">·</span>
                          <span>{entry.clearTimeSeconds}s</span>
                          <span aria-hidden="true">·</span>
                          <span>{entry.completedAt}</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </div>
        </div>

        {/* Pinned Action Bar */}
        <div className="relative z-10 shrink-0 flex flex-wrap items-center justify-between gap-3 border-t border-[#25313d] bg-[#101720] px-5 sm:px-7 py-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={closing}
              onClick={onBack}
              className="px-4 py-2.5 rounded-lg bg-[#19222c] hover:bg-[#222e3b] text-xs font-medium text-[#cbd5e1] transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              Back
            </button>
            <button
              type="button"
              disabled={closing}
              onClick={onOpenPrep}
              className="px-4 py-2.5 rounded-lg bg-[#19222c] hover:bg-[#222e3b] border border-[#2f3c4b] text-xs font-medium text-[#ebe5d8] transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              Library & Gear Prep
            </button>
          </div>

          <button
            type="button"
            data-start="true"
            disabled={closing}
            onClick={onStartMission}
            className="px-6 py-2.5 rounded-lg bg-[#d4a259] hover:bg-[#e1b36b] text-[#0e1318] font-bold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#f5c469] disabled:opacity-70"
          >
            Deploy After Curfew
          </button>
        </div>

        {/* Aged Film Grain & Projector Flicker Overlays */}
        <div
          data-testid="briefing-film-grain"
          className="dossier-grain-overlay pointer-events-none"
          aria-hidden="true"
        />
        <div
          data-testid="briefing-lamp-flicker"
          className="dossier-lamp-flicker pointer-events-none"
          aria-hidden="true"
        />
      </div>
    </div>
  );
};
