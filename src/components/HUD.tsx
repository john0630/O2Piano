import React from 'react';
import { SongData, GameStats, PlayMode, SoundTimbre, KeyMode } from '../types/game';
import { Play, Pause, RotateCcw, Volume2, VolumeX, Sparkles, User, Zap, Gem } from 'lucide-react';
import { audioSynthesizer } from '../audio/PianoSynthesizer';

const TIMBRE_NAMES: Record<SoundTimbre, string> = {
  grand_piano: 'Concert Grand',
  stage_keyboard: '64-Key Stage',
  crystal_music: 'Crystal Music',
  warm_piano: 'Warm Upright',
  rhodes: 'Rhodes EP',
  music_box: 'Music Box',
  synth_8bit: '8-Bit Arcade',
};

const TIMBRE_CYCLE: SoundTimbre[] = [
  'grand_piano',
  'stage_keyboard',
  'crystal_music',
  'warm_piano',
  'rhodes',
  'music_box',
  'synth_8bit',
];

interface HUDProps {
  song: SongData;
  stats: GameStats;
  currentTime: number;
  isPlaying: boolean;
  isPaused: boolean;
  playMode: PlayMode;
  isMuted: boolean;
  timbre?: SoundTimbre;
  onSelectTimbre?: (timbre: SoundTimbre) => void;
  keyTranspose?: number;
  onTransposeKey?: (delta: number) => void;
  keyMode?: KeyMode;
  onSelectKeyMode?: (mode: KeyMode) => void;
  onTogglePlay: () => void;
  onRestart: () => void;
  onToggleMute: () => void;
  onTogglePlayMode: () => void;
  onOpenSheetPlayer?: () => void;
}

export const HUD: React.FC<HUDProps> = ({
  song,
  stats,
  currentTime,
  isPlaying,
  isPaused,
  playMode,
  isMuted,
  timbre = 'crystal_music',
  onSelectTimbre,
  keyTranspose = 0,
  onTransposeKey,
  keyMode,
  onSelectKeyMode,
  onTogglePlay,
  onRestart,
  onToggleMute,
  onTogglePlayMode,
  onOpenSheetPlayer,
}) => {
  const progressPercent = song.duration > 0 ? Math.min(100, (currentTime / song.duration) * 100) : 0;

  const handleCycleTimbre = () => {
    const currentIndex = TIMBRE_CYCLE.indexOf(timbre);
    const nextIndex = (currentIndex + 1) % TIMBRE_CYCLE.length;
    const nextTimbre = TIMBRE_CYCLE[nextIndex];
    if (onSelectTimbre) {
      onSelectTimbre(nextTimbre);
    }
    audioSynthesizer.setTimbre(nextTimbre);
    audioSynthesizer.playNote(nextTimbre === 'crystal_music' ? 'E5' : 'C4', 0.5, 0.85);
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(Math.max(0, secs) / 60);
    const s = Math.floor(Math.max(0, secs) % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  // Health color
  const getHealthColor = () => {
    if (stats.health > 50) return 'from-emerald-500 to-cyan-400';
    if (stats.health > 20) return 'from-amber-500 to-yellow-400';
    return 'from-rose-600 to-red-500';
  };

  return (
    <div className="w-full max-w-5xl mx-auto mb-3">
      {/* Top Meta & Controls Header */}
      <div className="flex items-center justify-between gap-4 p-3 bg-slate-900/90 border border-slate-800 rounded-xl backdrop-blur-md shadow-lg">
        {/* Song Info */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-slate-100 truncate font-display">
              {song.title}
            </h2>
            <span className="text-xs font-medium text-slate-400">·</span>
            <span className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
              {song.difficulty}
            </span>
            {onOpenSheetPlayer && (
              <button
                type="button"
                onClick={onOpenSheetPlayer}
                className="hidden sm:flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold rounded-full bg-cyan-950/80 border border-cyan-700/60 text-cyan-300 hover:bg-cyan-900/80 hover:text-white transition-colors cursor-pointer shrink-0"
                title="Open interactive Grand Staff score player (like Scan2Notes)"
              >
                <span className="font-serif text-sm">𝄞</span>
                <span>Read Sheet</span>
              </button>
            )}
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
            <span className="truncate">{song.artist}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{song.bpm} BPM</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{song.notes.length} notes</span>
          </div>
        </div>

        {/* Center Mode Switcher */}
        <button
          type="button"
          onClick={onTogglePlayMode}
          className={`
            flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-all cursor-pointer whitespace-nowrap
            ${
              playMode === 'auto'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30'
                : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 hover:bg-cyan-500/30'
            }
          `}
          title="Click to toggle between Auto-Play Concert Mode and Player Arcade Mode"
        >
          {playMode === 'auto' ? (
            <>
              <Sparkles className="w-3.5 h-3.5" />
              <span>Concert (Auto)</span>
            </>
          ) : (
            <>
              <User className="w-3.5 h-3.5" />
              <span>Arcade (Play)</span>
            </>
          )}
        </button>

        {/* Key Layout Mode Selector (7 Keys / 14 Keys / 28 Keys / 64 Keys) */}
        {onSelectKeyMode && (
          <div
            className="flex items-center bg-slate-900/90 border border-slate-700/80 rounded-lg p-0.5"
            title="Choose keyboard layout: 7 Keys, 14 Keys, 28 Keys, or 64 Keys"
          >
            {([
              { id: '7Key', short: '7K', full: '7 Keys' },
              { id: '14Key', short: '14K', full: '14 Keys' },
              { id: '28Key', short: '28K', full: '28 Keys' },
              { id: '64Key', short: '64K', full: '64 Keys' },
            ] as const).map(({ id, short, full }) => {
              const active = (keyMode || song.keyMode) === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectKeyMode(id)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-cyan-500 text-slate-950 font-bold shadow-sm'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                  title={`Switch to ${full} keyboard mode`}
                >
                  <span className="hidden md:inline">{full}</span>
                  <span className="md:hidden">{short}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Right Playback, Key Pitch & Timbre Buttons */}
        <div className="flex items-center gap-2">
          {/* Key Up / Down Transpose Control */}
          {onTransposeKey && (
            <div
              className="flex items-center bg-slate-800/90 border border-slate-700/80 rounded-lg p-0.5"
              title="Adjust song key pitch up or down"
            >
              <button
                type="button"
                onClick={() => onTransposeKey(-1)}
                className="px-2 py-1 text-xs font-bold text-slate-300 hover:text-white hover:bg-slate-700 rounded transition-colors cursor-pointer"
                title="Transpose -1 semitone (Key Down ♭)"
                aria-label="Key down"
              >
                ♭
              </button>
              <button
                type="button"
                onClick={() => onTransposeKey(-keyTranspose)}
                className={`px-1.5 text-[11px] font-mono font-semibold transition-colors cursor-pointer ${
                  keyTranspose !== 0 ? 'text-amber-300 hover:underline' : 'text-slate-400'
                }`}
                title={keyTranspose !== 0 ? 'Click to reset key to standard pitch' : 'Standard pitch (0)'}
              >
                {keyTranspose === 0 ? 'Key 0' : keyTranspose > 0 ? `+${keyTranspose}` : `${keyTranspose}`}
              </button>
              <button
                type="button"
                onClick={() => onTransposeKey(1)}
                className="px-2 py-1 text-xs font-bold text-slate-300 hover:text-white hover:bg-slate-700 rounded transition-colors cursor-pointer"
                title="Transpose +1 semitone (Key Up ♯)"
                aria-label="Key up"
              >
                ♯
              </button>
            </div>
          )}

          {/* Timbre Switcher */}
          <button
            type="button"
            onClick={handleCycleTimbre}
            className={`
              flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-all cursor-pointer whitespace-nowrap
              ${
                timbre === 'crystal_music'
                  ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/60 shadow-sm'
                  : 'bg-slate-800 text-slate-300 border-slate-700/80 hover:bg-slate-750 hover:text-white'
              }
            `}
            title={`Click to switch sound timbre (Current: ${TIMBRE_NAMES[timbre]})`}
          >
            {timbre === 'crystal_music' ? (
              <Gem className="w-3.5 h-3.5 text-cyan-400" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-slate-400" />
            )}
            <span className="hidden sm:inline">{TIMBRE_NAMES[timbre]}</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            title={isMuted ? 'Unmute' : 'Mute'}
            aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            title="Restart Song"
            aria-label="Restart song"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors shadow-sm cursor-pointer whitespace-nowrap"
          >
            {isPlaying && !isPaused ? (
              <>
                <Pause className="w-3.5 h-3.5 fill-current" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{isPaused ? 'Resume' : 'Play'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Primary Score & Groove Meter Bar */}
      <div className="grid grid-cols-4 gap-3 mt-2.5">
        {/* Score Panel */}
        <div className="p-2.5 bg-slate-900/80 border border-slate-800/80 rounded-xl flex flex-col">
          <span className="text-[11px] font-mono font-medium text-slate-400 uppercase tracking-wider">
            Score
          </span>
          <span className="text-xl font-bold font-mono text-slate-100 tabular-nums tracking-tight">
            {stats.score.toLocaleString()}
          </span>
        </div>

        {/* Combo Panel */}
        <div className="p-2.5 bg-slate-900/80 border border-slate-800/80 rounded-xl flex flex-col relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono font-medium text-slate-400 uppercase tracking-wider">
              Combo
            </span>
            {stats.combo >= 10 && (
              <Zap className="w-3.5 h-3.5 text-amber-400 animate-bounce" />
            )}
          </div>
          <div className="flex items-baseline gap-1.5">
            <span
              className={`text-xl font-bold font-mono tabular-nums ${
                stats.combo > 20
                  ? 'text-amber-400 drop-shadow-[0_0_8px_rgba(245,158,11,0.5)]'
                  : 'text-slate-100'
              }`}
            >
              {stats.combo}
            </span>
            <span className="text-xs font-mono text-slate-400">max {stats.maxCombo}</span>
          </div>
        </div>

        {/* Accuracy Panel */}
        <div className="p-2.5 bg-slate-900/80 border border-slate-800/80 rounded-xl flex flex-col">
          <span className="text-[11px] font-mono font-medium text-slate-400 uppercase tracking-wider">
            Accuracy
          </span>
          <span className="text-xl font-bold font-mono text-cyan-300 tabular-nums">
            {stats.accuracy.toFixed(1)}%
          </span>
        </div>

        {/* Health / Groove Gauge */}
        <div className="p-2.5 bg-slate-900/80 border border-slate-800/80 rounded-xl flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono font-medium text-slate-400 uppercase tracking-wider">
              Groove
            </span>
            <span className="text-xs font-mono font-bold text-slate-300 tabular-nums">
              {Math.round(stats.health)}%
            </span>
          </div>
          <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden p-0.5 border border-slate-700/50">
            <div
              className={`h-full rounded-full bg-gradient-to-r ${getHealthColor()} transition-all duration-150`}
              style={{ width: `${Math.max(4, stats.health)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Progress Track Line */}
      <div className="mt-2.5 px-1 flex items-center gap-3">
        <span className="text-xs font-mono text-slate-400 tabular-nums w-10">
          {formatTime(currentTime)}
        </span>
        <div className="flex-1 bg-slate-800/80 h-1.5 rounded-full overflow-hidden">
          <div
            className="h-full bg-cyan-400 transition-all duration-100 ease-linear shadow-[0_0_8px_rgba(6,182,212,0.8)]"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        <span className="text-xs font-mono text-slate-400 tabular-nums w-10 text-right">
          {formatTime(song.duration)}
        </span>
      </div>
    </div>
  );
};
