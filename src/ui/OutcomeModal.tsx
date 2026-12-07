/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { GamePhase, HudSnapshot } from '../engine/types';

interface OutcomeModalProps {
  phase: GamePhase;
  hud: HudSnapshot;
  legacyCpuMode: boolean;
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
  onOpenBlueprint: () => void;
  onToggleCpuMode: () => void;
}

export const OutcomeModal: React.FC<OutcomeModalProps> = ({
  phase,
  hud,
  legacyCpuMode,
  onResume,
  onRestart,
  onTitle,
  onOpenBlueprint,
  onToggleCpuMode,
}) => {
  if (phase !== 'paused' && phase !== 'gameover') return null;

  const isVictory = phase === 'gameover' && hud.outcome === 'victory';
  const isDefeat = phase === 'gameover' && hud.outcome === 'defeat';
  const accuracy =
    hud.shotsFired > 0 ? Math.round((hud.shotsHit / hud.shotsFired) * 100) : 0;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#070b11]/82 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={
          isVictory ? 'Sector Cleared' : isDefeat ? 'Unit Offline' : 'Game Paused'
        }
        className="w-full max-w-md bg-[#111822] border-2 border-[#3b4b61] p-6 shadow-2xl"
      >
        <div className="border-b border-[#253142] pb-3 mb-5 flex items-center justify-between">
          <div>
            <div className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#94a3b8]">
              IRONFRAME // SECTOR 09
            </div>
            <h2
              className={`font-tactical font-extrabold text-2xl tracking-wider uppercase mt-0.5 ${
                isVictory
                  ? 'text-[#10b981]'
                  : isDefeat
                    ? 'text-[#fb7185]'
                    : 'text-[#f59e0b]'
              }`}
            >
              {isVictory
                ? 'SECTOR 09 SECURED'
                : isDefeat
                  ? 'UNIT OFFLINE'
                  : 'SIMULATION PAUSED'}
            </h2>
          </div>
          <span className="font-mono-tech text-xs px-2.5 py-1 bg-[#1b2432] text-[#cbd5e1] border border-[#334155]">
            WAVE {hud.wave}/{hud.maxWaves}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2.5 mb-6">
          <div className="p-3 bg-[#0b1017] border border-[#253142]">
            <div className="text-[10px] uppercase tracking-wider text-[#8b9cb3]">
              Score / Best
            </div>
            <div className="font-mono-tech text-lg font-bold text-[#f8fafc] mt-0.5">
              {hud.score}
            </div>
            <div className="font-mono-tech text-[11px] text-[#f59e0b]">
              BEST {hud.bestScore}
            </div>
          </div>

          <div className="p-3 bg-[#0b1017] border border-[#253142]">
            <div className="text-[10px] uppercase tracking-wider text-[#8b9cb3]">
              Eliminations
            </div>
            <div className="font-mono-tech text-lg font-bold text-[#f8fafc] mt-0.5">
              {hud.kills}
            </div>
            <div className="font-mono-tech text-[11px] text-[#94a3b8]">
              ACC {accuracy}%
            </div>
          </div>

          <div className="p-3 bg-[#0b1017] border border-[#253142]">
            <div className="text-[10px] uppercase tracking-wider text-[#8b9cb3]">
              {isVictory ? 'Clear Time' : 'Hostiles Left'}
            </div>
            <div className="font-mono-tech text-lg font-bold text-[#f8fafc] mt-0.5">
              {isVictory ? `${hud.elapsedSec}s` : hud.hostilesRemaining}
            </div>
            <div className="font-mono-tech text-[11px] text-[#38bdf8]">
              HP {hud.hp}%
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          {phase === 'paused' ? (
            <button
              type="button"
              onClick={onResume}
              className="w-full py-3 bg-[#f59e0b] hover:bg-[#fbbf24] text-[#0b1017] font-tactical font-bold text-base uppercase tracking-wider cursor-pointer"
            >
              Resume Combat [Esc]
            </button>
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={onRestart}
              className="w-full py-3 bg-[#f59e0b] hover:bg-[#fbbf24] text-[#0b1017] font-tactical font-bold text-base uppercase tracking-wider cursor-pointer"
            >
              {isVictory ? 'Deploy Again' : 'Try Again'}
            </button>
          )}

          {phase === 'paused' && (
            <>
              <button
                type="button"
                onClick={onToggleCpuMode}
                className="w-full py-2.5 px-4 bg-[#182230] hover:bg-[#223044] text-[#e2e8f0] font-mono-tech text-xs uppercase tracking-wider border border-[#334155] flex items-center justify-between cursor-pointer"
              >
                <span>2013 ProDesk CPU-Raster Mode</span>
                <span className={legacyCpuMode ? 'text-[#f59e0b] font-bold' : 'text-[#64748b]'}>
                  {legacyCpuMode ? 'ACTIVE' : 'OFF'}
                </span>
              </button>
              <button
                type="button"
                onClick={onOpenBlueprint}
                className="w-full py-2.5 px-4 bg-[#182230] hover:bg-[#223044] text-[#38bdf8] font-tactical font-semibold text-sm uppercase tracking-wider border border-[#334155] cursor-pointer"
              >
                Engine Blueprint &amp; Roblox Kit [B]
              </button>
            </>
          )}

          <div className="grid grid-cols-2 gap-2.5 mt-1">
            <button
              type="button"
              onClick={onRestart}
              className="py-2.5 bg-[#0b1017] hover:bg-[#1a2433] text-[#cbd5e1] font-tactical font-semibold text-sm uppercase tracking-wider border border-[#2a3647] cursor-pointer"
            >
              Restart
            </button>
            <button
              type="button"
              onClick={onTitle}
              className="py-2.5 bg-[#0b1017] hover:bg-[#1a2433] text-[#cbd5e1] font-tactical font-semibold text-sm uppercase tracking-wider border border-[#2a3647] cursor-pointer"
            >
              Title Screen
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
