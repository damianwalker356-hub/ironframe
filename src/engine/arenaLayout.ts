/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AabbObstacle, PickupItem } from './types';

export const ARENA_HALF_EXTENT = 54;

export const ARENA_OBSTACLES: readonly AabbObstacle[] = [
  {
    id: 'central_spire_base',
    minX: -4.5,
    maxX: 4.5,
    minY: 0,
    maxY: 11,
    minZ: -3.2,
    maxZ: 3.2,
    kind: 'tower',
    walkableTop: true,
  },
  {
    id: 'compound_north',
    minX: -18,
    maxX: 18,
    minY: 0,
    maxY: 5.2,
    minZ: -34,
    maxZ: -24,
    kind: 'bunker',
    walkableTop: true,
  },
  {
    id: 'compound_east',
    minX: 24,
    maxX: 42,
    minY: 0,
    maxY: 4.8,
    minZ: -10,
    maxZ: 10,
    kind: 'bunker',
    walkableTop: true,
  },
  {
    id: 'compound_west',
    minX: -42,
    maxX: -24,
    minY: 0,
    maxY: 4.8,
    minZ: -10,
    maxZ: 10,
    kind: 'bunker',
    walkableTop: true,
  },
  {
    id: 'hesco_bastion_ne',
    minX: 26,
    maxX: 36,
    minY: 0,
    maxY: 2.2,
    minZ: -28,
    maxZ: -20,
    kind: 'crate',
    walkableTop: true,
  },
  {
    id: 'hesco_bastion_nw',
    minX: -36,
    maxX: -26,
    minY: 0,
    maxY: 2.2,
    minZ: -28,
    maxZ: -20,
    kind: 'crate',
    walkableTop: true,
  },
  {
    id: 'gate_pillar_l',
    minX: -12,
    maxX: -9,
    minY: 0,
    maxY: 4.0,
    minZ: 18,
    maxZ: 21,
    kind: 'pillar',
    walkableTop: false,
  },
  {
    id: 'gate_pillar_r',
    minX: 9,
    maxX: 12,
    minY: 0,
    maxY: 4.0,
    minZ: 18,
    maxZ: 21,
    kind: 'pillar',
    walkableTop: false,
  },
  {
    id: 'step_platform_1',
    minX: -8,
    maxX: -3,
    minY: 0,
    maxY: 1.8,
    minZ: 8,
    maxZ: 13,
    kind: 'platform',
    walkableTop: true,
  },
  {
    id: 'step_platform_2',
    minX: 3,
    maxX: 8,
    minY: 0,
    maxY: 1.8,
    minZ: 8,
    maxZ: 13,
    kind: 'platform',
    walkableTop: true,
  },
] as const;

export interface SpawnPoint {
  x: number;
  z: number;
}

export const ENEMY_SPAWN_POINTS: readonly SpawnPoint[] = [
  { x: -10, z: -8 },
  { x: 10, z: -8 },
  { x: -32, z: -28 },
  { x: 32, z: -28 },
  { x: 0, z: -46 },
  { x: -44, z: 0 },
  { x: 44, z: 0 },
  { x: -22, z: 32 },
  { x: 22, z: 32 },
] as const;

export const INITIAL_PICKUPS: Omit<PickupItem, 'active' | 'respawnTimer'>[] = [
  { id: 1, kind: 'health', x: 0, y: 0, z: -16 },
  { id: 2, kind: 'armor', x: -26, y: 0, z: 0 },
  { id: 3, kind: 'ammo', x: 26, y: 0, z: 0 },
  { id: 4, kind: 'health', x: -32, y: 0, z: -28 },
  { id: 5, kind: 'armor', x: 32, y: 0, z: -28 },
  { id: 6, kind: 'ammo', x: 0, y: 0, z: 36 },
];

export function groundHeightAt(x: number, z: number): number {
  for (let i = 0; i < ARENA_OBSTACLES.length; i++) {
    const o = ARENA_OBSTACLES[i];
    if (o.walkableTop && x >= o.minX && x <= o.maxX && z >= o.minZ && z <= o.maxZ) {
      return o.maxY;
    }
  }
  return 0;
}
