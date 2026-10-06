import React from 'react';
import { PlayMode, KeyMode } from '../types/game';

interface TopBarProps {
  onOpenSongSelect: () => void;
  onOpenSongEditor: () => void;
  onOpenSheetUpload: () => void;
  onOpenSheetPlayer?: () => void;
  onOpenSettings: () => void;
  onOpenHelp: () => void;
  playMode: PlayMode;
  onTogglePlayMode: () => void;
  keyMode?: KeyMode;
  onSelectKeyMode?: (mode: KeyMode) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  activeMidiDevice?: string | null;
}

export const TopBar: React.FC<TopBarProps> = ({
  onOpenSongSelect,
  onOpenSongEditor,
  onOpenSheetUpload,
  onOpenSheetPlayer,
  onOpenSettings,
  onOpenHelp,
  playMode,
  onTogglePlayMode,
  keyMode,
  onSelectKeyMode,
  isPlaying,
  onTogglePlay,
  activeMidiDevice,
}) => {
  return (
    <header className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/80 backdrop-blur-md sticky top-0 z-30">
      {/* Zone 1: Single text element wordmark */}
      <span className="text-xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-sky-300 to-indigo-400 font-display select-none">
        O2Piano
      </span>

      {/* Zone 2: Navigation links */}
      <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
        <button
          type="button"
          onClick={onOpenSongSelect}
          className="hover:text-cyan-400 transition-colors cursor-pointer whitespace-nowrap"
        >
          Tracks
        </button>
        {onOpenSheetPlayer && (
          <button
            type="button"
            onClick={onOpenSheetPlayer}
            className="hover:text-cyan-400 transition-colors cursor-pointer whitespace-nowrap text-cyan-300 font-semibold flex items-center gap-1.5"
            title="Read and play piano sheet music like Scan2Notes"
          >
            <span className="text-cyan-400 font-serif text-sm">𝄞</span>
            <span>Sheet Player</span>
          </button>
        )}
        <button
          type="button"
          onClick={onOpenSongEditor}
          className="hover:text-cyan-400 transition-colors cursor-pointer whitespace-nowrap"
        >
          Song Studio
        </button>
        <button
          type="button"
          onClick={onOpenSheetUpload}
          className="hover:text-cyan-400 transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1"
        >
          <span>Upload Sheet</span>
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          className="hover:text-cyan-400 transition-colors cursor-pointer whitespace-nowrap"
        >
          Settings
        </button>
        <button
          type="button"
          onClick={onOpenHelp}
          className="hover:text-cyan-400 transition-colors cursor-pointer whitespace-nowrap"
        >
          Guide
        </button>
      </nav>

      {/* Mobile nav triggers */}
      <div className="flex md:hidden items-center gap-1.5">
        {onOpenSheetPlayer && (
          <button
            type="button"
            onClick={onOpenSheetPlayer}
            className="px-2 py-1 text-xs font-semibold text-cyan-300 bg-cyan-950/70 border border-cyan-700 rounded-lg hover:text-white whitespace-nowrap"
          >
            𝄞 Player
          </button>
        )}
        <button
          type="button"
          onClick={onOpenSheetUpload}
          className="px-2 py-1 text-xs font-semibold text-slate-300 bg-slate-900 border border-slate-800 rounded-lg hover:text-white whitespace-nowrap"
        >
          Upload
        </button>
        <button
          type="button"
          onClick={onOpenSongSelect}
          className="px-2 py-1 text-xs font-medium text-slate-300 bg-slate-800 rounded-lg hover:text-white whitespace-nowrap"
        >
          Tracks
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          className="px-2 py-1 text-xs font-medium text-slate-300 bg-slate-800 rounded-lg hover:text-white whitespace-nowrap"
        >
          Settings
        </button>
      </div>

      {/* Zone 3: Key Mode & Primary Playback Actions */}
      <div className="flex items-center gap-2.5">
        {activeMidiDevice && (
          <button
            type="button"
            onClick={onOpenSettings}
            title={`MIDI Keyboard Connected: ${activeMidiDevice}. Click to configure.`}
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono font-medium rounded-full bg-emerald-950/70 border border-emerald-500/40 text-emerald-400 hover:bg-emerald-900/60 transition-all cursor-pointer shadow-sm"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="max-w-[130px] truncate">🎹 {activeMidiDevice}</span>
          </button>
        )}

        {onSelectKeyMode && (
          <div
            className="hidden sm:flex items-center bg-slate-900 border border-slate-800 rounded-lg p-0.5 text-xs"
            title="Keyboard layout"
          >
            {(['7Key', '14Key', '28Key', '64Key'] as const).map((km) => (
              <button
                key={km}
                type="button"
                onClick={() => onSelectKeyMode(km)}
                className={`px-2 py-1 rounded font-semibold transition-colors cursor-pointer ${
                  keyMode === km
                    ? 'bg-cyan-500 text-slate-950 font-bold shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
                title={`Switch to ${km}`}
              >
                {km.replace('Key', 'K')}
              </button>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={onTogglePlayMode}
          className={`
            px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap
            ${
              playMode === 'auto'
                ? 'bg-amber-500/15 border-amber-500/50 text-amber-300 hover:bg-amber-500/25'
                : 'bg-cyan-500/15 border-cyan-500/50 text-cyan-300 hover:bg-cyan-500/25'
            }
          `}
        >
          {playMode === 'auto' ? 'Auto Concert' : 'Arcade Mode'}
        </button>

        <button
          type="button"
          onClick={onTogglePlay}
          className="px-4 py-2 text-xs font-bold text-slate-950 bg-gradient-to-r from-cyan-400 to-sky-300 rounded-lg hover:opacity-95 transition-opacity shadow-sm cursor-pointer whitespace-nowrap"
        >
          {isPlaying ? 'Pause' : 'Start Play'}
        </button>
      </div>
    </header>
  );
};
