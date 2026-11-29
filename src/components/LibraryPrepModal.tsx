import React from 'react';
import { SHOP_UPGRADES, STAGES, STUDENT_ORDER, STUDENT_PROFILES } from '../game/stages';
import { ShopUpgradeId } from '../game/types';
import { RoleIcon } from './SvgIcons';

interface LibraryPrepModalProps {
  stageId: number;
  clubFunds: number;
  ownedUpgrades: ShopUpgradeId[];
  onBuyUpgrade: (id: ShopUpgradeId, cost: number) => void;
  onClose: () => void;
  onStartMission: () => void;
}

export const LibraryPrepModal: React.FC<LibraryPrepModalProps> = ({
  stageId,
  clubFunds,
  ownedUpgrades,
  onBuyUpgrade,
  onClose,
  onStartMission,
}) => {
  const stage = STAGES.find((s) => s.id === stageId) ?? STAGES[0];

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#090d11]/96 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Library Research and Hardware Store"
    >
      <div className="modal-enter w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-xl bg-[#131a22] border border-[#2f3b48] p-6 sm:p-8 text-[#ebe5d8] space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#25313d] pb-4">
          <div>
            <p className="text-xs font-mono-num text-[#d4a259]">
              Library Phase · {stage.subtitle}
            </p>
            <h2 className="font-display text-2xl font-bold text-[#f3ecde] mt-0.5">
              Archive Briefing & DIY Gear
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-[11px] text-[#9aa6b5]">Club Grant Funds</div>
              <div className="font-mono-num text-xl font-bold text-[#d4a259]">${clubFunds}</div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg bg-[#1d2733] hover:bg-[#273444] text-xs font-medium text-[#cbd5e1] cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>

        {/* Two-column Archive Note + Squad Roles */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-[#f3ecde]">Historical Dossier</h3>
            <div className="rounded-lg bg-[#182029] border border-[#2a3644] p-4 space-y-2">
              <div className="text-xs font-mono-num text-[#d4a259]">
                Target Relic · {stage.artifactName}
              </div>
              <p className="text-sm text-[#cfd7e3] leading-relaxed">{stage.briefingClue}</p>
              <div className="pt-2 border-t border-[#25313d] text-xs text-[#9aa6b5] flex items-center justify-between">
                <span>Estimated Museum Valuation</span>
                <span className="font-mono-num text-[#ebe5d8]">${stage.artifactBaseValue}</span>
              </div>
            </div>

            <h3 className="text-sm font-semibold text-[#f3ecde] pt-1">Squad Specialties</h3>
            <div className="space-y-2">
              {STUDENT_ORDER.map((id) => {
                const s = STUDENT_PROFILES[id];
                return (
                  <div
                    key={id}
                    className="flex items-start gap-3 rounded-lg bg-[#171f27] border border-[#24303c] px-3 py-2.5"
                  >
                    <div
                      className="mt-0.5 p-1.5 rounded-md bg-[#11161c]"
                      style={{ color: s.accentColor }}
                    >
                      <RoleIcon role={id} className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#f3ecde]">
                        <span>[{s.slot}] {s.name}</span>
                        <span className="text-[#8f9ba9] font-normal">· {s.major}</span>
                      </div>
                      <p className="text-xs text-[#9aa6b5] mt-0.5">{s.toolDesc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Hardware Store Upgrades */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-[#f3ecde]">
              Campus Hardware Store (Persistent Gear)
            </h3>
            <div className="space-y-2.5">
              {SHOP_UPGRADES.map((up) => {
                const owned = ownedUpgrades.includes(up.id);
                const canAfford = clubFunds >= up.cost;
                return (
                  <div
                    key={up.id}
                    className="flex items-center justify-between gap-3 rounded-lg bg-[#182029] border border-[#2a3644] p-3.5"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#f3ecde]">{up.name}</div>
                      <div className="text-xs text-[#9aa6b5] mt-0.5">{up.description}</div>
                      <div className="text-[11px] font-mono-num text-[#d4a259] mt-1">
                        {up.effectLabel}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={owned || !canAfford}
                      onClick={() => onBuyUpgrade(up.id, up.cost)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-bold font-mono-num whitespace-nowrap shrink-0 transition-colors ${
                        owned
                          ? 'bg-[#21332b] text-[#7ed4ad] cursor-default'
                          : canAfford
                            ? 'bg-[#d4a259] hover:bg-[#e1b36b] text-[#0e1318] cursor-pointer'
                            : 'bg-[#1c242e] text-[#647180] cursor-not-allowed'
                      }`}
                    >
                      {owned ? 'Equipped' : `$${up.cost}`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#25313d]">
          <button
            type="button"
            onClick={onStartMission}
            className="px-6 py-2.5 rounded-lg bg-[#d4a259] hover:bg-[#e1b36b] text-[#0e1318] font-bold text-sm cursor-pointer"
          >
            Head Out After Curfew
          </button>
        </div>
      </div>
    </div>
  );
};
