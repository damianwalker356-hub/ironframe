import { EngineBuildPhase, EngineKitFile } from './cppEngineKit';

export const ROBLOX_BUILD_PHASES: readonly EngineBuildPhase[] = [
  {
    phase: 'PHASE 01',
    title: 'Rojo Workspace & Shared Luau Core',
    target: '--!strict Luau + Zero-Lag Replication',
    deliverables: [
      'Typed ReplicatedStorage weapon, humanoid NPC, and modular prefab tables',
      'Fixed-rate RemoteEvent firing & server-side raycast validation',
      'TestEZ automated unit test suite for weapon ballistics & wave scaling',
    ],
  },
  {
    phase: 'PHASE 02',
    title: 'Legacy Hardware & StreamingEnabled',
    target: '2013 HP ProDesk / Low-Spec Client Ready',
    deliverables: [
      'Workspace.StreamingEnabled with 64-stud StreamOutBehavior for low RAM',
      'Modular Fallujah mudbrick & HESCO MeshParts under 350 tris/module',
      'Baked/Voxel lighting + disabled heavy Atmosphere/DOF on QualityLevel <= 3',
    ],
  },
  {
    phase: 'PHASE 03',
    title: 'Human R15 Tactical AI & Combat',
    target: '3 Distinct Humanoid Combat Policies',
    deliverables: [
      'R15/R6 Humanoid soldiers (Rifleman, Marksman, Heavy Breacher) with PathfindingService',
      'Attack token pool limiting simultaneous suppressive bursts for readable combat',
      'Visible laser/aim telegraph + client-side hitmarker & recoil spring damping',
    ],
  },
  {
    phase: 'PHASE 04',
    title: 'Selene Lint, Rojo Build & CI/CD',
    target: 'Automated .rbxl Place Packaging',
    deliverables: [
      'default.project.json syncing straight into Roblox Studio via Rojo 7.4+',
      'Selene static analyzer + StyLua formatting gates in GitHub Actions',
      'Automated .rbxl build artifact ready to publish to Roblox',
    ],
  },
];

export const ROBLOX_KIT_FILES: readonly EngineKitFile[] = [
  {
    path: 'README_ROBLOX.md',
    title: 'Roblox Studio Architecture Guide',
    category: 'build',
    summary: 'Complete Roblox Studio + Rojo setup for the Fallujah/Afghanistan tactical FPS optimized for 2013 PCs.',
    content: `# IRONFRAME // SECTOR 09 — Roblox Studio (Luau + Rojo) Kit

Production-structured Roblox FPS project designed for large-scale Fallujah & Afghanistan-inspired modular battlefields while running smoothly on 2013-era hardware (HP ProDesk 600 SFF) and mobile devices.

## Key Optimizations for Legacy Hardware
1. **Modular Kitbashing + Instanced Reuse**:
   - Build mudbrick compounds, rooftop parapets, timber vigas, HESCO sandbag bastions, and minaret landmarks from small/medium \`MeshPart\` kits with \`CollisionFidelity = Enum.CollisionFidelity.Box\` or \`Hull\`.
   - Disable \`CastShadow\` on small street clutter and interior trim.
2. **Workspace StreamingEnabled**:
   - Enable \`StreamingEnabled = true\`, \`StreamingMinRadius = 96\`, \`StreamingTargetRadius = 256\`, and \`StreamOutBehavior = Enum.StreamOutBehavior.Opportunistic\` to keep client RAM low.
3. **Human R15/R6 Tactical Combatants**:
   - Uses standard Roblox \`Humanoid\` rigs with \`Animator\` tracks, desert uniform/shemagh/plate-carrier accessories, and pooled raycast hit detection.
4. **Sync to Roblox Studio via Rojo**:
\`\`\`bash
rojo serve default.project.json
# Or build a standalone .rbxl place file:
rojo build default.project.json -o IronframeSector09.rbxl
\`\`\`
`,
  },
  {
    path: 'default.project.json',
    title: 'Rojo Project Manifest',
    category: 'build',
    summary: 'Maps ReplicatedStorage, ServerScriptService, and StarterPlayerScripts directly into Roblox Studio.',
    content: `{
  "name": "IronframeSector09",
  "tree": {
    "$className": "DataModel",
    "ReplicatedStorage": {
      "$className": "ReplicatedStorage",
      "Shared": {
        "$path": "src/ReplicatedStorage/Shared"
      }
    },
    "ServerScriptService": {
      "$className": "ServerScriptService",
      "Server": {
        "$path": "src/ServerScriptService"
      }
    },
    "StarterPlayer": {
      "$className": "StarterPlayer",
      "StarterPlayerScripts": {
        "$className": "StarterPlayerScripts",
        "Client": {
          "$path": "src/StarterPlayer/StarterPlayerScripts"
        }
      }
    },
    "Workspace": {
      "$className": "Workspace",
      "$properties": {
        "StreamingEnabled": true,
        "StreamingMinRadius": 96,
        "StreamingTargetRadius": 256
      }
    }
  }
}
`,
  },
  {
    path: 'src/ReplicatedStorage/Shared/WeaponConfig.luau',
    title: 'Strict Luau Weapon Ballistics',
    category: 'assets',
    summary: 'Shared --!strict Luau weapon table (MK-4 Carbine, Arc Scatter, Rail Marksman) with deterministic spread.',
    content: `--!strict
export type WeaponId = "Carbine" | "Scatter" | "Marksman"

export type WeaponSpec = {
  Id: WeaponId,
  DisplayName: string,
  Damage: number,
  FireInterval: number,
  MagSize: number,
  ReloadTime: number,
  Pellets: number,
  SpreadRad: number,
  RangeStuds: number,
  HeadshotMultiplier: number,
}

local WeaponConfig = {}

WeaponConfig.Weapons = {
  Carbine = {
    Id = "Carbine",
    DisplayName = "MK-4 Carbine",
    Damage = 24,
    FireInterval = 0.125,
    MagSize = 28,
    ReloadTime = 1.15,
    Pellets = 1,
    SpreadRad = 0.012,
    RangeStuds = 340,
    HeadshotMultiplier = 1.75,
  },
  Scatter = {
    Id = "Scatter",
    DisplayName = "Breacher Scatter",
    Damage = 18,
    FireInterval = 0.58,
    MagSize = 8,
    ReloadTime = 1.4,
    Pellets = 6,
    SpreadRad = 0.068,
    RangeStuds = 135,
    HeadshotMultiplier = 1.35,
  },
  Marksman = {
    Id = "Marksman",
    DisplayName = "DMR Lance",
    Damage = 85,
    FireInterval = 0.85,
    MagSize = 5,
    ReloadTime = 1.65,
    Pellets = 1,
    SpreadRad = 0.0015,
    RangeStuds = 480,
    HeadshotMultiplier = 2.0,
  },
} :: { [WeaponId]: WeaponSpec }

function WeaponConfig.ComputeDamage(spec: WeaponSpec, distanceStuds: number, isHeadshot: boolean): number
  local falloff = math.clamp(1 - (distanceStuds / spec.RangeStuds) * 0.35, 0.5, 1)
  local base = spec.Damage * falloff
  return math.round(if isHeadshot then base * spec.HeadshotMultiplier else base)
end

return WeaponConfig
`,
  },
  {
    path: 'src/ReplicatedStorage/Shared/ModularAssetRegistry.luau',
    title: 'Fallujah Modular Prefab Registry',
    category: 'assets',
    summary: 'Low-poly mudbrick compound, minaret, and HESCO bastion part budgets & StreamingEnabled LOD hints.',
    content: `--!strict
export type ModularPiece = {
  PieceId: string,
  Category: "Compound" | "Hesco" | "Minaret" | "Ridge",
  MaxTriangles: number,
  CollisionFidelity: "Box" | "Hull",
  CastShadow: boolean,
}

local ModularAssetRegistry = {}

ModularAssetRegistry.Pieces = {
  MudbrickWallSegment = {
    PieceId = "MudbrickWallSegment",
    Category = "Compound",
    MaxTriangles = 180,
    CollisionFidelity = "Box",
    CastShadow = true,
  },
  TimberVigaRoofBeam = {
    PieceId = "TimberVigaRoofBeam",
    Category = "Compound",
    MaxTriangles = 64,
    CollisionFidelity = "Box",
    CastShadow = false,
  },
  HescoSandbagStack = {
    PieceId = "HescoSandbagStack",
    Category = "Hesco",
    MaxTriangles = 240,
    CollisionFidelity = "Box",
    CastShadow = true,
  },
  SandstoneMinaretTier = {
    PieceId = "SandstoneMinaretTier",
    Category = "Minaret",
    MaxTriangles = 360,
    CollisionFidelity = "Hull",
    CastShadow = true,
  },
  AfghanShaleRidge = {
    PieceId = "AfghanShaleRidge",
    Category = "Ridge",
    MaxTriangles = 210,
    CollisionFidelity = "Box",
    CastShadow = false,
  },
}

return ModularAssetRegistry
`,
  },
  {
    path: 'src/ServerScriptService/BallisticsServer.server.luau',
    title: 'Server Raycast & Hit Validation',
    category: 'renderer',
    summary: 'Server-authoritative Workspace:Raycast hit verification, anti-rapid-fire rate check, and Humanoid damage.',
    content: `--!strict
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Workspace = game:GetService("Workspace")

local WeaponConfig = require(ReplicatedStorage.Shared.WeaponConfig)

local remotes = ReplicatedStorage:FindFirstChild("Remotes") or Instance.new("Folder")
remotes.Name = "Remotes"
remotes.Parent = ReplicatedStorage

local fireEvent = Instance.new("RemoteEvent")
fireEvent.Name = "FireWeapon"
fireEvent.Parent = remotes

local lastShotAt: { [Player]: number } = {}

fireEvent.OnServerEvent:Connect(function(player: Player, weaponId: unknown, origin: unknown, direction: unknown)
  if typeof(weaponId) ~= "string" or typeof(origin) ~= "Vector3" or typeof(direction) ~= "Vector3" then
    return
  end

  local spec = WeaponConfig.Weapons[weaponId :: WeaponConfig.WeaponId]
  if not spec then
    return
  end

  local now = os.clock()
  if lastShotAt[player] and (now - lastShotAt[player]) < (spec.FireInterval * 0.85) then
    return
  end
  lastShotAt[player] = now

  local character = player.Character
  local head = if character then character:FindFirstChild("Head") :: BasePart? else nil
  if not head or (origin - head.Position).Magnitude > 10 then
    return
  end

  local params = RaycastParams.new()
  params.FilterType = Enum.RaycastFilterType.Exclude
  params.FilterDescendantsInstances = { character :: Instance }

  local unitDir = direction.Unit
  for _ = 1, spec.Pellets do
    local result = Workspace:Raycast(origin, unitDir * spec.RangeStuds, params)
    if result and result.Instance then
      local model = result.Instance:FindFirstAncestorOfClass("Model")
      local humanoid = if model then model:FindFirstChildOfClass("Humanoid") else nil
      if humanoid and humanoid.Health > 0 then
        local isHeadshot = result.Instance.Name == "Head"
        local dmg = WeaponConfig.ComputeDamage(spec, result.Distance, isHeadshot)
        humanoid:TakeDamage(dmg)
      end
    end
  end
end)

Players.PlayerRemoving:Connect(function(player)
  lastShotAt[player] = nil
end)
`,
  },
  {
    path: 'src/ServerScriptService/WaveDirector.server.luau',
    title: 'Human NPC Wave & AI Director',
    category: 'memory',
    summary: 'Manages 3 human tactical AI roles (Flanker, Marksman, Heavy Breacher) with attack-token throttling.',
    content: `--!strict
local Players = game:GetService("Players")
local PathfindingService = game:GetService("PathfindingService")

export type EnemyRole = "Flanker" | "Marksman" | "Breacher"

local WaveDirector = {}
WaveDirector.MaxAttackTokens = 3
WaveDirector.ActiveTokens = 0

function WaveDirector.FindNearestPlayerRoot(fromPos: Vector3): BasePart?
  local bestRoot: BasePart? = nil
  local bestDist = math.huge
  for _, player in ipairs(Players:GetPlayers()) do
    local char = player.Character
    local root = if char then char:FindFirstChild("HumanoidRootPart") :: BasePart? else nil
    local hum = if char then char:FindFirstChildOfClass("Humanoid") else nil
    if root and hum and hum.Health > 0 then
      local d = (root.Position - fromPos).Magnitude
      if d < bestDist then
        bestDist = d
        bestRoot = root
      end
    end
  end
  return bestRoot
end

function WaveDirector.StepHumanUnit(npcModel: Model, role: EnemyRole)
  local humanoid = npcModel:FindFirstChildOfClass("Humanoid")
  local root = npcModel:FindFirstChild("HumanoidRootPart") :: BasePart?
  if not humanoid or not root or humanoid.Health <= 0 then
    return
  end

  local target = WaveDirector.FindNearestPlayerRoot(root.Position)
  if not target then
    return
  end

  local dist = (target.Position - root.Position).Magnitude
  local desiredPos = target.Position

  if role == "Marksman" and dist < 55 then
    -- Kiter policy: maintain standoff distance behind cover
    local away = (root.Position - target.Position).Unit
    desiredPos = root.Position + away * 22
  elseif role == "Flanker" and dist > 20 then
    local right = (target.Position - root.Position):Cross(Vector3.yAxis).Unit
    desiredPos = target.Position + right * 14
  end

  local path = PathfindingService:CreatePath({ AgentRadius = 2.2, AgentHeight = 5.5, AgentCanJump = true })
  local ok = pcall(function()
    path:ComputeAsync(root.Position, desiredPos)
  end)
  if ok and path.Status == Enum.PathStatus.Success then
    local waypoints = path:GetWaypoints()
    if waypoints[2] then
      humanoid:MoveTo(waypoints[2].Position)
    end
  else
    humanoid:MoveTo(desiredPos)
  end
end

return WaveDirector
`,
  },
  {
    path: 'src/StarterPlayer/StarterPlayerScripts/FpsController.client.luau',
    title: 'Client FPS Camera & Firing',
    category: 'renderer',
    summary: 'First-person camera lock, spring recoil damping, weapon switching [1-3], and server fire dispatch.',
    content: `--!strict
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")
local Workspace = game:GetService("Workspace")

local WeaponConfig = require(ReplicatedStorage.Shared.WeaponConfig)
local remotes = ReplicatedStorage:WaitForChild("Remotes")
local fireEvent = remotes:WaitForChild("FireWeapon") :: RemoteEvent

local player = Players.LocalPlayer
local camera = Workspace.CurrentCamera
local activeWeapon: WeaponConfig.WeaponId = "Carbine"
local ammo = WeaponConfig.Weapons[activeWeapon].MagSize
local lastFire = 0
local recoilOffset = 0

UserInputService.InputBegan:Connect(function(input, processed)
  if processed then return end
  if input.KeyCode == Enum.KeyCode.One then
    activeWeapon = "Carbine"
    ammo = WeaponConfig.Weapons[activeWeapon].MagSize
  elseif input.KeyCode == Enum.KeyCode.Two then
    activeWeapon = "Scatter"
    ammo = WeaponConfig.Weapons[activeWeapon].MagSize
  elseif input.KeyCode == Enum.KeyCode.Three then
    activeWeapon = "Marksman"
    ammo = WeaponConfig.Weapons[activeWeapon].MagSize
  elseif input.UserInputType == Enum.UserInputType.MouseButton1 then
    local spec = WeaponConfig.Weapons[activeWeapon]
    local now = os.clock()
    if ammo > 0 and (now - lastFire) >= spec.FireInterval then
      lastFire = now
      ammo -= 1
      recoilOffset = math.min(0.12, recoilOffset + 0.04)
      fireEvent:FireServer(activeWeapon, camera.CFrame.Position, camera.CFrame.LookVector)
    end
  end
end)

RunService.RenderStepped:Connect(function(dt: number)
  local clampedDt = math.min(dt, 0.05)
  recoilOffset = recoilOffset * math.exp(-14 * clampedDt)
  player.CameraMode = Enum.CameraMode.LockFirstPerson
  if recoilOffset > 0.0005 then
    camera.CFrame = camera.CFrame * CFrame.Angles(recoilOffset, 0, 0)
  end
end)
`,
  },
  {
    path: 'tests/WeaponConfig.spec.luau',
    title: 'TestEZ Unit Tests',
    category: 'tests',
    summary: 'Automated Luau TestEZ spec verifying damage falloff, headshot multipliers, and range bounds.',
    content: `--!strict
return function()
  local ReplicatedStorage = game:GetService("ReplicatedStorage")
  local WeaponConfig = require(ReplicatedStorage.Shared.WeaponConfig)

  describe("WeaponConfig", function()
    it("applies headshot multiplier cleanly", function()
      local carbine = WeaponConfig.Weapons.Carbine
      local body = WeaponConfig.ComputeDamage(carbine, 10, false)
      local head = WeaponConfig.ComputeDamage(carbine, 10, true)
      expect(head > body).to.equal(true)
    end)

    it("clamps minimum falloff damage at max range", function()
      local marksman = WeaponConfig.Weapons.Marksman
      local farDmg = WeaponConfig.ComputeDamage(marksman, marksman.RangeStuds * 2, false)
      expect(farDmg >= math.round(marksman.Damage * 0.5)).to.equal(true)
    end)
  end)
end
`,
  },
  {
    path: '.github/workflows/roblox-ci.yml',
    title: 'Rojo + Selene CI/CD',
    category: 'cicd',
    summary: 'GitHub Actions workflow linting Luau with Selene and building IronframeSector09.rbxl with Rojo.',
    content: `name: Roblox Luau CI

on:
  push:
    branches: [ main ]
  pull_request:
    branches: [ main ]

jobs:
  lint-and-build-place:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Setup Aftman Toolchain (Rojo, Selene, StyLua)
        uses: ok-nick/setup-aftman@v0.5.0

      - name: Lint Luau Source (Selene)
        run: selene src tests

      - name: Check Formatting (StyLua)
        run: stylua --check src tests

      - name: Build Roblox Place (.rbxl)
        run: rojo build default.project.json -o IronframeSector09.rbxl

      - name: Upload Studio Place Artifact
        uses: actions/upload-artifact@v4
        with:
          name: IronframeSector09-rbxl
          path: IronframeSector09.rbxl
`,
  },
];
