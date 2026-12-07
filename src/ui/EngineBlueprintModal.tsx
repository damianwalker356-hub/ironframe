import React, { useState } from 'react';
import {
  CPP_ENGINE_KIT_FILES,
  ENGINE_BUILD_PHASES,
} from '../blueprint/cppEngineKit';
import {
  ROBLOX_BUILD_PHASES,
  ROBLOX_KIT_FILES,
} from '../blueprint/robloxEngineKit';
import { buildZipBlob } from '../blueprint/zipBuilder';
import { EngineTelemetry } from '../render/GameViewport';
import { DriveDocsPanel } from './DriveDocsPanel';

interface EngineBlueprintModalProps {
  open: boolean;
  telemetry: EngineTelemetry | null;
  legacyCpuMode: boolean;
  onClose: () => void;
  onToggleCpuMode: () => void;
}

export const EngineBlueprintModal: React.FC<EngineBlueprintModalProps> = ({
  open,
  telemetry,
  legacyCpuMode,
  onClose,
  onToggleCpuMode,
}) => {
  const [targetKit, setTargetKit] = useState<'roblox' | 'cpp'>('roblox');
  const [activeTab, setActiveTab] = useState<'roadmap' | 'memory' | 'code' | 'workspace'>('roadmap');
  const [selectedPath, setSelectedPath] = useState<string>(ROBLOX_KIT_FILES[0].path);
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  if (!open) return null;

  const activeFiles = targetKit === 'roblox' ? ROBLOX_KIT_FILES : CPP_ENGINE_KIT_FILES;
  const activePhases = targetKit === 'roblox' ? ROBLOX_BUILD_PHASES : ENGINE_BUILD_PHASES;
  const activeFile =
    activeFiles.find((f) => f.path === selectedPath) ?? activeFiles[0];

  const handleSwitchTarget = (next: 'roblox' | 'cpp') => {
    setTargetKit(next);
    const list = next === 'roblox' ? ROBLOX_KIT_FILES : CPP_ENGINE_KIT_FILES;
    setSelectedPath(list[0].path);
  };

  const handleDownloadZip = () => {
    const folder = targetKit === 'roblox' ? 'ironframe-roblox-luau' : 'ironframe-engine';
    const fileName =
      targetKit === 'roblox' ? 'ironframe-roblox-luau.zip' : 'ironframe-engine-cpp20.zip';
    const blob = buildZipBlob(
      activeFiles.map((f) => ({ path: `${folder}/${f.path}`, content: f.content })),
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCopyFile = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopiedPath(activeFile.path);
      window.setTimeout(() => setCopiedPath(null), 1600);
    } catch {
      // Clipboard optional
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#06090f]/90 p-4 md:p-8">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Ironframe Engine Blueprint and Export Kit"
        className="w-full max-w-5xl max-h-[90vh] bg-[#0e141d] border-2 border-[#334155] flex flex-col overflow-hidden shadow-2xl"
      >
        {/* Top Bar */}
        <div className="px-6 py-4 bg-[#121a26] border-b border-[#253142] flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[#38bdf8]">
              {targetKit === 'roblox'
                ? 'Roblox Studio · Luau --!strict · Rojo 7.4 · TestEZ + Selene CI'
                : 'C++20 · CMake 3.24 · SDL2 Software Rasterizer · Catch2 + CI/CD'}
            </div>
            <h2 className="font-tactical font-bold text-xl text-[#f8fafc] tracking-wide uppercase">
              Engine Architecture &amp; Cross-Platform Build Kit
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Target Kit Switcher */}
            <div className="flex border border-[#334155] bg-[#090d14]">
              <button
                type="button"
                onClick={() => handleSwitchTarget('roblox')}
                className={`px-3 py-1.5 font-mono-tech text-xs uppercase cursor-pointer ${
                  targetKit === 'roblox'
                    ? 'bg-[#38bdf8] text-[#0b1017] font-bold'
                    : 'text-[#94a3b8] hover:text-[#e2e8f0]'
                }`}
              >
                Roblox (Luau)
              </button>
              <button
                type="button"
                onClick={() => handleSwitchTarget('cpp')}
                className={`px-3 py-1.5 font-mono-tech text-xs uppercase cursor-pointer ${
                  targetKit === 'cpp'
                    ? 'bg-[#38bdf8] text-[#0b1017] font-bold'
                    : 'text-[#94a3b8] hover:text-[#e2e8f0]'
                }`}
              >
                C++20 / SDL2
              </button>
            </div>

            <button
              type="button"
              onClick={handleDownloadZip}
              className="px-4 py-2 bg-[#f59e0b] hover:bg-[#fbbf24] text-[#0b1017] font-tactical font-bold text-xs uppercase tracking-wider cursor-pointer"
            >
              {targetKit === 'roblox' ? 'Download Roblox Kit (.zip)' : 'Download C++20 Kit (.zip)'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 bg-[#1c2636] hover:bg-[#27354a] text-[#e2e8f0] font-mono-tech text-xs uppercase border border-[#3b4b61] cursor-pointer"
            >
              Close [Esc]
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-6 pt-3 bg-[#0b1017] border-b border-[#253142] flex flex-wrap gap-2">
          {(
            [
              { id: 'roadmap', label: 'Build Plan & Target Hardware' },
              { id: 'memory', label: 'Memory Pools & Live Engine Metrics' },
              {
                id: 'code',
                label:
                  targetKit === 'roblox'
                    ? `Roblox Luau / Rojo Source (${activeFiles.length})`
                    : `C++20 / CMake / CI Source (${activeFiles.length})`,
              },
              { id: 'workspace', label: 'Google Drive & Docs' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-3.5 py-2.5 font-tactical font-semibold text-xs uppercase tracking-wider border-b-2 cursor-pointer transition-colors ${
                activeTab === t.id
                  ? 'border-[#f59e0b] text-[#f59e0b] bg-[#121a26]'
                  : 'border-transparent text-[#8b9cb3] hover:text-[#e2e8f0]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'roadmap' && (
            <div className="space-y-6">
              <div className="p-4 bg-[#121a26] border border-[#2a3647] flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="font-tactical font-bold text-sm uppercase text-[#f59e0b]">
                    {targetKit === 'roblox'
                      ? 'Roblox Studio Target: Fallujah / Afghanistan Modular Battlefield (StreamingEnabled)'
                      : 'Target Baseline: 2013 HP ProDesk 600 SFF (CPU-Only Fallback)'}
                  </div>
                  <p className="text-xs text-[#b6c4d6] mt-1 max-w-2xl">
                    {targetKit === 'roblox'
                      ? 'Structured for Roblox Studio with Rojo, StreamingEnabled, low-poly MeshPart mudbrick/HESCO kits, and R15 humanoid tactical combatants that stay smooth on 2013 PCs.'
                      : 'Designed for dual-core/quad-core x86-64 CPUs, 4 GB RAM, and zero GPU acceleration via an ARGB8888 scanline software rasterizer, 16-bit Z-buffer, hybrid modular kitbash reuse, and 32 MB LRU texture streaming.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onToggleCpuMode}
                  className="px-3.5 py-2 bg-[#0b1017] hover:bg-[#192332] border border-[#38bdf8] font-mono-tech text-xs text-[#38bdf8] uppercase cursor-pointer"
                >
                  Live Viewport 0.5x CPU Mode: {legacyCpuMode ? 'ON' : 'OFF'}
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activePhases.map((p) => (
                  <div key={p.phase} className="p-4 bg-[#111822] border border-[#2a3647]">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-mono-tech text-xs font-bold text-[#38bdf8]">
                        {p.phase}
                      </span>
                      <span className="font-mono-tech text-[11px] text-[#f59e0b]">
                        {p.target}
                      </span>
                    </div>
                    <h3 className="font-tactical font-bold text-base text-[#f8fafc] uppercase mb-2.5">
                      {p.title}
                    </h3>
                    <ul className="space-y-1.5 text-xs text-[#cbd5e1]">
                      {p.deliverables.map((d) => (
                        <li key={d} className="flex items-start gap-2">
                          <span className="text-[#f59e0b] font-bold">›</span>
                          <span>{d}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'memory' && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="p-3.5 bg-[#111822] border border-[#2a3647]">
                  <div className="text-[10px] uppercase tracking-wider text-[#8b9cb3]">
                    Frame Pacing
                  </div>
                  <div className="font-mono-tech text-xl font-bold text-[#f8fafc] mt-1">
                    {telemetry ? `${telemetry.fps} FPS` : '--'}
                  </div>
                  <div className="font-mono-tech text-[11px] text-[#38bdf8]">
                    {telemetry ? `${telemetry.frameMs} ms` : '--'}
                  </div>
                </div>

                <div className="p-3.5 bg-[#111822] border border-[#2a3647]">
                  <div className="text-[10px] uppercase tracking-wider text-[#8b9cb3]">
                    LinearFrameArena
                  </div>
                  <div className="font-mono-tech text-xl font-bold text-[#10b981] mt-1">
                    {telemetry ? `${telemetry.arenaBytesPeak} B` : '--'}
                  </div>
                  <div className="font-mono-tech text-[11px] text-[#94a3b8]">
                    of {telemetry ? `${Math.round(telemetry.arenaBytesTotal / 1024)} KB` : '64 KB'} peak
                  </div>
                </div>

                <div className="p-3.5 bg-[#111822] border border-[#2a3647]">
                  <div className="text-[10px] uppercase tracking-wider text-[#8b9cb3]">
                    SoA Combatant Pool
                  </div>
                  <div className="font-mono-tech text-xl font-bold text-[#f59e0b] mt-1">
                    {telemetry
                      ? `${telemetry.activeEnemies}/${telemetry.enemyPoolCapacity}`
                      : '--'}
                  </div>
                  <div className="font-mono-tech text-[11px] text-[#94a3b8]">
                    {telemetry ? `${telemetry.enemyPoolBytes} B static` : '--'}
                  </div>
                </div>

                <div className="p-3.5 bg-[#111822] border border-[#2a3647]">
                  <div className="text-[10px] uppercase tracking-wider text-[#8b9cb3]">
                    Modular Scene Budget
                  </div>
                  <div className="font-mono-tech text-xl font-bold text-[#f8fafc] mt-1">
                    {telemetry ? `${telemetry.drawCalls} draws` : '--'}
                  </div>
                  <div className="font-mono-tech text-[11px] text-[#38bdf8]">
                    {telemetry
                      ? `${telemetry.triangles.toLocaleString()} tris · ${telemetry.modularPartCount} kit parts`
                      : '--'}
                  </div>
                </div>
              </div>

              <div className="p-4 bg-[#111822] border border-[#2a3647]">
                <h3 className="font-tactical font-bold text-sm uppercase text-[#f8fafc] mb-2">
                  Struct-of-Arrays (SoA) &amp; Roblox Streaming Budget
                </h3>
                <p className="text-xs text-[#b6c4d6] mb-3">
                  The browser simulation uses contiguous typed arrays for zero-GC updates, mirroring the Roblox Studio <code className="text-[#38bdf8]">StreamingEnabled</code> + modular <code className="text-[#38bdf8]">MeshPart</code> part-budget architecture:
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 font-mono-tech text-xs">
                  <div className="p-2.5 bg-[#0b1017] border border-[#1e293b]">
                    <span className="text-[#f59e0b]">active[48]</span> · Uint8Array (48 B)
                    <div className="text-[#64748b] text-[11px] mt-0.5">Dead / Alive / KO topple</div>
                  </div>
                  <div className="p-2.5 bg-[#0b1017] border border-[#1e293b]">
                    <span className="text-[#38bdf8]">x, y, z, vx, vy, vz[48]</span> · Float32
                    <div className="text-[#64748b] text-[11px] mt-0.5">Cache-contiguous kinematics</div>
                  </div>
                  <div className="p-2.5 bg-[#0b1017] border border-[#1e293b]">
                    <span className="text-[#10b981]">StreamingMinRadius</span> · 96 studs
                    <div className="text-[#64748b] text-[11px] mt-0.5">Low-RAM Fallujah map streaming</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'code' && (
            <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-4 min-h-[420px]">
              {/* File Tree List */}
              <div className="bg-[#0b1017] border border-[#253142] p-2 flex flex-col gap-1">
                {activeFiles.map((file) => (
                  <button
                    key={file.path}
                    type="button"
                    onClick={() => setSelectedPath(file.path)}
                    className={`px-3 py-2 text-left border transition-colors cursor-pointer ${
                      activeFile.path === file.path
                        ? 'bg-[#172130] border-[#f59e0b] text-[#f8fafc]'
                        : 'bg-transparent border-transparent text-[#94a3b8] hover:bg-[#121a26] hover:text-[#e2e8f0]'
                    }`}
                  >
                    <div className="font-mono-tech text-xs font-semibold truncate">
                      {file.path}
                    </div>
                    <div className="text-[10px] text-[#64748b] truncate">{file.title}</div>
                  </button>
                ))}
              </div>

              {/* Source Code Preview */}
              <div className="bg-[#090d14] border border-[#253142] flex flex-col overflow-hidden">
                <div className="px-4 py-2.5 bg-[#121a26] border-b border-[#253142] flex items-center justify-between gap-2">
                  <div>
                    <div className="font-mono-tech text-xs font-bold text-[#38bdf8]">
                      {activeFile.path}
                    </div>
                    <div className="text-[11px] text-[#94a3b8]">{activeFile.summary}</div>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyFile}
                    className="px-3 py-1 bg-[#1e293b] hover:bg-[#2c3a50] text-[#e2e8f0] font-mono-tech text-xs border border-[#3b4b61] cursor-pointer shrink-0"
                  >
                    {copiedPath === activeFile.path ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <pre className="flex-1 p-4 overflow-auto font-mono-tech text-xs leading-relaxed text-[#cbd5e1]">
                  <code>{activeFile.content}</code>
                </pre>
              </div>
            </div>
          )}

          {activeTab === 'workspace' && <DriveDocsPanel />}
        </div>
      </div>
    </div>
  );
};
