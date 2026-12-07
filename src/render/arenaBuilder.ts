/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';
import { ARENA_HALF_EXTENT } from '../engine/arenaLayout';
import { ProceduralTextureSet } from './textures';

export interface BuiltArena {
  group: THREE.Group;
  radarRotor: THREE.Object3D;
  beaconMesh: THREE.Object3D;
  modularPartCount: number;
  dispose: () => void;
}

export function buildModularArena(textures: ProceduralTextureSet): BuiltArena {
  const group = new THREE.Group();
  let modularPartCount = 0;

  const groundGeo = new THREE.PlaneGeometry(ARENA_HALF_EXTENT * 2.4, ARENA_HALF_EXTENT * 2.4, 32, 32);
  const groundMat = new THREE.MeshStandardMaterial({
    map: textures.groundAlbedo,
    bumpMap: textures.groundBump,
    bumpScale: 0.08,
    roughness: 0.92,
    metalness: 0.05,
  });
  const groundMesh = new THREE.Mesh(groundGeo, groundMat);
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.receiveShadow = true;
  group.add(groundMesh);
  modularPartCount++;

  // Central Sandstone Minaret Landmark
  const towerGroup = new THREE.Group();
  const stuccoMat = new THREE.MeshStandardMaterial({
    map: textures.panelAlbedo,
    roughness: 0.85,
    metalness: 0.05,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4af37,
    roughness: 0.22,
    metalness: 0.9,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x1e2229,
    roughness: 0.4,
    metalness: 0.8,
  });

  const baseTower = new THREE.Mesh(new THREE.BoxGeometry(9, 4.5, 9), stuccoMat);
  baseTower.position.y = 2.25;
  baseTower.castShadow = true;
  baseTower.receiveShadow = true;
  towerGroup.add(baseTower);
  modularPartCount++;

  const shaftTower = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.8, 12, 12), stuccoMat);
  shaftTower.position.y = 8.5;
  shaftTower.castShadow = true;
  towerGroup.add(shaftTower);
  modularPartCount++;

  const balconyRing = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 0.6, 16), ironMat);
  balconyRing.position.y = 12.2;
  balconyRing.castShadow = true;
  towerGroup.add(balconyRing);
  modularPartCount++;

  const upperShaft = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.0, 5, 12), stuccoMat);
  upperShaft.position.y = 15.0;
  upperShaft.castShadow = true;
  towerGroup.add(upperShaft);
  modularPartCount++;

  const brassDome = new THREE.Mesh(new THREE.SphereGeometry(1.9, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), brassMat);
  brassDome.position.y = 17.5;
  brassDome.castShadow = true;
  towerGroup.add(brassDome);
  modularPartCount++;

  const spireCross = new THREE.Group();
  const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.2, 0.2), ironMat);
  const hBar = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.2, 0.2), ironMat);
  hBar.position.y = 0.5;
  spireCross.add(vBar, hBar);
  spireCross.position.y = 19.2;
  towerGroup.add(spireCross);
  modularPartCount += 2;

  // Radar Rotor on tower top
  const radarRotor = new THREE.Group();
  const dish = new THREE.Mesh(new THREE.ConeGeometry(1.2, 0.5, 8), ironMat);
  dish.rotation.x = Math.PI / 2;
  radarRotor.add(dish);
  radarRotor.position.set(0, 12.8, 0);
  towerGroup.add(radarRotor);

  const beaconMesh = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff3b1f }));
  beaconMesh.position.set(0, 19.8, 0);
  towerGroup.add(beaconMesh);

  group.add(towerGroup);

  // Perimeter Afghan Shale Mountain Ridges (InstancedMesh)
  const mountainGeo = new THREE.ConeGeometry(18, 26, 5);
  const mountainMat = new THREE.MeshStandardMaterial({ color: 0x8a7355, roughness: 0.95 });
  const mountainInstanced = new THREE.InstancedMesh(mountainGeo, mountainMat, 48);
  mountainInstanced.frustumCulled = false;
  const dummy = new THREE.Object3D();

  for (let i = 0; i < 48; i++) {
    const angle = (i / 48) * Math.PI * 2;
    const dist = 72 + Math.sin(i * 3.7) * 12;
    const x = Math.sin(angle) * dist;
    const z = Math.cos(angle) * dist;
    const scaleY = 0.7 + Math.random() * 0.6;
    dummy.position.set(x, 10 * scaleY - 2, z);
    dummy.scale.set(1.4 + Math.random() * 0.8, scaleY, 1.4 + Math.random() * 0.8);
    dummy.rotation.y = Math.random() * Math.PI;
    dummy.updateMatrix();
    mountainInstanced.setMatrixAt(i, dummy.matrix);
  }
  mountainInstanced.instanceMatrix.needsUpdate = true;
  group.add(mountainInstanced);
  modularPartCount += 48;

  return {
    group,
    radarRotor,
    beaconMesh,
    modularPartCount,
    dispose: () => {
      groundGeo.dispose();
      groundMat.dispose();
      stuccoMat.dispose();
      brassMat.dispose();
      ironMat.dispose();
      mountainGeo.dispose();
      mountainMat.dispose();
    },
  };
}
