import React, { useEffect, useState } from 'react';
import { ArrowRight, Play, Volume2, VolumeX } from 'lucide-react';
import { CHARACTER_PORTRAITS, COVER_KEYART_URL } from '../game/intro';
import { STUDENT_ORDER, STUDENT_PROFILES } from '../game/stages';
import { prefetchIntroVoice } from './CharacterIntroClip';
import { ArchiveClubLogo } from './SvgIcons';

interface CoverScreenProps {
  muted: boolean;
  onStartIntro: () => void;
  onSkipToHub: () => void;
  onToggleMute: () => void;
}

const CREW_SHORT_ROLE: Record<string, string> = {
  history: 'Ciphers',
  engineer: 'Breach',
  scout: 'Recon',
  tech: 'Mini-Rover',
};

export const CoverScreen: React.FC<CoverScreenProps> = ({
  muted,
  onStartIntro,
  onSkipToHub,
  onToggleMute,
}) => {
  const [heroFailed, setHeroFailed] = useState(false);

  useEffect(() => {
    if (!muted) {
      prefetchIntroVoice();
    }
  }, [muted]);

  return (
    <div
      data-testid="cover-screen"
      onClick={onStartIntro}
      className="fixed inset-0 z-30 flex flex-col justify-between bg-[#090d12] text-[#ebe5d8] overflow-y-auto cursor-pointer select-none"
    >
      {/* Full-bleed Illustrated Cover Backdrop */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden bg-[#0b1016]">
        {!heroFailed ? (
          <img
            src={COVER_KEYART_URL}
            alt="Four university students gathered around a warm brass lantern outside a moonlit gothic library courtyard"
            referrerPolicy="no-referrer"
            onError={() => setHeroFailed(true)}
            className="w-full h-full object-cover object-center opacity-90 title-art-drift"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#131d29] via-[#0d131a] to-[#090d12]" />
        )}

        {/* Measured contrast scrims protecting left negative space & bottom safe margin */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#090d12]/95 via-[#090d12]/72 to-[#090d12]/25" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#090d12] via-[#090d12]/20 to-[#090d12]/65" />
        <div className="dossier-grain-overlay opacity-40" aria-hidden="true" />

        {/* Subtle warm lantern dust motes */}
        <span
          aria-hidden="true"
          className="cover-mote absolute left-[58%] top-[56%] w-1.5 h-1.5 rounded-full bg-[#f5c469]/75"
        />
        <span
          aria-hidden="true"
          style={{ animationDelay: '1.8s' }}
          className="cover-mote absolute left-[64%] top-[48%] w-1 h-1 rounded-full bg-[#e8b86d]/70"
        />
        <span
          aria-hidden="true"
          style={{ animationDelay: '3.4s' }}
          className="cover-mote absolute left-[72%] top-[62%] w-1.5 h-1.5 rounded-full bg-[#d4a259]/65"
        />
      </div>

      {/* Minimal Top Utility Bar */}
      <div className="relative z-10 flex items-center justify-between px-6 py-4 sm:px-10 lg:px-14">
        <span className="text-xs font-medium text-[#b89a6a] tracking-wide">
          Six Sealed Campus Wings · Midnight Stealth Adventure
        </span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleMute();
          }}
          aria-label={muted ? 'Unmute Music & Audio (M)' : 'Mute Music & Audio (M)'}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[#2d3a48] bg-[#0f151d]/90 hover:border-[#d4a259]/70 text-xs font-medium text-[#dfd7c8] cursor-pointer transition-colors whitespace-nowrap shrink-0"
        >
          {muted ? (
            <VolumeX className="w-4 h-4 text-[#fca5a5]" />
          ) : (
            <Volume2 className="w-4 h-4 text-[#d4a259]" />
          )}
          <span>{muted ? 'Audio Muted' : 'Music Ready'}</span>
        </button>
      </div>

      {/* Main Focal Title & Click-to-Start Lockup */}
      <div className="relative z-10 flex-1 flex items-center px-6 py-6 sm:px-10 lg:px-14 xl:px-20">
        <div className="max-w-xl w-full space-y-6">
          <ArchiveClubLogo className="w-full max-w-[400px]" />

          <div className="space-y-3">
            <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#f5efe2] leading-[1.1] text-balance">
              Midnight starts when the curfew bell stops.
            </h1>
            <p className="text-sm sm:text-base text-[#bac4d1] leading-relaxed max-w-lg">
              Lead four student specialists beneath the campus flagstones—crack historical ciphers,
              outmaneuver night patrols, and bring forgotten relics back before dawn.
            </p>
          </div>

          {/* Unboxed 4-Character Roster Strip */}
          <div className="grid grid-cols-4 gap-3 pt-1 max-w-lg">
            {STUDENT_ORDER.map((id) => {
              const student = STUDENT_PROFILES[id];
              const firstName = student.name.split(' ')[0];
              return (
                <div key={id} className="space-y-1.5">
                  <div className="aspect-square rounded-lg overflow-hidden border border-[#2e3a48] bg-[#131a23]">
                    <img
                      src={CHARACTER_PORTRAITS[id]}
                      alt={`${student.name} — ${student.roleTitle}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <div className="text-[11px] leading-tight">
                    <div className="font-semibold text-[#ebe5d8] truncate">{firstName}</div>
                    <div className="text-[#9aa6b5] truncate">{CREW_SHORT_ROLE[id]}</div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Primary Click-to-Start CTA & Direct Hub Skip */}
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <div className="relative inline-flex">
              <span
                aria-hidden="true"
                className="cover-cta-ring absolute -inset-1 rounded-xl border border-[#d4a259]/55 pointer-events-none"
              />
              <button
                type="button"
                data-start="true"
                onClick={(e) => {
                  e.stopPropagation();
                  onStartIntro();
                }}
                className="relative inline-flex items-center gap-2.5 px-7 py-3.5 rounded-lg bg-[#d4a259] hover:bg-[#e1b36b] text-[#0b1015] font-bold text-base tracking-wide transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#f5c469] shadow-xl"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Click to Start</span>
              </button>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSkipToHub();
              }}
              className="inline-flex items-center gap-1.5 px-4 py-3 text-sm font-medium text-[#cbd5e1] hover:text-[#f3ecde] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#f5c469]"
            >
              <span>Skip to Expeditions</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Clean Single-Line Footer Hint */}
      <footer className="relative z-10 px-6 py-3 sm:px-10 lg:px-14 border-t border-[#1c2530]/80 bg-[#080b0f]/80 text-xs text-[#8f9ba9] flex flex-wrap items-center justify-between gap-2">
        <span>
          Click anywhere or press Enter to meet the crew · Adaptive soundtrack & voiced intro
        </span>
        <span className="font-mono-num text-[#7b8794]">[M] Toggle Audio</span>
      </footer>
    </div>
  );
};
