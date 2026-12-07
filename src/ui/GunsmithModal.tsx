/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ATTACHMENT_DATABASE, AttachmentSlot, LoadoutConfig } from '../game/gunsmith';
import { computeWeaponStats, WEAPON_REGISTRY } from '../game/weapons';

interface GunsmithModalProps {
  open: boolean;
  loadout: LoadoutConfig;
  onChangeLoadout: (next: LoadoutConfig) => void;
  onClose: () => void;
}

export const GunsmithModal: React.FC<GunsmithModalProps> = ({ open, loadout, onChangeLoadout, onClose }) => {
  if (!open) return null;

  const currentWeapon = WEAPON_REGISTRY.find((w) => w.id === loadout.weaponId) || WEAPON_REGISTRY[0];
  const stats = computeWeaponStats(currentWeapon, loadout);

  const slots: { slot: AttachmentSlot; label: string }[] = [
    { slot: 'optic', label: 'Optic / Scope' },
    { slot: 'muzzle', label: 'Muzzle / Suppressor' },
    { slot: 'magazine', label: 'Magazine' },
    { slot: 'stock', label: 'Stock' },
    { slot: 'underbarrel', label: 'Underbarrel' },
    { slot: 'laser', label: 'Laser Sight' },
    { slot: 'grip', label: 'Grip Tape' },
    { slot: 'ammo', label: 'Ammo Type' },
  ];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#070b11]/90 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Gunsmith Weapon Customization Workbench"
        className="w-full max-w-4xl bg-[#111822] border-2 border-[#3b4b61] p-6 shadow-2xl flex flex-col max-h-[90vh]"
      >
        <div className="flex items-center justify-between border-b border-[#253142] pb-4 mb-5">
          <div>
            <div className="font-mono-tech text-xs uppercase tracking-[0.2em] text-[#38bdf8]">
              BLOX ROYALE // GUNSMITH WORKBENCH
            </div>
            <h2 className="font-tactical font-extrabold text-2xl tracking-wider uppercase text-[#f59e0b] mt-0.5">
              Modular Weapon Customization
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-[#1f2937] hover:bg-[#374151] text-[#f8fafc] font-tactical font-semibold text-sm border border-[#4b5563] cursor-pointer"
          >
            Close &amp; Save [ESC]
          </button>
        </div>

        {/* Weapon Selector */}
        <div className="flex gap-3 mb-6">
          {WEAPON_REGISTRY.map((w) => (
            <button
              key={w.id}
              type="button"
              onClick={() => onChangeLoadout({ ...loadout, weaponId: w.id })}
              className={`flex-1 py-3 px-4 border text-left cursor-pointer transition-colors ${
                loadout.weaponId === w.id ? 'bg-[#1e293b] border-[#f59e0b]' : 'bg-[#0d121a] border-[#253142] hover:border-[#475569]'
              }`}
            >
              <div className="font-mono-tech text-xs text-[#94a3b8]">{w.category}</div>
              <div className="font-tactical font-bold text-sm text-[#f8fafc]">{w.name}</div>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 overflow-y-auto pr-2">
          {/* Attachment Slots Matrix */}
          <div className="space-y-3">
            <h3 className="font-tactical font-semibold text-sm text-[#cbd5e1] uppercase tracking-wider mb-2">
              Attachment Slots
            </h3>
            {slots.map(({ slot, label }) => {
              const options = ATTACHMENT_DATABASE[slot] || [];
              const activeId = loadout.attachments[slot];
              return (
                <div key={slot} className="p-3 bg-[#0d121a] border border-[#253142] flex items-center justify-between">
                  <div>
                    <div className="font-mono-tech text-[10px] uppercase text-[#94a3b8]">{label}</div>
                    <div className="font-tactical text-xs text-[#f8fafc]">
                      {options.find((o) => o.id === activeId)?.name || 'Default Stock'}
                    </div>
                  </div>
                  <select
                    value={activeId || ''}
                    onChange={(e) => {
                      const nextAtt = { ...loadout.attachments };
                      if (!e.target.value) delete nextAtt[slot];
                      else nextAtt[slot] = e.target.value;
                      onChangeLoadout({ ...loadout, attachments: nextAtt });
                    }}
                    className="bg-[#1e293b] text-[#f8fafc] font-mono-tech text-xs px-3 py-1.5 border border-[#334155] cursor-pointer"
                  >
                    <option value="">Standard Issue</option>
                    {options.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.name}
                      </option>
                    ))}
                  </select>
                </div>
              );
            })}
          </div>

          {/* Dynamic Stat Block */}
          <div className="p-5 bg-[#0d121a] border border-[#253142] flex flex-col justify-between">
            <div>
              <h3 className="font-tactical font-semibold text-sm text-[#cbd5e1] uppercase tracking-wider mb-4 border-b border-[#253142] pb-2">
                Weapon Performance Stats
              </h3>
              <div className="space-y-4 font-mono-tech text-sm">
                <div>
                  <div className="flex justify-between text-xs text-[#94a3b8] mb-1">
                    <span>Base Damage</span>
                    <span className="text-[#f59e0b] font-bold">{stats.damage}</span>
                  </div>
                  <div className="h-2 bg-[#1e293b] overflow-hidden"><div className="h-full bg-[#f59e0b]" style={{ width: `${Math.min(100, (stats.damage / 120) * 100)}%` }} /></div>
                </div>
                <div>
                  <div className="flex justify-between text-xs text-[#94a3b8] mb-1">
                    <span>Effective Range</span>
                    <span className="text-[#38bdf8] font-bold">{stats.range}m</span>
                  </div>
                  <div className="h-2 bg-[#1e293b] overflow-hidden"><div className="h-full bg-[#38bdf8]" style={{ width: `${Math.min(100, (stats.range / 160) * 100)}%` }} /></div>
                </div>
                <div>
                  <div className="flex justify-between text-xs text-[#94a3b8] mb-1">
                    <span>Recoil Control</span>
                    <span className="text-[#fb7185] font-bold">{stats.recoil}</span>
                  </div>
                  <div className="h-2 bg-[#1e293b] overflow-hidden"><div className="h-full bg-[#fb7185]" style={{ width: `${Math.min(100, stats.recoil * 100)}%` }} /></div>
                </div>
                <div>
                  <div className="flex justify-between text-xs text-[#94a3b8] mb-1">
                    <span>Mobility / Handling</span>
                    <span className="text-[#10b981] font-bold">{stats.mobility}x</span>
                  </div>
                  <div className="h-2 bg-[#1e293b] overflow-hidden"><div className="h-full bg-[#10b981]" style={{ width: `${Math.min(100, stats.mobility * 80)}%` }} /></div>
                </div>
                <div className="pt-2 border-t border-[#253142] flex justify-between text-xs text-[#cbd5e1]">
                  <span>Mag Size: <strong className="text-[#f8fafc]">{stats.magSize} rds</strong></span>
                  <span>Fire Rate: <strong className="text-[#f8fafc]">{stats.fireRate} rps</strong></span>
                </div>
              </div>
            </div>

            <div className="mt-6 p-3 bg-[#16202e] border border-[#334155] text-center font-mono-tech text-[11px] text-[#94a3b8]">
              UNLIMITED MODULAR ATTACHMENTS · CHANGES APPLY INSTANTLY IN COMBAT
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
