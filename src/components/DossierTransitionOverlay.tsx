import React from 'react';

interface DossierTransitionOverlayProps {
  stageId: number;
  title: string;
  subtitle: string;
  location: string;
  artifactName: string;
}

export const DossierTransitionOverlay: React.FC<DossierTransitionOverlayProps> = ({
  stageId,
  title,
  subtitle,
  location,
  artifactName,
}) => {
  return (
    <div
      data-testid="dossier-closing-transition"
      aria-hidden="true"
      className="fixed inset-0 z-40 pointer-events-none overflow-hidden flex items-center justify-center p-4 sm:p-8"
    >
      {/* Subtle darkened desk shadow beneath the folding archival dossier */}
      <div className="absolute inset-0 bg-[#070a0e]/45" />

      {/* Manila Paper Archival Dossier Cover Leaf */}
      <div
        className="dossier-folder-sweep relative w-full max-w-3xl rounded-xl border border-[#8e7b59] shadow-[0_30px_80px_rgba(0,0,0,0.85)] overflow-visible"
        style={{
          background:
            'linear-gradient(155deg, #d7cab0 0%, #c8b896 48%, #b9a782 100%)',
        }}
      >
        {/* Right-edge Manila Folder Index Tab */}
        <div
          className="hidden sm:flex items-center justify-center absolute -right-7 top-10 w-8 h-36 rounded-r-lg border-y border-r border-[#8e7b59] shadow-md"
          style={{
            background: 'linear-gradient(180deg, #d4c6a9 0%, #bfa981 100%)',
          }}
        >
          <span
            className="font-mono-num text-[10px] font-bold tracking-[0.2em] text-[#3b3022] uppercase whitespace-nowrap"
            style={{ writingMode: 'vertical-rl' }}
          >
            File 0{stageId} · Active
          </span>
        </div>

        {/* Fine paper texture & printed archival rule lines */}
        <div
          className="relative rounded-xl overflow-hidden px-6 py-7 sm:px-10 sm:py-9 text-[#211b14]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, rgba(84, 68, 46, 0.08) 0px, rgba(84, 68, 46, 0.08) 1px, transparent 1px, transparent 28px)',
          }}
        >
          {/* Left Spine Crease Fold */}
          <div className="absolute inset-y-0 left-0 w-7 bg-gradient-to-r from-[#8f7c5c]/55 via-[#a69270]/20 to-transparent pointer-events-none" />

          {/* Header Metadata Row */}
          <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-[#8e7b59]/55 pb-4 pl-3">
            <div className="font-mono-num text-xs font-semibold tracking-[0.16em] text-[#554531] uppercase">
              Archive Club · Field Dossier 0{stageId}
            </div>
            <div className="font-mono-num text-xs text-[#554531]">
              {subtitle} · {location}
            </div>
          </div>

          {/* Center Case Title & Relic Entry */}
          <div className="relative py-8 sm:py-10 pl-3 space-y-4">
            <div className="space-y-1.5 max-w-xl">
              <div className="font-mono-num text-xs text-[#69553c]">
                Target Relic Recovery Assignment
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#1d1710] tracking-tight text-balance">
                {title}
              </h2>
              <p className="font-display text-base sm:text-lg text-[#3b2f21]">
                {artifactName}
              </p>
            </div>

            {/* Stamped Ink Seal that lands as the dossier closes */}
            <div className="dossier-stamp-press inline-block mt-2 border-2 border-[#942c26] px-4 py-1.5 rounded-sm bg-[#d4c4a4]/55">
              <div className="font-mono-num text-xs sm:text-sm font-extrabold tracking-[0.22em] text-[#8d251f] uppercase">
                Curfew Active · Wing Entered
              </div>
            </div>
          </div>

          {/* Bottom Manila Clasp & String Closure Bar */}
          <div className="relative flex items-center justify-between border-t border-[#8e7b59]/55 pt-4 pl-3">
            <div className="font-mono-num text-[11px] text-[#554531]">
              Keep lantern shielded · Avoid direct patrol cones
            </div>

            {/* Brass Two-Prong Archival Clasp */}
            <div className="flex items-center gap-2.5 shrink-0">
              <span className="font-mono-num text-[10px] font-bold tracking-wider text-[#554531] uppercase">
                Clasp Sealed
              </span>
              <svg viewBox="0 0 28 28" className="w-7 h-7" aria-hidden="true">
                <circle cx="14" cy="14" r="11" fill="#8b6633" stroke="#5c401b" strokeWidth="1.4" />
                <circle cx="14" cy="14" r="6.5" fill="#d4a259" stroke="#6f4f22" strokeWidth="1.2" />
                <rect
                  x="11.5"
                  y="4"
                  width="5"
                  height="20"
                  rx="2"
                  fill="#e4b76f"
                  stroke="#6f4f22"
                  strokeWidth="1"
                  className="dossier-clasp-turn"
                />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
