import React from 'react';
import { Film, Volume2, VolumeX } from 'lucide-react';
import { STAGES } from '../game/stages';
import { ArchiveClubLogo } from './SvgIcons';

interface TitleScreenProps {
  selectedStageId: number;
  highestUnlockedStage: number;
  clubFunds: number;
  muted: boolean;
  onSelectStage: (stageId: number) => void;
  onStart: () => void;
  onOpenPrep: () => void;
  onReplayIntro?: () => void;
  onToggleMute: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  selectedStageId,
  highestUnlockedStage,
  clubFunds,
  muted,
  onSelectStage,
  onStart,
  onOpenPrep,
  onReplayIntro,
  onToggleMute,
}) => {
  const selectedStage = STAGES.find((s) => s.id === selectedStageId) ?? STAGES[0];

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between bg-[#0e1318] text-[#ebe5d8] overflow-y-auto">
      {/* Main Split Layout: Calm Negative Space Left + Key Art Backdrop Right */}
      <div className="relative flex-1 grid grid-cols-1 lg:grid-cols-12 items-stretch shrink-0">
        {/* Right-side Illustrated Key Art Backdrop with measured scrim */}
        <div className="relative lg:col-span-6 lg:order-2 h-56 sm:h-72 lg:h-full overflow-hidden bg-[#141a21]">
          <img
            src="/assets/aistudio/Generated_Image_November_27__2026_-_9_32PM__1__1c59bcd9.png"
            alt="The Archive Club crew inspecting underground brick steam tunnels with headlamps, pulley rigging, blueprint, and mini-rover"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center opacity-90 title-art-drift"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0e1318] via-[#0e1318]/45 to-transparent hidden lg:block" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0e1318] via-transparent to-[#0e1318]/40" />
        </div>

        {/* Left-side Negative Space Composition: Title Lockup, Stage Picker & Start CTA */}
        <div className="relative lg:col-span-6 lg:order-1 flex flex-col justify-center px-6 py-6 sm:px-10 lg:px-14 xl:px-20 z-10">
          <div className="max-w-xl w-full space-y-6">
            <ArchiveClubLogo className="w-full max-w-[420px]" />

            {/* Expedition Selector */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#9aa6b5]">
                <span>Select Campus Expedition</span>
                <div className="flex items-center gap-3">
                  <span className="font-mono-num text-[#d4a259]">Club Grant Funds: ${clubFunds}</span>
                  <button
                    type="button"
                    aria-label={muted ? 'Unmute Music & Audio (M)' : 'Mute Music & Audio (M)'}
                    title="Toggle Music & Audio [M]"
                    onClick={onToggleMute}
                    className="inline-flex items-center gap-1.5 px-2 py-1 rounded border border-[#293542] bg-[#141a21] hover:border-[#6c5737] text-[11px] text-[#cbd5e1] cursor-pointer transition-colors"
                  >
                    {muted ? (
                      <VolumeX className="w-3.5 h-3.5 text-[#fca5a5]" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 text-[#d4a259]" />
                    )}
                    <span>{muted ? 'Muted' : 'Music On'}</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {STAGES.map((stage) => {
                  const locked = stage.id > highestUnlockedStage;
                  const active = stage.id === selectedStageId;
                  return (
                    <button
                      key={stage.id}
                      type="button"
                      disabled={locked}
                      onClick={() => onSelectStage(stage.id)}
                      className={`text-left px-3 py-2 rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-[#f5c469] ${
                        locked
                          ? 'bg-[#141a21]/50 border-[#25303c] text-[#5e6a78] cursor-not-allowed'
                          : active
                            ? 'bg-[#1c2530] border-[#d4a259] text-[#f3ecde]'
                            : 'bg-[#141a21] border-[#293542] text-[#b4beca] hover:border-[#6c5737]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 text-[10px] sm:text-[11px] font-mono-num">
                        <span>Wing 0{stage.id}</span>
                        <span>{locked ? 'Locked' : stage.year}</span>
                      </div>
                      <div className="mt-1 text-[12px] sm:text-[13px] font-semibold leading-snug">
                        {stage.title}
                      </div>
                    </button>
                  );
                })}
              </div>

              <p className="text-sm text-[#a8b3c2] leading-relaxed">
                {selectedStage.briefingClue}
              </p>
            </div>

            {/* Primary & Secondary CTAs (<= 3 menu actions) */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                data-start="true"
                onClick={onStart}
                className="px-6 py-3 rounded-lg bg-[#d4a259] hover:bg-[#e1b36b] text-[#0e1318] font-bold text-sm tracking-wide transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#f5c469]"
              >
                Start Expedition
              </button>

              <button
                type="button"
                onClick={onOpenPrep}
                className="px-5 py-3 rounded-lg bg-[#18212b] hover:bg-[#222d3a] border border-[#324050] text-[#ebe5d8] font-medium text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#f5c469]"
              >
                Library & Gear Prep
              </button>

              {onReplayIntro && (
                <button
                  type="button"
                  onClick={onReplayIntro}
                  className="inline-flex items-center gap-1.5 px-4 py-3 rounded-lg bg-[#141a22] hover:bg-[#1e2733] border border-[#2a3644] text-[#cbd5e1] font-medium text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#f5c469]"
                >
                  <Film className="w-4 h-4 text-[#d4a259]" />
                  <span>Crew Intro</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Single flat control-hint line in bottom safe margin */}
      <footer className="shrink-0 px-6 py-3 lg:px-14 border-t border-[#1d2630] bg-[#0c1015] text-xs text-[#8f9ba9] flex flex-wrap items-center justify-between gap-2">
        <span>
          WASD / Arrows Move · 1-4 Switch Student · E Use Tool · Q Special · F Squad Follow · Esc Pause
        </span>
        <span className="font-mono-num text-[#7b8794]">Enter or Space to Start</span>
      </footer>
    </div>
  );
};
