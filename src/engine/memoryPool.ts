/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export class LinearFrameArena {
  public readonly buffer: ArrayBuffer;
  public readonly f32: Float32Array;
  public readonly u32: Uint32Array;
  public readonly byteCapacity: number;
  public usedBytes = 0;
  public peakBytes = 0;

  constructor(byteCapacity = 64 * 1024) {
    this.byteCapacity = byteCapacity;
    this.buffer = new ArrayBuffer(byteCapacity);
    this.f32 = new Float32Array(this.buffer);
    this.u32 = new Uint32Array(this.buffer);
  }

  public reset(): void {
    if (this.usedBytes > this.peakBytes) {
      this.peakBytes = this.usedBytes;
    }
    this.usedBytes = 0;
  }

  public allocFloats(count: number): number {
    const bytesNeeded = count * 4;
    const alignedBytes = (bytesNeeded + 7) & ~7;
    if (this.usedBytes + alignedBytes > this.byteCapacity) {
      throw new RangeError('LinearFrameArena out of memory');
    }
    const floatOffset = this.usedBytes >> 2;
    this.usedBytes += alignedBytes;
    return floatOffset;
  }
}

export enum EnemyArchetype {
  Rusher = 0,
  Sentinel = 1,
  Juggernaut = 2,
}

export enum EnemyLifeState {
  Dead = 0,
  Alive = 1,
  Dying = 2,
}

export class SoaEnemyPool {
  public readonly capacity: number;
  public readonly active: Uint8Array;
  public readonly archetype: Uint8Array;
  public readonly x: Float32Array;
  public readonly y: Float32Array;
  public readonly z: Float32Array;
  public readonly vx: Float32Array;
  public readonly vy: Float32Array;
  public readonly vz: Float32Array;
  public readonly yaw: Float32Array;
  public readonly hp: Float32Array;
  public readonly maxHp: Float32Array;
  public readonly radius: Float32Array;
  public readonly height: Float32Array;
  public readonly attackTimer: Float32Array;
  public readonly telegraphTimer: Float32Array;
  public readonly flashTimer: Float32Array;
  public readonly koTimer: Float32Array;
  public readonly gaitPhase: Float32Array;
  public readonly strafeSign: Int8Array;
  public readonly hasToken: Uint8Array;

  private freeStack: Int32Array;
  private freeTop = 0;
  public aliveCount = 0;

  constructor(capacity = 48) {
    this.capacity = capacity;
    this.active = new Uint8Array(capacity);
    this.archetype = new Uint8Array(capacity);
    this.x = new Float32Array(capacity);
    this.y = new Float32Array(capacity);
    this.z = new Float32Array(capacity);
    this.vx = new Float32Array(capacity);
    this.vy = new Float32Array(capacity);
    this.vz = new Float32Array(capacity);
    this.yaw = new Float32Array(capacity);
    this.hp = new Float32Array(capacity);
    this.maxHp = new Float32Array(capacity);
    this.radius = new Float32Array(capacity);
    this.height = new Float32Array(capacity);
    this.attackTimer = new Float32Array(capacity);
    this.telegraphTimer = new Float32Array(capacity);
    this.flashTimer = new Float32Array(capacity);
    this.koTimer = new Float32Array(capacity);
    this.gaitPhase = new Float32Array(capacity);
    this.strafeSign = new Int8Array(capacity);
    this.hasToken = new Uint8Array(capacity);

    this.freeStack = new Int32Array(capacity);
    for (let i = 0; i < capacity; i++) {
      this.freeStack[i] = capacity - 1 - i;
    }
    this.freeTop = capacity;
  }

  public get allocatedBytes(): number {
    return this.capacity * 76;
  }

  public clear(): void {
    this.active.fill(EnemyLifeState.Dead);
    this.freeTop = this.capacity;
    for (let i = 0; i < this.capacity; i++) {
      this.freeStack[i] = this.capacity - 1 - i;
    }
    this.aliveCount = 0;
  }

  public alloc(): number {
    if (this.freeTop <= 0) return -1;
    const slot = this.freeStack[--this.freeTop];
    this.active[slot] = EnemyLifeState.Alive;
    this.aliveCount++;
    return slot;
  }

  public release(slot: number): void {
    if (this.active[slot] === EnemyLifeState.Dead) return;
    this.active[slot] = EnemyLifeState.Dead;
    this.hasToken[slot] = 0;
    this.freeStack[this.freeTop++] = slot;
    this.aliveCount = Math.max(0, this.aliveCount - 1);
  }
}

export class SoaProjectilePool {
  public readonly capacity: number;
  public readonly active: Uint8Array;
  public readonly isEnemy: Uint8Array;
  public readonly x: Float32Array;
  public readonly y: Float32Array;
  public readonly z: Float32Array;
  public readonly vx: Float32Array;
  public readonly vy: Float32Array;
  public readonly vz: Float32Array;
  public readonly life: Float32Array;
  public readonly damage: Float32Array;
  public readonly radius: Float32Array;

  private freeStack: Int32Array;
  private freeTop = 0;

  constructor(capacity = 96) {
    this.capacity = capacity;
    this.active = new Uint8Array(capacity);
    this.isEnemy = new Uint8Array(capacity);
    this.x = new Float32Array(capacity);
    this.y = new Float32Array(capacity);
    this.z = new Float32Array(capacity);
    this.vx = new Float32Array(capacity);
    this.vy = new Float32Array(capacity);
    this.vz = new Float32Array(capacity);
    this.life = new Float32Array(capacity);
    this.damage = new Float32Array(capacity);
    this.radius = new Float32Array(capacity);

    this.freeStack = new Int32Array(capacity);
    for (let i = 0; i < capacity; i++) {
      this.freeStack[i] = capacity - 1 - i;
    }
    this.freeTop = capacity;
  }

  public clear(): void {
    this.active.fill(0);
    this.freeTop = this.capacity;
    for (let i = 0; i < this.capacity; i++) {
      this.freeStack[i] = this.capacity - 1 - i;
    }
  }

  public alloc(): number {
    if (this.freeTop <= 0) return -1;
    const slot = this.freeStack[--this.freeTop];
    this.active[slot] = 1;
    return slot;
  }

  public release(slot: number): void {
    if (!this.active[slot]) return;
    this.active[slot] = 0;
    this.freeStack[this.freeTop++] = slot;
  }
}
