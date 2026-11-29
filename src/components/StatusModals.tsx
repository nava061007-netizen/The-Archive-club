import React from 'react';
import { calculateGrantPayout } from '../game/engine';
import { LEGACY_OPTIONS, STAGES } from '../game/stages';
import { EndRunSummary, GameState, LegacyOptionId } from '../game/types';

interface StatusModalsProps {
  gameState: GameState;
  summary: EndRunSummary | null;
  selectedLegacy: LegacyOptionId;
  onSelectLegacy: (id: LegacyOptionId) => void;
  onResume: () => void;
  onRestart: () => void;
  onNextStageOrFinish: () => void;
  onBackToTitle: () => void;
}

export const StatusModals: React.FC<StatusModalsProps> = ({
  gameState,
  summary,
  selectedLegacy,
  onSelectLegacy,
  onResume,
  onRestart,
  onNextStageOrFinish,
  onBackToTitle,
}) => {
  if (gameState !== 'paused' && gameState !== 'victory' && gameState !== 'gameover') {
    return null;
  }

  if (gameState === 'paused') {
    return (
      <div
        className="fixed inset-0 z-30 flex items-center justify-center bg-[#090d11]/85 p-4"
        role="dialog"
        aria-modal="true"
        aria-label="Game Paused"
      >
        <div className="modal-enter w-full max-w-md rounded-xl bg-[#131a22] border border-[#2f3b48] p-6 text-[#ebe5d8] space-y-5">
          <div>
            <p className="text-xs font-mono-num text-[#d4a259]">Expedition Paused</p>
            <h2 className="font-display text-2xl font-bold text-[#f3ecde] mt-1">
              Hold Position
            </h2>
          </div>

          <div className="text-xs text-[#9aa6b5] space-y-1.5 border-y border-[#24303c] py-3">
            <div>WASD / Arrows: Move · Shift: Quick Step (creates noise)</div>
            <div>1–4: Switch Student · F: Follow / Hold · E: Use Tool · Q: Special</div>
          </div>

          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="w-full py-2.5 rounded-lg bg-[#d4a259] hover:bg-[#e1b36b] text-[#0e1318] font-bold text-sm cursor-pointer"
            >
              Resume Expedition
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="w-full py-2.5 rounded-lg bg-[#1b242f] hover:bg-[#24303e] border border-[#303d4c] text-sm font-medium cursor-pointer"
            >
              Restart Wing
            </button>
            <button
              type="button"
              onClick={onBackToTitle}
              className="w-full py-2.5 rounded-lg bg-transparent hover:bg-[#1a222c] text-xs text-[#9aa6b5] cursor-pointer"
            >
              Return to Clubroom Title
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (gameState === 'gameover' && summary) {
    return (
      <div
        className="fixed inset-0 z-30 flex items-center justify-center bg-[#090d11]/88 p-4"
        role="dialog"
        aria-modal="true"
        aria-label="Curfew Detention"
      >
        <div className="modal-enter w-full max-w-md rounded-xl bg-[#15181e] border border-[#5c2c2c] p-6 text-[#ebe5d8] space-y-5">
          <div>
            <p className="text-xs font-mono-num text-[#ef4444]">Campus Heat 100%</p>
            <h2 className="font-display text-2xl font-bold text-[#f3ecde] mt-1">
              Curfew Detention
            </h2>
            <p className="text-sm text-[#b4beca] mt-1.5">{summary.reason}</p>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-lg bg-[#1b2028] border border-[#2c3440] p-3">
              <div className="text-[11px] text-[#8f9ba9]">Wing</div>
              <div className="font-mono-num text-lg font-bold text-[#f3ecde]">
                0{summary.stageId}
              </div>
            </div>
            <div className="rounded-lg bg-[#1b2028] border border-[#2c3440] p-3">
              <div className="text-[11px] text-[#8f9ba9]">Steps</div>
              <div className="font-mono-num text-lg font-bold text-[#f3ecde]">
                {summary.cluesSolved}/{summary.totalClues}
              </div>
            </div>
            <div className="rounded-lg bg-[#1b2028] border border-[#2c3440] p-3">
              <div className="text-[11px] text-[#8f9ba9]">Time</div>
              <div className="font-mono-num text-lg font-bold text-[#f3ecde]">
                {summary.clearTimeSeconds}s
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              data-start="true"
              onClick={onRestart}
              className="w-full py-2.5 rounded-lg bg-[#d4a259] hover:bg-[#e1b36b] text-[#0e1318] font-bold text-sm cursor-pointer"
            >
              Try Again
            </button>
            <button
              type="button"
              onClick={onBackToTitle}
              className="w-full py-2 rounded-lg text-xs text-[#9aa6b5] hover:text-white cursor-pointer"
            >
              Return to Title
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (gameState === 'victory' && summary) {
    const payout = calculateGrantPayout(
      summary.baseGrant,
      summary.artifactCondition,
      summary.finalHeat,
      selectedLegacy
    );
    const hasNextStage = summary.stageId < STAGES.length;

    return (
      <div
        className="fixed inset-0 z-30 flex items-center justify-center bg-[#090d11]/88 p-4"
        role="dialog"
        aria-modal="true"
        aria-label="Artifact Recovered"
      >
        <div className="modal-enter w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-xl bg-[#131a22] border border-[#6e5630] p-6 text-[#ebe5d8] space-y-5">
          <div>
            <p className="text-xs font-mono-num text-[#d4a259]">
              Expedition 0{summary.stageId} Complete
            </p>
            <h2 className="font-display text-2xl font-bold text-[#f3ecde] mt-1">
              {summary.artifactName} Recovered
            </h2>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-lg bg-[#18212b] border border-[#2a3644] p-3">
              <div className="text-[11px] text-[#8f9ba9]">Condition</div>
              <div className="font-mono-num text-lg font-bold text-[#f5c469]">
                {summary.artifactCondition}%
              </div>
            </div>
            <div className="rounded-lg bg-[#18212b] border border-[#2a3644] p-3">
              <div className="text-[11px] text-[#8f9ba9]">Final Heat</div>
              <div className="font-mono-num text-lg font-bold text-[#57b894]">
                {summary.finalHeat}%
              </div>
            </div>
            <div className="rounded-lg bg-[#18212b] border border-[#2a3644] p-3">
              <div className="text-[11px] text-[#8f9ba9]">Clear Time</div>
              <div className="font-mono-num text-lg font-bold text-[#f3ecde]">
                {summary.clearTimeSeconds}s
              </div>
            </div>
          </div>

          {/* Legacy Choice */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-[#9aa6b5]">
              <span>Choose Artifact Legacy</span>
              <span className="font-mono-num text-[#d4a259]">Earned Grant: +${payout}</span>
            </div>

            <div className="space-y-2">
              {LEGACY_OPTIONS.map((opt) => {
                const active = selectedLegacy === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onSelectLegacy(opt.id)}
                    className={`w-full text-left rounded-lg border p-3 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#212b36] border-[#d4a259] text-[#f3ecde]'
                        : 'bg-[#171f28] border-[#283442] text-[#b4beca] hover:border-[#49596b]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold">{opt.title}</span>
                      <span className="text-[11px] font-mono-num text-[#d4a259]">
                        {opt.reputationTag}
                      </span>
                    </div>
                    <p className="text-xs text-[#9aa6b5] mt-1">{opt.summary}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onBackToTitle}
              className="px-4 py-2.5 rounded-lg bg-[#1b242f] hover:bg-[#24303e] text-xs font-medium text-[#cbd5e1] cursor-pointer"
            >
              Clubroom Title
            </button>
            <button
              type="button"
              data-start="true"
              onClick={onNextStageOrFinish}
              className="px-5 py-2.5 rounded-lg bg-[#d4a259] hover:bg-[#e1b36b] text-[#0e1318] font-bold text-sm cursor-pointer"
            >
              {hasNextStage ? 'Continue to Next Wing' : 'Play Again'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
