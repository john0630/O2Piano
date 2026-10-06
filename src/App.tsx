/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { SongData, GameSettings, GameStats, KeyMode, PlayMode } from './types/game';
import { DEFAULT_KEY_BINDINGS, getLaneConfigs } from './utils/laneConfig';
import { audioSynthesizer } from './audio/PianoSynthesizer';
import { transposeNotation, parseSongNotation, adaptSongToKeyMode } from './utils/songParser';
import { loadConvertedSheets, saveConvertedSheet } from './utils/convertedSheets';
import { convertOpenScoreEntry } from './utils/openScoreFetch';
import { PublicDomainEntry } from './data/publicDomainCatalog';
import { OpenScoreEntry } from './data/openScoreCatalog';
import { TopBar } from './components/TopBar';
import { HUD } from './components/HUD';
import { GameHighway } from './game/GameHighway';
import { SongSelectModal } from './components/SongSelectModal';
import { SongEditorModal } from './components/SongEditorModal';
import { PianoSheetUploadModal } from './components/PianoSheetUploadModal';
import { SettingsModal } from './components/SettingsModal';
import { HelpModal } from './components/HelpModal';
import { GameOverModal } from './components/GameOverModal';
import { SheetMusicPlayerModal } from './components/SheetMusicPlayerModal';
import { midiManager } from './audio/MidiManager';

const EMPTY_SONG: SongData = {
  id: 'folder-empty',
  title: 'No songs',
  artist: '',
  bpm: 100,
  difficulty: 'Easy',
  keyMode: '28Key',
  notes: [],
  duration: 0,
};

const DEFAULT_SETTINGS: GameSettings = {
  fallSpeed: 2.6,
  playbackRate: 1.0,
  volume: 0.65,
  isMuted: false,
  timbre: 'grand_piano', // Authentic Real Acoustic Grand Piano
  masterTuningHz: 440,
  velocityCurve: 'dynamic',
  soundSource: 'sampled',
  midiEnabled: true,
  selectedMidiInput: 'all',
  selectedMidiOutput: null,
  latencyOffsetMs: 0,
  playMode: 'arcade', // 'arcade' = player plays with keyboard/mouse; 'auto' = auto-playback concert mode
  showNoteLabels: true,
  enableKeyVibration: true,
  enableHitParticles: true,
  customKeyBindings: { ...DEFAULT_KEY_BINDINGS },
};

export default function App() {
  const [songList, setSongList] = useState<SongData[]>([]);
  const [currentSong, setCurrentSong] = useState<SongData>(EMPTY_SONG);
  const [selectedKeyMode, setSelectedKeyMode] = useState<KeyMode>('28Key');
  const [keyTranspose, setKeyTranspose] = useState<number>(0);
  const [settings, setSettings] = useState<GameSettings>(DEFAULT_SETTINGS);
  const [activeMidiDevice, setActiveMidiDevice] = useState<string | null>(null);

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  /** Bumped on Play Again so GameHighway always clears a finished clock. */
  const [playSessionId, setPlaySessionId] = useState(0);

  const [stats, setStats] = useState<GameStats>({
    score: 0,
    combo: 0,
    maxCombo: 0,
    marvelousCount: 0,
    perfectCount: 0,
    greatCount: 0,
    goodCount: 0,
    missCount: 0,
    totalNotes: currentSong.notes.length,
    accuracy: 100,
    health: 100,
  });

  // Modal Dialogs
  const [isSongSelectOpen, setIsSongSelectOpen] = useState<boolean>(false);
  const [isSongEditorOpen, setIsSongEditorOpen] = useState<boolean>(false);
  const [isSheetUploadOpen, setIsSheetUploadOpen] = useState<boolean>(false);
  const [isSheetPlayerOpen, setIsSheetPlayerOpen] = useState<boolean>(false);
  const [sheetPlayerSong, setSheetPlayerSong] = useState<SongData>(EMPTY_SONG);
  const [sheetPlayerOriginalUrl, setSheetPlayerOriginalUrl] = useState<string | null>(null);

  const [studioInitialNotation, setStudioInitialNotation] = useState<string | undefined>(undefined);
  const [studioInitialKeyMode, setStudioInitialKeyMode] = useState<KeyMode>('64Key');
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isHelpOpen, setIsHelpOpen] = useState<boolean>(false);
  const [isGameOverOpen, setIsGameOverOpen] = useState<boolean>(false);

  const handleOpenSheetPlayer = useCallback((songToPlay?: SongData, originalUrl?: string | null) => {
    setSheetPlayerSong(songToPlay || currentSong);
    setSheetPlayerOriginalUrl(originalUrl || null);
    setIsSheetPlayerOpen(true);
  }, [currentSong]);

  // Sync audio synthesizer settings
  useEffect(() => {
    audioSynthesizer.setVolume(settings.volume);
    audioSynthesizer.setMute(settings.isMuted);
    audioSynthesizer.setTimbre(settings.timbre);
    if (settings.masterTuningHz) audioSynthesizer.setMasterTuning(settings.masterTuningHz);
    if (settings.velocityCurve) audioSynthesizer.setVelocityCurve(settings.velocityCurve);
    if (settings.soundSource) audioSynthesizer.setSoundEngineSource(settings.soundSource);
  }, [
    settings.volume,
    settings.isMuted,
    settings.timbre,
    settings.masterTuningHz,
    settings.velocityCurve,
    settings.soundSource,
  ]);

  // WebMidi.js hardware digital piano initialization & status tracking
  useEffect(() => {
    if (settings.midiEnabled !== false) {
      midiManager.init().catch(() => {});
    }

    const unsubPedal = midiManager.addPedalListener((event) => {
      audioSynthesizer.setDamperPedal(event.isDown);
    });

    const unsubStatus = midiManager.addStatusListener((status) => {
      setActiveMidiDevice(status.activeInputName);
    });

    return () => {
      unsubPedal();
      unsubStatus();
    };
  }, [settings.midiEnabled]);

  // Lane configuration for highway
  const laneConfigs = useMemo(() => {
    const customKeys = settings.customKeyBindings[currentSong.keyMode];
    return getLaneConfigs(currentSong.keyMode, customKeys);
  }, [currentSong.keyMode, settings.customKeyBindings]);

  // Audio Context unlocker
  const ensureAudioUnlocked = useCallback(() => {
    audioSynthesizer.init();
  }, []);

  const handleTogglePlay = useCallback(() => {
    ensureAudioUnlocked();
    if (!isPlaying) {
      setPlaySessionId((id) => id + 1);
      setIsPlaying(true);
      setIsPaused(false);
      setIsGameOverOpen(false);
    } else {
      setIsPaused((prev) => !prev);
    }
  }, [isPlaying, ensureAudioUnlocked]);

  const handleRestart = useCallback(() => {
    ensureAudioUnlocked();
    setIsGameOverOpen(false);
    setIsPaused(false);
    setCurrentTime(0);
    setPlaySessionId((id) => id + 1);
    setIsPlaying(true);
  }, [ensureAudioUnlocked]);

  const handleToggleMute = useCallback(() => {
    setSettings((prev) => ({ ...prev, isMuted: !prev.isMuted }));
  }, []);

  const handleTogglePlayMode = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      playMode: prev.playMode === 'arcade' ? 'auto' : 'arcade',
    }));
  }, []);

  const handleSelectKeyMode = useCallback(
    (newKeyMode: KeyMode) => {
      ensureAudioUnlocked();
      setSelectedKeyMode(newKeyMode);
      setCurrentSong((prev) => adaptSongToKeyMode(prev, newKeyMode));
    },
    [ensureAudioUnlocked]
  );

  const handleSongSelect = useCallback(
    (song: SongData) => {
      const adapted = selectedKeyMode !== song.keyMode ? adaptSongToKeyMode(song, selectedKeyMode) : song;
      setCurrentSong(adapted);
      setKeyTranspose(0);
      setIsPlaying(false);
      setIsPaused(false);
      setCurrentTime(0);
      setIsGameOverOpen(false);
    },
    [selectedKeyMode]
  );

  const currentSongRef = useRef(currentSong);
  currentSongRef.current = currentSong;
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  const refreshLibrary = useCallback(() => {
    return loadConvertedSheets()
      .then((songs) => {
        setSongList(songs);
        const prev = currentSongRef.current;
        const match = songs.find((song) => song.title === prev.title);
        const stillThere = prev.id !== EMPTY_SONG.id && match;
        if (stillThere && match) {
          if (!isPlayingRef.current && match.rawNotation !== prev.rawNotation) {
            setCurrentSong(match);
          }
          return;
        }
        const next = songs[0] ?? EMPTY_SONG;
        setIsPlaying(false);
        setIsPaused(false);
        setCurrentTime(0);
        setCurrentSong(next);
        setSheetPlayerSong((sheet) => (songs.some((song) => song.title === sheet.title) ? sheet : next));
      })
      .catch(() => {});
  }, []);

  const handleDownloadPublicDomain = useCallback(
    async (entry: PublicDomainEntry) => {
      await saveConvertedSheet(entry.notation, entry.title);
      await refreshLibrary();
    },
    [refreshLibrary]
  );

  const handlePreviewPublicDomain = useCallback(
    (entry: PublicDomainEntry) => {
      const parsed = parseSongNotation(
        entry.notation,
        entry.keyMode,
        entry.bpm,
        entry.title,
        entry.artist
      );
      if (!parsed.song) return;
      const previewSong: SongData = {
        ...parsed.song,
        id: entry.id,
        category: entry.category,
        description: entry.description,
        rawNotation: entry.notation,
      };
      handleOpenSheetPlayer(previewSong);
      setIsSongSelectOpen(false);
    },
    [handleOpenSheetPlayer]
  );

  const handleDownloadOpenScore = useCallback(
    async (entry: OpenScoreEntry) => {
      const converted = await convertOpenScoreEntry(entry, entry.keyMode);
      await saveConvertedSheet(converted.notation, converted.title);
      await refreshLibrary();
    },
    [refreshLibrary]
  );

  const handlePreviewOpenScore = useCallback(
    async (entry: OpenScoreEntry) => {
      const converted = await convertOpenScoreEntry(entry, entry.keyMode);
      const parsed = parseSongNotation(
        converted.notation,
        entry.keyMode,
        converted.bpm || 100,
        converted.title,
        converted.artist
      );
      if (!parsed.song) {
        throw new Error('Converted OpenScore sheet has no playable notes.');
      }
      const previewSong: SongData = {
        ...parsed.song,
        id: entry.id,
        category: 'Classical',
        description: entry.description,
        rawNotation: converted.notation,
      };
      handleOpenSheetPlayer(previewSong);
      setIsSongSelectOpen(false);
    },
    [handleOpenSheetPlayer]
  );

  useEffect(() => {
    refreshLibrary();
    const onFocus = () => {
      refreshLibrary();
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [refreshLibrary]);

  const handleLoadCustomSong = useCallback(
    (song: SongData) => {
      setSongList((prev) => [song, ...prev.filter((s) => s.id !== song.id)]);
      setSelectedKeyMode(song.keyMode);
      setCurrentSong(song);
      setKeyTranspose(0);
      setIsPlaying(false);
      setIsPaused(false);
      setCurrentTime(0);
      setIsGameOverOpen(false);
    },
    []
  );

  const handleTransposeKey = useCallback(
    (delta: number) => {
      ensureAudioUnlocked();
      if (!currentSong.rawNotation) return;
      const newTranspose = keyTranspose + delta;
      const transposedNotation = transposeNotation(currentSong.rawNotation, newTranspose);
      const parsed = parseSongNotation(
        transposedNotation,
        currentSong.keyMode,
        currentSong.bpm,
        currentSong.title,
        currentSong.artist
      );

      if (parsed.song) {
        setKeyTranspose(newTranspose);
        setCurrentSong({
          ...parsed.song,
          category: currentSong.category,
          isPopular: currentSong.isPopular,
          description: currentSong.description,
          rawNotation: currentSong.rawNotation,
        });

        // Audition the new key root note
        if (parsed.song.notes.length > 0) {
          audioSynthesizer.playNote(parsed.song.notes[0].midi, 0.45, 0.85);
        }
      }
    },
    [currentSong, keyTranspose, ensureAudioUnlocked]
  );

  const handleSongEnd = useCallback((finalStats: GameStats) => {
    setIsPlaying(false);
    setIsPaused(false);
    setStats(finalStats);
    setIsGameOverOpen(true);
  }, []);

  return (
    <div
      onClick={ensureAudioUnlocked}
      className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans relative selection:bg-cyan-500/30 selection:text-cyan-200"
    >
      {/* Background Radial Glow */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(14,116,144,0.15),rgba(255,255,255,0))] pointer-events-none" />

      {/* Top Navigation Bar (Strict Top Bar Contract) */}
      <TopBar
        onOpenSongSelect={() => {
          setIsSongSelectOpen(true);
          refreshLibrary();
        }}
        onOpenSongEditor={() => {
          setStudioInitialNotation(undefined);
          setIsSongEditorOpen(true);
        }}
        onOpenSheetUpload={() => setIsSheetUploadOpen(true)}
        onOpenSheetPlayer={() => handleOpenSheetPlayer(currentSong)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenHelp={() => setIsHelpOpen(true)}
        playMode={settings.playMode}
        onTogglePlayMode={handleTogglePlayMode}
        keyMode={currentSong.keyMode}
        onSelectKeyMode={handleSelectKeyMode}
        isPlaying={isPlaying && !isPaused}
        onTogglePlay={handleTogglePlay}
        activeMidiDevice={activeMidiDevice}
      />

      {/* Main Game Stage Container */}
      <main className="flex-1 flex flex-col items-center justify-start px-3 py-3 max-w-6xl w-full mx-auto z-10">
        {/* Heads Up Display */}
        <HUD
          song={currentSong}
          stats={stats}
          currentTime={currentTime}
          isPlaying={isPlaying}
          isPaused={isPaused}
          playMode={settings.playMode}
          isMuted={settings.isMuted}
          timbre={settings.timbre}
          onSelectTimbre={(t) => setSettings((prev) => ({ ...prev, timbre: t }))}
          keyTranspose={keyTranspose}
          onTransposeKey={handleTransposeKey}
          keyMode={currentSong.keyMode}
          onSelectKeyMode={handleSelectKeyMode}
          onTogglePlay={handleTogglePlay}
          onRestart={handleRestart}
          onToggleMute={handleToggleMute}
          onTogglePlayMode={handleTogglePlayMode}
          onOpenSheetPlayer={() => handleOpenSheetPlayer(currentSong)}
        />

        {/* Vertical O2Jam Highway & Piano Keys */}
        <GameHighway
          song={currentSong}
          settings={settings}
          isPlaying={isPlaying}
          isPaused={isPaused}
          playSessionId={playSessionId}
          laneConfigs={laneConfigs}
          onSongEnd={handleSongEnd}
          onStatsUpdate={setStats}
          onCurrentTimeUpdate={setCurrentTime}
        />

        {/* Quick Instructions & Key Help Banner */}
        <div className="w-full max-w-5xl mt-3 px-3.5 py-2 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400 bg-slate-900/60 border border-slate-800/60 rounded-xl">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-300">{currentSong.keyMode} Controls:</span>
            <span className="font-mono text-cyan-300">
              {currentSong.keyMode === '7Key'
                ? '[S, D, F, Space, J, K, L]'
                : currentSong.keyMode === '14Key'
                ? '[Z-M: Octave 4] [Q-U: Octave 5]'
                : currentSong.keyMode === '64Key'
                ? '[64 Chromatic Keys · C2 to D#7]'
                : '[1-7: Bass] [Q-U: Tenor] [A-J: Mid C] [Z-M: Treble]'}
            </span>
            <span className="hidden lg:inline text-slate-500">· Click keys or use computer keyboard</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsHelpOpen(true)}
              className="hover:text-slate-200 transition-colors cursor-pointer underline underline-offset-4"
            >
              How to play
            </button>
            <span>·</span>
            <button
              type="button"
              onClick={() => setIsSongEditorOpen(true)}
              className="hover:text-slate-200 transition-colors cursor-pointer underline underline-offset-4"
            >
              Custom song notation
            </button>
          </div>
        </div>
      </main>

      {/* Modals */}
      <SongSelectModal
        isOpen={isSongSelectOpen}
        onClose={() => setIsSongSelectOpen(false)}
        songs={songList}
        currentSongId={currentSong.id}
        onSelectSong={handleSongSelect}
        onOpenSheetPlayer={(songToRead) => handleOpenSheetPlayer(songToRead)}
        onDownloadPublicDomain={handleDownloadPublicDomain}
        onPreviewPublicDomain={handlePreviewPublicDomain}
        onDownloadOpenScore={handleDownloadOpenScore}
        onPreviewOpenScore={handlePreviewOpenScore}
      />

      <SongEditorModal
        isOpen={isSongEditorOpen}
        onClose={() => setIsSongEditorOpen(false)}
        onLoadCustomSong={handleLoadCustomSong}
        onConvertedSheetSaved={() => {
          refreshLibrary();
        }}
        onOpenSheetUpload={() => setIsSheetUploadOpen(true)}
        initialNotation={studioInitialNotation}
        initialKeyMode={studioInitialKeyMode}
      />

      <PianoSheetUploadModal
        isOpen={isSheetUploadOpen}
        onClose={() => setIsSheetUploadOpen(false)}
        onLoadSong={handleLoadCustomSong}
        onConvertedSheetSaved={() => {
          refreshLibrary();
        }}
        initialKeyMode="64Key"
        onOpenSheetPlayerWithSong={(songToRead, origUrl) => handleOpenSheetPlayer(songToRead, origUrl)}
        onOpenSongStudioWithNotation={(notation, keyMode) => {
          setStudioInitialNotation(notation);
          if (keyMode) setStudioInitialKeyMode(keyMode);
          setIsSongEditorOpen(true);
        }}
      />

      <SheetMusicPlayerModal
        isOpen={isSheetPlayerOpen}
        onClose={() => setIsSheetPlayerOpen(false)}
        song={sheetPlayerSong}
        originalSheetUrl={sheetPlayerOriginalUrl}
        onPlayInHighway={(songToPlay) => {
          handleSongSelect(songToPlay);
          setIsPlaying(true);
          setIsPaused(false);
        }}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onUpdateSettings={setSettings}
        currentKeyMode={currentSong.keyMode}
        onSelectKeyMode={handleSelectKeyMode}
      />

      <HelpModal
        isOpen={isHelpOpen}
        onClose={() => setIsHelpOpen(false)}
        onOpenSongEditor={() => setIsSongEditorOpen(true)}
      />

      <GameOverModal
        isOpen={isGameOverOpen}
        song={currentSong}
        stats={stats}
        onRestart={handleRestart}
        onOpenSongSelect={() => {
          setIsGameOverOpen(false);
          setIsSongSelectOpen(true);
          refreshLibrary();
        }}
      />
    </div>
  );
}
