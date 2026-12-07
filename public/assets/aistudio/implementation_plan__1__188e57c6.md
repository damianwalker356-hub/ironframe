# Blox Royale Tactical Warfare - Revised Implementation Plan

A high-fidelity Roblox-style Call of Duty / Battlefield battle royale 3D game built with Three.js, featuring AAA visual fidelity, advanced PBR shaders, PMREM environment reflections, drop-in parachute infiltration, unconstrained modular gunsmithing, destructible environments, dismemberment, blood splatter, wildlife, and intelligent bot AI.

## User Review & Critical Decisions

> [!IMPORTANT]
> - **AAA Visual Fidelity**: PMREM RoomEnvironment reflections, PCFSoftShadowMap, ACESFilmicToneMapping, volumetric fog, and dynamic muzzle flash lights.
> - **Game Loop**: Cargo Plane Skydive Drop -> Tactical Looting -> Shrinking Storm Circle -> Gunsmith & Combat Survival.
> - **Gunsmith System**: Unlimited modular attachment slots (Muzzle, Barrel, Optic, Underbarrel, Magazine, Stock, Laser, Ammo, Grip, Perk) with compatibility/conflict logic and real-time stat/3D updates.
> - **Combat & World**: Destructible cover, wildlife (deer/wolves), blood decals, dismemberment ragdoll physics, and FPP/TPP camera toggle.

- **Confirmed Decision**: Comprehensive AAA Battle Royale featuring all requested tactical realism, weapon customization, and immersive survival mechanics.

---

## 1. Overview & Core Concept

- **What It Does**: A complete 3D browser battle royale experience combining Roblox-inspired high-detail character models and tactical military gear with Battlefield/CoD-grade gun mechanics, ballistics, and destruction.
- **Target Audience**: Core action and battle royale gamers seeking high-performance, visually stunning tactical gameplay in the browser.
- **Key Value**: 60fps Three.js simulation, zero external asset 404 dependencies (fully procedural geometry & texture pipelines), deep gunsmithing, and visceral combat feedback.

---

## 2. User Experience & Visual Design

- **Key User Flows**:
  1. **Title & Lobby Screen**: Atmospheric 3D staging area with gunsmith workbench, loadout customization, match settings, and "Deploy to Island" button.
  2. **Cargo Plane & Skydive**: Interactive 3D cargo plane flight path across the tactical island; players press space to jump and steer their skydive trajectory, deploying parachute before ground impact.
  3. **Looting & Gunsmithing**: Search military crates and building loot nodes for weapons, ammo, and attachments. Open the Gunsmith workbench overlay to attach scopes, suppressors, extended mags, etc. with dynamic stat changes.
  4. **Tactical Combat & Survival**: Engage players and smart AI bots in FPP or TPP view with recoil, ADS, blood splatter, dismemberment, and destructible barriers while avoiding the shrinking toxic storm.

---

## 3. Technical Architecture & Component Hierarchy

```
┌─────────────────────────────────────────────────────────────┐
│                     App UI & HUD Router                     │
├──────────────────────────┬──────────────────────────────────┤
│    Title & Lobby HUD     │      Gunsmith Customization      │
├──────────────────────────┴──────────────────────────────────┤
│                 Three.js 3D Game Engine                     │
│  ┌────────────────────┬──────────────────┬──────────────┐   │
│  │  Player Controller │    Bot AI &      │ Map, Storm & │   │
│  │  (FPP / TPP View)  │  Combat Director │ Wildlife     │   │
│  └────────────────────┴──────────────────┴──────────────┘   │
│  ┌──────────────────────────────────────────────────────┤   │
│  │  Ballistics, Physics, Dismemberment & Lighting FX    │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

- **Modular Code Structure**:
  - `src/game/engine.ts`: Three.js renderer, PMREM RoomEnvironment, shadow mapping, lighting rig, camera manager (FPP/TPP).
  - `src/game/player.ts`: Character rig with tactical plate carriers, movement, skydive physics, vaulting, and shooting.
  - `src/game/weapons.ts`: Weapon library (Assault Rifles, SMGs, Snipers, Shotguns, Sidearms), ballistics, and recoil.
  - `src/game/gunsmith.ts`: Slot attachment registry, compatibility conflict validation, and stat modifiers.
  - `src/game/bots.ts`: Autonomous AI bots with patrol, loot, cover-taking, and combat behaviors.
  - `src/game/world.ts`: Tactical island terrain, buildings, destructible doors/walls, loot containers, wildlife (deer/wolves), and shrinking storm.
  - `src/game/effects.ts`: Particle blood bursts, surface blood decals, dismemberment ragdoll limbs, and muzzle flash lights.
  - `src/components/`: React HUD overlays (Minimap, Inventory, Health/Armor, Kill Feed, Gunsmith Modal, Infiltration Drop screen).
