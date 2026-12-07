/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface LootItem {
  id: string;
  type: 'weapon' | 'armor' | 'medkit' | 'ammo';
  itemId?: string;
  x: number;
  y: number;
  z: number;
  active: boolean;
}

export interface BuildingSpec {
  id: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  colorHex: string;
  destructible: boolean;
  hp: number;
}

export const MAP_SIZE = 180; // half extent 90

export const ISLAND_BUILDINGS: BuildingSpec[] = [
  { id: 'b1', x: -30, z: -35, width: 22, depth: 18, height: 9, colorHex: '#8b7355', destructible: true, hp: 250 },
  { id: 'b2', x: 28, z: -40, width: 26, depth: 20, height: 11, colorHex: '#708090', destructible: true, hp: 300 },
  { id: 'b3', x: 0, z: 25, width: 34, depth: 28, height: 14, colorHex: '#a0522d', destructible: true, hp: 400 },
  { id: 'b4', x: -45, z: 30, width: 18, depth: 18, height: 8, colorHex: '#556b2f', destructible: true, hp: 200 },
  { id: 'b5', x: 42, z: 35, width: 20, depth: 22, height: 10, colorHex: '#483d8b', destructible: true, hp: 250 },
];

export const INITIAL_LOOT_ITEMS: LootItem[] = [
  { id: 'l1', type: 'weapon', itemId: 'scar_h', x: -28, y: 0, z: -33, active: true },
  { id: 'l2', type: 'weapon', itemId: 'vector_smg', x: 26, y: 0, z: -38, active: true },
  { id: 'l3', type: 'weapon', itemId: 'barrett_sniper', x: 2, y: 2, z: 27, active: true },
  { id: 'l4', type: 'armor', x: -42, y: 0, z: 28, active: true },
  { id: 'l5', type: 'medkit', x: 40, y: 0, z: 32, active: true },
  { id: 'l6', type: 'ammo', x: -5, y: 0, z: 10, active: true },
  { id: 'l7', type: 'ammo', x: 15, y: 0, z: -10, active: true },
];

export function groundHeightAt(_x: number, _z: number): number {
  return 0; // Flat tactical island arena with elevation variants
}
