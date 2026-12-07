/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

interface TitleScreenProps {
  bestScore: number;
  legacyCpuMode: boolean;
  onStart: () => void;
  onOpenBlueprint: () => void;
  onToggleCpuMode: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  bestScore,
  legacyCpuMode,
  onStart,
  onOpenBlueprint,
  onToggleCpuMode,
}) => {
  return (
    <div
      className="fixed inset-0 z-20 flex flex-col justify-between pointer-events-none"
      style={{
        background:
          'linear-gradient(90deg, rgba(10,14,21,0.92) 0%, rgba(10,14,21,0.68) 40%, rgba(10,14,21,0.08) 76%, rgba(10,14,21,0.0) 100%)',
      }}
    >
      <div className="flex justify-end p-6">
        {bestScore > 0 && (
          <div className="px-3.5 py-2 bg-[#0d121a]/85 border border-[#324054] text-right">
            <div className="text-[10px] uppercase tracking-[0.18em] text-[#8b9cb3]">
              Best Combat Rating
            </div>
            <div className="font-mono-tech text-xl font-bold text-[#f59e0b]">
              {bestScore.toLocaleString()}
            </div>
          </div>
        )}
      </div>

      <div className="px-8 md:px-14 max-w-xl pointer-events-auto">
        <svg
          viewBox="0 0 480 128"
          className="w-full max-w-[460px] h-auto mb-6"
          role="img"
          aria-label="IRONFRAME SECTOR 09"
        >
          <polygon
            points="6,24 24,6 68,6 86,24 86,78 46,104 6,78"
            fill="#151d28"
            stroke="#f59e0b"
            strokeWidth="3"
          />
          <polygon
            points="22,30 46,18 70,30 70,68 46,84 22,68"
            fill="#243142"
            stroke="#94a3b8"
            strokeWidth="1.5"
          />
          <rect x="42" y="28" width="8" height="44" fill="#f59e0b" />
          <rect x="30" y="46" width="32" height="8" fill="#e6edf3" />

          <text
            x="108"
            y="62"
            fill="#f1f5f9"
            stroke="#090d14"
            strokeWidth="5"
            paintOrder="stroke fill"
            fontFamily="Bahnschrift, 'DIN Alternate', 'Arial Narrow', sans-serif"
            fontWeight="800"
            fontSize="50"
            letterSpacing="3"
          >
            IRONFRAME
          </text>

          <rect x="110" y="76" width="276" height="26" fill="#f59e0b" />
          <text
            x="122"
            y="95"
            fill="#0d1117"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            fontWeight="800"
            fontSize="15"
            letterSpacing="2.2"
          >
            SECTOR 09 // SOA ENGINE
          </text>
        </svg>

        <div className="flex flex-col gap-3 max-w-sm">
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart();
            }}
            className="group flex items-center justify-between px-6 py-4 bg-[#f59e0b] hover:bg-[#fbbf24] text-[#0b1017] font-tactical font-bold text-lg tracking-wider uppercase border-2 border-[#fde68a] transition-colors cursor-pointer"
          >
            <span>Deploy To Sector</span>
            <span className="font-mono-tech text-xs px-2 py-0.5 bg-[#0b1017]/20 text-[#0b1017]">
              ENTER
            </span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenBlueprint();
            }}
            className="flex items-center justify-between px-5 py-3 bg-[#131b26]/95 hover:bg-[#1c2838] text-[#e2e8f0] font-tactical font-semibold text-sm tracking-wider uppercase border border-[#3b4b61] transition-colors cursor-pointer"
          >
            <span>Engine Blueprint &amp; Roblox Kit</span>
            <span className="font-mono-tech text-xs text-[#38bdf8]">[B]</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleCpuMode();
            }}
            className="flex items-center justify-between px-5 py-2.5 bg-[#0e141d]/90 hover:bg-[#172130] text-[#cbd5e1] font-mono-tech text-xs tracking-wide uppercase border border-[#2a3647] transition-colors cursor-pointer"
          >
            <span>2013 ProDesk CPU-Raster Mode</span>
            <span
              className={
                legacyCpuMode ? 'text-[#f59e0b] font-bold' : 'text-[#64748b]'
              }
            >
              {legacyCpuMode ? 'ON [F9]' : 'OFF [F9]'}
            </span>
          </button>
        </div>
      </div>

      <div
        className="px-8 pb-5 pt-6 text-center"
        style={{
          background:
            'linear-gradient(180deg, rgba(10,14,21,0) 0%, rgba(10,14,21,0.72) 100%)',
        }}
      >
        <p className="font-mono-tech text-xs tracking-wider text-[#f1f5f9] hud-text-stroke uppercase">
          WASD Move · Mouse / Arrows Aim · LMB / F Fire · RMB ADS · 1–3 Weapons · R Reload · Space Jump · Esc Pause
        </p>
      </div>
    </div>
  );
};
