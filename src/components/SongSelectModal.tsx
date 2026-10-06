import React, { useState, useMemo } from 'react';
import { SongData, Difficulty } from '../types/game';
import { X, Play, Music, Sparkles, Search, Flame, Film } from 'lucide-react';

interface SongSelectModalProps {
  isOpen: boolean;
  onClose: () => void;
  songs: SongData[];
  currentSongId: string;
  onSelectSong: (song: SongData) => void;
  onOpenSheetPlayer?: (song: SongData) => void;
}

export const SongSelectModal: React.FC<SongSelectModalProps> = ({
  isOpen,
  onClose,
  songs,
  currentSongId,
  onSelectSong,
  onOpenSheetPlayer,
}) => {
  const [filterDifficulty, setFilterDifficulty] = useState<string>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const filteredSongs = useMemo(() => {
    return songs.filter((s) => {
      // Difficulty filter
      if (filterDifficulty !== 'all' && s.difficulty.toLowerCase() !== filterDifficulty.toLowerCase()) {
        return false;
      }
      // Category filter
      if (filterCategory === 'pop' && s.category !== 'Pop') return false;
      if (filterCategory === 'classical' && s.category !== 'Classical') return false;
      if (filterCategory === 'soundtrack' && s.category !== 'Soundtrack') return false;

      // Search query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const titleMatch = s.title.toLowerCase().includes(query);
        const artistMatch = s.artist.toLowerCase().includes(query);
        const composerMatch = (s.composer || '').toLowerCase().includes(query);
        const descMatch = (s.description || '').toLowerCase().includes(query);
        if (!titleMatch && !artistMatch && !composerMatch && !descMatch) return false;
      }

      return true;
    });
  }, [songs, filterDifficulty, filterCategory, searchQuery]);

  if (!isOpen) return null;

  const formatDuration = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const getDifficultyColor = (diff: Difficulty) => {
    switch (diff) {
      case 'Easy':
        return 'text-emerald-400';
      case 'Normal':
        return 'text-cyan-400';
      case 'Hard':
        return 'text-amber-400';
      default:
        return 'text-slate-400';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-3xl max-h-[88vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/90">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-100 font-display">Piano Song Library</h2>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-800/60">
                {songs.length} Tracks
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Popular pop hits, film soundtracks & classical masterpieces arranged for 28-key keyboard
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            aria-label="Close track selection"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Category Tabs */}
        <div className="px-6 py-3 border-b border-slate-800/80 bg-slate-900/50 space-y-3">
          {/* Search Bar */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by song name, artist (e.g. Yiruma, Jay Chou, Adele, Beethoven)..."
              className="w-full pl-9 pr-8 py-2 bg-slate-950/70 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filters Row */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            {/* Category Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {[
                { id: 'all', label: 'All Genres', icon: Music },
                { id: 'pop', label: 'Pop Hits', icon: Flame },
                { id: 'soundtrack', label: 'Soundtracks', icon: Film },
                { id: 'classical', label: 'Classical', icon: Sparkles },
              ].map((cat) => {
                const Icon = cat.icon;
                const active = filterCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setFilterCategory(cat.id)}
                    className={`
                      px-2.5 py-1 text-xs rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap
                      ${
                        active
                          ? 'bg-cyan-500/20 text-cyan-300 font-semibold border border-cyan-500/40 shadow-sm'
                          : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/80 border border-transparent'
                      }
                    `}
                  >
                    <Icon className="w-3 h-3" />
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Difficulty Pills */}
            <div className="flex items-center gap-1">
              <span className="text-[11px] font-medium text-slate-500 mr-1 hidden sm:inline">Difficulty:</span>
              {['all', 'Easy', 'Normal', 'Hard'].map((diff) => (
                <button
                  key={diff}
                  type="button"
                  onClick={() => setFilterDifficulty(diff)}
                  className={`
                    px-2 py-0.5 text-[11px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap
                    ${
                      filterDifficulty === diff
                        ? 'bg-slate-700 text-white font-semibold'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                    }
                  `}
                >
                  {diff === 'all' ? 'All' : diff}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Songs List */}
        <div className="p-6 overflow-y-auto space-y-3 flex-1">
          {filteredSongs.map((song) => {
            const isSelected = song.id === currentSongId;
            const isBrightestStar = song.id === 'brightest_star';
            const isCanon = song.id.startsWith('canon_in_d');

            return (
              <div
                key={song.id}
                onClick={() => {
                  onSelectSong(song);
                  onClose();
                }}
                className={`
                  p-4 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-4
                  ${
                    isSelected
                      ? 'bg-slate-800/95 border-cyan-500 shadow-md ring-1 ring-cyan-500/30'
                      : 'bg-slate-850/60 border-slate-800 hover:border-slate-700 hover:bg-slate-800/50'
                  }
                `}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-slate-100 truncate font-display">
                      {song.title}
                    </h3>
                    {isBrightestStar && (
                      <span className="flex items-center gap-1 text-[11px] font-semibold text-amber-300 bg-amber-950/40 border border-amber-700/50 px-2 py-0.5 rounded-full">
                        <Sparkles className="w-3 h-3 text-amber-400" />
                        Featured Sheet Music
                      </span>
                    )}
                    {!isBrightestStar && song.isPopular && (
                      <span className="flex items-center gap-1 text-[10px] font-medium text-rose-300 bg-rose-950/40 border border-rose-800/50 px-1.5 py-0.5 rounded-md">
                        <Flame className="w-2.5 h-2.5 text-rose-400" />
                        Popular
                      </span>
                    )}
                    {song.category && (
                      <span className="text-[10px] font-medium text-slate-400 bg-slate-800 px-1.5 py-0.5 rounded">
                        {song.category}
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-400 truncate mt-0.5">
                    {song.composer || song.artist}
                  </p>

                  {song.description && (
                    <p className="text-xs text-slate-400/80 line-clamp-1 mt-1 font-sans">
                      {song.description}
                    </p>
                  )}

                  <div className="flex items-center gap-3 text-xs text-slate-400 mt-2 font-mono tabular-nums">
                    <span className={`font-bold ${getDifficultyColor(song.difficulty)}`}>
                      {song.difficulty}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{song.bpm} BPM</span>
                    <span aria-hidden="true">·</span>
                    <span>{song.notes.length} notes</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatDuration(song.duration)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {onOpenSheetPlayer && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenSheetPlayer(song);
                        onClose();
                      }}
                      className="px-3 py-2 text-xs font-semibold rounded-xl bg-slate-800 text-cyan-300 hover:bg-cyan-950 hover:border-cyan-700/60 border border-slate-700 transition-colors flex items-center gap-1.5 cursor-pointer"
                      title="Read & Play Grand Staff Sheet Music (Scan2Notes)"
                    >
                      <span className="font-serif text-sm">𝄞</span>
                      <span className="hidden sm:inline">Sheet</span>
                    </button>
                  )}

                  <button
                    type="button"
                    className={`
                      p-3 rounded-xl flex items-center justify-center transition-all cursor-pointer shrink-0
                      ${
                        isSelected
                          ? 'bg-cyan-500 text-slate-950 font-bold'
                          : 'bg-slate-800 text-slate-200 hover:bg-cyan-500 hover:text-slate-950'
                      }
                    `}
                    title="Play Track in Highway"
                  >
                    <Play className="w-5 h-5 fill-current" />
                  </button>
                </div>
              </div>
            );
          })}

          {filteredSongs.length === 0 && (
            <div className="text-center py-12 text-slate-500 text-sm">
              <Music className="w-8 h-8 mx-auto mb-2 opacity-40" />
              <span>No songs match your search or filter criteria.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
