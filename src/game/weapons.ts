/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AttachmentSlot, ATTACHMENT_DATABASE, LoadoutConfig } from './gunsmith';

export interface WeaponSpec {
  id: string;
  name: string;
  category: 'AR' | 'SMG' | 'SNIPER' | 'SHOTGUN' | 'PISTOL';
  baseDamage: number;
  fireRate: number; // rounds per sec
  magSize: number;
  reloadTime: number;
  baseRange: number;
  baseRecoil: number;
  baseMobility: number;
  adsFov: number;
  spread: number;
  colorHex: string;
}

export const WEAPON_REGISTRY: readonly WeaponSpec[] = [
  {
    id: 'scar_h',
    name: 'MK-17 Heavy AR',
    category: 'AR',
    baseDamage: 34,
    fireRate: 11.5,
    magSize: 30,
    reloadTime: 1.4,
    baseRange: 85,
    baseRecoil: 0.22,
    baseMobility: 0.92,
    adsFov: 45,
    spread: 0.008,
    colorHex: '#d97706',
  },
  {
    id: 'vector_smg',
    name: 'KRYSS-9 SMG',
    category: 'SMG',
    baseDamage: 24,
    fireRate: 18.0,
    magSize: 35,
    reloadTime: 1.1,
    baseRange: 42,
    baseRecoil: 0.16,
    baseMobility: 1.05,
    adsFov: 52,
    spread: 0.016,
    colorHex: '#38bdf8',
  },
  {
    id: 'barrett_sniper',
    name: 'M107 .50 Sniper',
    category: 'SNIPER',
    baseDamage: 115,
    fireRate: 1.2,
    magSize: 7,
    reloadTime: 2.2,
    baseRange: 160,
    baseRecoil: 0.75,
    baseMobility: 0.78,
    adsFov: 22,
    spread: 0.0005,
    colorHex: '#fb7185',
  },
  {
    id: 'spas_shotgun',
    name: 'SPAS-12 Tactical',
    category: 'SHOTGUN',
    baseDamage: 22, // per pellet (8 pellets)
    fireRate: 2.2,
    magSize: 8,
    reloadTime: 1.8,
    baseRange: 28,
    baseRecoil: 0.55,
    baseMobility: 0.95,
    adsFov: 58,
    spread: 0.065,
    colorHex: '#10b981',
  },
];

export interface ComputedWeaponStats {
  damage: number;
  range: number;
  recoil: number;
  mobility: number;
  fireRate: number;
  magSize: number;
  adsFov: number;
}

export function computeWeaponStats(spec: WeaponSpec, loadout: LoadoutConfig): ComputedWeaponStats {
  let damage = spec.baseDamage;
  let range = spec.baseRange;
  let recoil = spec.baseRecoil;
  let mobility = spec.baseMobility;
  let fireRate = spec.fireRate;
  let magSize = spec.magSize;
  let adsFov = spec.adsFov;

  for (const [slot, itemId] of Object.entries(loadout.attachments)) {
    if (!itemId) continue;
    const item = ATTACHMENT_DATABASE[slot as AttachmentSlot]?.find((a) => a.id === itemId);
    if (!item) continue;

    if (item.modifiers.damage) damage += item.modifiers.damage;
    if (item.modifiers.range) range += item.modifiers.range;
    if (item.modifiers.recoil) recoil = Math.max(0.05, recoil + item.modifiers.recoil);
    if (item.modifiers.mobility) mobility += item.modifiers.mobility;
    if (item.modifiers.fireRate) fireRate *= 1 + item.modifiers.fireRate;
    if (item.modifiers.magSize) magSize = Math.round(magSize * item.modifiers.magSize);
    if (item.slot === 'optic' && item.id === 'opt_acog') adsFov = 32;
    if (item.slot === 'optic' && item.id === 'opt_thermal') adsFov = 18;
  }

  return { damage: Math.round(damage), range: Math.round(range), recoil: Number(recoil.toFixed(2)), mobility: Number(mobility.toFixed(2)), fireRate: Number(fireRate.toFixed(1)), magSize, adsFov };
}
