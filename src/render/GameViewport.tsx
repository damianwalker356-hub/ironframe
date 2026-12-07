/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ProceduralAudioEngine } from '../audio/synthAudio';
import { EnemyArchetype, EnemyLifeState } from '../engine/memoryPool';
import { FpsSimulation, PLAYER_EYE_HEIGHT } from '../engine/simulation';
import { GamePhase, HudSnapshot, InputState, WeaponId, WEAPONS } from '../engine/types';
import { buildModularArena } from './arenaBuilder';
import { createEnemyVisualRig, createWeaponViewModels, EnemyVisualRig } from './entityMeshes';
import { createProceduralTextures } from './textures';

export type EngineTelemetry = {
  fps: number;
  frameMs: number;
  drawCalls: number;
  triangles: number;
  arenaBytesUsed: number;
  arenaBytesPeak: number;
  arenaBytesTotal: number;
  enemyPoolBytes: number;
  activeEnemies: number;
  enemyPoolCapacity: number;
  modularPartCount: number;
  isSoftwareGl: boolean;
};

interface GameViewportProps {
  phase: GamePhase;
  legacyCpuMode: boolean;
  muted: boolean;
  simRef: React.MutableRefObject<FpsSimulation>;
  audioRef: React.MutableRefObject<ProceduralAudioEngine>;
  resetCounter: number;
  onHudUpdate: (hud: HudSnapshot, telemetry: EngineTelemetry) => void;
  onOutcome: (hud: HudSnapshot) => void;
  onPauseRequest: () => void;
  onBlueprintToggle: () => void;
  onMuteToggle: () => void;
  onCpuModeToggle: () => void;
  onRestartRequest: () => void;
}

const PARTICLE_POOL_SIZE = 96;
const TRACER_POOL_SIZE = 16;

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _color = new THREE.Color();

export const GameViewport: React.FC<GameViewportProps> = ({
  phase,
  legacyCpuMode,
  muted,
  simRef,
  audioRef,
  resetCounter,
  onHudUpdate,
  onOutcome,
  onPauseRequest,
  onBlueprintToggle,
  onMuteToggle,
  onCpuModeToggle,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);

  const stateRef = useRef({
    phase,
    legacyCpuMode,
    muted,
    resetCounter,
    onHudUpdate,
    onOutcome,
    onPauseRequest,
    onBlueprintToggle,
    onMuteToggle,
    onCpuModeToggle,
  });

  stateRef.current = {
    phase,
    legacyCpuMode,
    muted,
    resetCounter,
    onHudUpdate,
    onOutcome,
    onPauseRequest,
    onBlueprintToggle,
    onMuteToggle,
    onCpuModeToggle,
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.setAttribute('data-testid', 'fps-canvas');
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const skyHorizonColor = 0xc3a884;
    scene.background = new THREE.Color(skyHorizonColor);
    scene.fog = new THREE.FogExp2(skyHorizonColor, 0.0082);

    const camera = new THREE.PerspectiveCamera(
      72,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.05,
      260,
    );
    camera.position.set(22, 14, 30);
    camera.lookAt(0, 5.5, 0);
    scene.add(camera);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const hemiLight = new THREE.HemisphereLight(0xa3c9ee, 0x8f714c, 0.88);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xffe6bd, 2.05);
    sunLight.position.set(38, 52, 26);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 5;
    sunLight.shadow.camera.far = 135;
    sunLight.shadow.camera.left = -52;
    sunLight.shadow.camera.right = 52;
    sunLight.shadow.camera.top = 52;
    sunLight.shadow.camera.bottom = -52;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0x7ca9db, 0.45);
    rimLight.position.set(-36, 22, -32);
    scene.add(rimLight);

    const textures = createProceduralTextures(renderer.capabilities.getMaxAnisotropy());
    const arena = buildModularArena(textures);
    scene.add(arena.group);

    const viewmodels = createWeaponViewModels();
    viewmodels.root.position.set(0.24, -0.22, -0.44);
    camera.add(viewmodels.root);

    const sharedEnemyGeos = {
      box: new THREE.BoxGeometry(1, 1, 1),
      cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 10),
      oct: new THREE.OctahedronGeometry(0.65, 0),
      sphere: new THREE.SphereGeometry(1, 10, 8),
      shadowCircle: new THREE.CircleGeometry(0.85, 16),
    };
    const enemyRigs: (EnemyVisualRig | null)[] = new Array(simRef.current.enemies.capacity).fill(null);
    const enemyRigArch = new Int8Array(simRef.current.enemies.capacity).fill(-1);

    const pickupGroup = new THREE.Group();
    scene.add(pickupGroup);
    const pickupGeo = new THREE.OctahedronGeometry(0.42, 0);
    const pickupRingGeo = new THREE.RingGeometry(0.55, 0.7, 20);
    const pickupMats = {
      health: new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 1.2, roughness: 0.2 }),
      armor: new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.2, roughness: 0.2 }),
      ammo: new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 1.2, roughness: 0.2 }),
    };
    const pickupMeshes: THREE.Group[] = simRef.current.pickups.map((p) => {
      const g = new THREE.Group();
      const gem = new THREE.Mesh(pickupGeo, pickupMats[p.kind]);
      gem.position.y = 0.78;
      const ring = new THREE.Mesh(pickupRingGeo, pickupMats[p.kind]);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.04;
      g.add(gem, ring);
      g.position.set(p.x, p.y, p.z);
      pickupGroup.add(g);
      return g;
    });

    const projGeo = new THREE.OctahedronGeometry(0.24, 0);
    const projMat = new THREE.MeshBasicMaterial({ color: 0xff5a36 });
    const projInstanced = new THREE.InstancedMesh(projGeo, projMat, simRef.current.projectiles.capacity);
    projInstanced.frustumCulled = false;
    projInstanced.count = 0;
    scene.add(projInstanced);

    const partGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    const partMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const partInstanced = new THREE.InstancedMesh(partGeo, partMat, PARTICLE_POOL_SIZE);
    partInstanced.frustumCulled = false;
    scene.add(partInstanced);

    const pActive = new Uint8Array(PARTICLE_POOL_SIZE);
    const pX = new Float32Array(PARTICLE_POOL_SIZE);
    const pY = new Float32Array(PARTICLE_POOL_SIZE);
    const pZ = new Float32Array(PARTICLE_POOL_SIZE);
    const pVx = new Float32Array(PARTICLE_POOL_SIZE);
    const pVy = new Float32Array(PARTICLE_POOL_SIZE);
    const pVz = new Float32Array(PARTICLE_POOL_SIZE);
    const pLife = new Float32Array(PARTICLE_POOL_SIZE);
    const pMaxLife = new Float32Array(PARTICLE_POOL_SIZE);
    let pCursor = 0;

    function spawnParticles(x: number, y: number, z: number, count: number, hexColor: number, speed = 7) {
      _color.setHex(hexColor);
      for (let i = 0; i < count; i++) {
        const idx = pCursor;
        pCursor = (pCursor + 1) % PARTICLE_POOL_SIZE;
        pActive[idx] = 1;
        pX[idx] = x;
        pY[idx] = y;
        pZ[idx] = z;
        const a = Math.random() * Math.PI * 2;
        const up = 0.25 + Math.random() * 0.9;
        const spd = speed * (0.45 + Math.random() * 0.75);
        pVx[idx] = Math.cos(a) * spd;
        pVy[idx] = up * spd;
        pVz[idx] = Math.sin(a) * spd;
        pLife[idx] = 0.28 + Math.random() * 0.25;
        pMaxLife[idx] = pLife[idx];
        partInstanced.setColorAt(idx, _color);
      }
      if (partInstanced.instanceColor) partInstanced.instanceColor.needsUpdate = true;
    }

    const tracerGeo = new THREE.CylinderGeometry(0.025, 0.025, 1, 5);
    const tracerPool: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; life: number }[] = [];
    for (let i = 0; i < TRACER_POOL_SIZE; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.9 });
      const mesh = new THREE.Mesh(tracerGeo, mat);
      mesh.visible = false;
      scene.add(mesh);
      tracerPool.push({ mesh, mat, life: 0 });
    }
    let tracerCursor = 0;

    function spawnTracer(x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, weaponId: WeaponId) {
      const item = tracerPool[tracerCursor];
      tracerCursor = (tracerCursor + 1) % TRACER_POOL_SIZE;
      _vec3A.set(x1, y1, z1);
      _vec3B.set(x2, y2, z2);
      const dist = _vec3A.distanceTo(_vec3B);
      item.mesh.position.copy(_vec3A).lerp(_vec3B, 0.5);
      _vec3B.sub(_vec3A).normalize();
      item.mesh.quaternion.setFromUnitVectors(_up, _vec3B);
      const thickness = weaponId === 2 ? 2.4 : 1.0;
      item.mesh.scale.set(thickness, dist, thickness);
      item.mat.color.set(WEAPONS[weaponId].accentHex);
      item.mat.opacity = 0.95;
      item.life = weaponId === 2 ? 0.22 : 0.09;
      item.mesh.visible = true;
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const keys = new Set<string>();
    let mouseFireHeld = false;
    let mouseFireJustPressed = false;
    let adsMouseHeld = false;
    let jumpJustPressed = false;
    let reloadJustPressed = false;
    let weaponSelect: WeaponId | null = null;
    let pendingYawDelta = 0;
    let pendingPitchDelta = 0;
    let muzzleFlashTimer = 0;
    let lastLegacyMode = stateRef.current.legacyCpuMode;
    let lastResetSeen = stateRef.current.resetCounter;
    let lastHudEmit = 0;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const curPhase = stateRef.current.phase;
      audioRef.current.unlock();

      if (e.code === 'KeyM') {
        stateRef.current.onMuteToggle();
        return;
      }
      if (e.code === 'KeyB') {
        stateRef.current.onBlueprintToggle();
        return;
      }
      if (e.code === 'F9') {
        stateRef.current.onCpuModeToggle();
        return;
      }
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (curPhase === 'playing' || curPhase === 'paused') {
          stateRef.current.onPauseRequest();
        }
        return;
      }

      if (curPhase !== 'playing') return;

      keys.add(e.code);
      if (e.code === 'Space') {
        e.preventDefault();
        jumpJustPressed = true;
      } else if (e.code === 'KeyR') {
        reloadJustPressed = true;
      } else if (e.code === 'Digit1') {
        weaponSelect = 0;
      } else if (e.code === 'Digit2') {
        weaponSelect = 1;
      } else if (e.code === 'Digit3') {
        weaponSelect = 2;
      } else if (e.code === 'KeyF') {
        mouseFireHeld = true;
        mouseFireJustPressed = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
      if (e.code === 'KeyF') {
        mouseFireHeld = false;
      }
    };

    const onMouseDown = (e: MouseEvent) => {
      if (stateRef.current.phase !== 'playing') return;
      if (e.button === 2) {
        if (e.target === renderer.domElement || !(e.target as HTMLElement)?.closest('button')) {
          e.preventDefault();
          audioRef.current.unlock();
          adsMouseHeld = true;
        }
        return;
      }
      if (e.button !== 0) return;
      if (e.target !== renderer.domElement) return;
      audioRef.current.unlock();
      if (!document.pointerLockElement && !isSoftwareGl) {
        try {
          renderer.domElement.requestPointerLock?.();
        } catch {
          // optional
        }
      }
      mouseFireHeld = true;
      mouseFireJustPressed = true;
    };

    const onMouseUp = (e: MouseEvent) => {
      if (e.button === 0) mouseFireHeld = false;
      if (e.button === 2) adsMouseHeld = false;
    };

    const onContextMenu = (e: MouseEvent) => {
      if (stateRef.current.phase === 'playing') e.preventDefault();
    };

    const onMouseMove = (e: MouseEvent) => {
      if (stateRef.current.phase !== 'playing') return;
      if (document.pointerLockElement === renderer.domElement || mouseFireHeld || adsMouseHeld) {
        const zoomSens = camera.fov / 72;
        pendingYawDelta -= e.movementX * 0.0024 * zoomSens;
        pendingPitchDelta -= e.movementY * 0.002 * zoomSens;
      }
    };

    const clearInputs = () => {
      keys.clear();
      mouseFireHeld = false;
      mouseFireJustPressed = false;
      adsMouseHeld = false;
      jumpJustPressed = false;
      reloadJustPressed = false;
    };

    const onBlur = () => clearInputs();
    const onVisibility = () => {
      if (document.hidden) clearInputs();
    };

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.render(scene, camera);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('resize', onResize);

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let titleOrbitAngle = 0;
    let smoothedFrameMs = 16.6;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function syncEnemyVisuals(sim: FpsSimulation) {
      const pool = sim.enemies;
      for (let i = 0; i < pool.capacity; i++) {
        const life = pool.active[i];
        const arch = pool.archetype[i] as EnemyArchetype;
        let rig = enemyRigs[i];

        if (life === EnemyLifeState.Dead) {
          if (rig) rig.group.visible = false;
          continue;
        }

        if (!rig || enemyRigArch[i] !== arch) {
          if (rig) scene.remove(rig.group);
          rig = createEnemyVisualRig(arch, textures, sharedEnemyGeos);
          enemyRigs[i] = rig;
          enemyRigArch[i] = arch;
          scene.add(rig.group);
        }

        rig.group.visible = true;
        rig.group.position.set(pool.x[i], pool.y[i], pool.z[i]);
        rig.group.rotation.set(0, pool.yaw[i], 0);

        if (life === EnemyLifeState.Dying) {
          const k = Math.max(0, pool.koTimer[i] / 0.38);
          rig.group.rotation.x = -(1 - k) * 1.45;
          rig.group.scale.setScalar(0.35 + k * 0.65);
          rig.shadowDisc.visible = false;
        } else {
          rig.group.rotation.x = 0;
          rig.group.scale.set(1, 1, 1);
          rig.shadowDisc.visible = true;

          const phaseVal = pool.gaitPhase[i];
          rig.leftLimb.rotation.x = Math.sin(phaseVal) * 0.52;
          rig.rightLimb.rotation.x = -Math.sin(phaseVal) * 0.52;
          rig.coreMesh.rotation.x =
            pool.telegraphTimer[i] > 0 ? -0.1 : Math.abs(Math.sin(phaseVal)) * 0.06;

          const flashing = pool.flashTimer[i] > 0;
          const telegraphing = pool.telegraphTimer[i] > 0;
          for (const mat of rig.bodyMaterials) {
            if (flashing) {
              mat.emissive.setHex(0xffffff);
              mat.emissiveIntensity = 1.4;
            } else if (telegraphing) {
              mat.emissive.setHex(0xff3b1f);
              mat.emissiveIntensity = 0.65;
            } else {
              mat.emissive.setHex(0x000000);
              mat.emissiveIntensity = 0;
            }
          }
          rig.visorMaterial.emissiveIntensity = telegraphing ? 3.2 : 1.6;
        }
      }
    }

    function tick() {
      if (disposed) return;

      const now = performance.now();
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
      smoothedFrameMs = smoothedFrameMs * 0.88 + rawDt * 1000 * 0.12;

      const cur = stateRef.current;
      const sim = simRef.current;

      if (cur.resetCounter !== lastResetSeen) {
        lastResetSeen = cur.resetCounter;
        clearInputs();
      }

      if (cur.legacyCpuMode !== lastLegacyMode) {
        lastLegacyMode = cur.legacyCpuMode;
        if (cur.legacyCpuMode) {
          renderer.setPixelRatio(0.5);
          renderer.shadowMap.enabled = false;
          renderer.domElement.style.imageRendering = 'pixelated';
        } else {
          renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
          renderer.shadowMap.enabled = !isSoftwareGl;
          renderer.domElement.style.imageRendering = 'auto';
        }
      }

      arena.radarRotor.rotation.y += dt * 0.85;
      arena.beaconMesh.rotation.y += dt * 1.4;

      if (cur.phase === 'title') {
        if (Math.abs(camera.fov - 72) > 0.05) {
          camera.fov = 72;
          camera.updateProjectionMatrix();
        }
        titleOrbitAngle += dt * 0.18;
        const r = 34;
        camera.position.set(
          Math.sin(titleOrbitAngle) * r,
          14.5 + Math.sin(titleOrbitAngle * 0.7) * 2.2,
          Math.cos(titleOrbitAngle) * r,
        );
        camera.lookAt(0, 5.5, 0);
        viewmodels.root.visible = false;
        syncEnemyVisuals(sim);
      } else if (cur.phase === 'playing') {
        const arrowYaw = (keys.has('ArrowLeft') ? 1 : 0) - (keys.has('ArrowRight') ? 1 : 0);
        const arrowPitch = (keys.has('ArrowUp') ? 1 : 0) - (keys.has('ArrowDown') ? 1 : 0);
        const zoomSens = camera.fov / 72;

        const input: InputState = {
          forward: (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0),
          strafe: (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0),
          sprint: keys.has('ShiftLeft') || keys.has('ShiftRight'),
          jumpJustPressed,
          jumpHeld: keys.has('Space'),
          fireHeld: mouseFireHeld,
          fireJustPressed: mouseFireJustPressed,
          adsHeld: adsMouseHeld,
          reloadJustPressed,
          weaponSelect,
          yawDelta: pendingYawDelta + arrowYaw * dt * 2.1 * zoomSens,
          pitchDelta: pendingPitchDelta + arrowPitch * dt * 1.6 * zoomSens,
        };

        jumpJustPressed = false;
        mouseFireJustPressed = false;
        reloadJustPressed = false;
        weaponSelect = null;
        pendingYawDelta = 0;
        pendingPitchDelta = 0;

        sim.step(input, dt);

        const targetFov = THREE.MathUtils.lerp(72, WEAPONS[sim.weaponId].adsFov, sim.adsAmount);
        if (Math.abs(camera.fov - targetFov) > 0.02) {
          camera.fov = targetFov;
          camera.updateProjectionMatrix();
        }

        for (let e = 0; e < sim.events.length; e++) {
          const ev = sim.events[e];
          if (ev.type === 'fire') {
            audioRef.current.playFire(ev.weaponId ?? 0);
            muzzleFlashTimer = 0.055;
            viewmodels.muzzleFlash.rotation.z = Math.random() * Math.PI;
          } else if (ev.type === 'tracer' && ev.x2 !== undefined) {
            spawnTracer(ev.x, ev.y, ev.z, ev.x2, ev.y2!, ev.z2!, ev.weaponId ?? 0);
          } else if (ev.type === 'hit') {
            audioRef.current.playHit(ev.heavy);
            spawnParticles(ev.x, ev.y, ev.z, ev.heavy ? 10 : 5, 0xfbbf24, 6);
          } else if (ev.type === 'kill') {
            audioRef.current.playKill();
            spawnParticles(ev.x, ev.y, ev.z, 20, 0xf97316, 10);
          } else if (ev.type === 'player_hurt') {
            audioRef.current.playPlayerHurt();
          } else if (ev.type === 'enemy_telegraph') {
            audioRef.current.playTelegraph();
          } else if (ev.type === 'pickup') {
            audioRef.current.playPickup();
            spawnParticles(ev.x, ev.y, ev.z, 8, 0x38bdf8, 4.5);
          } else if (ev.type === 'jump' || ev.type === 'land') {
            audioRef.current.playJump();
          } else if (ev.type === 'reload_start') {
            audioRef.current.playReload();
          }
        }

        const ads = sim.adsAmount;
        const bobDamp = 1 - ads * 0.85;
        const shakeAmt = sim.trauma * sim.trauma * (1 - ads * 0.45);
        const shakeYaw = (Math.random() - 0.5) * 0.045 * shakeAmt;
        const shakePitch = (Math.random() - 0.5) * 0.045 * shakeAmt;
        const bobY = sim.grounded ? Math.sin(sim.walkCycleDist * 2.2) * 0.045 * bobDamp : 0;

        camera.position.set(sim.playerX, sim.playerY + PLAYER_EYE_HEIGHT + bobY, sim.playerZ);
        camera.rotation.order = 'YXZ';
        camera.rotation.y = sim.playerYaw + shakeYaw;
        camera.rotation.x = sim.playerPitch + shakePitch;
        camera.rotation.z = 0;

        for (let w = 0; w < 3; w++) {
          viewmodels.models[w].visible = w === sim.weaponId;
        }
        viewmodels.root.visible = !(sim.weaponId === 2 && ads > 0.86);
        muzzleFlashTimer = Math.max(0, muzzleFlashTimer - dt);
        viewmodels.muzzleFlash.visible = muzzleFlashTimer > 0;
        const reloadDip = sim.reloading ? Math.sin(sim.reloadTimer * 6) * 0.08 - 0.14 : 0;
        const adsOff = viewmodels.adsOffsets[sim.weaponId];
        const baseX = THREE.MathUtils.lerp(0.24, adsOff[0], ads);
        const baseY = THREE.MathUtils.lerp(-0.22, adsOff[1], ads);
        const baseZ = THREE.MathUtils.lerp(-0.44, adsOff[2], ads);
        const swayX = Math.cos(sim.walkCycleDist * 1.1) * 0.012 * bobDamp;
        const swayY = Math.abs(Math.sin(sim.walkCycleDist * 2.2)) * 0.014 * bobDamp;
        const recoilZ = sim.weaponRecoil * (1 - ads * 0.4);
        viewmodels.root.position.set(
          baseX + swayX,
          baseY + swayY + reloadDip,
          baseZ + recoilZ,
        );
        viewmodels.root.rotation.x =
          sim.weaponRecoil * (1.8 - ads * 1.15) + (sim.reloading ? -0.35 : 0);

        syncEnemyVisuals(sim);

        for (let i = 0; i < sim.pickups.length; i++) {
          const p = sim.pickups[i];
          const m = pickupMeshes[i];
          m.visible = p.active;
          if (p.active) {
            m.children[0].rotation.y += dt * 1.8;
            m.children[0].position.y = 0.78 + Math.sin(sim.elapsedSec * 2.6 + i) * 0.12;
          }
        }

        let projCount = 0;
        for (let i = 0; i < sim.projectiles.capacity; i++) {
          if (!sim.projectiles.active[i]) continue;
          _vec3A.set(sim.projectiles.x[i], sim.projectiles.y[i], sim.projectiles.z[i]);
          _quat.setFromAxisAngle(_up, sim.elapsedSec * 6 + i);
          const s = sim.projectiles.radius[i] * 4.2;
          _scale.set(s, s, s);
          _mat4.compose(_vec3A, _quat, _scale);
          projInstanced.setMatrixAt(projCount++, _mat4);
        }
        projInstanced.count = projCount;
        projInstanced.instanceMatrix.needsUpdate = true;

        if (sim.outcome !== 'none') {
          document.exitPointerLock?.();
          clearInputs();
          cur.onOutcome(sim.getHudSnapshot());
        }
      } else {
        viewmodels.root.visible = false;
      }

      for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
        if (!pActive[i]) {
          _scale.set(0, 0, 0);
          _mat4.compose(_vec3A.set(0, -100, 0), _quat.identity(), _scale);
          partInstanced.setMatrixAt(i, _mat4);
          continue;
        }
        pLife[i] -= dt;
        if (pLife[i] <= 0) {
          pActive[i] = 0;
          continue;
        }
        pVy[i] -= 16 * dt;
        pX[i] += pVx[i] * dt;
        pY[i] = Math.max(0.05, pY[i] + pVy[i] * dt);
        pZ[i] += pVz[i] * dt;
        const s = Math.max(0.05, pLife[i] / pMaxLife[i]);
        _vec3A.set(pX[i], pY[i], pZ[i]);
        _scale.set(s, s, s);
        _mat4.compose(_vec3A, _quat.identity(), _scale);
        partInstanced.setMatrixAt(i, _mat4);
      }
      partInstanced.instanceMatrix.needsUpdate = true;

      for (let i = 0; i < TRACER_POOL_SIZE; i++) {
        const t = tracerPool[i];
        if (!t.mesh.visible) continue;
        t.life -= dt;
        if (t.life <= 0) {
          t.mesh.visible = false;
        } else {
          t.mat.opacity = Math.min(1, t.life * 8);
        }
      }

      renderer.render(scene, camera);

      if (now - lastHudEmit > 85) {
        lastHudEmit = now;
        cur.onHudUpdate(sim.getHudSnapshot(), {
          fps: Math.round(1000 / Math.max(1, smoothedFrameMs)),
          frameMs: Number(smoothedFrameMs.toFixed(1)),
          drawCalls: renderer.info.render.calls,
          triangles: renderer.info.render.triangles,
          arenaBytesUsed: sim.frameArena.usedBytes,
          arenaBytesPeak: sim.frameArena.peakBytes,
          arenaBytesTotal: sim.frameArena.byteCapacity,
          enemyPoolBytes: sim.enemies.allocatedBytes,
          activeEnemies: sim.enemies.aliveCount,
          enemyPoolCapacity: sim.enemies.capacity,
          modularPartCount: arena.modularPartCount,
          isSoftwareGl,
        });
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    syncEnemyVisuals(simRef.current);
    renderer.render(scene, camera);
    frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', onResize);

      arena.dispose();
      viewmodels.dispose();
      textures.dispose();
      sharedEnemyGeos.box.dispose();
      sharedEnemyGeos.cyl.dispose();
      sharedEnemyGeos.oct.dispose();
      sharedEnemyGeos.sphere.dispose();
      sharedEnemyGeos.shadowCircle.dispose();
      pickupGeo.dispose();
      pickupRingGeo.dispose();
      pickupMats.health.dispose();
      pickupMats.armor.dispose();
      pickupMats.ammo.dispose();
      projGeo.dispose();
      projMat.dispose();
      partGeo.dispose();
      partMat.dispose();
      tracerGeo.dispose();
      for (const t of tracerPool) t.mat.dispose();
      if (scene.environment) scene.environment.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [simRef, audioRef]);

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 w-full h-full overflow-hidden bg-[#16202e]"
    />
  );
};
