import React from 'react';
import { BriefingBeat, BriefingFocus } from '../game/briefing';

interface BriefingDioramaProps {
  stageId: number;
  activeBeat: BriefingBeat;
  speaking: boolean;
  onSelectBeat: (index: number) => void;
  beats: BriefingBeat[];
}

const FOCUS_META: Record<BriefingFocus, { cx: number; cy: number; color: string; tag: string }> = {
  entry: { cx: 36, cy: 92, color: '#d4a259', tag: 'Hatch Entry [1-4]' },
  clue: { cx: 60, cy: 26, color: '#57b894', tag: 'Plaque & Sensor' },
  threats: { cx: 152, cy: 74, color: '#67a9d8', tag: 'Patrol & Rover' },
  extract: { cx: 236, cy: 40, color: '#f5c469', tag: 'Target Relic' },
};

export const BriefingDiorama: React.FC<BriefingDioramaProps> = ({
  stageId,
  activeBeat,
  speaking,
  onSelectBeat,
  beats,
}) => {
  const focus = FOCUS_META[activeBeat.focus];
  const eqDelays = ['0ms', '110ms', '220ms', '70ms', '170ms', '260ms', '40ms', '150ms', '210ms', '90ms'];

  return (
    <div
      data-testid="briefing-animated-diorama"
      className="rounded-xl border border-[#2a3846] bg-[#0c1218] p-3.5 sm:p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          {/* Spinning Microfilm / Cassette Reel Icon */}
          <svg viewBox="0 0 28 28" className="w-6 h-6 shrink-0" aria-hidden="true">
            <circle cx="14" cy="14" r="12" fill="#131c26" stroke="#d4a259" strokeWidth="1.4" />
            <g className={speaking ? 'briefing-reel-spin' : ''}>
              <circle cx="14" cy="14" r="4" fill="#0d131a" stroke="#d4a259" strokeWidth="1.2" />
              <line x1="14" y1="4" x2="14" y2="9" stroke="#ebe5d8" strokeWidth="1.4" strokeLinecap="round" />
              <line x1="5.5" y1="19" x2="9.8" y2="16.5" stroke="#ebe5d8" strokeWidth="1.4" strokeLinecap="round" />
              <line x1="22.5" y1="19" x2="18.2" y2="16.5" stroke="#ebe5d8" strokeWidth="1.4" strokeLinecap="round" />
            </g>
          </svg>
          <div className="min-w-0">
            <div className="text-[10px] font-mono-num uppercase tracking-wider text-[#d4a259]">
              Animated Tactical Briefing · Wing 0{stageId}
            </div>
            <div className="text-xs font-semibold text-[#f3ecde] truncate">
              {focus.tag}
            </div>
          </div>
        </div>

        {/* Animated Voice Equalizer Bars */}
        <div
          data-testid="briefing-voice-equalizer"
          aria-label={speaking ? 'Voice briefing active' : 'Voice briefing standby'}
          className="flex items-end gap-1 h-5 px-2.5 py-1 rounded-md bg-[#111923] border border-[#253240] shrink-0"
        >
          {eqDelays.map((delay, idx) => (
            <span
              key={idx}
              style={{
                animationDelay: delay,
                transform: speaking ? undefined : 'scaleY(0.25)',
              }}
              className={`w-1 h-3.5 rounded-full transition-opacity ${
                speaking
                  ? 'briefing-eq-bar bg-[#f5c469] opacity-100'
                  : 'bg-[#465769] opacity-60'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Animated Floorplan Diorama SVG */}
      <div className="relative rounded-lg border border-[#22303d] bg-[#0a0f14] overflow-hidden">
        <svg
          viewBox="0 0 280 118"
          className="w-full h-[112px] sm:h-[124px] block"
          role="img"
          aria-label={`Animated reconnaissance schematic for Wing 0${stageId}`}
        >
          <defs>
            <pattern id={`grid-${stageId}`} width="14" height="14" patternUnits="userSpaceOnUse">
              <path
                d="M 14 0 L 0 0 0 14"
                fill="none"
                stroke="#182430"
                strokeWidth="0.7"
              />
            </pattern>
            <linearGradient id={`beam-${stageId}`} x1="0%" y1="50%" x2="100%" y2="50%">
              <stop offset="0%" stopColor="#f5c469" stopOpacity="0.48" />
              <stop offset="100%" stopColor="#f5c469" stopOpacity="0.03" />
            </linearGradient>
            <linearGradient id={`sensor-${stageId}`} x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#ef4444" stopOpacity="0.42" />
              <stop offset="100%" stopColor="#ef4444" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Blueprint Grid */}
          <rect width="280" height="118" fill={`url(#grid-${stageId})`} />

          {/* Wing Floorplan Walls */}
          <rect x="12" y="10" width="256" height="98" rx="4" fill="none" stroke="#36485a" strokeWidth="2" />
          <path
            d={
              stageId === 2
                ? 'M 94 10 L 94 52 M 184 10 L 184 62 M 94 74 L 184 74 M 12 72 L 62 72'
                : stageId === 3
                  ? 'M 86 10 L 86 48 M 192 10 L 192 56 M 86 68 L 192 68 M 138 68 L 138 108'
                  : stageId === 4
                    ? 'M 84 10 L 84 44 M 176 10 L 176 44 M 128 44 L 128 108 M 184 64 L 268 64 M 54 62 L 96 62'
                    : stageId === 5
                      ? 'M 92 10 L 92 42 M 184 10 L 184 52 M 112 52 L 156 52 M 112 76 L 156 76 M 48 80 L 106 80 M 174 80 L 228 80'
                      : stageId === 6
                        ? 'M 72 10 L 72 46 M 182 10 L 182 46 M 92 56 L 182 56 M 44 76 L 236 76 M 118 76 L 118 108 M 182 76 L 182 108'
                        : 'M 88 10 L 88 54 M 188 10 L 188 46 M 88 70 L 188 70 M 118 70 L 118 108'
            }
            fill="none"
            stroke="#42576b"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Dashed Reconnaissance Route */}
          <path
            d="M 36 92 L 36 32 L 106 32 L 154 62 L 236 40"
            fill="none"
            stroke="#d4a259"
            strokeOpacity="0.45"
            strokeWidth="1.4"
            strokeDasharray="4 4"
          />

          {/* Sweeping Security Camera Cone */}
          <g transform="translate(256, 20)">
            <g className="briefing-sensor-sweep">
              <polygon points="0,0 -54,18 -40,42" fill={`url(#sensor-${stageId})`} />
            </g>
            <circle cx="0" cy="0" r="3" fill="#ef4444" />
          </g>

          {/* Sweeping Guard Flashlight Patrol */}
          <g transform="translate(132, 46)">
            <g className="briefing-beam-sweep">
              <polygon points="0,0 56,-15 56,15" fill={`url(#beam-${stageId})`} />
            </g>
            <circle cx="0" cy="0" r="4.2" fill="#233242" stroke="#f5c469" strokeWidth="1.4" />
          </g>

          {/* Steam Vent Puffs */}
          <g transform="translate(114, 58)">
            <circle cx="0" cy="0" r="4.5" fill="#9fb6c8" className="briefing-steam-rise" />
            <circle
              cx="8"
              cy="2"
              r="3.8"
              fill="#b8ccd9"
              style={{ animationDelay: '700ms' }}
              className="briefing-steam-rise"
            />
          </g>

          {/* Animated Mini-Rover on Grate Track */}
          <g transform="translate(134, 82)">
            <line x1="0" y1="6" x2="54" y2="6" stroke="#67a9d8" strokeOpacity="0.35" strokeWidth="2" strokeDasharray="2 3" />
            <g className="briefing-rover-glide">
              <rect x="0" y="1" width="12" height="9" rx="2" fill="#67a9d8" stroke="#0e141b" strokeWidth="1" />
              <circle cx="10" cy="5.5" r="1.4" fill="#fef08a" />
            </g>
          </g>

          {/* Key Tactical Waypoints */}
          {/* Entry Hatch */}
          <g transform="translate(36, 92)">
            <rect x="-7" y="-7" width="14" height="14" rx="2" fill="#182722" stroke="#57b894" strokeWidth="1.4" />
            <text x="0" y="3" textAnchor="middle" fill="#86efac" fontSize="8" fontFamily="monospace" fontWeight="bold">
              S
            </text>
          </g>

          {/* Clue Plaque */}
          <g transform="translate(60, 26)">
            <circle cx="0" cy="0" r="5" fill="#292116" stroke="#d4a259" strokeWidth="1.3" />
            <text x="0" y="2.6" textAnchor="middle" fill="#f5c469" fontSize="7" fontFamily="monospace" fontWeight="bold">
              1
            </text>
          </g>

          {/* Target Relic */}
          <g transform="translate(236, 40)">
            <circle cx="0" cy="0" r="8" fill="none" stroke="#f5c469" strokeOpacity="0.55" strokeWidth="1.2" className="briefing-beacon-pulse" />
            <polygon points="0,-6 6,0 0,6 -6,0" fill="#f5c469" stroke="#121922" strokeWidth="1" />
          </g>

          {/* Active Briefing Beat Spotlight Ring */}
          <g transform={`translate(${focus.cx}, ${focus.cy})`}>
            <circle
              cx="0"
              cy="0"
              r="12"
              fill="none"
              stroke={focus.color}
              strokeWidth="1.6"
              strokeDasharray="3 2"
              className="briefing-beacon-pulse"
            />
          </g>
        </svg>
      </div>

      {/* Synchronized Caption + Clickable Briefing Beat Tabs */}
      <div className="space-y-2">
        <p
          data-testid="briefing-voice-caption"
          className="text-xs text-[#dfd7c8] leading-relaxed min-h-[34px] rounded-md bg-[#111923]/90 border border-[#23303d] px-3 py-2"
        >
          <span className="font-mono-num text-[#d4a259] mr-1.5">
            [0{activeBeat.index + 1}/0{beats.length}]
          </span>
          {activeBeat.caption}
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {beats.map((beat) => {
            const active = beat.index === activeBeat.index;
            return (
              <button
                key={beat.id}
                type="button"
                onClick={() => onSelectBeat(beat.index)}
                className={`px-2 py-1.5 rounded-md border text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#1c2632] border-[#d4a259] text-[#f5e7c9]'
                    : 'bg-[#101720] border-[#253240] text-[#8f9ba9] hover:text-[#dfd7c8] hover:border-[#4b5d72]'
                }`}
              >
                <div className="font-mono-num text-[10px] opacity-80">Beat 0{beat.index + 1}</div>
                <div className="text-[11px] font-semibold truncate">{beat.label}</div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
