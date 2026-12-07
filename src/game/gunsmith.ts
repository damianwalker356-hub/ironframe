/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type AttachmentSlot = 'optic' | 'muzzle' | 'magazine' | 'stock' | 'underbarrel' | 'laser' | 'grip' | 'ammo';

export interface AttachmentItem {
  id: string;
  name: string;
  slot: AttachmentSlot;
  description: string;
  modifiers: {
    damage?: number;
    range?: number;
    recoil?: number;
    mobility?: number;
    fireRate?: number;
    magSize?: number;
    adsSpeed?: number;
  };
}

export const ATTACHMENT_DATABASE: Record<AttachmentSlot, AttachmentItem[]> = {
  optic: [
    { id: 'opt_holo', name: 'Holographic Reflex', slot: 'optic', description: 'Clear 1.5x tactical open window sight.', modifiers: { adsSpeed: 0.1, range: 5 } },
    { id: 'opt_acog', name: 'ACOG 4x Scope', slot: 'optic', description: 'Medium range magnification scope with stadia lines.', modifiers: { range: 25, adsSpeed: -0.15 } },
    { id: 'opt_thermal', name: 'Thermal Sniper Scope', slot: 'optic', description: 'High zoom thermal signature optics.', modifiers: { range: 45, adsSpeed: -0.3 } },
  ],
  muzzle: [
    { id: 'muz_suppressor', name: 'Monolithic Suppressor', slot: 'muzzle', description: 'Reduces muzzle flash and extends effective range.', modifiers: { range: 15, recoil: -0.1 } },
    { id: 'muz_compensator', name: 'Tactical Muzzle Brake', slot: 'muzzle', description: 'Significantly cuts vertical and horizontal recoil.', modifiers: { recoil: -0.28 } },
  ],
  magazine: [
    { id: 'mag_extended', name: 'Extended Drum Mag', slot: 'magazine', description: '+50% ammunition capacity at slight mobility cost.', modifiers: { magSize: 1.5, mobility: -0.08 } },
    { id: 'mag_fast', name: 'Quickdraw Mag', slot: 'magazine', description: 'Lightning fast reload times.', modifiers: { fireRate: 0.1 } },
  ],
  stock: [
    { id: 'stk_tactical', name: 'CQB Wire Stock', slot: 'stock', description: 'Faster sprint-to-fire and ADS speed.', modifiers: { mobility: 0.15, adsSpeed: 0.2 } },
    { id: 'stk_heavy', name: 'Precision Heavy Stock', slot: 'stock', description: 'Rock-solid stability while firing.', modifiers: { recoil: -0.2 } },
  ],
  underbarrel: [
    { id: 'grip_vertical', name: 'Operator Foregrip', slot: 'underbarrel', description: 'Improves vertical recoil control.', modifiers: { recoil: -0.15 } },
    { id: 'grip_angled', name: 'Angled Foregrip', slot: 'underbarrel', description: 'Faster ADS time and weapon stabilization.', modifiers: { adsSpeed: 0.15 } },
  ],
  laser: [
    { id: 'lsr_5mw', name: '5mW Combat Laser', slot: 'laser', description: 'Pinpoint hip-fire accuracy laser sight.', modifiers: { mobility: 0.05 } },
  ],
  grip: [
    { id: 'grp_stippled', name: 'Stippled Grip Tape', slot: 'grip', description: 'Aggressive texture for fast weapon handling.', modifiers: { adsSpeed: 0.12 } },
  ],
  ammo: [
    { id: 'ammo_ap', name: 'Armor-Piercing Rounds', slot: 'ammo', description: 'High penetration ballistic rounds.', modifiers: { damage: 8, range: 10 } },
    { id: 'ammo_hp', name: 'Hollow-Point Rounds', slot: 'ammo', description: 'Devastating flesh damage.', modifiers: { damage: 14 } },
  ],
};

export interface LoadoutConfig {
  weaponId: string;
  attachments: Partial<Record<AttachmentSlot, string>>;
}
