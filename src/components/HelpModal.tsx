import React from 'react';
import { X, Play, Sparkles, Sliders, Music, Keyboard, CheckCircle } from 'lucide-react';

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenSongEditor: () => void;
}

export const HelpModal: React.FC<HelpModalProps> = ({
  isOpen,
  onClose,
  onOpenSongEditor,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-slate-100 font-display">28-Key Piano Guide & Controls</h2>
            <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
              <span>Full 4-octave real piano rhythm gameplay</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            aria-label="Close help"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-sm text-slate-300">
          {/* Section 1: Gameplay Modes */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-100 font-display flex items-center gap-2">
              <Play className="w-4 h-4 text-cyan-400" />
              <span>Two Play Modes</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-col gap-1.5">
                <span className="font-bold text-cyan-400 flex items-center gap-1.5">
                  <Keyboard className="w-3.5 h-3.5" /> Arcade Mode (Interactive)
                </span>
                <p className="text-slate-400 leading-relaxed">
                  Hit the falling notes using your computer keyboard across 4 rows (1-7, Q-U, A-J, Z-M) or click the virtual piano keys.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-col gap-1.5">
                <span className="font-bold text-amber-400 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" /> Concert Mode (Auto-Play)
                </span>
                <p className="text-slate-400 leading-relaxed">
                  Notes automatically play rich acoustic piano audio on arrival at the strike line. Sit back and listen to Canon in D and classical masterpieces play across 28 real piano keys!
                </p>
              </div>
            </div>
          </div>

          {/* Section 2: 28-Key Layout (4 Octaves) */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-100 font-display flex items-center gap-2">
              <Keyboard className="w-4 h-4 text-cyan-400" />
              <span>28-Key Computer Keyboard Mapping</span>
            </h3>
            <div className="space-y-2 p-4 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono">
              <div className="flex items-center justify-between pb-1 border-b border-slate-800 text-blue-300">
                <span className="font-semibold">Row 1 (Octave 2 · Deep Bass):</span>
                <span className="font-bold text-slate-200">1 · 2 · 3 · 4 · 5 · 6 · 7</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-slate-800 text-cyan-300">
                <span className="font-semibold">Row 2 (Octave 3 · Tenor Harmony):</span>
                <span className="font-bold text-slate-200">Q · W · E · R · T · Y · U</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-slate-800 text-amber-300">
                <span className="font-semibold">Row 3 (Octave 4 · Middle C Register):</span>
                <span className="font-bold text-slate-200">A · S · D · F · G · H · J</span>
              </div>
              <div className="flex items-center justify-between pt-1 text-emerald-300">
                <span className="font-semibold">Row 4 (Octave 5 · High Treble):</span>
                <span className="font-bold text-slate-200">Z · X · C · V · B · N · M</span>
              </div>
            </div>
            <p className="text-xs text-slate-400 text-center">
              Middle C (<strong className="text-amber-400">C4</strong>) is mapped to key <code className="text-amber-300 font-bold">A</code> on the home row!
            </p>
          </div>

          {/* Section 3: Timing Windows */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-100 font-display flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-400" />
              <span>Timing Windows</span>
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs font-mono text-center">
              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                <div className="text-amber-400 font-bold">MARVELOUS</div>
                <div className="text-slate-500 text-[11px]">&plusmn; 45ms</div>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                <div className="text-cyan-400 font-bold">PERFECT</div>
                <div className="text-slate-500 text-[11px]">&plusmn; 85ms</div>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                <div className="text-emerald-400 font-bold">GREAT</div>
                <div className="text-slate-500 text-[11px]">&plusmn; 140ms</div>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                <div className="text-purple-400 font-bold">GOOD</div>
                <div className="text-slate-500 text-[11px]">&plusmn; 200ms</div>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 col-span-2 sm:col-span-1">
                <div className="text-rose-400 font-bold">MISS</div>
                <div className="text-slate-500 text-[11px]">&gt; 200ms</div>
              </div>
            </div>
          </div>

          {/* Section 4: Song Studio Link */}
          <div className="p-4 rounded-xl bg-slate-850/60 border border-slate-800 flex items-center justify-between gap-4">
            <div>
              <div className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
                <Music className="w-3.5 h-3.5 text-cyan-400" />
                <span>Compose or import your own piano music</span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Open Song Studio to write polyphonic music with chords across all 28 keys.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSongEditor();
              }}
              className="px-3.5 py-1.5 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              Open Studio
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
