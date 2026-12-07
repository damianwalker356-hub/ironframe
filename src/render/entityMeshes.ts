/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';
import { EnemyArchetype } from '../engine/memoryPool';
import { ProceduralTextureSet } from './textures';

export interface EnemyVisualRig {
  group: THREE.Group;
  bodyMaterials: THREE.MeshStandardMaterial[];
  visorMaterial: THREE.MeshStandardMaterial;
  leftLimb: THREE.Object3D;
  rightLimb: THREE.Object3D;
  coreMesh: THREE.Object3D;
  shadowDisc: THREE.Mesh;
}

/**
 * Builds an articulated, human-proportioned low-poly combatant rig (10-12 distinct parts):
 * boots, articulated legs, tactical torso & plate carrier, human head + helmet/shemagh,
 * arms + carried rifle/LMG, and grounded contact shadow disc.
 */
export function createEnemyVisualRig(
  archetype: EnemyArchetype,
  textures: ProceduralTextureSet,
  sharedGeos: {
    box: THREE.BoxGeometry;
    cyl: THREE.CylinderGeometry;
    oct: THREE.OctahedronGeometry;
    sphere: THREE.SphereGeometry;
    shadowCircle: THREE.CircleGeometry;
  },
): EnemyVisualRig {
  const group = new THREE.Group();
  const bodyMaterials: THREE.MeshStandardMaterial[] = [];

  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const shadowDisc = new THREE.Mesh(sharedGeos.shadowCircle, shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.02;
  group.add(shadowDisc);

  let uniformColor = 0x9b8869; // Desert tan fatigues
  let vestColor = 0x4b533e; // Olive plate carrier
  let skinTone = 0xc99c78;
  let headgearColor = 0x7d3a2c; // Terracotta/desert shemagh
  let eyeColor = 0xf59e0b;
  let bodyScale = 1.0;

  if (archetype === EnemyArchetype.Sentinel) {
    uniformColor = 0x52584d;
    vestColor = 0x2d343d;
    headgearColor = 0x3b4238;
    eyeColor = 0x38bdf8;
    bodyScale = 1.02;
  } else if (archetype === EnemyArchetype.Juggernaut) {
    uniformColor = 0x4a4339;
    vestColor = 0x25282e;
    headgearColor = 0x2a2e33;
    eyeColor = 0xfb7185;
    bodyScale = 1.24;
  }

  const uniformMat = new THREE.MeshStandardMaterial({
    color: uniformColor,
    roughness: 0.85,
    metalness: 0.05,
  });
  const vestMat = new THREE.MeshStandardMaterial({
    color: vestColor,
    roughness: 0.68,
    metalness: 0.18,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: skinTone,
    roughness: 0.72,
    metalness: 0.02,
  });
  const headgearMat = new THREE.MeshStandardMaterial({
    color: headgearColor,
    roughness: 0.78,
    metalness: 0.12,
  });
  const weaponMat = new THREE.MeshStandardMaterial({
    color: 0x1f242b,
    roughness: 0.35,
    metalness: 0.78,
  });
  const visorMaterial = new THREE.MeshStandardMaterial({
    color: eyeColor,
    emissive: eyeColor,
    emissiveIntensity: 1.1,
    roughness: 0.2,
    metalness: 0.25,
  });

  bodyMaterials.push(uniformMat, vestMat, skinMat, headgearMat, weaponMat);

  const hipY = 0.82 * bodyScale;
  const leftLimb = new THREE.Group();
  leftLimb.position.set(-0.15 * bodyScale, hipY, 0);
  const rightLimb = new THREE.Group();
  rightLimb.position.set(0.15 * bodyScale, hipY, 0);

  const buildLeg = (parent: THREE.Group) => {
    const thigh = new THREE.Mesh(sharedGeos.cyl, uniformMat);
    thigh.scale.set(0.19 * bodyScale, 0.44 * bodyScale, 0.19 * bodyScale);
    thigh.position.y = -0.22 * bodyScale;
    thigh.castShadow = true;
    parent.add(thigh);

    const shin = new THREE.Mesh(sharedGeos.cyl, uniformMat);
    shin.scale.set(0.16 * bodyScale, 0.36 * bodyScale, 0.16 * bodyScale);
    shin.position.y = -0.58 * bodyScale;
    shin.castShadow = true;
    parent.add(shin);

    const boot = new THREE.Mesh(sharedGeos.box, weaponMat);
    boot.scale.set(0.16 * bodyScale, 0.14 * bodyScale, 0.26 * bodyScale);
    boot.position.set(0, -0.75 * bodyScale, 0.04 * bodyScale);
    boot.castShadow = true;
    parent.add(boot);
  };
  buildLeg(leftLimb);
  buildLeg(rightLimb);
  group.add(leftLimb, rightLimb);

  const coreMesh = new THREE.Group();
  coreMesh.position.y = hipY;

  const torso = new THREE.Mesh(sharedGeos.box, uniformMat);
  torso.scale.set(0.46 * bodyScale, 0.56 * bodyScale, 0.26 * bodyScale);
  torso.position.y = 0.28 * bodyScale;
  torso.castShadow = true;
  coreMesh.add(torso);

  const plateCarrier = new THREE.Mesh(sharedGeos.box, vestMat);
  plateCarrier.scale.set(0.50 * bodyScale, 0.42 * bodyScale, 0.32 * bodyScale);
  plateCarrier.position.y = 0.31 * bodyScale;
  plateCarrier.castShadow = true;
  coreMesh.add(plateCarrier);

  const neck = new THREE.Mesh(sharedGeos.cyl, skinMat);
  neck.scale.set(0.13 * bodyScale, 0.14 * bodyScale, 0.13 * bodyScale);
  neck.position.y = 0.60 * bodyScale;
  coreMesh.add(neck);

  const head = new THREE.Mesh(sharedGeos.sphere, skinMat);
  head.scale.set(0.17 * bodyScale, 0.20 * bodyScale, 0.18 * bodyScale);
  head.position.y = 0.77 * bodyScale;
  head.castShadow = true;
  coreMesh.add(head);

  if (archetype === EnemyArchetype.Rusher) {
    const wrap = new THREE.Mesh(sharedGeos.box, headgearMat);
    wrap.scale.set(0.36 * bodyScale, 0.20 * bodyScale, 0.36 * bodyScale);
    wrap.position.set(0, 0.83 * bodyScale, -0.01);
    coreMesh.add(wrap);

    const scarf = new THREE.Mesh(sharedGeos.box, headgearMat);
    scarf.scale.set(0.32 * bodyScale, 0.14 * bodyScale, 0.30 * bodyScale);
    scarf.position.set(0, 0.67 * bodyScale, 0.03 * bodyScale);
    coreMesh.add(scarf);
  } else {
    const helmet = new THREE.Mesh(sharedGeos.sphere, headgearMat);
    helmet.scale.set(0.21 * bodyScale, 0.17 * bodyScale, 0.22 * bodyScale);
    helmet.position.set(0, 0.84 * bodyScale, -0.01);
    helmet.castShadow = true;
    coreMesh.add(helmet);

    if (archetype === EnemyArchetype.Juggernaut) {
      const pauldronL = new THREE.Mesh(sharedGeos.box, vestMat);
      pauldronL.scale.set(0.20 * bodyScale, 0.22 * bodyScale, 0.28 * bodyScale);
      pauldronL.position.set(-0.34 * bodyScale, 0.45 * bodyScale, 0);
      coreMesh.add(pauldronL);
      const pauldronR = new THREE.Mesh(sharedGeos.box, vestMat);
      pauldronR.scale.set(0.20 * bodyScale, 0.22 * bodyScale, 0.28 * bodyScale);
      pauldronR.position.set(0.34 * bodyScale, 0.45 * bodyScale, 0);
      coreMesh.add(pauldronR);
    }
  }

  const goggles = new THREE.Mesh(sharedGeos.box, visorMaterial);
  goggles.scale.set(0.24 * bodyScale, 0.075 * bodyScale, 0.09 * bodyScale);
  goggles.position.set(0, 0.78 * bodyScale, 0.15 * bodyScale);
  coreMesh.add(goggles);

  const armL = new THREE.Mesh(sharedGeos.cyl, uniformMat);
  armL.rotation.x = Math.PI * 0.34;
  armL.scale.set(0.13 * bodyScale, 0.46 * bodyScale, 0.13 * bodyScale);
  armL.position.set(-0.27 * bodyScale, 0.36 * bodyScale, 0.18 * bodyScale);
  coreMesh.add(armL);

  const armR = new THREE.Mesh(sharedGeos.cyl, uniformMat);
  armR.rotation.x = Math.PI * 0.42;
  armR.scale.set(0.13 * bodyScale, 0.48 * bodyScale, 0.13 * bodyScale);
  armR.position.set(0.26 * bodyScale, 0.35 * bodyScale, 0.19 * bodyScale);
  coreMesh.add(armR);

  const gunLen =
    archetype === EnemyArchetype.Sentinel ? 0.92 : archetype === EnemyArchetype.Juggernaut ? 0.85 : 0.68;
  const gunBody = new THREE.Mesh(sharedGeos.box, weaponMat);
  gunBody.scale.set(0.09 * bodyScale, 0.12 * bodyScale, gunLen * bodyScale);
  gunBody.position.set(0.08 * bodyScale, 0.28 * bodyScale, (0.34 + gunLen * 0.25) * bodyScale);
  coreMesh.add(gunBody);

  shadowDisc.scale.setScalar(0.85 * bodyScale);
  group.add(coreMesh);

  return {
    group,
    bodyMaterials,
    visorMaterial,
    leftLimb,
    rightLimb,
    coreMesh,
    shadowDisc,
  };
}

/**
 * Builds the 3 modular first-person viewmodel weapons (7-10 distinct parts each)
 * with eye-aligned ADS optics & iron sights centered along local (x=0, y=sightY).
 */
export function createWeaponViewModels(): {
  root: THREE.Group;
  models: THREE.Group[];
  adsOffsets: [number, number, number][];
  muzzleFlash: THREE.Mesh;
  dispose: () => void;
} {
  const root = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const box = new THREE.BoxGeometry(1, 1, 1);
  const cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
  const ghostRingGeo = new THREE.TorusGeometry(0.017, 0.0032, 8, 20);
  const scopeTubeGeo = new THREE.CylinderGeometry(0.036, 0.031, 0.24, 18, 1, true);
  const scopeOcularGeo = new THREE.TorusGeometry(0.032, 0.0048, 8, 22);
  const scopeObjectiveGeo = new THREE.TorusGeometry(0.037, 0.0048, 8, 22);
  const holoPaneGeo = new THREE.PlaneGeometry(0.044, 0.044);
  const scopeLensGeo = new THREE.CircleGeometry(0.033, 18);
  geos.push(
    box,
    cyl,
    ghostRingGeo,
    scopeTubeGeo,
    scopeOcularGeo,
    scopeObjectiveGeo,
    holoPaneGeo,
    scopeLensGeo,
  );

  const gunMetal = new THREE.MeshStandardMaterial({ color: 0x24282e, roughness: 0.34, metalness: 0.84 });
  const gunPolymer = new THREE.MeshStandardMaterial({ color: 0x615341, roughness: 0.78, metalness: 0.1 });
  const gunChrome = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.24, metalness: 0.88 });
  const scopeTubeMat = new THREE.MeshStandardMaterial({
    color: 0x1c2026,
    roughness: 0.32,
    metalness: 0.85,
    side: THREE.DoubleSide,
  });
  const opticGlassMat = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const carbineAccent = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.35,
    roughness: 0.2,
  });
  const scatterAccent = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  const railAccent = new THREE.MeshStandardMaterial({
    color: 0xfb7185,
    emissive: 0xfb7185,
    emissiveIntensity: 1.2,
    roughness: 0.2,
  });
  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xffe08a,
    transparent: true,
    opacity: 0.92,
  });
  mats.push(
    gunMetal,
    gunPolymer,
    gunChrome,
    scopeTubeMat,
    opticGlassMat,
    carbineAccent,
    scatterAccent,
    railAccent,
    flashMat,
  );

  // 1. MK-4 Carbine
  const m0 = new THREE.Group();
  const cBody = new THREE.Mesh(box, gunPolymer);
  cBody.scale.set(0.082, 0.105, 0.52);
  m0.add(cBody);
  const cBarrel = new THREE.Mesh(cyl, gunMetal);
  cBarrel.rotation.x = Math.PI / 2;
  cBarrel.scale.set(0.03, 0.38, 0.03);
  cBarrel.position.set(0, 0.018, -0.37);
  m0.add(cBarrel);
  const cShroud = new THREE.Mesh(box, gunMetal);
  cShroud.scale.set(0.072, 0.075, 0.28);
  cShroud.position.set(0, -0.018, -0.2);
  m0.add(cShroud);
  const cOpticBase = new THREE.Mesh(box, gunMetal);
  cOpticBase.scale.set(0.056, 0.018, 0.11);
  cOpticBase.position.set(0, 0.062, -0.02);
  m0.add(cOpticBase);
  const cOpticLeft = new THREE.Mesh(box, gunMetal);
  cOpticLeft.scale.set(0.008, 0.052, 0.092);
  cOpticLeft.position.set(-0.026, 0.097, -0.02);
  m0.add(cOpticLeft);
  const cOpticRight = new THREE.Mesh(box, gunMetal);
  cOpticRight.scale.set(0.008, 0.052, 0.092);
  cOpticRight.position.set(0.026, 0.097, -0.02);
  m0.add(cOpticRight);
  const cOpticTop = new THREE.Mesh(box, gunMetal);
  cOpticTop.scale.set(0.06, 0.008, 0.092);
  cOpticTop.position.set(0, 0.124, -0.02);
  m0.add(cOpticTop);
  const cOpticGlass = new THREE.Mesh(holoPaneGeo, opticGlassMat);
  cOpticGlass.position.set(0, 0.096, -0.02);
  m0.add(cOpticGlass);
  const cHoloDot = new THREE.Mesh(box, carbineAccent);
  cHoloDot.scale.set(0.0032, 0.0032, 0.0032);
  cHoloDot.position.set(0, 0.096, -0.024);
  m0.add(cHoloDot);
  const cFrontPost = new THREE.Mesh(box, gunMetal);
  cFrontPost.scale.set(0.004, 0.024, 0.012);
  cFrontPost.position.set(0, 0.064, -0.34);
  m0.add(cFrontPost);
  const cStrip = new THREE.Mesh(box, carbineAccent);
  cStrip.scale.set(0.088, 0.015, 0.2);
  cStrip.position.set(0, 0.028, -0.08);
  m0.add(cStrip);

  // 2. Arc Scatter
  const m1 = new THREE.Group();
  const sBody = new THREE.Mesh(box, gunMetal);
  sBody.scale.set(0.105, 0.115, 0.46);
  m1.add(sBody);
  const sBblTop = new THREE.Mesh(cyl, gunChrome);
  sBblTop.rotation.x = Math.PI / 2;
  sBblTop.scale.set(0.042, 0.38, 0.042);
  sBblTop.position.set(0, 0.032, -0.35);
  m1.add(sBblTop);
  const sBblBot = new THREE.Mesh(cyl, gunPolymer);
  sBblBot.rotation.x = Math.PI / 2;
  sBblBot.scale.set(0.038, 0.3, 0.038);
  sBblBot.position.set(0, -0.024, -0.31);
  m1.add(sBblBot);
  const sPump = new THREE.Mesh(box, scatterAccent);
  sPump.scale.set(0.092, 0.048, 0.18);
  sPump.position.set(0, -0.03, -0.26);
  m1.add(sPump);
  const sRearBase = new THREE.Mesh(box, gunMetal);
  sRearBase.scale.set(0.052, 0.016, 0.042);
  sRearBase.position.set(0, 0.064, 0.05);
  m1.add(sRearBase);
  const sEarL = new THREE.Mesh(box, gunMetal);
  sEarL.scale.set(0.008, 0.03, 0.034);
  sEarL.position.set(-0.022, 0.086, 0.05);
  m1.add(sEarL);
  const sEarR = new THREE.Mesh(box, gunMetal);
  sEarR.scale.set(0.008, 0.03, 0.034);
  sEarR.position.set(0.022, 0.086, 0.05);
  m1.add(sEarR);
  const sGhostRing = new THREE.Mesh(ghostRingGeo, gunMetal);
  sGhostRing.position.set(0, 0.088, 0.05);
  m1.add(sGhostRing);
  const sFrontBase = new THREE.Mesh(box, gunMetal);
  sFrontBase.scale.set(0.014, 0.024, 0.02);
  sFrontBase.position.set(0, 0.068, -0.4);
  m1.add(sFrontBase);
  const sFrontFiber = new THREE.Mesh(box, scatterAccent);
  sFrontFiber.scale.set(0.005, 0.01, 0.016);
  sFrontFiber.position.set(0, 0.086, -0.4);
  m1.add(sFrontFiber);

  // 3. Rail Lance
  const m2 = new THREE.Group();
  const rCore = new THREE.Mesh(box, gunPolymer);
  rCore.scale.set(0.092, 0.12, 0.54);
  m2.add(rCore);
  const rRailTop = new THREE.Mesh(box, gunChrome);
  rRailTop.scale.set(0.038, 0.028, 0.48);
  rRailTop.position.set(0, 0.052, -0.38);
  m2.add(rRailTop);
  const rRailBot = new THREE.Mesh(box, gunChrome);
  rRailBot.scale.set(0.038, 0.028, 0.48);
  rRailBot.position.set(0, -0.035, -0.38);
  m2.add(rRailBot);
  const rCoil = new THREE.Mesh(box, railAccent);
  rCoil.scale.set(0.052, 0.042, 0.44);
  rCoil.position.set(0, 0.01, -0.35);
  m2.add(rCoil);
  const rMountA = new THREE.Mesh(box, gunMetal);
  rMountA.scale.set(0.034, 0.036, 0.03);
  rMountA.position.set(0, 0.072, -0.07);
  m2.add(rMountA);
  const rMountB = new THREE.Mesh(box, gunMetal);
  rMountB.scale.set(0.034, 0.036, 0.03);
  rMountB.position.set(0, 0.072, 0.06);
  m2.add(rMountB);
  const rScopeTube = new THREE.Mesh(scopeTubeGeo, scopeTubeMat);
  rScopeTube.rotation.x = Math.PI / 2;
  rScopeTube.position.set(0, 0.105, -0.04);
  m2.add(rScopeTube);
  const rOcularRing = new THREE.Mesh(scopeOcularGeo, gunMetal);
  rOcularRing.position.set(0, 0.105, 0.08);
  m2.add(rOcularRing);
  const rObjectiveRing = new THREE.Mesh(scopeObjectiveGeo, gunMetal);
  rObjectiveRing.position.set(0, 0.105, -0.16);
  m2.add(rObjectiveRing);
  const rScopeLens = new THREE.Mesh(scopeLensGeo, opticGlassMat);
  rScopeLens.position.set(0, 0.105, -0.155);
  m2.add(rScopeLens);

  m1.visible = false;
  m2.visible = false;
  root.add(m0, m1, m2);

  const flashGeo = new THREE.OctahedronGeometry(0.09, 0);
  geos.push(flashGeo);
  const muzzleFlash = new THREE.Mesh(flashGeo, flashMat);
  muzzleFlash.position.set(0, 0.02, -0.64);
  muzzleFlash.visible = false;
  root.add(muzzleFlash);

  const adsOffsets: [number, number, number][] = [
    [0, -0.096, -0.21],
    [0, -0.088, -0.25],
    [0, -0.105, -0.21],
  ];

  return {
    root,
    models: [m0, m1, m2],
    adsOffsets,
    muzzleFlash,
    dispose: () => {
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
    },
  };
}
