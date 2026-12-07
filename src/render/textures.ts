/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';

export interface ProceduralTextureSet {
  groundAlbedo: THREE.CanvasTexture;
  groundBump: THREE.CanvasTexture;
  panelAlbedo: THREE.CanvasTexture;
  hazardAlbedo: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const createTile = (draw: (ctx: CanvasRenderingContext2D, size: number) => void) => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    draw(ctx, 256);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    return tex;
  };

  const groundAlbedo = createTile((ctx, sz) => {
    ctx.fillStyle = '#c8aa7d';
    ctx.fillRect(0, 0, sz, sz);
    ctx.fillStyle = '#b39566';
    for (let i = 0; i < 300; i++) {
      const x = Math.random() * sz;
      const y = Math.random() * sz;
      ctx.fillRect(x, y, 2, 2);
    }
  });

  const groundBump = createTile((ctx, sz) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, sz, sz);
    ctx.fillStyle = '#a0a0a0';
    for (let i = 0; i < 200; i++) {
      ctx.fillRect(Math.random() * sz, Math.random() * sz, 3, 3);
    }
  });

  const panelAlbedo = createTile((ctx, sz) => {
    ctx.fillStyle = '#d4be9a';
    ctx.fillRect(0, 0, sz, sz);
    ctx.strokeStyle = '#b8a17d';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, sz - 4, sz - 4);
  });

  const hazardAlbedo = createTile((ctx, sz) => {
    ctx.fillStyle = '#a38f6c';
    ctx.fillRect(0, 0, sz, sz);
    ctx.fillStyle = '#8c7755';
    for (let y = 0; y < sz; y += 16) {
      ctx.fillRect(0, y, sz, 8);
    }
  });

  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const sCtx = shadowCanvas.getContext('2d')!;
  const grad = sCtx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(0,0,0,0.65)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shadowCanvas);
  contactShadow.colorSpace = THREE.SRGBColorSpace;

  return {
    groundAlbedo,
    groundBump,
    panelAlbedo,
    hazardAlbedo,
    contactShadow,
    dispose: () => {
      groundAlbedo.dispose();
      groundBump.dispose();
      panelAlbedo.dispose();
      hazardAlbedo.dispose();
      contactShadow.dispose();
    },
  };
}
