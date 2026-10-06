import React, { useState, useMemo } from 'react';
import { SongData, Difficulty } from '../types/game';
import {
  PUBLIC_DOMAIN_CATALOG,
  PublicDomainEntry,
  isPublicDomainInstalled,
} from '../data/publicDomainCatalog';
import {
  OPEN_SCORE_CATALOG,
  OpenScoreEntry,
  isOpenScoreInstalled,
} from '../data/openScoreCatalog';
import {
  X,
  Play,
  Music,
  Sparkles,
  Search,
  Flame,
  Film,
  Download,
  Library,
  Globe2,
  Check,
  Loader2,
  Eye,
  CloudDownload,
} from 'lucide-react';

type LibraryTab = 'library' | 'discover';
type DiscoverSource = 'local' | 'openscore';

interface SongSelectModalProps {
  isOpen: boolean;
  onClose: () => void;
  songs: SongData[];
  currentSongId: string;
  onSelectSong: (song: SongData) => void;
  onOpenSheetPlayer?: (song: SongData) => void;
  onDownloadPublicDomain?: (entry: PublicDomainEntry) => Promise<void>;
  onPreviewPublicDomain?: (entry: PublicDomainEntry) => void;
  onDownloadOpenScore?: (entry: OpenScoreEntry) => Promise<void>;
  onPreviewOpenScore?: (entry: OpenScoreEntry) => Promise<void>;
}

export const SongSelectModal: React.FC<SongSelectModalProps> = ({
  isOpen,
  onClose,
  songs,
  currentSongId,
  onSelectSong,
  onOpenSheetPlayer,
  onDownloadPublicDomain,
  onPreviewPublicDomain,
  onDownloadOpenScore,
  onPreviewOpenScore,
}) => {
  const [activeTab, setActiveTab] = useState<LibraryTab>('library');
  const [discoverSource, setDiscoverSource] = useState<DiscoverSource>('local');
  const [filterDifficulty, setFilterDifficulty] = useState<string>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const [errorById, setErrorById] = useState<Record<string, string>>({});

  const libraryTitles = useMemo(() => songs.map((s) => s.title), [songs]);

  const filteredSongs = useMemo(() => {
    return songs.filter((s) => {
      if (filterDifficulty !== 'all' && s.difficulty.toLowerCase() !== filterDifficulty.toLowerCase()) {
        return false;
      }
      if (filterCategory === 'pop' && s.category !== 'Pop') return false;
      if (filterCategory === 'classical' && s.category !== 'Classical') return false;
      if (filterCategory === 'soundtrack' && s.category !== 'Soundtrack') return false;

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

  const filteredCatalog = useMemo(() => {
    return PUBLIC_DOMAIN_CATALOG.filter((entry) => {
      if (filterDifficulty !== 'all' && entry.difficulty.toLowerCase() !== filterDifficulty.toLowerCase()) {
        return false;
      }
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const titleMatch = entry.title.toLowerCase().includes(query);
        const artistMatch = entry.artist.toLowerCase().includes(query);
        const descMatch = entry.description.toLowerCase().includes(query);
        if (!titleMatch && !artistMatch && !descMatch) return false;
      }
      return true;
    });
  }, [filterDifficulty, searchQuery]);

  const filteredOpenScore = useMemo(() => {
    return OPEN_SCORE_CATALOG.filter((entry) => {
      if (filterDifficulty !== 'all' && entry.difficulty.toLowerCase() !== filterDifficulty.toLowerCase()) {
        return false;
      }
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const titleMatch = entry.title.toLowerCase().includes(query);
        const composerMatch = entry.composer.toLowerCase().includes(query);
        const descMatch = entry.description.toLowerCase().includes(query);
        if (!titleMatch && !composerMatch && !descMatch) return false;
      }
      return true;
    });
  }, [filterDifficulty, searchQuery]);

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

  const findLibrarySong = (title: string): SongData | undefined => {
    const target = title.trim().toLowerCase();
    return songs.find((s) => s.title.trim().toLowerCase() === target);
  };

  const clearCardError = (id: string) => {
    setErrorById((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const handleDownload = async (entry: PublicDomainEntry) => {
    if (!onDownloadPublicDomain || downloadingId || previewingId) return;
    setDownloadingId(entry.id);
    clearCardError(entry.id);
    try {
      await onDownloadPublicDomain(entry);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Download failed.';
      setErrorById((prev) => ({ ...prev, [entry.id]: message }));
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDownloadOpenScore = async (entry: OpenScoreEntry) => {
    if (!onDownloadOpenScore || downloadingId || previewingId) return;
    setDownloadingId(entry.id);
    clearCardError(entry.id);
    try {
      await onDownloadOpenScore(entry);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : !navigator.onLine
            ? 'Needs network to download OpenScore sheets.'
            : 'Download failed.';
      setErrorById((prev) => ({ ...prev, [entry.id]: message }));
    } finally {
      setDownloadingId(null);
    }
  };

  const handlePreviewOpenScore = async (entry: OpenScoreEntry) => {
    if (!onPreviewOpenScore || downloadingId || previewingId) return;
    setPreviewingId(entry.id);
    clearCardError(entry.id);
    try {
      await onPreviewOpenScore(entry);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : !navigator.onLine
            ? 'Needs network to preview OpenScore sheets.'
            : 'Preview failed.';
      setErrorById((prev) => ({ ...prev, [entry.id]: message }));
    } finally {
      setPreviewingId(null);
    }
  };

  const discoverCount =
    discoverSource === 'local' ? PUBLIC_DOMAIN_CATALOG.length : OPEN_SCORE_CATALOG.length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-3xl max-h-[88vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/90">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-100 font-display">Piano Song Library</h2>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-800/60">
                {activeTab === 'library' ? `${songs.length} Tracks` : `${discoverCount} Sheets`}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              {activeTab === 'library'
                ? 'Songs loaded from the converted-sheets folder'
                : discoverSource === 'local'
                  ? 'Offline public-domain catalog — download into your library'
                  : 'OpenScore CC0 sheets — fetch MusicXML, convert, then save'}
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

        {/* My Library / Discover segment */}
        <div className="px-6 pt-3 border-b border-slate-800/80 bg-slate-900/50">
          <div className="flex p-1 rounded-xl bg-slate-950/70 border border-slate-800 gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('library')}
              className={`
                flex-1 flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer
                ${
                  activeTab === 'library'
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }
              `}
            >
              <Library className="w-3.5 h-3.5" />
              My Library ({songs.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('discover')}
              className={`
                flex-1 flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer
                ${
                  activeTab === 'discover'
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }
              `}
            >
              <Globe2 className="w-3.5 h-3.5" />
              Discover ({PUBLIC_DOMAIN_CATALOG.length + OPEN_SCORE_CATALOG.length})
            </button>
          </div>

          {activeTab === 'discover' && (
            <div className="flex p-1 mt-3 rounded-xl bg-slate-950/50 border border-slate-800/80 gap-1">
              <button
                type="button"
                onClick={() => setDiscoverSource('local')}
                className={`
                  flex-1 flex items-center justify-center gap-2 px-3 py-1.5 text-[11px] font-semibold rounded-lg transition-colors cursor-pointer
                  ${
                    discoverSource === 'local'
                      ? 'bg-slate-700 text-white border border-slate-600'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }
                `}
              >
                <Sparkles className="w-3 h-3" />
                Local ({PUBLIC_DOMAIN_CATALOG.length})
              </button>
              <button
                type="button"
                onClick={() => setDiscoverSource('openscore')}
                className={`
                  flex-1 flex items-center justify-center gap-2 px-3 py-1.5 text-[11px] font-semibold rounded-lg transition-colors cursor-pointer
                  ${
                    discoverSource === 'openscore'
                      ? 'bg-slate-700 text-white border border-slate-600'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }
                `}
              >
                <CloudDownload className="w-3 h-3" />
                OpenScore ({OPEN_SCORE_CATALOG.length})
              </button>
            </div>
          )}
        </div>

        {/* Search & Filters */}
        <div className="px-6 py-3 border-b border-slate-800/80 bg-slate-900/50 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                activeTab === 'library'
                  ? 'Search by song name, artist (e.g. Yiruma, Jay Chou, Adele, Beethoven)...'
                  : discoverSource === 'openscore'
                    ? 'Search OpenScore sheets by title or composer...'
                    : 'Search public-domain sheets by title or composer...'
              }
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

          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            {activeTab === 'library' ? (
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
            ) : (
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-medium text-slate-400 px-2.5 py-1 rounded-lg bg-slate-800/80 border border-slate-700/60 flex items-center gap-1.5">
                  {discoverSource === 'openscore' ? (
                    <>
                      <CloudDownload className="w-3 h-3 text-cyan-400" />
                      OpenScore · CC0
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3 h-3 text-cyan-400" />
                      Classical & Public Domain
                    </>
                  )}
                </span>
              </div>
            )}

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

        {/* Songs / Catalog List */}
        <div className="p-6 overflow-y-auto space-y-3 flex-1">
          {activeTab === 'library' &&
            filteredSongs.map((song) => {
              const isSelected = song.id === currentSongId;
              const isBrightestStar = song.id === 'brightest_star';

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

          {activeTab === 'library' && filteredSongs.length === 0 && (
            <div className="text-center py-12 text-slate-500 text-sm">
              <Music className="w-8 h-8 mx-auto mb-2 opacity-40" />
              <span>
                {songs.length === 0
                  ? 'No songs in the converted-sheets folder.'
                  : 'No songs match your search or filter criteria.'}
              </span>
            </div>
          )}

          {activeTab === 'discover' &&
            discoverSource === 'local' &&
            filteredCatalog.map((entry) => {
              const installed = isPublicDomainInstalled(entry, libraryTitles);
              const librarySong = installed ? findLibrarySong(entry.title) : undefined;
              const isDownloading = downloadingId === entry.id;
              const cardError = errorById[entry.id];

              return (
                <div
                  key={entry.id}
                  className="p-4 rounded-xl border border-slate-800 bg-slate-850/60 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-slate-100 truncate font-display">
                        {entry.title}
                      </h3>
                      {installed && (
                        <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-300 bg-emerald-950/40 border border-emerald-700/50 px-1.5 py-0.5 rounded-md">
                          <Check className="w-2.5 h-2.5" />
                          In Library
                        </span>
                      )}
                      <span className="text-[10px] font-medium text-slate-400 bg-slate-800 px-1.5 py-0.5 rounded">
                        {entry.category}
                      </span>
                    </div>

                    <p className="text-xs text-slate-400 truncate mt-0.5">{entry.artist}</p>

                    {entry.description && (
                      <p className="text-xs text-slate-400/80 line-clamp-1 mt-1 font-sans">
                        {entry.description}
                      </p>
                    )}

                    <div className="flex items-center gap-3 text-xs text-slate-400 mt-2 font-mono tabular-nums">
                      <span className={`font-bold ${getDifficultyColor(entry.difficulty)}`}>
                        {entry.difficulty}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{entry.bpm} BPM</span>
                      <span aria-hidden="true">·</span>
                      <span>{entry.keyMode}</span>
                    </div>

                    {cardError && (
                      <p className="text-[11px] text-rose-400 mt-2">{cardError}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {onPreviewPublicDomain && (
                      <button
                        type="button"
                        onClick={() => onPreviewPublicDomain(entry)}
                        className="px-3 py-2 text-xs font-semibold rounded-xl bg-slate-800 text-cyan-300 hover:bg-cyan-950 hover:border-cyan-700/60 border border-slate-700 transition-colors flex items-center gap-1.5 cursor-pointer"
                        title="Preview sheet music"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Preview</span>
                      </button>
                    )}

                    {installed && librarySong ? (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectSong(librarySong);
                          onClose();
                        }}
                        className="p-3 rounded-xl flex items-center justify-center transition-all cursor-pointer shrink-0 bg-cyan-500 text-slate-950 hover:bg-cyan-400"
                        title="Play Track in Highway"
                      >
                        <Play className="w-5 h-5 fill-current" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isDownloading || !onDownloadPublicDomain}
                        onClick={() => handleDownload(entry)}
                        className="px-3 py-2 text-xs font-semibold rounded-xl bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed border border-emerald-500/40 transition-colors flex items-center gap-1.5 cursor-pointer"
                        title="Download into My Library"
                      >
                        {isDownloading ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Download className="w-3.5 h-3.5" />
                        )}
                        <span>{isDownloading ? 'Saving…' : 'Download'}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

          {activeTab === 'discover' &&
            discoverSource === 'openscore' &&
            filteredOpenScore.map((entry) => {
              const installed = isOpenScoreInstalled(entry, libraryTitles);
              const librarySong = installed ? findLibrarySong(entry.title) : undefined;
              const isDownloading = downloadingId === entry.id;
              const isPreviewing = previewingId === entry.id;
              const cardError = errorById[entry.id];
              const busy = isDownloading || isPreviewing;

              return (
                <div
                  key={entry.id}
                  className="p-4 rounded-xl border border-slate-800 bg-slate-850/60 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-slate-100 truncate font-display">
                        {entry.title}
                      </h3>
                      {installed && (
                        <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-300 bg-emerald-950/40 border border-emerald-700/50 px-1.5 py-0.5 rounded-md">
                          <Check className="w-2.5 h-2.5" />
                          In Library
                        </span>
                      )}
                      <span className="text-[10px] font-medium text-slate-400 bg-slate-800 px-1.5 py-0.5 rounded">
                        OpenScore · {entry.license}
                      </span>
                    </div>

                    <p className="text-xs text-slate-400 truncate mt-0.5">
                      {entry.composer} · OpenScore (CC0)
                    </p>

                    {entry.description && (
                      <p className="text-xs text-slate-400/80 line-clamp-1 mt-1 font-sans">
                        {entry.description}
                      </p>
                    )}

                    <div className="flex items-center gap-3 text-xs text-slate-400 mt-2 font-mono tabular-nums">
                      <span className={`font-bold ${getDifficultyColor(entry.difficulty)}`}>
                        {entry.difficulty}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{entry.keyMode}</span>
                    </div>

                    {cardError && (
                      <p className="text-[11px] text-rose-400 mt-2">{cardError}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {onPreviewOpenScore && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handlePreviewOpenScore(entry)}
                        className="px-3 py-2 text-xs font-semibold rounded-xl bg-slate-800 text-cyan-300 hover:bg-cyan-950 hover:border-cyan-700/60 border border-slate-700 transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                        title="Preview (fetch & convert, no save)"
                      >
                        {isPreviewing ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                        <span className="hidden sm:inline">
                          {isPreviewing ? 'Fetching…' : 'Preview'}
                        </span>
                      </button>
                    )}

                    {installed && librarySong ? (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectSong(librarySong);
                          onClose();
                        }}
                        className="p-3 rounded-xl flex items-center justify-center transition-all cursor-pointer shrink-0 bg-cyan-500 text-slate-950 hover:bg-cyan-400"
                        title="Play Track in Highway"
                      >
                        <Play className="w-5 h-5 fill-current" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busy || !onDownloadOpenScore}
                        onClick={() => handleDownloadOpenScore(entry)}
                        className="px-3 py-2 text-xs font-semibold rounded-xl bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed border border-emerald-500/40 transition-colors flex items-center gap-1.5 cursor-pointer"
                        title="Fetch, convert, and save into My Library"
                      >
                        {isDownloading ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Download className="w-3.5 h-3.5" />
                        )}
                        <span>{isDownloading ? 'Converting…' : 'Download'}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

          {activeTab === 'discover' &&
            ((discoverSource === 'local' && filteredCatalog.length === 0) ||
              (discoverSource === 'openscore' && filteredOpenScore.length === 0)) && (
              <div className="text-center py-12 text-slate-500 text-sm">
                <Globe2 className="w-8 h-8 mx-auto mb-2 opacity-40" />
                <span>
                  {discoverSource === 'openscore'
                    ? OPEN_SCORE_CATALOG.length === 0
                      ? 'No OpenScore sheets in the curated catalog yet.'
                      : 'No sheets match your search or filter criteria.'
                    : PUBLIC_DOMAIN_CATALOG.length === 0
                      ? 'No public-domain sheets in the catalog yet.'
                      : 'No sheets match your search or filter criteria.'}
                </span>
              </div>
            )}
        </div>
      </div>
    </div>
  );
};
