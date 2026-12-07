# Blox Royale Tactical Warfare - Implementation Plan

A high-fidelity Roblox-style Call of Duty / Fortnite battle royale 3D game built with Three.js, featuring realistic weapon mechanics, unlimited modular gunsmithing attachments, destructible voxel/primitive environments, dismemberment and blood splatter effects, intelligent NPC bots, and toggleable First/Third-Person camera views.

## User Review & Critical Decisions

> [!IMPORTANT]
> - **Game Branding**: Blox Royale Tactical Warfare (Roblox blocky character aesthetic combined with tactical military realism).
> - **Camera**: Toggleable between First-Person (CoD style) and Third-Person Over-the-Shoulder (Fortnite style).
> - **Core Systems**: Full battle royale match loop (shrinking safe zone, loot drops, weapon inventory, smart combat bots, advanced gunsmithing, dismemberment & blood fx).

- **Confirmed Decision**: Full battle royale loop with loot spawn, shrinking storm circle, smart bot AI, modular gunsmithing, and dismemberment physics.

---

## 1. Overview & Core Concept

- **What It Does**: A fully playable 3D browser battle royale game featuring Roblox-inspired detailed human models, procedural tactical weapon customization, destructible cover, and intense combat feedback (blood splatter, dismemberment).
- **Target Audience**: Gamers looking for an action-packed, fast-paced tactical battle royale with deep weapon customization and high-fidelity 3D graphics in the browser.
- **Key Value**: Instant-play browser experience with 60fps Three.js rendering, robust gunsmithing with zero arbitrary limits (only slot compatibility rules), and thrilling match survival gameplay.

---

## 2. User Experience & Visual Design

- **Key User Flows**:
  1. **Title Screen & Loadout**: Cinematic 3D backdrop featuring character customization, gunsmithing workbench (attach scopes, suppressors, extended mags, underbarrels without arbitrary limits), and match queue.
  2. **Match Drop & Looting**: Parachute/spawn into the large-scale tactical island map; loot weapons, ammo, armor, and medkits.
  3. **Combat & Survival**: Engage players/bots with smooth movement, recoil, aiming (ADS), blood splatter effects, dismemberment on critical hits, and destructible environment elements.
  4. **Safe Zone & Victory**: Outlast opponents as the toxic storm circle shrinks, securing the Victory Royale crown.
- **Visual Identity & Theme**:
  - *Aesthetic*: Stylized Roblox tactical realism (detailed blocky-humanoid rigs with PBR materials, tactical vests, glowing visors, and dynamic lighting).
  - *Color Palette*: Tactical dark slate (`#111827`), military olive/tan (`#374151`), toxic storm purple (`#7c3aed`), and glowing neon accent (`#22c55e`).
  - *Typography*: Bold sans-serif gaming typography (`font-sans`, uppercase military badges).
  - *HUD Layout*: Clean obstruction-free game view with bottom inventory/health dock, mini-map, kill feed, and collapsible control drawer.

---

## 3. Key Product Decisions & Architecture

- **Decision 1: Three.js 3D Engine & Procedural Asset Pipeline**
  - *Chosen Approach*: Pure TypeScript Three.js engine with custom procedural character rigs, weapons, and map structures built as composite `THREE.Group` assemblies with PBR materials (`RoomEnvironment`, soft shadows, post-processing bloom).
  - *Why*: Ensures 100% reliability with zero external asset loading 404s while delivering stunning Roblox tactical visuals.
- **Decision 2: Gunsmithing Attachment System**
  - *Chosen Approach*: Flexible slot-based attachment matrix where players can equip any compatible attachment per section (Optic, Muzzle, Underbarrel, Magazine, Stock) with stats dynamically updating (recoil, damage, mobility, range).
- **Decision 3: Dismemberment & Combat FX**
  - *Chosen Approach*: Procedural limb detachment on lethal hits with dynamic particle blood splatter and decal projection on terrain.

---

## 4. Technical Architecture & Component Hierarchy

```
┌─────────────────────────────────────────────────────────────┐
│                    Root App / State Router                  │
├──────────────────────────┬──────────────────────────────────┤
│    Title Screen & HUD    │      Gunsmithing Workbench       │
├──────────────────────────┴──────────────────────────────────┤
│                  Three.js 3D Game Engine                    │
│  ┌────────────────────┬──────────────────┬──────────────┐   │
│  │  Player Controller │    Bot AI &      │ Map & Storm  │   │
│  │  (FPP / TPP View)  │  Combat Director │ Environment  │   │
│  └────────────────────┴──────────────────┴──────────────┘   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │   Physics, Weapon Ballistics, Dismemberment & FX     │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

- **Core Modules**:
  - `src/game/engine.ts`: Main Three.js renderer, animation loop, camera system (FPP/TPP toggle), and lighting.
  - `src/game/player.ts`: Character rig, movement (WASD, sprint, jump, crouch), and weapon handling.
  - `src/game/weapons.ts`: Weapon stats, ballistic raycasting, recoil, and modular attachment modifier math.
  - `src/game/gunsmith.ts`: Attachment customization state and UI modal.
  - `src/game/bots.ts`: Smart AI navigation, patrolling, shooting, and combat reactions.
  - `src/game/world.ts`: Terrain, buildings, destructible cover, loot crates, and shrinking storm circle.
  - `src/game/effects.ts`: Blood splatter particle bursts, dismemberment limb spawning, and hit feedback.
  - `src/components/`: React HUD overlays (Inventory, Minimap, Kill Feed, Health/Armor, Gunsmith Modal).
