/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ParticleEffect {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  colorHex: string;
  size: number;
  life: number;
  maxLife: number;
}

export interface BloodDecal {
  x: number;
  z: number;
  size: number;
  opacity: number;
}
