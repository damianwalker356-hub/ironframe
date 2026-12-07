/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';
export type GameOutcome = 'none' | 'victory' | 'defeat';

export type WeaponId = 0 | 1 | 2;

export interface WeaponSpec {
  id: WeaponId;
  keyLabel: string;
  name: string;
  role: string;
  damage: number;
  fireInterval: number;
  magSize: number;
  reloadTime: number;
  pellets: number;
  spreadRad: number;
  range: number;
  piercing: boolean;
  recoilKick: number;
  adsFov: number;
  adsSpreadFactor: number;
  accentHex: string;
}

export const WEAPONS: readonly WeaponSpec[] = [
  {
    id: 0,
    keyLabel: '1',
    name: 'MK-4 CARBINE',
    role: 'Rapid Kinetic',
    damage: 24,
    fireInterval: 0.125,
    magSize: 28,
    reloadTime: 1.15,
    pellets: 1,
    spreadRad: 0.012,
    range: 85,
    piercing: false,
    recoilKick: 0.022,
    adsFov: 46,
    adsSpreadFactor: 0.25,
    accentHex: '#f59e0b',
  },
  {
    id: 1,
    keyLabel: '2',
    name: 'ARC SCATTER',
    role: 'Heavy CQB Burst',
    damage: 18,
    fireInterval: 0.58,
    magSize: 8,
    reloadTime: 1.4,
    pellets: 6,
    spreadRad: 0.068,
    range: 34,
    piercing: false,
    recoilKick: 0.065,
    adsFov: 56,
    adsSpreadFactor: 0.65,
    accentHex: '#38bdf8',
  },
  {
    id: 2,
    keyLabel: '3',
    name: 'RAIL LANCE',
    role: 'Piercing Velocity',
    damage: 85,
    fireInterval: 0.85,
    magSize: 5,
    reloadTime: 1.65,
    pellets: 1,
    spreadRad: 0.0015,
    range: 120,
    piercing: true,
    recoilKick: 0.085,
    adsFov: 28,
    adsSpreadFactor: 0.1,
    accentHex: '#fb7185',
  },
] as const;

export interface AabbObstacle {
  id: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  kind: 'bunker' | 'crate' | 'pillar' | 'platform' | 'cliff' | 'tower';
  walkableTop: boolean;
}

export interface PickupItem {
  id: number;
  kind: 'health' | 'armor' | 'ammo';
  x: number;
  y: number;
  z: number;
  active: boolean;
  respawnTimer: number;
}

export interface InputState {
  forward: number; // -1..1
  strafe: number; // -1..1
  sprint: boolean;
  jumpJustPressed: boolean;
  jumpHeld: boolean;
  fireHeld: boolean;
  fireJustPressed: boolean;
  adsHeld: boolean;
  reloadJustPressed: boolean;
  weaponSelect: WeaponId | null;
  yawDelta: number;
  pitchDelta: number;
}

export type SimEventType =
  | 'fire'
  | 'hit'
  | 'kill'
  | 'player_hurt'
  | 'jump'
  | 'land'
  | 'pickup'
  | 'reload_start'
  | 'reload_done'
  | 'enemy_telegraph'
  | 'wave_clear'
  | 'tracer';

export interface SimEvent {
  type: SimEventType;
  x: number;
  y: number;
  z: number;
  x2?: number;
  y2?: number;
  z2?: number;
  weaponId?: WeaponId;
  heavy?: boolean;
  label?: string;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  armor: number;
  maxArmor: number;
  score: number;
  bestScore: number;
  combo: number;
  wave: number;
  maxWaves: number;
  hostilesRemaining: number;
  weaponId: WeaponId;
  ammo: [number, number, number];
  reloading: boolean;
  reloadProgress: number;
  hitmarkerTimer: number;
  hurtFlashTimer: number;
  waveBannerTimer: number;
  kills: number;
  shotsFired: number;
  shotsHit: number;
  elapsedSec: number;
  outcome: GameOutcome;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  adsAmount: number;
  isAds: boolean;
  legacyCpuMode: boolean;
}
