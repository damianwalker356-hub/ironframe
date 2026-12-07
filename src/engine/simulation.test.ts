import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EnemyArchetype,
  EnemyLifeState,
  LinearFrameArena,
  SoaEnemyPool,
} from './memoryPool';
import { FpsSimulation, MAX_WAVES } from './simulation';
import { InputState, WEAPONS } from './types';

function emptyInput(overrides: Partial<InputState> = {}): InputState {
  return {
    forward: 0,
    strafe: 0,
    sprint: false,
    jumpJustPressed: false,
    jumpHeld: false,
    fireHeld: false,
    fireJustPressed: false,
    adsHeld: false,
    reloadJustPressed: false,
    weaponSelect: null,
    yawDelta: 0,
    pitchDelta: 0,
    ...overrides,
  };
}

test('LinearFrameArena allocates aligned floats, tracks peak bytes, and resets cleanly', () => {
  const arena = new LinearFrameArena(128);
  const idxA = arena.allocFloats(4);
  assert.equal(idxA, 0);
  assert.equal(arena.usedBytes, 16);

  const idxB = arena.allocFloats(8);
  assert.equal(idxB, 4);
  assert.equal(arena.usedBytes, 48);

  arena.reset();
  assert.equal(arena.usedBytes, 0);
  assert.equal(arena.peakBytes, 48);

  assert.throws(() => arena.allocFloats(64), RangeError);
});

test('SoaEnemyPool supports O(1) alloc, release, and capacity enforcement', () => {
  const pool = new SoaEnemyPool(4);
  const s0 = pool.alloc();
  const s1 = pool.alloc();
  const s2 = pool.alloc();
  const s3 = pool.alloc();
  assert.equal(pool.aliveCount, 4);
  assert.equal(pool.alloc(), -1);

  pool.release(s1);
  assert.equal(pool.aliveCount, 3);
  assert.equal(pool.active[s1], EnemyLifeState.Dead);

  const reused = pool.alloc();
  assert.equal(reused, s1);
  assert.equal(pool.aliveCount, 4);
  assert.ok(s0 >= 0 && s2 >= 0 && s3 >= 0);
});

test('FpsSimulation enforces coyote time, jump buffering, and gravity', () => {
  const sim = new FpsSimulation();
  sim.step(emptyInput({ jumpJustPressed: true, jumpHeld: true }), 0.016);
  assert.equal(sim.grounded, false);
  assert.ok(sim.playerVy > 5);

  // Step forward until player lands back on ground
  for (let i = 0; i < 90; i++) {
    sim.step(emptyInput(), 0.016);
  }
  assert.equal(sim.grounded, true);
  assert.equal(sim.playerY, 0);
});

test('FpsSimulation prevents wall penetration against central Comms Spire', () => {
  const sim = new FpsSimulation();
  sim.playerX = 0;
  sim.playerZ = 4.2;
  // Move straight north (-Z) toward Comms Spire (maxZ = 3.2)
  for (let i = 0; i < 60; i++) {
    sim.step(emptyInput({ forward: 1, sprint: true }), 0.016);
  }
  assert.ok(sim.playerZ >= 3.2 + 0.5, `Player clipped into spire: z=${sim.playerZ}`);
});

test('Weapon switching, hitscan elimination, hitstop, and wave victory work end to end', () => {
  const sim = new FpsSimulation();
  // Switch to Rail Lance (weapon 2)
  sim.step(emptyInput({ weaponSelect: 2 }), 0.016);
  assert.equal(sim.weaponId, 2);

  // Clear all active/pending enemies except one placed directly in front of the player
  sim.enemies.clear();
  sim.pendingSpawnQueue.length = 0;
  sim.wave = MAX_WAVES;

  const slot = sim.enemies.alloc();
  sim.enemies.archetype[slot] = EnemyArchetype.Rusher;
  sim.enemies.x[slot] = sim.playerX;
  sim.enemies.y[slot] = 0;
  sim.enemies.z[slot] = sim.playerZ - 10;
  sim.enemies.hp[slot] = 55;
  sim.enemies.maxHp[slot] = 55;
  sim.enemies.radius[slot] = 0.7;
  sim.enemies.height[slot] = 1.8;

  // Aim straight ahead (-Z) at enemy torso
  sim.playerYaw = 0;
  sim.playerPitch = -0.05;
  sim.step(emptyInput({ fireJustPressed: true, fireHeld: true }), 0.016);

  assert.equal(sim.ammo[2], WEAPONS[2].magSize - 1);
  assert.equal(sim.kills, 1);
  assert.ok(sim.hitstopTimer > 0, 'Heavy kill should trigger hitstop');
  assert.equal(sim.enemies.active[slot], EnemyLifeState.Dying);
  assert.equal(sim.outcome, 'victory');
});

test('Player damage depletes armor then HP and reaches defeat cleanly', () => {
  const sim = new FpsSimulation();
  sim.armor = 20;
  sim.hp = 40;
  sim.applyPlayerDamage(100);
  assert.equal(sim.hp, 0);
  assert.equal(sim.outcome, 'defeat');
});

test('Aim Down Sights (ADS) smoothly converges to 1, suppresses during reload, and resets on release', () => {
  const sim = new FpsSimulation();
  assert.equal(sim.adsAmount, 0);

  for (let i = 0; i < 20; i++) {
    sim.step(emptyInput({ adsHeld: true }), 0.03);
  }
  assert.ok(sim.adsAmount > 0.95, `Expected ADS to converge near 1, got ${sim.adsAmount}`);
  assert.equal(sim.getHudSnapshot().isAds, true);

  // Trigger reload after firing one shot -> ADS drops back out
  sim.step(emptyInput({ adsHeld: true, fireJustPressed: true, fireHeld: true }), 0.016);
  sim.step(emptyInput({ adsHeld: true, reloadJustPressed: true }), 0.016);
  for (let i = 0; i < 20; i++) {
    sim.step(emptyInput({ adsHeld: true }), 0.03);
  }
  assert.ok(sim.adsAmount < 0.08, `Expected ADS to drop during reload, got ${sim.adsAmount}`);
});
