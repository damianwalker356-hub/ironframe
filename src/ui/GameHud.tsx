/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef } from 'react';
import { ARENA_HALF_EXTENT, ARENA_OBSTACLES } from '../engine/arenaLayout';
import { EnemyLifeState } from '../engine/memoryPool';
import { FpsSimulation } from '../engine/simulation';
import { HudSnapshot, WEAPONS, WeaponId } from '../engine/types';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  simRef: React.MutableRefObject<FpsSimulation>;
  onSelectWeapon: (id: WeaponId) => void;
  onToggleMute: () => void;
  onOpenBlueprint: () => void;
  onPause: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  muted,
  simRef,
  onSelectWeapon,
  onToggleMute,
  onOpenBlueprint,
  onPause,
}) => {
  const ghostHpRef = useRef(hud.hp);
  const minimapCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (hud.hp >= ghostHpRef.current) {
      ghostHpRef.current = hud.hp;
      return;
    }
    const timer = window.setTimeout(() => {
      ghostHpRef.current = hud.hp;
    }, 320);
    return () => window.clearTimeout(timer);
  }, [hud.hp]);

  useEffect(() => {
    const canvas = minimapCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const scale = w / (ARENA_HALF_EXTENT * 2);
    const toMapX = (wx: number) => (wx + ARENA_HALF_EXTENT) * scale;
    const toMapY = (wz: number) => (wz + ARENA_HALF_EXTENT) * scale;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(11, 16, 23, 0.88)';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#334155';
    for (const obs of ARENA_OBSTACLES) {
      const rx = toMapX(obs.minX);
      const ry = toMapY(obs.minZ);
      const rw = (obs.maxX - obs.minX) * scale;
      const rh = (obs.maxZ - obs.minZ) * scale;
      ctx.fillRect(rx, ry, rw, rh);
    }

    const sim = simRef.current;
    for (let i = 0; i < sim.enemies.capacity; i++) {
      if (sim.enemies.active[i] !== EnemyLifeState.Alive) continue;
      const ex = toMapX(sim.enemies.x[i]);
      const ez = toMapY(sim.enemies.z[i]);
      ctx.fillStyle = '#fb7185';
      ctx.fillRect(ex - 2.5, ez - 2.5, 5, 5);
    }

    const px = toMapX(hud.playerX);
    const pz = toMapY(hud.playerZ);
    ctx.save();
    ctx.translate(px, pz);
    ctx.rotate(-hud.playerYaw);
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4.5, 5);
    ctx.lineTo(-4.5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }, [hud, simRef]);

  const hpPct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
  const ghostPct = Math.max(hpPct, Math.min(100, (ghostHpRef.current / hud.maxHp) * 100));
  const activeWeapon = WEAPONS[hud.weaponId];
  const armorSockets = [0, 1, 2, 3];
  const criticalHp = hud.hp <= 30;
  const vignetteOpacity = hud.hurtFlashTimer > 0 ? 0.55 : criticalHp ? 0.3 : 0;

  const scopeOpacity =
    hud.weaponId === 2 && hud.adsAmount > 0.6
      ? Math.min(1, (hud.adsAmount - 0.6) / 0.35)
      : 0;
  const hipReticleOpacity = Math.max(0.1, 1 - hud.adsAmount * 0.9);

  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none">
      {/* Rail Lance Magnified Ballistic Scope Overlay */}
      {scopeOpacity > 0 && (
        <div
          data-testid="sniper-scope-overlay"
          className="fixed inset-0 pointer-events-none flex items-center justify-center"
          style={{
            opacity: scopeOpacity,
            background:
              'radial-gradient(circle at center, rgba(10,16,24,0.02) 0%, rgba(10,16,24,0.08) 31%, rgba(6,9,14,0.96) 33.5%, rgba(4,7,11,0.99) 100%)',
          }}
        >
          <svg className="w-[68vmin] h-[68vmin]" viewBox="0 0 400 400" aria-hidden="true">
            <circle cx="200" cy="200" r="186" fill="none" stroke="#475569" strokeWidth="4" />
            <circle cx="200" cy="200" r="182" fill="none" stroke="#fb7185" strokeOpacity="0.45" strokeWidth="1.2" />
            <line x1="20" y1="200" x2="180" y2="200" stroke="#e2e8f0" strokeWidth="1.2" strokeOpacity="0.85" />
            <line x1="220" y1="200" x2="380" y2="200" stroke="#e2e8f0" strokeWidth="1.2" strokeOpacity="0.85" />
            <line x1="200" y1="20" x2="200" y2="180" stroke="#e2e8f0" strokeWidth="1.2" strokeOpacity="0.85" />
            <line x1="200" y1="220" x2="200" y2="380" stroke="#e2e8f0" strokeWidth="1.2" strokeOpacity="0.85" />
            <line x1="18" y1="200" x2="92" y2="200" stroke="#0f172a" strokeWidth="5" />
            <line x1="308" y1="200" x2="382" y2="200" stroke="#0f172a" strokeWidth="5" />
            <line x1="200" y1="308" x2="200" y2="382" stroke="#0f172a" strokeWidth="5" />
            {[-48, -32, -16, 16, 32, 48].map((offset) => (
              <g key={offset} stroke="#fb7185" strokeWidth="1.4" strokeOpacity="0.85">
                <line x1={200 + offset} y1="196" x2={200 + offset} y2="204" />
                <line x1="196" y1={200 + offset} x2="204" y2={200 + offset} />
              </g>
            ))}
            <circle cx="200" cy="200" r="2.2" fill="#fb7185" />
          </svg>
        </div>
      )}

      {vignetteOpacity > 0 && (
        <div
          className="fixed inset-0 pointer-events-none transition-opacity duration-150"
          style={{
            opacity: vignetteOpacity,
            boxShadow: 'inset 0 0 110px 36px rgba(225, 29, 72, 0.85)',
          }}
        />
      )}

      {/* Center Crosshair + Hitmarker */}
      <div
        data-testid="ads-indicator"
        data-ads={hud.isAds ? 'true' : 'false'}
        className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
      >
        <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true">
          <g style={{ opacity: scopeOpacity > 0.35 ? 0 : hipReticleOpacity }}>
            <line x1="22" y1="7" x2="22" y2="14" stroke="#e2e8f0" strokeWidth="2" />
            <line x1="22" y1="30" x2="22" y2="37" stroke="#e2e8f0" strokeWidth="2" />
            <line x1="7" y1="22" x2="14" y2="22" stroke="#e2e8f0" strokeWidth="2" />
            <line x1="30" y1="22" x2="37" y2="22" stroke="#e2e8f0" strokeWidth="2" />
          </g>
          {scopeOpacity <= 0.35 && (
            <circle
              cx="22"
              cy="22"
              r={hud.isAds ? 1.3 : 1.8}
              fill={activeWeapon.accentHex}
              opacity={hud.isAds ? 0.65 : 1}
            />
          )}

          {hud.hitmarkerTimer > 0 && (
            <g stroke="#f59e0b" strokeWidth="2.4">
              <line x1="12" y1="12" x2="17" y2="17" />
              <line x1="32" y1="12" x2="27" y2="17" />
              <line x1="12" y1="32" x2="17" y2="27" />
              <line x1="32" y1="32" x2="27" y2="27" />
            </g>
          )}

          {hud.reloading && (
            <circle
              cx="22"
              cy="22"
              r="16"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="2.5"
              strokeDasharray="100.5"
              strokeDashoffset={100.5 * (1 - hud.reloadProgress)}
              transform="rotate(-90 22 22)"
            />
          )}
        </svg>
      </div>

      {hud.waveBannerTimer > 0 && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 px-5 py-1.5 bg-[#0d121a]/90 border border-[#f59e0b] text-center">
          <span className="font-tactical font-bold text-sm tracking-[0.2em] text-[#f59e0b] uppercase">
            WAVE {hud.wave} / {hud.maxWaves} — HOSTILES INBOUND
          </span>
        </div>
      )}

      {/* Top-Left Cluster */}
      <div className="fixed top-4 left-4 flex flex-col gap-2">
        <div className="px-3.5 py-2.5 bg-[#0d121a]/88 border border-[#334155] min-w-[272px]">
          <div className="flex items-baseline justify-between mb-1.5">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#94a3b8]">
              Integrity HP
            </span>
            <span
              data-testid="hud-hp"
              className={`font-mono-tech text-2xl font-bold leading-none hud-text-stroke ${
                criticalHp ? 'text-[#fb7185]' : 'text-[#f8fafc]'
              }`}
            >
              {hud.hp}
            </span>
          </div>
          <div className="relative h-2.5 bg-[#1e293b] overflow-hidden mb-2.5">
            <div
              className="absolute inset-y-0 left-0 bg-[#f43f5e]/60 transition-[width] duration-300"
              style={{ width: `${ghostPct}%` }}
            />
            <div
              className={`absolute inset-y-0 left-0 transition-[width] duration-75 ${
                criticalHp ? 'bg-[#f43f5e]' : 'bg-[#10b981]'
              }`}
              style={{ width: `${hpPct}%` }}
            />
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-1.5" aria-label={`Armor ${hud.armor}`}>
              {armorSockets.map((idx) => {
                const segStart = idx * 25;
                const fillAmt = Math.max(0, Math.min(25, hud.armor - segStart));
                const state = fillAmt >= 20 ? 'full' : fillAmt > 0 ? 'damaged' : 'empty';
                return (
                  <svg key={idx} width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                    <polygon
                      points="12,2 21,6 21,13 12,22 3,13 3,6"
                      fill={
                        state === 'full'
                          ? '#38bdf8'
                          : state === 'damaged'
                            ? '#0284c7'
                            : '#0f172a'
                      }
                      stroke="#090d14"
                      strokeWidth="2.5"
                    />
                  </svg>
                );
              })}
              <span className="font-mono-tech text-xs font-bold text-[#38bdf8] ml-1">
                {hud.armor}
              </span>
            </div>

            <div className="font-mono-tech text-xs text-[#cbd5e1] whitespace-nowrap">
              WAVE <span className="text-[#f59e0b] font-bold">{hud.wave}</span>/{hud.maxWaves} ·{' '}
              <span data-testid="hud-hostiles" className="text-[#fb7185] font-bold">
                {hud.hostilesRemaining}
              </span>{' '}
              FOES
            </div>
          </div>
        </div>
      </div>

      {/* Top-Right Cluster */}
      <div className="fixed top-4 right-4 flex items-start gap-2.5">
        <div className="px-3.5 py-2 bg-[#0d121a]/88 border border-[#334155] text-right">
          <div className="flex items-center justify-end gap-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#94a3b8]">
              Score
            </span>
            {hud.combo > 1 && (
              <span className="font-mono-tech text-xs font-bold text-[#f59e0b]">
                {hud.combo}x
              </span>
            )}
          </div>
          <div
            data-testid="hud-score"
            className="font-mono-tech text-2xl font-bold leading-tight text-[#f8fafc] hud-text-stroke"
          >
            {hud.score.toLocaleString()}
          </div>
        </div>

        <div className="flex gap-1.5 pointer-events-auto">
          <button
            type="button"
            tabIndex={-1}
            aria-label={muted ? 'Unmute audio [M]' : 'Mute audio [M]'}
            title="Mute / Unmute [M]"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="w-10 h-10 flex items-center justify-center bg-[#0d121a]/90 hover:bg-[#1e293b] border border-[#334155] text-[#e2e8f0] cursor-pointer"
          >
            🔊
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Open Engine Blueprint [B]"
            title="Engine Blueprint & Roblox Kit [B]"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenBlueprint();
            }}
            className="w-10 h-10 flex items-center justify-center bg-[#0d121a]/90 hover:bg-[#1e293b] border border-[#334155] text-[#38bdf8] cursor-pointer"
          >
            ⚙
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Pause Game [P]"
            title="Pause [P / Esc]"
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            className="w-10 h-10 flex items-center justify-center bg-[#0d121a]/90 hover:bg-[#1e293b] border border-[#334155] text-[#e2e8f0] cursor-pointer"
          >
            ⏸
          </button>
        </div>
      </div>

      {/* Bottom-Center Weapon Bar */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 flex items-end gap-2 pointer-events-auto">
        {WEAPONS.map((w) => {
          const selected = hud.weaponId === w.id;
          const ammoCount = hud.ammo[w.id];
          return (
            <button
              key={w.id}
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onSelectWeapon(w.id);
              }}
              className={`px-3 py-2 border text-left transition-colors cursor-pointer ${
                selected
                  ? 'bg-[#151e2b]/95 border-[#f59e0b]'
                  : 'bg-[#0d121a]/82 border-[#2a3647] hover:border-[#475569]'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono-tech text-[11px] font-bold text-[#94a3b8]">
                  [{w.keyLabel}] {w.name}
                </span>
                <span
                  className="font-mono-tech text-base font-bold"
                  style={{ color: ammoCount === 0 ? '#fb7185' : w.accentHex }}
                >
                  {ammoCount}
                  <span className="text-[11px] text-[#64748b]">/{w.magSize}</span>
                </span>
              </div>
              <div className="text-[10px] text-[#7c8ea6] tracking-wide uppercase">
                {selected && hud.reloading ? 'RELOADING [R]...' : w.role}
              </div>
            </button>
          );
        })}
      </div>

      {/* Bottom-Right Minimap */}
      <div className="fixed bottom-4 right-4 p-1 bg-[#0d121a]/88 border border-[#334155] hidden sm:block">
        <canvas
          ref={minimapCanvasRef}
          width={116}
          height={116}
          className="block"
          aria-label="Sector 09 tactical radar"
        />
        {hud.legacyCpuMode && (
          <div className="text-center font-mono-tech text-[9px] text-[#f59e0b] bg-[#0b1017] py-0.5">
            CPU RASTER 0.5x
          </div>
        )}
      </div>
    </div>
  );
};
