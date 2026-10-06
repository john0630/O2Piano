import React, { useEffect } from 'react';
import { GameStats, SongData } from '../types/game';
import { RotateCcw, Music, Trophy, Sparkles } from 'lucide-react';
import confetti from 'canvas-confetti';
import { audioSynthesizer } from '../audio/PianoSynthesizer';

interface GameOverModalProps {
  isOpen: boolean;
  song: SongData;
  stats: GameStats;
  onRestart: () => void;
  onOpenSongSelect: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  isOpen,
  song,
  stats,
  onRestart,
  onOpenSongSelect,
}) => {
  // Determine Grade
  const getGrade = () => {
    if (stats.accuracy >= 98 && stats.missCount === 0) return 'S+';
    if (stats.accuracy >= 95) return 'S';
    if (stats.accuracy >= 90) return 'A';
    if (stats.accuracy >= 80) return 'B';
    if (stats.accuracy >= 70) return 'C';
    return 'F';
  };

  const grade = getGrade();

  useEffect(() => {
    if (isOpen) {
      audioSynthesizer.playHitSound('clear');
      if (grade === 'S+' || grade === 'S' || grade === 'A') {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#06b6d4', '#fbbf24', '#38bdf8', '#a855f7'],
        });
      }
    }
  }, [isOpen, grade]);

  if (!isOpen) return null;

  const getGradeColor = () => {
    switch (grade) {
      case 'S+':
      case 'S':
        return 'text-amber-400 drop-shadow-[0_0_15px_rgba(251,191,36,0.6)]';
      case 'A':
        return 'text-cyan-400 drop-shadow-[0_0_12px_rgba(6,182,212,0.6)]';
      case 'B':
        return 'text-emerald-400';
      case 'C':
        return 'text-purple-400';
      default:
        return 'text-rose-400';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-lg p-6 flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header Title */}
        <div className="text-center space-y-1">
          <div className="flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-widest text-cyan-400">
            <Trophy className="w-4 h-4" />
            <span>Performance Summary</span>
          </div>
          <h2 className="text-2xl font-black text-slate-100 font-display">
            {song.title}
          </h2>
          <p className="text-xs text-slate-400">{song.artist}</p>
        </div>

        {/* Grade & Big Score */}
        <div className="my-6 p-6 rounded-2xl bg-gradient-to-b from-slate-850 to-slate-900 border border-slate-800 flex items-center justify-around">
          {/* Grade Stamp */}
          <div className="flex flex-col items-center">
            <span className="text-[11px] font-mono text-slate-400 uppercase tracking-wider">
              Grade
            </span>
            <span className={`text-6xl font-black font-display ${getGradeColor()}`}>
              {grade}
            </span>
          </div>

          {/* Divider */}
          <div className="w-px h-16 bg-slate-800" />

          {/* Big Score */}
          <div className="flex flex-col items-center">
            <span className="text-[11px] font-mono text-slate-400 uppercase tracking-wider">
              Final Score
            </span>
            <span className="text-3xl font-extrabold font-mono text-slate-100 tabular-nums">
              {stats.score.toLocaleString()}
            </span>
            <span className="text-xs font-mono text-cyan-400 mt-1">
              {stats.accuracy.toFixed(1)}% Accuracy
            </span>
          </div>
        </div>

        {/* Stat Breakdown Grid */}
        <div className="grid grid-cols-2 gap-2 text-xs font-mono mb-6">
          <div className="p-2.5 rounded-xl bg-slate-950/50 border border-slate-800 flex justify-between items-center">
            <span className="text-amber-400 font-semibold">MARVELOUS</span>
            <span className="font-bold text-slate-200 tabular-nums">{stats.marvelousCount}</span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-950/50 border border-slate-800 flex justify-between items-center">
            <span className="text-cyan-400 font-semibold">PERFECT</span>
            <span className="font-bold text-slate-200 tabular-nums">{stats.perfectCount}</span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-950/50 border border-slate-800 flex justify-between items-center">
            <span className="text-emerald-400 font-semibold">GREAT</span>
            <span className="font-bold text-slate-200 tabular-nums">{stats.greatCount}</span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-950/50 border border-slate-800 flex justify-between items-center">
            <span className="text-purple-400 font-semibold">GOOD</span>
            <span className="font-bold text-slate-200 tabular-nums">{stats.goodCount}</span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-950/50 border border-slate-800 flex justify-between items-center">
            <span className="text-rose-400 font-semibold">MISS</span>
            <span className="font-bold text-slate-200 tabular-nums">{stats.missCount}</span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-950/50 border border-slate-800 flex justify-between items-center">
            <span className="text-slate-400 font-semibold">MAX COMBO</span>
            <span className="font-bold text-slate-200 tabular-nums">{stats.maxCombo}</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenSongSelect}
            className="flex-1 flex items-center justify-center gap-2 py-3 px-4 text-xs font-semibold text-slate-300 bg-slate-800 hover:bg-slate-750 border border-slate-700 rounded-xl transition-colors cursor-pointer"
          >
            <Music className="w-4 h-4" />
            <span>Select Track</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="flex-1 flex items-center justify-center gap-2 py-3 px-4 text-xs font-bold text-slate-950 bg-gradient-to-r from-cyan-400 to-sky-300 hover:opacity-95 rounded-xl shadow-lg transition-opacity cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Play Again</span>
          </button>
        </div>
      </div>
    </div>
  );
};
