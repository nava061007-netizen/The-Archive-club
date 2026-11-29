import React from 'react';
import { BookOpen, Pause, Volume2, VolumeX } from 'lucide-react';
import { STUDENT_ORDER, STUDENT_PROFILES } from '../game/stages';
import { HudSnapshot, StudentId } from '../game/types';
import { RoleIcon } from './SvgIcons';

interface GameHudProps {
  hud: HudSnapshot;
  clubFunds: number;
  muted: boolean;
  clueOpen: boolean;
  onSelectStudent: (id: StudentId) => void;
  onToggleFollow: () => void;
  onInteract: () => void;
  onSpecial: () => void;
  onToggleClue: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onTouchDir: (dir: 'up' | 'down' | 'left' | 'right', active: boolean) => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  clubFunds,
  muted,
  clueOpen,
  onSelectStudent,
  onToggleFollow,
  onInteract,
  onSpecial,
  onToggleClue,
  onToggleMute,
  onPause,
  onTouchDir,
}) => {
  const activeProfile = STUDENT_PROFILES[hud.activeStudent];
  const heatColor =
    hud.heat >= 70 ? '#ef4444' : hud.heat >= 30 ? '#f59e0b' : '#57b894';

  const mins = Math.floor(hud.elapsedSeconds / 60);
  const secs = hud.elapsedSeconds % 60;
  const timeText = `${mins}:${secs < 10 ? '0' : ''}${secs}`;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-4">
      {/* Top Perimeter Cluster */}
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        {/* Top-Left: Campus Heat Barometer + Objective */}
        <div className="pointer-events-auto min-w-0 flex-1 max-w-[235px] sm:max-w-sm rounded-lg bg-[#0f151c]/90 border border-[#2a3542] px-3 py-2 sm:px-3.5 sm:py-2.5">
          <div className="flex items-center justify-between gap-2 sm:gap-4">
            <div className="min-w-0">
              <div className="text-[10px] tracking-wider text-[#9aa6b5] uppercase truncate">
                Heat · {hud.heatStatus}
              </div>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span
                  className="font-mono-num text-lg sm:text-xl font-bold leading-none hud-text-shadow"
                  style={{ color: heatColor }}
                >
                  {hud.heat}%
                </span>
                <span className="text-[10px] sm:text-[11px] font-mono-num text-[#8f9ba9] whitespace-nowrap">
                  W0{hud.stageId} · {timeText}
                </span>
              </div>
            </div>
            <div className="hidden xs:block sm:block w-16 sm:w-24 h-2 rounded-full bg-[#1c2530] overflow-hidden border border-[#2c3846] shrink-0">
              <div
                className="h-full transition-transform duration-150 origin-left"
                style={{
                  width: '100%',
                  transform: `scaleX(${Math.max(0.03, hud.heat / 100)})`,
                  backgroundColor: heatColor,
                }}
              />
            </div>
          </div>
          <div className="mt-1 text-[11px] sm:text-xs text-[#dcd5c5] truncate" title={hud.objectiveText}>
            {hud.objectiveText}
          </div>
        </div>

        {/* Top-Right: Artifact Condition, Funds & Utility Buttons */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 shrink-0">
          {hud.artifactDiscovered && (
            <div className="hidden sm:flex flex-col rounded-lg bg-[#0f151c]/90 border border-[#5e4b2e] px-3 py-1.5 text-right">
              <span className="text-[10px] tracking-wider text-[#d4a259] uppercase">
                {hud.twoPersonAssist ? '2-Person Steady' : 'Crate Condition'}
              </span>
              <span className="font-mono-num text-base font-bold text-[#f5c469]">
                {hud.artifactCondition}%
              </span>
            </div>
          )}

          <div className="hidden sm:flex flex-col rounded-lg bg-[#0f151c]/90 border border-[#2a3542] px-3 py-1.5 text-right">
            <span className="text-[10px] tracking-wider text-[#9aa6b5] uppercase">Funds</span>
            <span className="font-mono-num text-base font-bold text-[#ebe5d8]">${clubFunds}</span>
          </div>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Clue Notebook (C)"
            title="Clue Notebook [C]"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleClue();
            }}
            className={`w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-lg border transition-colors cursor-pointer shrink-0 ${
              clueOpen
                ? 'bg-[#2a2216] border-[#d4a259] text-[#f5c469]'
                : 'bg-[#0f151c]/90 border-[#2a3542] text-[#cbd5e1] hover:border-[#d4a259]'
            }`}
          >
            <BookOpen className="w-4 h-4" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label={muted ? 'Unmute Audio (M)' : 'Mute Audio (M)'}
            title="Mute [M]"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-lg bg-[#0f151c]/90 border border-[#2a3542] text-[#cbd5e1] hover:border-[#d4a259] transition-colors cursor-pointer shrink-0"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Pause Game (Esc)"
            title="Pause [Esc / P]"
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-lg bg-[#0f151c]/90 border border-[#2a3542] text-[#cbd5e1] hover:border-[#d4a259] transition-colors cursor-pointer shrink-0"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Transient Top-Center Feedback Toast + Optional Clue Drawer */}
      <div className="flex flex-col items-center gap-2 my-auto pointer-events-none">
        {hud.toastText && (
          <div className="toast-enter px-4 py-1.5 rounded-lg bg-[#10161d]/95 border border-[#d4a259]/70 text-xs sm:text-sm font-medium text-[#f5e7c9] hud-text-shadow">
            {hud.toastText}
          </div>
        )}

        {clueOpen && hud.latestClueNote && (
          <div className="toast-enter pointer-events-auto max-w-md rounded-xl bg-[#121922]/95 border border-[#d4a259]/75 p-4 text-left space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono-num text-[#d4a259]">
                Archive Field Note · {hud.cluesSolved}/{hud.totalClues} Steps
              </span>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleClue();
                }}
                className="text-xs text-[#9aa6b5] hover:text-white cursor-pointer"
              >
                Close [C]
              </button>
            </div>
            <p className="font-display text-sm text-[#f3ecde] leading-relaxed">
              {hud.latestClueNote}
            </p>
          </div>
        )}
      </div>

      {/* Bottom Perimeter Cluster: Squad Switcher Left + Action/Touch Controls Right */}
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        {/* Squad Switcher */}
        <div className="pointer-events-auto flex items-center gap-1.5 flex-wrap">
          {STUDENT_ORDER.map((id) => {
            const p = STUDENT_PROFILES[id];
            const isSelected = hud.activeStudent === id && !hud.roverActive;
            return (
              <button
                key={id}
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSelectStudent(id);
                }}
                className={`flex items-center gap-1.5 sm:gap-2 px-2.5 py-1.5 sm:py-2 rounded-lg border transition-colors cursor-pointer min-h-[40px] sm:min-h-[42px] ${
                  isSelected
                    ? 'bg-[#1c2632] border-[#d4a259] text-[#f3ecde]'
                    : 'bg-[#0f151c]/90 border-[#283441] text-[#9aa6b5] hover:text-[#ebe5d8]'
                }`}
                title={`${p.name} (${p.major})`}
              >
                <span style={{ color: p.accentColor }}>
                  <RoleIcon role={id} className="w-4 h-4" />
                </span>
                <div className="text-left leading-tight hidden sm:block">
                  <div className="text-[11px] font-semibold whitespace-nowrap">
                    [{p.slot}] {p.name.split(' ')[0]}
                  </div>
                  <div className="text-[10px] opacity-75 whitespace-nowrap">{p.roleTitle}</div>
                </div>
                <span className="sm:hidden font-mono-num text-xs font-bold">{p.slot}</span>
              </button>
            );
          })}

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleFollow();
            }}
            className={`px-2.5 py-1.5 sm:py-2 rounded-lg border text-xs font-medium min-h-[40px] sm:min-h-[42px] whitespace-nowrap cursor-pointer ${
              hud.followMode
                ? 'bg-[#1a2c26] border-[#57b894] text-[#9ae6c8]'
                : 'bg-[#0f151c]/90 border-[#283441] text-[#9aa6b5]'
            }`}
            title="Toggle Squad Follow vs Hold [F]"
          >
            [F] {hud.followMode ? 'Follow' : 'Hold'}
          </button>
        </div>

        {/* Mobile D-Pad + Contextual Tool Action & Special Ability */}
        <div className="pointer-events-auto flex items-end justify-between md:justify-end gap-2 w-full md:w-auto">
          {/* Mobile Touch D-Pad (shown on small screens) */}
          <div className="grid grid-cols-3 gap-1 w-28 md:hidden shrink-0">
            <div />
            <button
              type="button"
              aria-label="Move Up"
              onPointerDown={() => onTouchDir('up', true)}
              onPointerUp={() => onTouchDir('up', false)}
              onPointerLeave={() => onTouchDir('up', false)}
              className="h-9 rounded-md bg-[#161f29]/90 border border-[#324050] text-[#ebe5d8] text-xs font-bold active:bg-[#d4a259] active:text-[#0e1318]"
            >
              ▲
            </button>
            <div />
            <button
              type="button"
              aria-label="Move Left"
              onPointerDown={() => onTouchDir('left', true)}
              onPointerUp={() => onTouchDir('left', false)}
              onPointerLeave={() => onTouchDir('left', false)}
              className="h-9 rounded-md bg-[#161f29]/90 border border-[#324050] text-[#ebe5d8] text-xs font-bold active:bg-[#d4a259] active:text-[#0e1318]"
            >
              ◀
            </button>
            <button
              type="button"
              aria-label="Move Down"
              onPointerDown={() => onTouchDir('down', true)}
              onPointerUp={() => onTouchDir('down', false)}
              onPointerLeave={() => onTouchDir('down', false)}
              className="h-9 rounded-md bg-[#161f29]/90 border border-[#324050] text-[#ebe5d8] text-xs font-bold active:bg-[#d4a259] active:text-[#0e1318]"
            >
              ▼
            </button>
            <button
              type="button"
              aria-label="Move Right"
              onPointerDown={() => onTouchDir('right', true)}
              onPointerUp={() => onTouchDir('right', false)}
              onPointerLeave={() => onTouchDir('right', false)}
              className="h-9 rounded-md bg-[#161f29]/90 border border-[#324050] text-[#ebe5d8] text-xs font-bold active:bg-[#d4a259] active:text-[#0e1318]"
            >
              ▶
            </button>
          </div>

          <div className="flex flex-col items-end gap-1.5 min-w-0">
            {hud.nearbyPrompt && (
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onInteract();
                }}
                className={`px-3.5 py-2 rounded-lg border text-left transition-colors cursor-pointer max-w-[220px] sm:max-w-xs ${
                  hud.nearbyPrompt.canInteract
                    ? 'bg-[#2b2113]/95 border-[#f5c469] text-[#f5e7c9]'
                    : 'bg-[#131a22]/95 border-[#394654] text-[#9aa6b5]'
                }`}
              >
                <div className="text-xs font-bold font-mono-num truncate">
                  [E] {hud.nearbyPrompt.label}
                </div>
                <div className="text-[11px] opacity-85 mt-0.5 truncate">{hud.nearbyPrompt.hint}</div>
              </button>
            )}

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onInteract();
                }}
                className="md:hidden px-3.5 py-2.5 rounded-lg bg-[#d4a259] text-[#0e1318] font-bold text-xs min-h-[42px] whitespace-nowrap shrink-0"
              >
                Use [E]
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSpecial();
                }}
                className="px-3 py-2 rounded-lg bg-[#0f151c]/90 border border-[#2c3846] hover:border-[#d4a259] text-xs text-[#ebe5d8] cursor-pointer min-h-[42px] whitespace-nowrap shrink-0"
              >
                <span className="font-mono-num text-[#d4a259]">[Q] </span>
                <span>
                  {hud.roverActive
                    ? 'Recall'
                    : hud.activeStudent === 'scout'
                      ? `Decoy (${hud.decoysLeft})`
                      : hud.activeStudent === 'history'
                        ? `Pass (${hud.pressPassCharges})`
                        : hud.activeStudent === 'tech'
                          ? `Rover (${hud.batteryLevel}%)`
                          : activeProfile.specialName}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
