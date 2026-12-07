/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useRef, useState } from 'react';
import { ProceduralAudioEngine } from './audio/synthAudio';
import { FpsSimulation } from './engine/simulation';
import { GameOutcome, WeaponId } from './engine/types';
import { EngineTelemetry, GameViewport } from './render/GameViewport';
import { DriveDocsPanel } from './ui/DriveDocsPanel';
import { EngineBlueprintModal } from './ui/EngineBlueprintModal';
import { GameHud } from './ui/GameHud';
import { OutcomeModal } from './ui/OutcomeModal';
import { TitleScreen } from './ui/TitleScreen';

export default function App() {
  const [phase, setPhase] = useState<'title' | 'playing' | 'paused' | 'gameover'>('title');
  const [legacyCpuMode, setLegacyCpuMode] = useState(false);
  const [muted, setMuted] = useState(false);
  const [blueprintOpen, setBlueprintOpen] = useState(false);
  const [driveDocsOpen, setDriveDocsOpen] = useState(false);
  const [resetCounter, setResetCounter] = useState(0);

  const [hud, setHud] = useState({
    hp: 100,
    maxHp: 100,
    armor: 50,
    maxArmor: 50,
    score: 0,
    bestScore: 0,
    combo: 1,
    wave: 1,
    maxWaves: 3,
    hostilesRemaining: 8,
    weaponId: 0 as WeaponId,
    ammo: [30, 12, 6] as [number, number, number],
    reloading: false,
    reloadProgress: 0,
    hitmarkerTimer: 0,
    hurtFlashTimer: 0,
    waveBannerTimer: 0,
    kills: 0,
    shotsFired: 0,
    shotsHit: 0,
    elapsedSec: 0,
    outcome: 'none' as GameOutcome,
    playerX: 0,
    playerZ: 0,
    playerYaw: 0,
    adsAmount: 0,
    isAds: false,
    legacyCpuMode: false,
  });

  const [telemetry, setTelemetry] = useState<EngineTelemetry>({
    fps: 60,
    frameMs: 16.6,
    drawCalls: 45,
    triangles: 11400,
    arenaBytesUsed: 2048,
    arenaBytesPeak: 4096,
    arenaBytesTotal: 65536,
    enemyPoolBytes: 4096,
    activeEnemies: 8,
    enemyPoolCapacity: 24,
    modularPartCount: 26,
    isSoftwareGl: false,
  });

  const simRef = useRef<FpsSimulation>(new FpsSimulation());
  const audioRef = useRef<ProceduralAudioEngine>(new ProceduralAudioEngine());

  const handleStartMatch = useCallback(() => {
    simRef.current = new FpsSimulation();
    setResetCounter((c) => c + 1);
    setPhase('playing');
  }, []);

  const handleRestart = useCallback(() => {
    simRef.current = new FpsSimulation();
    setResetCounter((c) => c + 1);
    setPhase('playing');
  }, []);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#0a0e15] select-none">
      <GameViewport
        phase={phase}
        legacyCpuMode={legacyCpuMode}
        muted={muted}
        simRef={simRef}
        audioRef={audioRef}
        resetCounter={resetCounter}
        onHudUpdate={(newHud, newTelemetry) => {
          setHud(newHud);
          setTelemetry(newTelemetry);
        }}
        onOutcome={() => {
          setPhase('gameover');
        }}
        onPauseRequest={() => setPhase('paused')}
        onBlueprintToggle={() => setBlueprintOpen((o) => !o)}
        onMuteToggle={() => setMuted((m) => !m)}
        onCpuModeToggle={() => setLegacyCpuMode((c) => !c)}
        onRestartRequest={handleRestart}
      />

      {phase === 'title' && (
        <TitleScreen
          bestScore={simRef.current.bestScore}
          legacyCpuMode={legacyCpuMode}
          onStart={handleStartMatch}
          onOpenBlueprint={() => setBlueprintOpen(true)}
          onToggleCpuMode={() => setLegacyCpuMode((c) => !c)}
        />
      )}

      {phase === 'playing' && (
        <GameHud
          hud={hud}
          muted={muted}
          simRef={simRef}
          onSelectWeapon={(id) => {
            simRef.current.weaponId = id;
          }}
          onToggleMute={() => setMuted((m) => !m)}
          onOpenBlueprint={() => setBlueprintOpen(true)}
          onPause={() => setPhase('paused')}
        />
      )}

      {(phase === 'paused' || phase === 'gameover') && (
        <OutcomeModal
          phase={phase}
          hud={hud}
          legacyCpuMode={legacyCpuMode}
          onResume={() => setPhase('playing')}
          onRestart={handleRestart}
          onTitle={() => setPhase('title')}
          onOpenBlueprint={() => setBlueprintOpen(true)}
          onToggleCpuMode={() => setLegacyCpuMode((c) => !c)}
        />
      )}

      <EngineBlueprintModal
        open={blueprintOpen}
        telemetry={telemetry}
        legacyCpuMode={legacyCpuMode}
        onClose={() => setBlueprintOpen(false)}
        onToggleCpuMode={() => setLegacyCpuMode((c) => !c)}
      />

      {driveDocsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#06090f]/90 p-4">
          <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-[#0e141d] border-2 border-[#334155] p-6 shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-tactical font-bold text-xl text-[#f8fafc] uppercase">Google Drive &amp; Docs Pipeline</h2>
              <button
                type="button"
                onClick={() => setDriveDocsOpen(false)}
                className="px-3.5 py-1.5 bg-[#1c2636] hover:bg-[#27354a] text-[#e2e8f0] font-mono-tech text-xs uppercase border border-[#3b4b61] cursor-pointer"
              >
                Close
              </button>
            </div>
            <DriveDocsPanel />
          </div>
        </div>
      )}
    </main>
  );
}
