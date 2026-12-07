/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface BotEntity {
  id: number;
  name: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  hp: number;
  maxHp: number;
  armor: number;
  yaw: number;
  state: 'patrol' | 'combat' | 'flee';
  targetX: number;
  targetZ: number;
  attackCooldown: number;
  alive: boolean;
}

export const INITIAL_BOTS: BotEntity[] = [
  { id: 1, name: 'Ghost_OP', x: 45, y: 0, z: -45, vx: 0, vz: 0, hp: 100, maxHp: 100, armor: 50, yaw: 0, state: 'patrol', targetX: 0, targetZ: 0, attackCooldown: 0, alive: true },
  { id: 2, name: 'Viper_99', x: -50, y: 0, z: 45, vx: 0, vz: 0, hp: 100, maxHp: 100, armor: 50, yaw: 0, state: 'patrol', targetX: 20, targetZ: -20, attackCooldown: 0, alive: true },
  { id: 3, name: 'Shadow_Reaper', x: -40, y: 0, z: -40, vx: 0, vz: 0, hp: 100, maxHp: 100, armor: 50, yaw: 0, state: 'patrol', targetX: -10, targetZ: 10, attackCooldown: 0, alive: true },
  { id: 4, name: 'Apex_Sniper', x: 50, y: 0, z: 50, vx: 0, vz: 0, hp: 100, maxHp: 100, armor: 50, yaw: 0, state: 'patrol', targetX: 10, targetZ: 10, attackCooldown: 0, alive: true },
  { id: 5, name: 'Titan_Breacher', x: 0, y: 0, z: -60, vx: 0, vz: 0, hp: 100, maxHp: 100, armor: 50, yaw: 0, state: 'patrol', targetX: 0, targetZ: 0, attackCooldown: 0, alive: true },
];
