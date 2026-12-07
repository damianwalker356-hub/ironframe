/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  ARENA_HALF_EXTENT,
  ARENA_OBSTACLES,
  ENEMY_SPAWN_POINTS,
  groundHeightAt,
  INITIAL_PICKUPS,
} from './arenaLayout';
import {
  EnemyArchetype,
  EnemyLifeState,
  LinearFrameArena,
  SoaEnemyPool,
  SoaProjectilePool,
} from './memoryPool';
import {
  GameOutcome,
  HudSnapshot,
  InputState,
  PickupItem,
  SimEvent,
  WEAPONS,
  WeaponId,
} from './types';

export const PLAYER_RADIUS = 0.55;
export const PLAYER_EYE_HEIGHT = 1.72;
export const MAX_WAVES = 4;
export const MAX_ATTACK_TOKENS = 3;

export interface WaveDefinition {
  rushers: number;
  sentinels: number;
  juggernauts: number;
  speedScale: number;
}

export const WAVE_DEFINITIONS: readonly WaveDefinition[] = [
  { rushers: 4, sentinels: 2, juggernauts: 0, speedScale: 1.0 },
  { rushers: 5, sentinels: 3, juggernauts: 1, speedScale: 1.08 },
  { rushers: 6, sentinels: 4, juggernauts: 2, speedScale: 1.15 },
  { rushers: 7, sentinels: 5, juggernauts: 3, speedScale: 1.22 },
];

export class FpsSimulation {
  public readonly frameArena = new LinearFrameArena(64 * 1024);
  public readonly enemies = new SoaEnemyPool(48);
  public readonly projectiles = new SoaProjectilePool(96);

  public pickups: PickupItem[] = [];
  public events: SimEvent[] = [];

  // Player state
  public playerX = 0;
  public playerY = 0;
  public playerZ = 28;
  public playerVx = 0;
  public playerVy = 0;
  public playerVz = 0;
  public playerYaw = 0; // 0 looks along -Z toward central Comms Spire
  public playerPitch = 0.03;
  public grounded = true;
  public coyoteTimer = 0;
  public jumpBufferTimer = 0;
  public walkCycleDist = 0;

  public hp = 100;
  public maxHp = 100;
  public armor = 50;
  public maxArmor = 100;

  public weaponId: WeaponId = 0;
  public ammo: [number, number, number] = [28, 8, 5];
  public fireCooldown = 0;
  public reloading = false;
  public reloadTimer = 0;
  public weaponRecoil = 0;
  public adsAmount = 0;

  // Juice / feel timers
  public hitstopTimer = 0;
  public trauma = 0;
  public hitmarkerTimer = 0;
  public hurtFlashTimer = 0;
  public waveBannerTimer = 0;

  // Progression
  public wave = 1;
  public pendingSpawnQueue: EnemyArchetype[] = [];
  public spawnTimer = 0;
  public waveTransitionTimer = 0;
  public score = 0;
  public bestScore = 0;
  public combo = 1;
  public comboTimer = 0;
  public kills = 0;
  public shotsFired = 0;
  public shotsHit = 0;
  public elapsedSec = 0;
  public outcome: GameOutcome = 'none';
  public legacyCpuMode = false;

  private rngState = 0x51a7c0de;
  private spawnPointCursor = 0;

  constructor(bestScore = 0) {
    this.bestScore = bestScore;
    this.resetRun();
  }

  public nextRand(): number {
    let x = this.rngState | 0;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    this.rngState = x;
    return ((x >>> 0) % 100000) / 100000;
  }

  public resetRun(seed = 0x51a7c0de): void {
    this.rngState = seed;
    this.enemies.clear();
    this.projectiles.clear();
    this.frameArena.reset();
    this.events.length = 0;

    this.playerX = 0;
    this.playerY = 0;
    this.playerZ = 28;
    this.playerVx = 0;
    this.playerVy = 0;
    this.playerVz = 0;
    this.playerYaw = 0;
    this.playerPitch = 0.02;
    this.grounded = true;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.walkCycleDist = 0;

    this.hp = 100;
    this.armor = 50;
    this.weaponId = 0;
    this.ammo = [WEAPONS[0].magSize, WEAPONS[1].magSize, WEAPONS[2].magSize];
    this.fireCooldown = 0;
    this.reloading = false;
    this.reloadTimer = 0;
    this.weaponRecoil = 0;
    this.adsAmount = 0;

    this.hitstopTimer = 0;
    this.trauma = 0;
    this.hitmarkerTimer = 0;
    this.hurtFlashTimer = 0;
    this.waveBannerTimer = 2.4;

    this.wave = 1;
    this.score = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.kills = 0;
    this.shotsFired = 0;
    this.shotsHit = 0;
    this.elapsedSec = 0;
    this.outcome = 'none';
    this.spawnPointCursor = 0;

    this.pickups = INITIAL_PICKUPS.map((p) => ({
      ...p,
      active: true,
      respawnTimer: 0,
    }));

    this.queueWave(1);
    this.spawnNextFromQueue();
    this.spawnNextFromQueue();
    this.spawnNextFromQueue();
  }

  private queueWave(waveNum: number): void {
    const def = WAVE_DEFINITIONS[Math.min(waveNum - 1, WAVE_DEFINITIONS.length - 1)];
    this.pendingSpawnQueue.length = 0;
    for (let i = 0; i < def.rushers; i++) this.pendingSpawnQueue.push(EnemyArchetype.Rusher);
    for (let i = 0; i < def.sentinels; i++) this.pendingSpawnQueue.push(EnemyArchetype.Sentinel);
    for (let i = 0; i < def.juggernauts; i++) this.pendingSpawnQueue.push(EnemyArchetype.Juggernaut);
    this.spawnTimer = 0.4;
    this.waveTransitionTimer = 0;
  }

  private spawnNextFromQueue(): void {
    if (this.pendingSpawnQueue.length === 0) return;
    const arch = this.pendingSpawnQueue.shift()!;
    const slot = this.enemies.alloc();
    if (slot < 0) return;

    const pt = ENEMY_SPAWN_POINTS[this.spawnPointCursor % ENEMY_SPAWN_POINTS.length];
    this.spawnPointCursor++;

    this.enemies.archetype[slot] = arch;
    this.enemies.x[slot] = pt.x + (this.nextRand() - 0.5) * 2.5;
    this.enemies.z[slot] = pt.z + (this.nextRand() - 0.5) * 2.5;
    this.enemies.y[slot] = groundHeightAt(this.enemies.x[slot], this.enemies.z[slot]);
    this.enemies.vx[slot] = 0;
    this.enemies.vy[slot] = 0;
    this.enemies.vz[slot] = 0;
    this.enemies.strafeSign[slot] = this.nextRand() > 0.5 ? 1 : -1;

    if (arch === EnemyArchetype.Rusher) {
      this.enemies.maxHp[slot] = 55;
      this.enemies.hp[slot] = 55;
      this.enemies.radius[slot] = 0.62;
      this.enemies.height[slot] = 1.75;
      this.enemies.attackTimer[slot] = 1.1 + this.nextRand() * 0.6;
    } else if (arch === EnemyArchetype.Sentinel) {
      this.enemies.maxHp[slot] = 85;
      this.enemies.hp[slot] = 85;
      this.enemies.radius[slot] = 0.72;
      this.enemies.height[slot] = 2.05;
      this.enemies.attackTimer[slot] = 1.4 + this.nextRand() * 0.9;
    } else {
      this.enemies.maxHp[slot] = 210;
      this.enemies.hp[slot] = 210;
      this.enemies.radius[slot] = 0.98;
      this.enemies.height[slot] = 2.55;
      this.enemies.attackTimer[slot] = 1.9 + this.nextRand() * 0.8;
    }
  }

  public getHudSnapshot(): HudSnapshot {
    return {
      hp: Math.max(0, Math.round(this.hp)),
      maxHp: this.maxHp,
      armor: Math.max(0, Math.round(this.armor)),
      maxArmor: this.maxArmor,
      score: Math.round(this.score),
      bestScore: Math.round(this.bestScore),
      combo: this.combo,
      wave: this.wave,
      maxWaves: MAX_WAVES,
      hostilesRemaining: this.enemies.aliveCount + this.pendingSpawnQueue.length,
      weaponId: this.weaponId,
      ammo: [this.ammo[0], this.ammo[1], this.ammo[2]],
      reloading: this.reloading,
      reloadProgress: this.reloading
        ? Math.min(1, 1 - this.reloadTimer / WEAPONS[this.weaponId].reloadTime)
        : 0,
      hitmarkerTimer: this.hitmarkerTimer,
      hurtFlashTimer: this.hurtFlashTimer,
      waveBannerTimer: this.waveBannerTimer,
      kills: this.kills,
      shotsFired: this.shotsFired,
      shotsHit: this.shotsHit,
      elapsedSec: Math.round(this.elapsedSec),
      outcome: this.outcome,
      playerX: this.playerX,
      playerZ: this.playerZ,
      playerYaw: this.playerYaw,
      adsAmount: Number(this.adsAmount.toFixed(3)),
      isAds: this.adsAmount > 0.45,
      legacyCpuMode: this.legacyCpuMode,
    };
  }

  public step(input: InputState, rawDt: number): void {
    const dt = Math.min(Math.max(rawDt, 0.0001), 0.05);
    this.events.length = 0;
    this.frameArena.reset();

    if (this.outcome !== 'none') return;

    this.trauma = Math.max(0, this.trauma - dt * 2.2);
    this.hitmarkerTimer = Math.max(0, this.hitmarkerTimer - dt);
    this.hurtFlashTimer = Math.max(0, this.hurtFlashTimer - dt);
    this.waveBannerTimer = Math.max(0, this.waveBannerTimer - dt);
    this.weaponRecoil = Math.max(0, this.weaponRecoil - dt * 0.35);

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }

    this.elapsedSec += dt;
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 1;
    }

    this.playerYaw += input.yawDelta;
    this.playerPitch = Math.max(-1.25, Math.min(1.25, this.playerPitch + input.pitchDelta));

    if (input.weaponSelect !== null && input.weaponSelect !== this.weaponId) {
      this.weaponId = input.weaponSelect;
      this.reloading = false;
      this.reloadTimer = 0;
      this.fireCooldown = Math.min(this.fireCooldown, 0.12);
    }

    const weapon = WEAPONS[this.weaponId];
    if (
      input.reloadJustPressed &&
      !this.reloading &&
      this.ammo[this.weaponId] < weapon.magSize
    ) {
      this.startReload();
    }
    if (this.reloading) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.reloading = false;
        this.ammo[this.weaponId] = weapon.magSize;
        this.events.push({
          type: 'reload_done',
          x: this.playerX,
          y: this.playerY,
          z: this.playerZ,
          weaponId: this.weaponId,
        });
      }
    }

    const targetAds = input.adsHeld && !this.reloading ? 1 : 0;
    const adsBlend = 1 - Math.exp(-(targetAds > 0.5 ? 15.0 : 12.5) * dt);
    this.adsAmount += (targetAds - this.adsAmount) * adsBlend;
    if (this.adsAmount < 0.002) this.adsAmount = 0;
    else if (this.adsAmount > 0.998) this.adsAmount = 1;

    const sinY = Math.sin(this.playerYaw);
    const cosY = Math.cos(this.playerYaw);
    let moveX = -sinY * input.forward + cosY * input.strafe;
    let moveZ = -cosY * input.forward - sinY * input.strafe;
    const moveLen = Math.hypot(moveX, moveZ);
    if (moveLen > 0.001) {
      moveX /= moveLen;
      moveZ /= moveLen;
    }

    const effectiveSprint = input.sprint && this.adsAmount < 0.25;
    const adsMoveScale = 1 - this.adsAmount * 0.28;
    const moveSpeed = (effectiveSprint ? 12.2 : 8.6) * adsMoveScale;
    const accel = this.grounded ? 16.0 : 6.0;
    const targetVx = moveX * moveSpeed;
    const targetVz = moveZ * moveSpeed;
    const blend = 1 - Math.exp(-accel * dt);
    this.playerVx += (targetVx - this.playerVx) * blend;
    this.playerVz += (targetVz - this.playerVz) * blend;

    if (this.grounded) {
      this.coyoteTimer = 0.1;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }
    if (input.jumpJustPressed) {
      this.jumpBufferTimer = 0.12;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.playerVy = 8.4;
      this.grounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.events.push({ type: 'jump', x: this.playerX, y: this.playerY, z: this.playerZ });
    }
    if (!input.jumpHeld && this.playerVy > 3.2) {
      this.playerVy *= 0.85;
    }

    const wasGrounded = this.grounded;
    this.playerVy -= 22.0 * dt;
    this.playerX += this.playerVx * dt;
    this.playerZ += this.playerVz * dt;
    const resolved = this.resolveActorCollision(
      this.playerX,
      this.playerY,
      this.playerZ,
      PLAYER_RADIUS,
      PLAYER_EYE_HEIGHT,
    );
    this.playerX = resolved.x;
    this.playerZ = resolved.z;

    this.playerY += this.playerVy * dt;
    const floorH = groundHeightAt(this.playerX, this.playerZ);
    if (this.playerY <= floorH) {
      this.playerY = floorH;
      if (!wasGrounded && this.playerVy < -5.5) {
        this.events.push({ type: 'land', x: this.playerX, y: this.playerY, z: this.playerZ });
      }
      this.playerVy = 0;
      this.grounded = true;
    } else {
      this.grounded = false;
    }

    if (this.grounded) {
      this.walkCycleDist += Math.hypot(this.playerVx, this.playerVz) * dt;
    }

    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    const wantsFire = weapon.id === 0 ? input.fireHeld : input.fireJustPressed || input.fireHeld;
    if (wantsFire && this.fireCooldown <= 0 && !this.reloading) {
      if (this.ammo[this.weaponId] > 0) {
        this.fireWeapon();
      } else {
        this.startReload();
      }
    }

    this.stepPickups(dt);
    this.stepSpawning(dt);
    this.stepEnemies(dt);
    this.stepProjectiles(dt);
  }

  private startReload(): void {
    if (this.reloading) return;
    this.reloading = true;
    this.reloadTimer = WEAPONS[this.weaponId].reloadTime;
    this.events.push({
      type: 'reload_start',
      x: this.playerX,
      y: this.playerY,
      z: this.playerZ,
      weaponId: this.weaponId,
    });
  }

  private fireWeapon(): void {
    const weapon = WEAPONS[this.weaponId];
    this.ammo[this.weaponId]--;
    this.fireCooldown = weapon.fireInterval;
    this.shotsFired++;
    this.weaponRecoil = Math.min(0.14, this.weaponRecoil + weapon.recoilKick);
    this.trauma = Math.min(1, this.trauma + weapon.recoilKick * 2.2);

    const eyeX = this.playerX;
    const eyeY = this.playerY + PLAYER_EYE_HEIGHT;
    const eyeZ = this.playerZ;

    this.events.push({
      type: 'fire',
      x: eyeX,
      y: eyeY,
      z: eyeZ,
      weaponId: this.weaponId,
      heavy: weapon.id !== 0,
    });

    const cosP = Math.cos(this.playerPitch);
    const sinP = Math.sin(this.playerPitch);
    const sinY = Math.sin(this.playerYaw);
    const cosY = Math.cos(this.playerYaw);
    const baseDx = -sinY * cosP;
    const baseDy = sinP;
    const baseDz = -cosY * cosP;

    let anyHit = false;
    const spreadScale = 1 - this.adsAmount * (1 - weapon.adsSpreadFactor);

    for (let p = 0; p < weapon.pellets; p++) {
      const spreadX = (this.nextRand() - 0.5) * 2 * weapon.spreadRad * spreadScale;
      const spreadY = (this.nextRand() - 0.5) * 2 * weapon.spreadRad * spreadScale;
      let dx = baseDx + cosY * spreadX;
      let dy = baseDy + spreadY;
      let dz = baseDz - sinY * spreadX;
      const dLen = Math.hypot(dx, dy, dz);
      dx /= dLen;
      dy /= dLen;
      dz /= dLen;

      const wallDist = this.raycastObstacles(eyeX, eyeY, eyeZ, dx, dy, dz, weapon.range);
      let endDist = wallDist;

      const hits: { slot: number; dist: number; hx: number; hy: number; hz: number }[] = [];
      for (let slot = 0; slot < this.enemies.capacity; slot++) {
        if (this.enemies.active[slot] !== EnemyLifeState.Alive) continue;
        const t = this.raycastEnemy(slot, eyeX, eyeY, eyeZ, dx, dy, dz, wallDist);
        if (t >= 0) {
          hits.push({
            slot,
            dist: t,
            hx: eyeX + dx * t,
            hy: eyeY + dy * t,
            hz: eyeZ + dz * t,
          });
        }
      }

      hits.sort((a, b) => a.dist - b.dist);
      if (hits.length > 0) {
        const count = weapon.piercing ? hits.length : 1;
        for (let h = 0; h < count; h++) {
          const hit = hits[h];
          this.damageEnemy(hit.slot, weapon.damage, dx, dz, hit.hx, hit.hy, hit.hz, weapon.id !== 0);
          anyHit = true;
          if (!weapon.piercing) {
            endDist = hit.dist;
          }
        }
      }

      const hipFactor = 1 - this.adsAmount * 0.92;
      this.events.push({
        type: 'tracer',
        x: eyeX + cosY * (0.22 * hipFactor) - sinY * 0.35,
        y: eyeY - (0.16 - 0.1 * this.adsAmount),
        z: eyeZ - sinY * (0.22 * hipFactor) - cosY * 0.35,
        x2: eyeX + dx * endDist,
        y2: eyeY + dy * endDist,
        z2: eyeZ + dz * endDist,
        weaponId: this.weaponId,
      });
    }

    if (anyHit) {
      this.shotsHit++;
      this.hitmarkerTimer = 0.16;
    }

    if (this.ammo[this.weaponId] === 0) {
      this.startReload();
    }
  }

  private damageEnemy(
    slot: number,
    amount: number,
    dirX: number,
    dirZ: number,
    hx: number,
    hy: number,
    hz: number,
    heavy: boolean,
  ): void {
    this.enemies.hp[slot] -= amount;
    this.enemies.flashTimer[slot] = 0.065;
    this.enemies.vx[slot] += dirX * (heavy ? 7.5 : 3.2);
    this.enemies.vz[slot] += dirZ * (heavy ? 7.5 : 3.2);

    if (this.enemies.hp[slot] <= 0) {
      this.enemies.active[slot] = EnemyLifeState.Dying;
      this.enemies.hasToken[slot] = 0;
      this.enemies.koTimer[slot] = 0.38;
      this.enemies.vy[slot] = 3.2;
      this.hitstopTimer = Math.max(this.hitstopTimer, heavy ? 0.055 : 0.035);
      this.trauma = Math.min(1, this.trauma + 0.32);

      const arch = this.enemies.archetype[slot];
      const basePts =
        arch === EnemyArchetype.Juggernaut ? 350 : arch === EnemyArchetype.Sentinel ? 180 : 110;
      this.score += basePts * this.combo;
      if (this.score > this.bestScore) this.bestScore = this.score;
      this.combo = Math.min(8, this.combo + 1);
      this.comboTimer = 4.2;
      this.kills++;

      this.events.push({ type: 'kill', x: hx, y: hy, z: hz, heavy: true });
    } else {
      if (heavy) {
        this.hitstopTimer = Math.max(this.hitstopTimer, 0.028);
      }
      this.events.push({ type: 'hit', x: hx, y: hy, z: hz, heavy });
    }
  }

  private stepPickups(dt: number): void {
    for (let i = 0; i < this.pickups.length; i++) {
      const p = this.pickups[i];
      if (!p.active) {
        p.respawnTimer -= dt;
        if (p.respawnTimer <= 0) p.active = true;
        continue;
      }
      const dx = p.x - this.playerX;
      const dz = p.z - this.playerZ;
      const dy = p.y - this.playerY;
      if (dx * dx + dz * dz < 2.2 * 2.2 && Math.abs(dy) < 2.0) {
        let used = false;
        if (p.kind === 'health' && this.hp < this.maxHp) {
          this.hp = Math.min(this.maxHp, this.hp + 35);
          used = true;
        } else if (p.kind === 'armor' && this.armor < this.maxArmor) {
          this.armor = Math.min(this.maxArmor, this.armor + 35);
          used = true;
        } else if (p.kind === 'ammo') {
          this.ammo[0] = WEAPONS[0].magSize;
          this.ammo[1] = WEAPONS[1].magSize;
          this.ammo[2] = WEAPONS[2].magSize;
          this.reloading = false;
          used = true;
        }
        if (used) {
          p.active = false;
          p.respawnTimer = 14.0;
          this.events.push({ type: 'pickup', x: p.x, y: p.y + 0.6, z: p.z, label: p.kind });
        }
      }
    }
  }

  private stepSpawning(dt: number): void {
    let living = 0;
    for (let i = 0; i < this.enemies.capacity; i++) {
      if (this.enemies.active[i] === EnemyLifeState.Alive) living++;
    }

    if (this.pendingSpawnQueue.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && living < 8) {
        this.spawnNextFromQueue();
        this.spawnTimer = Math.max(0.75, 1.55 - this.wave * 0.16);
      }
    } else if (living === 0) {
      if (this.wave >= MAX_WAVES) {
        this.outcome = 'victory';
        if (this.score > this.bestScore) this.bestScore = this.score;
        return;
      }
      this.waveTransitionTimer += dt;
      if (this.waveTransitionTimer >= 1.6) {
        this.wave++;
        this.waveBannerTimer = 2.6;
        this.hp = Math.min(this.maxHp, this.hp + 20);
        this.queueWave(this.wave);
        this.events.push({
          type: 'wave_clear',
          x: this.playerX,
          y: this.playerY,
          z: this.playerZ,
        });
      }
    }
  }

  private stepEnemies(dt: number): void {
    const waveDef = WAVE_DEFINITIONS[Math.min(this.wave - 1, WAVE_DEFINITIONS.length - 1)];
    let activeTokens = 0;
    for (let i = 0; i < this.enemies.capacity; i++) {
      if (this.enemies.active[i] === EnemyLifeState.Alive && this.enemies.hasToken[i]) {
        activeTokens++;
      }
    }

    for (let i = 0; i < this.enemies.capacity; i++) {
      const state = this.enemies.active[i];
      if (state === EnemyLifeState.Dead) continue;

      this.enemies.flashTimer[i] = Math.max(0, this.enemies.flashTimer[i] - dt);

      if (state === EnemyLifeState.Dying) {
        this.enemies.koTimer[i] -= dt;
        this.enemies.vy[i] -= 18 * dt;
        this.enemies.x[i] += this.enemies.vx[i] * dt;
        this.enemies.y[i] = Math.max(
          groundHeightAt(this.enemies.x[i], this.enemies.z[i]),
          this.enemies.y[i] + this.enemies.vy[i] * dt,
        );
        this.enemies.z[i] += this.enemies.vz[i] * dt;
        if (this.enemies.koTimer[i] <= 0) {
          this.enemies.release(i);
        }
        continue;
      }

      const ex = this.enemies.x[i];
      const ez = this.enemies.z[i];
      const dx = this.playerX - ex;
      const dz = this.playerZ - ez;
      const dist = Math.hypot(dx, dz) || 0.001;
      const dirX = dx / dist;
      const dirZ = dz / dist;
      this.enemies.yaw[i] = Math.atan2(dirX, dirZ);

      const arch = this.enemies.archetype[i];
      let desiredVx = 0;
      let desiredVz = 0;
      const strafeX = -dirZ * this.enemies.strafeSign[i];
      const strafeZ = dirX * this.enemies.strafeSign[i];

      if (arch === EnemyArchetype.Rusher) {
        const speed = 5.9 * waveDef.speedScale;
        const weave = Math.sin(this.elapsedSec * 3.4 + i * 1.7) * 0.55;
        if (this.enemies.telegraphTimer[i] > 0) {
          desiredVx = dirX * 1.2;
          desiredVz = dirZ * 1.2;
        } else if (dist > 2.4) {
          desiredVx = (dirX + strafeX * weave) * speed;
          desiredVz = (dirZ + strafeZ * weave) * speed;
        }
      } else if (arch === EnemyArchetype.Sentinel) {
        const speed = 4.2 * waveDef.speedScale;
        const radial = dist > 22 ? 0.85 : dist < 12 ? -0.85 : 0.0;
        desiredVx = (dirX * radial + strafeX * 0.8) * speed;
        desiredVz = (dirZ * radial + strafeZ * 0.8) * speed;
      } else {
        const speed = 2.6 * waveDef.speedScale;
        if (dist > 9.5) {
          desiredVx = dirX * speed;
          desiredVz = dirZ * speed;
        } else {
          desiredVx = strafeX * speed * 0.45;
          desiredVz = strafeZ * speed * 0.45;
        }
      }

      for (let j = 0; j < this.enemies.capacity; j++) {
        if (i === j || this.enemies.active[j] !== EnemyLifeState.Alive) continue;
        const sx = ex - this.enemies.x[j];
        const sz = ez - this.enemies.z[j];
        const dSq = sx * sx + sz * sz;
        const minSep = this.enemies.radius[i] + this.enemies.radius[j] + 0.5;
        if (dSq > 0.001 && dSq < minSep * minSep) {
          const d = Math.sqrt(dSq);
          const push = ((minSep - d) / minSep) * 6.0;
          desiredVx += (sx / d) * push;
          desiredVz += (sz / d) * push;
        }
      }

      const blend = 1 - Math.exp(-8 * dt);
      this.enemies.vx[i] += (desiredVx - this.enemies.vx[i]) * blend;
      this.enemies.vz[i] += (desiredVz - this.enemies.vz[i]) * blend;

      this.enemies.x[i] += this.enemies.vx[i] * dt;
      this.enemies.z[i] += this.enemies.vz[i] * dt;
      const res = this.resolveActorCollision(
        this.enemies.x[i],
        this.enemies.y[i],
        this.enemies.z[i],
        this.enemies.radius[i],
        this.enemies.height[i],
      );
      this.enemies.x[i] = res.x;
      this.enemies.z[i] = res.z;
      this.enemies.y[i] = groundHeightAt(this.enemies.x[i], this.enemies.z[i]);
      this.enemies.gaitPhase[i] += Math.hypot(this.enemies.vx[i], this.enemies.vz[i]) * dt * 1.4;

      if (this.enemies.telegraphTimer[i] > 0) {
        this.enemies.telegraphTimer[i] -= dt;
        if (this.enemies.telegraphTimer[i] <= 0) {
          this.executeEnemyAttack(i, dist, dirX, dirZ);
          this.enemies.hasToken[i] = 0;
          activeTokens = Math.max(0, activeTokens - 1);
        }
      } else {
        this.enemies.attackTimer[i] -= dt;
        const inRange =
          arch === EnemyArchetype.Rusher
            ? dist < 4.5
            : arch === EnemyArchetype.Sentinel
              ? dist < 34
              : dist < 32;

        if (this.enemies.attackTimer[i] <= 0 && inRange && activeTokens < MAX_ATTACK_TOKENS) {
          this.enemies.hasToken[i] = 1;
          activeTokens++;
          this.enemies.telegraphTimer[i] =
            arch === EnemyArchetype.Rusher
              ? 0.35
              : arch === EnemyArchetype.Sentinel
                ? 0.55
                : 0.68;
          this.events.push({
            type: 'enemy_telegraph',
            x: this.enemies.x[i],
            y: this.enemies.y[i] + this.enemies.height[i] * 0.7,
            z: this.enemies.z[i],
          });
        }
      }
    }
  }

  private executeEnemyAttack(slot: number, dist: number, dirX: number, dirZ: number): void {
    const arch = this.enemies.archetype[slot];
    const ex = this.enemies.x[slot];
    const ey = this.enemies.y[slot] + this.enemies.height[slot] * 0.65;
    const ez = this.enemies.z[slot];

    if (arch === EnemyArchetype.Rusher) {
      this.enemies.vx[slot] += dirX * 14;
      this.enemies.vz[slot] += dirZ * 14;
      this.enemies.attackTimer[slot] = 1.25;
      if (dist < 3.4) {
        this.applyPlayerDamage(14);
      }
    } else if (arch === EnemyArchetype.Sentinel) {
      this.spawnEnemyProjectile(ex, ey, ez, dirX, dirZ, 24.0, 12, 0.22);
      this.enemies.attackTimer[slot] = 1.75;
    } else {
      const sideX = -dirZ * 0.14;
      const sideZ = dirX * 0.14;
      this.spawnEnemyProjectile(ex, ey, ez, dirX + sideX, dirZ + sideZ, 18.0, 16, 0.32);
      this.spawnEnemyProjectile(ex, ey, ez, dirX - sideX, dirZ - sideZ, 18.0, 16, 0.32);
      this.enemies.attackTimer[slot] = 2.35;
    }
  }

  private spawnEnemyProjectile(
    x: number,
    y: number,
    z: number,
    dx: number,
    dz: number,
    speed: number,
    damage: number,
    radius: number,
  ): void {
    const pSlot = this.projectiles.alloc();
    if (pSlot < 0) return;

    const targetY = this.playerY + 1.25;
    const dy = targetY - y;
    const flatDist = Math.hypot(this.playerX - x, this.playerZ - z) || 1;
    const totalLen = Math.hypot(dx, dy / flatDist, dz) || 1;

    this.projectiles.isEnemy[pSlot] = 1;
    this.projectiles.x[pSlot] = x;
    this.projectiles.y[pSlot] = y;
    this.projectiles.z[pSlot] = z;
    this.projectiles.vx[pSlot] = (dx / totalLen) * speed;
    this.projectiles.vy[pSlot] = ((dy / flatDist) / totalLen) * speed;
    this.projectiles.vz[pSlot] = (dz / totalLen) * speed;
    this.projectiles.life[pSlot] = 3.2;
    this.projectiles.damage[pSlot] = damage;
    this.projectiles.radius[pSlot] = radius;
  }

  private stepProjectiles(dt: number): void {
    for (let i = 0; i < this.projectiles.capacity; i++) {
      if (!this.projectiles.active[i]) continue;
      this.projectiles.life[i] -= dt;
      if (this.projectiles.life[i] <= 0) {
        this.projectiles.release(i);
        continue;
      }

      const nx = this.projectiles.x[i] + this.projectiles.vx[i] * dt;
      const ny = this.projectiles.y[i] + this.projectiles.vy[i] * dt;
      const nz = this.projectiles.z[i] + this.projectiles.vz[i] * dt;

      if (ny <= 0.1 || this.pointHitsObstacle(nx, ny, nz)) {
        this.projectiles.release(i);
        continue;
      }

      if (this.projectiles.isEnemy[i]) {
        const dx = nx - this.playerX;
        const dz = nz - this.playerZ;
        const hitR = PLAYER_RADIUS + this.projectiles.radius[i];
        if (
          dx * dx + dz * dz < hitR * hitR &&
          ny >= this.playerY &&
          ny <= this.playerY + PLAYER_EYE_HEIGHT + 0.2
        ) {
          this.applyPlayerDamage(this.projectiles.damage[i]);
          this.projectiles.release(i);
          continue;
        }
      }

      this.projectiles.x[i] = nx;
      this.projectiles.y[i] = ny;
      this.projectiles.z[i] = nz;
    }
  }

  public applyPlayerDamage(amount: number): void {
    if (this.outcome !== 'none') return;
    let remaining = amount;
    if (this.armor > 0) {
      const absorbed = Math.min(this.armor, remaining * 0.65);
      this.armor -= absorbed;
      remaining -= absorbed;
    }
    this.hp = Math.max(0, this.hp - remaining);
    this.hurtFlashTimer = 0.28;
    this.trauma = Math.min(1, this.trauma + 0.42);
    this.combo = 1;

    this.events.push({
      type: 'player_hurt',
      x: this.playerX,
      y: this.playerY + 1.2,
      z: this.playerZ,
      heavy: true,
    });

    if (this.hp <= 0) {
      this.outcome = 'defeat';
      if (this.score > this.bestScore) this.bestScore = this.score;
    }
  }

  private resolveActorCollision(
    x: number,
    y: number,
    z: number,
    radius: number,
    height: number,
  ): { x: number; z: number } {
    let rx = Math.max(-ARENA_HALF_EXTENT + radius, Math.min(ARENA_HALF_EXTENT - radius, x));
    let rz = Math.max(-ARENA_HALF_EXTENT + radius, Math.min(ARENA_HALF_EXTENT - radius, z));

    for (let i = 0; i < ARENA_OBSTACLES.length; i++) {
      const o = ARENA_OBSTACLES[i];
      if (y + 0.45 >= o.maxY || y + height <= o.minY) continue;

      const closestX = Math.max(o.minX, Math.min(rx, o.maxX));
      const closestZ = Math.max(o.minZ, Math.min(rz, o.maxZ));
      const dx = rx - closestX;
      const dz = rz - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        if (distSq > 0.00001) {
          const dist = Math.sqrt(distSq);
          const overlap = radius - dist;
          rx += (dx / dist) * overlap;
          rz += (dz / dist) * overlap;
        } else {
          const penLeft = Math.abs(rx - o.minX);
          const penRight = Math.abs(o.maxX - rx);
          const penBack = Math.abs(rz - o.minZ);
          const penFront = Math.abs(o.maxZ - rz);
          const minPen = Math.min(penLeft, penRight, penBack, penFront);
          if (minPen === penLeft) rx = o.minX - radius;
          else if (minPen === penRight) rx = o.maxX + radius;
          else if (minPen === penBack) rz = o.minZ - radius;
          else rz = o.maxZ + radius;
        }
      }
    }
    return { x: rx, z: rz };
  }

  private pointHitsObstacle(x: number, y: number, z: number): boolean {
    if (Math.abs(x) > ARENA_HALF_EXTENT || Math.abs(z) > ARENA_HALF_EXTENT) return true;
    for (let i = 0; i < ARENA_OBSTACLES.length; i++) {
      const o = ARENA_OBSTACLES[i];
      if (x >= o.minX && x <= o.maxX && y >= o.minY && y <= o.maxY && z >= o.minZ && z <= o.maxZ) {
        return true;
      }
    }
    return false;
  }

  private raycastObstacles(
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    maxDist: number,
  ): number {
    let closest = maxDist;
    if (dy < -0.0001 && oy > 0) {
      const tFloor = -oy / dy;
      if (tFloor > 0 && tFloor < closest) closest = tFloor;
    }

    for (let i = 0; i < ARENA_OBSTACLES.length; i++) {
      const o = ARENA_OBSTACLES[i];
      let tmin = 0;
      let tmax = closest;

      if (Math.abs(dx) < 1e-6) {
        if (ox < o.minX || ox > o.maxX) continue;
      } else {
        let t1 = (o.minX - ox) / dx;
        let t2 = (o.maxX - ox) / dx;
        if (t1 > t2) {
          const tmp = t1;
          t1 = t2;
          t2 = tmp;
        }
        tmin = Math.max(tmin, t1);
        tmax = Math.min(tmax, t2);
        if (tmin > tmax) continue;
      }

      if (Math.abs(dy) < 1e-6) {
        if (oy < o.minY || oy > o.maxY) continue;
      } else {
        let t1 = (o.minY - oy) / dy;
        let t2 = (o.maxY - oy) / dy;
        if (t1 > t2) {
          const tmp = t1;
          t1 = t2;
          t2 = tmp;
        }
        tmin = Math.max(tmin, t1);
        tmax = Math.min(tmax, t2);
        if (tmin > tmax) continue;
      }

      if (Math.abs(dz) < 1e-6) {
        if (oz < o.minZ || oz > o.maxZ) continue;
      } else {
        let t1 = (o.minZ - oz) / dz;
        let t2 = (o.maxZ - oz) / dz;
        if (t1 > t2) {
          const tmp = t1;
          t1 = t2;
          t2 = tmp;
        }
        tmin = Math.max(tmin, t1);
        tmax = Math.min(tmax, t2);
        if (tmin > tmax) continue;
      }

      if (tmin > 0 && tmin < closest) {
        closest = tmin;
      }
    }
    return closest;
  }

  private raycastEnemy(
    slot: number,
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    maxDist: number,
  ): number {
    const ex = this.enemies.x[slot];
    const ey = this.enemies.y[slot] + this.enemies.height[slot] * 0.55;
    const ez = this.enemies.z[slot];
    const r = this.enemies.radius[slot] * 1.18;

    const ocX = ox - ex;
    const ocY = oy - ey;
    const ocZ = oz - ez;
    const b = ocX * dx + ocY * dy * 0.65 + ocZ * dz;
    const c = ocX * ocX + ocY * ocY * 0.42 + ocZ * ocZ - r * r;
    const a = dx * dx + dy * dy * 0.42 + dz * dz;
    const disc = b * b - a * c;
    if (disc < 0) return -1;
    const t = (-b - Math.sqrt(disc)) / a;
    if (t >= 0 && t <= maxDist) return t;
    return -1;
  }
}
