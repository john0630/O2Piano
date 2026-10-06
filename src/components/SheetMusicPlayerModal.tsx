/**
 * Interactive Sheet Music Reader & Player Modal
 * Modeled after Scan2Notes by Klangio (https://scan2notes.klang.io/)
 *
 * Features:
 * - Dual-staff Grand Staff sheet music reader with Treble 𝄞 and Bass 𝄢 staves
 * - Real-time animated playback cursor with measure and note tracking
 * - Click-to-seek on any measure or note in the sheet music
 * - Synchronized 64-Key chromatic virtual piano keyboard with illuminated key strikes
 * - Piano Roll waterfall / horizontal visualizer toggle
 * - Side-by-side original sheet image viewer & digitized score comparison
 * - Practice controls: Hands isolation (RH / LH / Both), Tempo scaling (50% to 150%),
 *   Section looping, audible metronome clicks, note pitch labels, and key transposition
 * - Powered by authentic sampled grand piano audio synthesizer & WebMidi.js
 */

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';

function heldSeconds(note: { midi: number; time: number; duration: number }, notes: GameNote[]) {
  let duration = note.duration;
  let end = note.time + note.duration;
  const chain = notes
    .filter((other) => other.tiedToPrevious && other.midi === note.midi)
    .sort((a, b) => a.time - b.time);
  for (const other of chain) {
    if (Math.abs(other.time - end) < 0.04) {
      duration += other.duration;
      end = other.time + other.duration;
    }
  }
  return duration;
}
import { SongData, KeyMode, SoundTimbre, GameNote } from '../types/game';
import {
  buildScoreFromSong,
  SheetScoreData,
  SheetMeasure,
  RenderedStaffNote,
  LINE_SPACING,
} from '../utils/sheetRenderer';
import { audioSynthesizer } from '../audio/PianoSynthesizer';
import { selectNotesToSchedule, subscribeHiddenTabTicks } from '../audio/backgroundPlayback';
import { midiManager, MidiNoteEvent } from '../audio/MidiManager';
import { transposeNotation, shiftNotationOctaves, parseSongNotation } from '../utils/songParser';
import {
  X,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Sparkles,
  Music,
  Sliders,
  Keyboard,
  Download,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Repeat,
  Radio,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Split,
  Eye,
  Layers,
  FileImage,
  Flame,
} from 'lucide-react';

interface SheetMusicPlayerModalProps {
  isOpen: boolean;
  onClose: () => void;
  song: SongData;
  onPlayInHighway?: (song: SongData) => void;
  originalSheetUrl?: string | null;
}

export const SheetMusicPlayerModal: React.FC<SheetMusicPlayerModalProps> = ({
  isOpen,
  onClose,
  song: initialSong,
  onPlayInHighway,
  originalSheetUrl,
}) => {
  // Current active song data (can be transposed or pitch-shifted)
  const [activeSong, setActiveSong] = useState<SongData>(initialSong);
  const [viewMode, setViewMode] = useState<'sheet' | 'pianoroll' | 'split'>('sheet');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1.0); // 0.5x to 1.5x
  const [handsFilter, setHandsFilter] = useState<'both' | 'RH' | 'LH'>('both');
  const [showNoteLabels, setShowNoteLabels] = useState<boolean>(true);
  const [isMetronomeActive, setIsMetronomeActive] = useState<boolean>(false);
  const [zoomLevel, setZoomLevel] = useState<number>(1.0); // 0.8x to 1.5x

  // A-B Looping practice
  const [isLoopingActive, setIsLoopingActive] = useState<boolean>(false);
  const [loopRange, setLoopRange] = useState<{ startM: number; endM: number }>({ startM: 1, endM: 4 });

  // Transposition tracking
  const [transposeSemitones, setTransposeSemitones] = useState<number>(0);

  // Illuminated piano keys, and the specific sheet notes currently under the playhead
  const [activeMidiNotes, setActiveMidiNotes] = useState<Set<number>>(new Set());
  const [activeNoteIds, setActiveNoteIds] = useState<Set<string>>(new Set());
  const [sheetKeyHint, setSheetKeyHint] = useState<string | null>(null);

  // WebMIDI physical keyboard status
  const [midiDeviceName, setMidiDeviceName] = useState<string | null>(null);

  // References for high-precision playback
  const animationFrameRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const pauseOffsetRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const lastMetronomeBeatRef = useRef<number>(-1);
  const playedNoteIdsRef = useRef<Set<string>>(new Set());
  const scoreContainerRef = useRef<HTMLDivElement | null>(null);
  const keyboardRef = useRef<HTMLDivElement | null>(null);
  const pressedKeyTimerRef = useRef<number | null>(null);
  const isPlayingRef = useRef(false);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
    if (isPlaying) setSheetKeyHint(null);
  }, [isPlaying]);

  useEffect(() => {
    return () => {
      if (pressedKeyTimerRef.current !== null) {
        window.clearTimeout(pressedKeyTimerRef.current);
      }
    };
  }, []);

  // Re-sync with initial song prop
  useEffect(() => {
    setActiveSong(initialSong);
    setTransposeSemitones(0);
    setCurrentTime(0);
    setIsPlaying(false);
    pauseOffsetRef.current = 0;
    playedNoteIdsRef.current.clear();
  }, [initialSong, isOpen]);

  // Track WebMidi connection
  useEffect(() => {
    if (!isOpen) return;
    const unsub = midiManager.addStatusListener((status) => {
      setMidiDeviceName(status.activeInputName);
    });
    return unsub;
  }, [isOpen]);

  // Build Grand Staff score layout
  const scoreData: SheetScoreData = useMemo(() => {
    return buildScoreFromSong(activeSong);
  }, [activeSong]);

  // Current active measure
  const currentMeasureIndex = useMemo(() => {
    const beatDuration = (60 / (activeSong.bpm || 100)) * 4;
    return Math.max(1, Math.min(scoreData.totalMeasures, Math.floor(currentTime / beatDuration) + 1));
  }, [currentTime, activeSong.bpm, scoreData.totalMeasures]);

  // Stop playback cleanly
  const stopPlayback = useCallback(() => {
    if (animationFrameRef.current !== null) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    setIsPlaying(false);
    startTimeRef.current = null;
    pauseOffsetRef.current = currentTime;
    setActiveMidiNotes(new Set());
    setActiveNoteIds(new Set());
    setSheetKeyHint(null);
  }, [currentTime]);

  const handleClose = () => {
    stopPlayback();
    onClose();
  };

  // Play / Pause toggle
  const togglePlay = () => {
    audioSynthesizer.init();

    if (isPlaying) {
      stopPlayback();
    } else {
      if (currentTime >= activeSong.duration) {
        setCurrentTime(0);
        pauseOffsetRef.current = 0;
        playedNoteIdsRef.current.clear();
      }
      setIsPlaying(true);
      startTimeRef.current = performance.now() - (pauseOffsetRef.current / playbackSpeed) * 1000;
      lastTimeRef.current = performance.now();
    }
  };

  const handleRestart = () => {
    stopPlayback();
    setCurrentTime(0);
    pauseOffsetRef.current = 0;
    playedNoteIdsRef.current.clear();
    setActiveMidiNotes(new Set());
    setActiveNoteIds(new Set());
    setSheetKeyHint(null);
  };

  // Seek playback to specific timestamp
  const seekToTime = useCallback(
    (targetTime: number) => {
      const clamped = Math.max(0, Math.min(activeSong.duration, targetTime));
      setCurrentTime(clamped);
      pauseOffsetRef.current = clamped;
      playedNoteIdsRef.current.clear();
      setActiveMidiNotes(new Set());
      setActiveNoteIds(new Set());
      setSheetKeyHint(null);

      if (isPlaying) {
        startTimeRef.current = performance.now() - (clamped / playbackSpeed) * 1000;
      }
    },
    [activeSong.duration, isPlaying, playbackSpeed]
  );

  // Seek to specific measure
  const seekToMeasure = useCallback(
    (measureIndex: number) => {
      const targetM = scoreData.measures.find((m) => m.index === measureIndex);
      if (targetM) {
        seekToTime(targetM.startTime);
      }
    },
    [scoreData.measures, seekToTime]
  );

  const clearPressedKeyTimer = useCallback(() => {
    if (pressedKeyTimerRef.current !== null) {
      window.clearTimeout(pressedKeyTimerRef.current);
      pressedKeyTimerRef.current = null;
    }
  }, []);

  // Light the matching virtual piano key for the sheet note the user pressed.
  const showKeyForSheetNote = useCallback(
    (note: RenderedStaffNote) => {
      setActiveMidiNotes(new Set([note.midi]));
      setActiveNoteIds(new Set([note.id]));
      setSheetKeyHint(note.note);
      clearPressedKeyTimer();
      pressedKeyTimerRef.current = window.setTimeout(() => {
        pressedKeyTimerRef.current = null;
        if (!isPlayingRef.current) {
          setActiveMidiNotes(new Set());
          setActiveNoteIds(new Set());
          setSheetKeyHint(null);
        }
      }, 5000);
      const keyEl = keyboardRef.current?.querySelector(`[data-midi="${note.midi}"]`);
      keyEl?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    },
    [clearPressedKeyTimer]
  );

  // Seek & audition note on click
  const handleNoteClick = useCallback(
    (note: RenderedStaffNote) => {
      seekToTime(note.time);
      showKeyForSheetNote(note);
      const held = heldSeconds(note, activeSong.notes);
      audioSynthesizer.playNote(note.midi, held, 0.9);
      midiManager.sendNoteOn(note.midi, 0.9, held);
    },
    [seekToTime, showKeyForSheetNote, activeSong.notes]
  );

  // Transpose song (+ / - semitones)
  const handleTranspose = (delta: number) => {
    const rawNotation = activeSong.rawNotation;
    if (rawNotation) {
      const updatedNotation = transposeNotation(rawNotation, delta);
      const parsed = parseSongNotation(updatedNotation, activeSong.keyMode);
      if (parsed.song) {
        setActiveSong(parsed.song);
        setTransposeSemitones((prev) => prev + delta);
        seekToTime(currentTime);
        return;
      }
    }

    // Direct pitch shift if raw notation is not available
    const updatedNotes = activeSong.notes.map((n) => {
      const newMidi = Math.max(21, Math.min(108, n.midi + delta));
      return {
        ...n,
        midi: newMidi,
      };
    });
    setActiveSong({
      ...activeSong,
      notes: updatedNotes,
    });
    setTransposeSemitones((prev) => prev + delta);
    seekToTime(currentTime);
  };

  // Main playback loop
  useEffect(() => {
    if (!isPlaying) return;

    let isSubscribed = true;

    const loop = (now: number) => {
      if (!isSubscribed) return;
      lastTimeRef.current = now;

      if (startTimeRef.current === null) {
        startTimeRef.current = now - (pauseOffsetRef.current / playbackSpeed) * 1000;
      }

      const elapsed = ((now - startTimeRef.current) / 1000) * playbackSpeed;
      setCurrentTime(elapsed);

      // A-B Loop Check
      if (isLoopingActive) {
        const loopStartObj = scoreData.measures.find((m) => m.index === loopRange.startM);
        const loopEndObj = scoreData.measures.find((m) => m.index === loopRange.endM);
        const loopEndTime = loopEndObj ? loopEndObj.endTime : activeSong.duration;
        const loopStartTime = loopStartObj ? loopStartObj.startTime : 0;

        if (elapsed >= loopEndTime) {
          seekToTime(loopStartTime);
          animationFrameRef.current = requestAnimationFrame(loop);
          return;
        }
      }

      // Song finish check
      if (elapsed >= activeSong.duration) {
        stopPlayback();
        setCurrentTime(activeSong.duration);
        return;
      }

      // Metronome Click (every beat)
      if (isMetronomeActive) {
        const beatDuration = 60 / (activeSong.bpm || 100);
        const currentBeat = Math.floor(elapsed / beatDuration);
        if (currentBeat !== lastMetronomeBeatRef.current) {
          lastMetronomeBeatRef.current = currentBeat;
          const isDownbeat = currentBeat % 4 === 0;
          audioSynthesizer.playFeedbackSound(isDownbeat ? 'marvelous' : 'perfect');
        }
      }

      // Trigger notes within current time window
      const lookahead = 0.045; // 45ms lookahead for smooth scheduling
      const currentlyActiveSet = new Set<number>();
      const currentlyActiveIds = new Set<string>();

      for (const n of activeSong.notes) {
        // Filter by hands
        const isRH = n.midi >= 60;
        if (handsFilter === 'RH' && !isRH) continue;
        if (handsFilter === 'LH' && isRH) continue;

        // Only the note the playhead is on, not every other copy of the same pitch.
        if (elapsed >= n.time && elapsed < n.time + Math.max(n.duration, 0.2)) {
          currentlyActiveSet.add(n.midi);
          currentlyActiveIds.add(n.id);
        }

        if (!n.tiedToPrevious && elapsed >= n.time - 0.01 && elapsed <= n.time + lookahead) {
          if (!playedNoteIdsRef.current.has(n.id)) {
            playedNoteIdsRef.current.add(n.id);
            const held = heldSeconds(n, activeSong.notes);
            audioSynthesizer.playNote(n.midi, held, 0.88);
            midiManager.sendNoteOn(n.midi, 0.88, held);
          }
        }
      }

      setActiveMidiNotes(currentlyActiveSet);
      setActiveNoteIds(currentlyActiveIds);

      animationFrameRef.current = requestAnimationFrame(loop);
    };

    animationFrameRef.current = requestAnimationFrame(loop);

    return () => {
      isSubscribed = false;
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [
    isPlaying,
    playbackSpeed,
    activeSong.duration,
    activeSong.bpm,
    activeSong.notes,
    handsFilter,
    isLoopingActive,
    loopRange,
    isMetronomeActive,
    scoreData.measures,
    seekToTime,
    stopPlayback,
  ]);

  // Sheet autoplay uses the audio clock while the tab is hidden. The frame
  // loop does not run in a background tab, so notes would otherwise stop.
  useEffect(() => {
    if (!isPlaying) return;

    const scheduleAhead = () => {
      // requestAnimationFrame stops when the tab is hidden, and some browsers
      // pause it without flipping document.hidden. Either case leaves the clock stalled.
      const frameStalled = performance.now() - lastTimeRef.current > 250;
      if (!document.hidden && !frameStalled) return;
      if (startTimeRef.current === null) {
        startTimeRef.current = performance.now() - (pauseOffsetRef.current / playbackSpeed) * 1000;
      }

      const ctx = audioSynthesizer.init();
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      const songTime = ((performance.now() - startTimeRef.current) / 1000) * playbackSpeed;
      setCurrentTime(songTime);

      if (isLoopingActive) {
        const loopStartObj = scoreData.measures.find((m) => m.index === loopRange.startM);
        const loopEndObj = scoreData.measures.find((m) => m.index === loopRange.endM);
        const loopEndTime = loopEndObj ? loopEndObj.endTime : activeSong.duration;
        const loopStartTime = loopStartObj ? loopStartObj.startTime : 0;
        if (songTime >= loopEndTime) {
          seekToTime(loopStartTime);
          return;
        }
      }

      if (songTime >= activeSong.duration) {
        stopPlayback();
        setCurrentTime(activeSong.duration);
        return;
      }

      const notes = activeSong.notes.filter((note) => {
        if (note.tiedToPrevious) return false;
        const isRH = note.midi >= 60;
        if (handsFilter === 'RH' && !isRH) return false;
        if (handsFilter === 'LH' && isRH) return false;
        return true;
      });
      const { play, skipLate } = selectNotesToSchedule(
        notes,
        songTime,
        playbackSpeed,
        (note) => playedNoteIdsRef.current.has(note.id),
        0.55
      );
      const loopEndObj = isLoopingActive
        ? scoreData.measures.find((m) => m.index === loopRange.endM)
        : undefined;
      const loopEndCap = loopEndObj ? loopEndObj.endTime : Number.POSITIVE_INFINITY;
      for (const note of skipLate) playedNoteIdsRef.current.add(note.id);
      for (const note of play) {
        if (note.time >= loopEndCap) continue;
        playedNoteIdsRef.current.add(note.id);
        const secondsUntil = Math.max(0, (note.time - songTime) / playbackSpeed);
        const when = ctx.currentTime + secondsUntil;
        const held = heldSeconds(note, activeSong.notes);
        audioSynthesizer.playNote(note.midi, held, 0.88, when);
        if (secondsUntil <= 0.05) midiManager.sendNoteOn(note.midi, 0.88, held);
        else audioSynthesizer.runAtTime(when, () => midiManager.sendNoteOn(note.midi, 0.88, held));
      }
    };

    return subscribeHiddenTabTicks(scheduleAhead);
  }, [
    isPlaying,
    playbackSpeed,
    activeSong.duration,
    activeSong.notes,
    handsFilter,
    isLoopingActive,
    loopRange,
    scoreData.measures,
    seekToTime,
    stopPlayback,
  ]);

  // Auto-scroll score to follow playhead
  useEffect(() => {
    if (!isPlaying || !scoreContainerRef.current) return;
    const container = scoreContainerRef.current;
    const activeEl = container.querySelector(`[data-measure-index="${currentMeasureIndex}"]`);
    if (activeEl) {
      activeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }, [currentMeasureIndex, isPlaying]);

  if (!isOpen) return null;

  // Formatting helpers
  const formatTime = (secs: number) => {
    const m = Math.floor(Math.max(0, secs) / 60);
    const s = Math.floor(Math.max(0, secs) % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const measureWidth = Math.round(180 * zoomLevel);
  const staffHeight = 160;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/90 backdrop-blur-md">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-6xl h-[94vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Top Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 bg-slate-950/80">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-cyan-950/80 border border-cyan-700/60 flex items-center justify-center text-cyan-400 shrink-0">
              <Music className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-100 truncate font-display">
                  {activeSong.title}
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950/60 border border-cyan-800 text-cyan-300 font-bold shrink-0">
                  {activeSong.keyMode === '64Key' ? '64-Key Grand Staff' : activeSong.keyMode}
                </span>
                {transposeSemitones !== 0 && (
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-950/60 border border-amber-800 text-amber-300">
                    {transposeSemitones > 0 ? `+${transposeSemitones}st` : `${transposeSemitones}st`}
                  </span>
                )}
              </div>
              <div className="text-xs text-slate-400 truncate flex items-center gap-2">
                <span>{activeSong.artist || 'Classical Masterpiece'}</span>
                <span>·</span>
                <span>BPM: {activeSong.bpm}</span>
                <span>·</span>
                <span>Time: 4/4</span>
                {midiDeviceName && (
                  <>
                    <span>·</span>
                    <span className="text-emerald-400 flex items-center gap-1 font-mono">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      MIDI: {midiDeviceName}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* View Mode Switcher & Actions */}
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-slate-950 border border-slate-800 rounded-xl p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setViewMode('sheet')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                  viewMode === 'sheet'
                    ? 'bg-cyan-500 text-slate-950 font-bold shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Music className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Grand Staff</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('pianoroll')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                  viewMode === 'pianoroll'
                    ? 'bg-cyan-500 text-slate-950 font-bold shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Piano Roll</span>
              </button>
              {originalSheetUrl && (
                <button
                  type="button"
                  onClick={() => setViewMode('split')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                    viewMode === 'split'
                      ? 'bg-cyan-500 text-slate-950 font-bold shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Split className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Original Sheet</span>
                </button>
              )}
            </div>

            {onPlayInHighway && (
              <button
                type="button"
                onClick={() => {
                  stopPlayback();
                  onPlayInHighway(activeSong);
                  onClose();
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl bg-gradient-to-r from-cyan-400 to-sky-300 text-slate-950 hover:opacity-95 shadow-sm transition-opacity cursor-pointer whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Play in Highway</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleClose}
              className="p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Practice Toolbar (Scan2Notes Style Controls) */}
        <div className="px-5 py-2.5 bg-slate-950/60 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          {/* Hands Filter (Both, RH, LH) */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-semibold hidden md:inline">Hands:</span>
            <div className="flex items-center bg-slate-900 border border-slate-800 rounded-lg p-0.5">
              {(['both', 'RH', 'LH'] as const).map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setHandsFilter(h)}
                  className={`px-2.5 py-1 rounded font-semibold transition-colors cursor-pointer ${
                    handsFilter === h
                      ? 'bg-slate-800 text-cyan-300 font-bold shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {h === 'both' ? 'Both Hands' : h === 'RH' ? 'Right Hand (𝄞)' : 'Left Hand (𝄢)'}
                </button>
              ))}
            </div>
          </div>

          {/* Tempo Multiplier */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-semibold hidden sm:inline">Tempo:</span>
            <div className="flex items-center bg-slate-900 border border-slate-800 rounded-lg p-0.5">
              {[0.5, 0.75, 1.0, 1.25].map((speed) => (
                <button
                  key={speed}
                  type="button"
                  onClick={() => {
                    setPlaybackSpeed(speed);
                    if (isPlaying) {
                      startTimeRef.current = performance.now() - (currentTime / speed) * 1000;
                    }
                  }}
                  className={`px-2 py-1 rounded font-mono font-semibold transition-colors cursor-pointer ${
                    playbackSpeed === speed
                      ? 'bg-slate-800 text-cyan-300 font-bold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {speed}x
                </button>
              ))}
            </div>
          </div>

          {/* Practice Tools: Note Labels, Metronome, Transpose */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowNoteLabels((prev) => !prev)}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg border transition-colors cursor-pointer font-semibold ${
                showNoteLabels
                  ? 'bg-cyan-950/60 border-cyan-700/60 text-cyan-300'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
              title="Show note names (e.g. C4, G4) on notes for sight-reading"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Note Labels</span>
            </button>

            <button
              type="button"
              onClick={() => setIsMetronomeActive((prev) => !prev)}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg border transition-colors cursor-pointer font-semibold ${
                isMetronomeActive
                  ? 'bg-amber-950/60 border-amber-700/60 text-amber-300'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
              title="Audible metronome click on each beat"
            >
              <span>Metronome</span>
            </button>

            {/* Transpose Key */}
            <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg px-2 py-0.5">
              <span className="text-[11px] text-slate-400">Key:</span>
              <button
                type="button"
                onClick={() => handleTranspose(-1)}
                className="w-5 h-5 flex items-center justify-center text-slate-300 hover:text-cyan-400 font-bold cursor-pointer"
                title="Lower key by 1 semitone"
              >
                -
              </button>
              <span className="font-mono text-cyan-400 font-bold min-w-[24px] text-center">
                {transposeSemitones === 0 ? 'Orig' : transposeSemitones > 0 ? `+${transposeSemitones}` : transposeSemitones}
              </span>
              <button
                type="button"
                onClick={() => handleTranspose(1)}
                className="w-5 h-5 flex items-center justify-center text-slate-300 hover:text-cyan-400 font-bold cursor-pointer"
                title="Raise key by 1 semitone"
              >
                +
              </button>
            </div>

            {/* Zoom Controls */}
            <div className="hidden lg:flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg p-0.5">
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.max(0.75, z - 0.15))}
                className="p-1 text-slate-400 hover:text-white cursor-pointer"
                title="Zoom Out Score"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono text-[10px] text-slate-400 px-1">{Math.round(zoomLevel * 100)}%</span>
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.min(1.5, z + 0.15))}
                className="p-1 text-slate-400 hover:text-white cursor-pointer"
                title="Zoom In Score"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Main Score & Reader Stage */}
        <div className="flex-1 overflow-hidden flex flex-col bg-slate-950 relative">
          {/* VIEW: Grand Staff Sheet Music */}
          {viewMode === 'sheet' && (
            <div
              ref={scoreContainerRef}
              className="flex-1 overflow-x-auto overflow-y-auto p-6 scroll-smooth select-none"
            >
              <div
                className="flex items-stretch gap-0 min-w-max pb-4"
                style={{ minHeight: `${staffHeight + 40}px` }}
              >
                {/* Initial Clefs & Grand Staff Brace Header */}
                <div className="w-16 shrink-0 relative flex flex-col justify-center border-r border-slate-700 bg-slate-900/50 rounded-l-xl pr-2">
                  <div className="absolute top-8 left-2 text-2xl font-serif text-slate-300 select-none">
                    𝄞
                  </div>
                  <div className="absolute top-26 left-2 text-xl font-serif text-slate-400 select-none">
                    𝄢
                  </div>
                  <div className="absolute top-10 right-2 text-xs font-mono font-bold text-slate-400">
                    4<br />4
                  </div>
                  <div className="absolute top-28 right-2 text-xs font-mono font-bold text-slate-400">
                    4<br />4
                  </div>
                </div>

                {/* Measures */}
                {scoreData.measures.map((m) => {
                  const isCurrent = m.index === currentMeasureIndex;
                  const isLoopStart = isLoopingActive && m.index === loopRange.startM;
                  const isLoopEnd = isLoopingActive && m.index === loopRange.endM;
                  const isInLoop = isLoopingActive && m.index >= loopRange.startM && m.index <= loopRange.endM;

                  return (
                    <div
                      key={m.index}
                      data-measure-index={m.index}
                      onClick={() => seekToMeasure(m.index)}
                      className={`
                        relative flex flex-col shrink-0 border-r border-slate-700 transition-colors cursor-pointer group
                        ${
                          isCurrent
                            ? 'bg-cyan-950/25 ring-1 ring-cyan-500/40'
                            : isInLoop
                            ? 'bg-amber-950/15'
                            : 'hover:bg-slate-900/40'
                        }
                      `}
                      style={{ width: `${measureWidth}px` }}
                    >
                      {/* Measure Header & Number */}
                      <div className="h-6 px-2 flex items-center justify-between text-[11px] font-mono text-slate-500 border-b border-slate-800">
                        <span className={`font-bold ${isCurrent ? 'text-cyan-400' : 'text-slate-400'}`}>
                          M{m.index}
                        </span>
                        {isLoopStart && <span className="text-[10px] text-amber-400 font-bold">▶ [Loop</span>}
                        {isLoopEnd && <span className="text-[10px] text-amber-400 font-bold">Loop] ◀</span>}
                      </div>

                      {/* Staff SVG Container */}
                      <div className="relative flex-1" style={{ height: `${staffHeight}px` }}>
                        <svg
                          className="w-full h-full"
                          viewBox={`0 0 ${measureWidth} ${staffHeight}`}
                          preserveAspectRatio="none"
                        >
                          {/* Treble Staff Lines (5 horizontal lines) */}
                          {[15, 25, 35, 45, 55].map((y, idx) => (
                            <line
                              key={`t_${idx}`}
                              x1="0"
                              y1={y}
                              x2={measureWidth}
                              y2={y}
                              stroke="#475569"
                              strokeWidth="1.2"
                            />
                          ))}

                          {/* Bass Staff Lines (5 horizontal lines) */}
                          {[85, 95, 105, 115, 125].map((y, idx) => (
                            <line
                              key={`b_${idx}`}
                              x1="0"
                              y1={y}
                              x2={measureWidth}
                              y2={y}
                              stroke="#475569"
                              strokeWidth="1.2"
                            />
                          ))}

                          {/* Rests keep the beat gap that a tie or empty beat leaves in the bar */}
                          {m.rests.map((rest) => {
                            const hidden =
                              (handsFilter === 'RH' && rest.hand !== 'RH') ||
                              (handsFilter === 'LH' && rest.hand !== 'LH');
                            if (hidden) return null;
                            const x = 16 + (rest.beatInMeasure / 4) * (measureWidth - 32);
                            const y = rest.staff === 'treble' ? 35 : 105;
                            const beats = rest.durationInBeats;
                            return (
                              <g key={rest.id} className="pointer-events-none">
                                {beats >= 3.5 ? (
                                  <rect x={x - 6} y={y - 8} width={12} height={4} fill="#cbd5e1" />
                                ) : beats >= 1.7 ? (
                                  <rect x={x - 6} y={y - 2} width={12} height={4} fill="#cbd5e1" />
                                ) : beats >= 0.75 ? (
                                  <path
                                    d={`M ${x + 4} ${y - 12} l -7 5 l 7 4 l -7 5 l 6 6`}
                                    fill="none"
                                    stroke="#cbd5e1"
                                    strokeWidth="1.4"
                                    strokeLinejoin="round"
                                  />
                                ) : (
                                  <path
                                    d={`M ${x - 1} ${y - 10} c 6 1 7 6 2 8 c -5 1 -1 6 3 7`}
                                    fill="none"
                                    stroke="#cbd5e1"
                                    strokeWidth="1.5"
                                    strokeLinecap="round"
                                  />
                                )}
                              </g>
                            );
                          })}

                          {/* Render Notes in Measure */}
                          {m.notes.map((n) => {
                            const isPlayingNote = activeNoteIds.has(n.id);
                            const isFilteredOut =
                              (handsFilter === 'RH' && n.hand !== 'RH') ||
                              (handsFilter === 'LH' && n.hand !== 'LH');

                            if (isFilteredOut) return null;

                            // Horizontal position along measure (beats 0.0 to 4.0)
                            const x = 16 + (n.beatInMeasure / 4) * (measureWidth - 32);
                            // Base Y offset: Treble starts at Y=15, Bass starts at Y=85
                            const baseY = n.staff === 'treble' ? 15 : 85;
                            const y = baseY + n.staffY;
                            const beatLen = 60 / (activeSong.bpm || 100);
                            const noteBeats = n.duration / beatLen;
                            const isTripletEighth =
                              Math.abs(noteBeats - 0.33) < 0.04 || Math.abs(noteBeats - 1 / 3) < 0.04;
                            const startsTriplet =
                              isTripletEighth &&
                              !m.notes.some(
                                (o) =>
                                  o.hand === n.hand &&
                                  o.beatInMeasure < n.beatInMeasure - 0.05 &&
                                  n.beatInMeasure - o.beatInMeasure < 0.5 &&
                                  (Math.abs(o.duration / beatLen - 0.33) < 0.04 ||
                                    Math.abs(o.duration / beatLen - 1 / 3) < 0.04)
                              );
                            const tieTarget = n.tieForward
                              ? m.notes.find(
                                  (o) =>
                                    o.tiedToPrevious &&
                                    o.midi === n.midi &&
                                    o.beatInMeasure > n.beatInMeasure + 0.05
                                )
                              : undefined;
                            const tieX2 = tieTarget
                              ? 16 + (tieTarget.beatInMeasure / 4) * (measureWidth - 32)
                              : x + 22;
                            const tieY2 = tieTarget ? baseY + tieTarget.staffY : y;

                            return (
                              <g
                                key={n.id}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleNoteClick(n);
                                }}
                                className="cursor-pointer [&:hover_ellipse]:stroke-cyan-300"
                              >
                                {/* Ledger lines */}
                                {n.ledgerLineYs.map((ly, lidx) => (
                                  <line
                                    key={lidx}
                                    x1={x - 8}
                                    y1={baseY + ly}
                                    x2={x + 8}
                                    y2={baseY + ly}
                                    stroke="#94a3b8"
                                    strokeWidth="1.5"
                                  />
                                ))}

                                {/* Sharp / Flat Accidental */}
                                {n.accidental && (
                                  <text
                                    x={x - 10}
                                    y={y + 4}
                                    fill={isPlayingNote ? '#38bdf8' : '#cbd5e1'}
                                    fontSize="12"
                                    fontFamily="serif"
                                    textAnchor="middle"
                                    className="select-none"
                                  >
                                    {n.accidental === '#' ? '♯' : '♭'}
                                  </text>
                                )}

                                {/* Notehead */}
                                <ellipse
                                  cx={x}
                                  cy={y}
                                  rx={5}
                                  ry={3.8}
                                  transform={`rotate(-20, ${x}, ${y})`}
                                  fill={
                                    isPlayingNote
                                      ? '#22d3ee'
                                      : n.headType === 'whole' || n.headType === 'half'
                                      ? 'transparent'
                                      : n.hand === 'RH'
                                      ? '#e2e8f0'
                                      : '#f8fafc'
                                  }
                                  stroke={isPlayingNote ? '#06b6d4' : '#e2e8f0'}
                                  strokeWidth={n.headType === 'whole' || n.headType === 'half' ? '2' : '1'}
                                  filter={isPlayingNote ? 'drop-shadow(0 0 6px rgba(34,211,238,0.9))' : undefined}
                                />

                                {/* Stem (if not whole note) */}
                                {n.headType !== 'whole' && (
                                  <line
                                    x1={n.stemDirection === 'up' ? x + 4.5 : x - 4.5}
                                    y1={y}
                                    x2={n.stemDirection === 'up' ? x + 4.5 : x - 4.5}
                                    y2={n.stemDirection === 'up' ? y - 26 : y + 26}
                                    stroke={isPlayingNote ? '#22d3ee' : '#cbd5e1'}
                                    strokeWidth="1.5"
                                  />
                                )}

                                {n.dotted && (
                                  <circle
                                    cx={x + 9}
                                    cy={y - 4}
                                    r={1.7}
                                    fill={isPlayingNote ? '#22d3ee' : '#e2e8f0'}
                                  />
                                )}

                                {n.tieForward && (
                                  <path
                                    d={`M ${x + 6} ${y + 6} Q ${(x + 6 + tieX2 - 6) / 2} ${Math.max(y, tieY2) + 10} ${tieX2 - 6} ${tieY2 + 6}`}
                                    fill="none"
                                    stroke={isPlayingNote ? '#22d3ee' : '#94a3b8'}
                                    strokeWidth="1.2"
                                  />
                                )}

                                {startsTriplet && (
                                  <text
                                    x={x + 14}
                                    y={y - 28}
                                    fill="#94a3b8"
                                    fontSize="11"
                                    fontFamily="serif"
                                    textAnchor="middle"
                                  >
                                    3
                                  </text>
                                )}

                                {(n.hasFlag || n.hasDoubleFlag) && n.headType !== 'whole' && (
                                  <path
                                    d={
                                      n.stemDirection === 'up'
                                        ? `M ${x + 4.5} ${y - 26} c 8 4 8 10 1 14${
                                            n.hasDoubleFlag ? ` M ${x + 4.5} ${y - 20} c 8 4 8 10 1 14` : ''
                                          }`
                                        : `M ${x - 4.5} ${y + 26} c 8 -4 8 -10 1 -14${
                                            n.hasDoubleFlag ? ` M ${x - 4.5} ${y + 20} c 8 -4 8 -10 1 -14` : ''
                                          }`
                                    }
                                    fill="none"
                                    stroke={isPlayingNote ? '#22d3ee' : '#cbd5e1'}
                                    strokeWidth="1.5"
                                    strokeLinecap="round"
                                  />
                                )}

                                {/* Pitch Label (e.g. C4, G4) */}
                                {showNoteLabels && (
                                  <text
                                    x={x}
                                    y={n.stemDirection === 'up' ? y + 14 : y - 10}
                                    fill={isPlayingNote ? '#38bdf8' : '#94a3b8'}
                                    fontSize="9"
                                    fontFamily="monospace"
                                    fontWeight="bold"
                                    textAnchor="middle"
                                    className="select-none pointer-events-none"
                                  >
                                    {n.note}
                                  </text>
                                )}
                              </g>
                            );
                          })}
                        </svg>

                        {/* Real-time Playhead Cursor inside current measure */}
                        {isCurrent && (
                          <div
                            className="absolute top-0 bottom-0 pointer-events-none transition-all duration-75"
                            style={{
                              left: `${Math.max(
                                0,
                                Math.min(
                                  measureWidth - 2,
                                  ((currentTime - m.startTime) / m.duration) * measureWidth
                                )
                              )}px`,
                            }}
                          >
                            <div className="w-0.5 h-full bg-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.9)]" />
                            <div className="w-2.5 h-2.5 rounded-full bg-cyan-300 absolute -top-1 -left-1 shadow-[0_0_6px_rgba(6,182,212,1)]" />
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* VIEW: Piano Roll Waterfall */}
          {viewMode === 'pianoroll' && (
            <div className="flex-1 overflow-x-auto overflow-y-auto p-4 flex flex-col justify-center">
              <div
                className="relative bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden min-w-[900px] h-[320px]"
              >
                {/* Horizontal Pitch Grid (MIDI 36 to 99) */}
                <div className="absolute inset-0 grid grid-rows-12 divide-y divide-slate-800/40 pointer-events-none" />

                {/* Notes as horizontal blocks */}
                {scoreData.allNotes.map((n) => {
                  const isPlayingNote = activeNoteIds.has(n.id);
                  const isFiltered =
                    (handsFilter === 'RH' && n.hand !== 'RH') ||
                    (handsFilter === 'LH' && n.hand !== 'LH');
                  if (isFiltered) return null;

                  // X position based on time
                  const totalSecs = Math.max(10, activeSong.duration);
                  const leftPct = (n.time / totalSecs) * 100;
                  const widthPct = Math.max(0.4, (n.duration / totalSecs) * 100);

                  // Y position based on MIDI pitch (MIDI 36 at bottom, MIDI 99 at top)
                  const topPct = Math.max(2, Math.min(94, 100 - ((n.midi - 36) / 64) * 100));

                  return (
                    <div
                      key={n.id}
                      onClick={() => handleNoteClick(n)}
                      style={{
                        left: `${leftPct}%`,
                        width: `${widthPct}%`,
                        top: `${topPct}%`,
                      }}
                      className={`
                        absolute h-4 rounded-md flex items-center px-1 text-[9px] font-mono font-bold cursor-pointer transition-all
                        ${
                          isPlayingNote
                            ? 'bg-cyan-400 text-slate-950 ring-2 ring-cyan-300 shadow-[0_0_10px_rgba(6,182,212,0.9)] z-20'
                            : n.hand === 'RH'
                            ? 'bg-sky-600/80 text-white border border-sky-400/50 hover:bg-sky-500'
                            : 'bg-emerald-600/80 text-white border border-emerald-400/50 hover:bg-emerald-500'
                        }
                      `}
                    >
                      <span className="truncate">{n.note}</span>
                    </div>
                  );
                })}

                {/* Playhead bar */}
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.9)] z-30 pointer-events-none"
                  style={{
                    left: `${Math.min(100, (currentTime / Math.max(10, activeSong.duration)) * 100)}%`,
                  }}
                />
              </div>
            </div>
          )}

          {/* VIEW: Side-by-Side Original Uploaded Sheet */}
          {viewMode === 'split' && originalSheetUrl && (
            <div className="flex-1 flex flex-col md:flex-row divide-y md:divide-y-0 md:divide-x divide-slate-800 overflow-hidden">
              {/* Left pane: Original Sheet Music Image */}
              <div className="w-full md:w-1/2 overflow-auto p-4 flex flex-col items-center bg-slate-950">
                <div className="text-xs font-semibold text-slate-400 mb-2 flex items-center gap-1.5 self-start">
                  <FileImage className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Original Uploaded Sheet Document</span>
                </div>
                <img
                  src={originalSheetUrl}
                  alt="Original Piano Sheet"
                  className="max-w-full rounded-xl border border-slate-800 shadow-md object-contain"
                />
              </div>

              {/* Right pane: Interactive Digital Score */}
              <div className="w-full md:w-1/2 overflow-auto p-4 flex flex-col bg-slate-900/60">
                <div className="text-xs font-semibold text-slate-400 mb-2 flex items-center justify-between">
                  <span>Interactive Real-Time Score (Active M{currentMeasureIndex})</span>
                  <span className="font-mono text-cyan-400">{formatTime(currentTime)}</span>
                </div>
                {/* Embedded Grand Staff */}
                <div className="overflow-x-auto p-2 bg-slate-950 rounded-xl border border-slate-800">
                  <div className="flex gap-2">
                    {scoreData.measures.slice(Math.max(0, currentMeasureIndex - 2), currentMeasureIndex + 3).map((m) => (
                      <div
                        key={m.index}
                        onClick={() => seekToMeasure(m.index)}
                        className={`p-2 rounded-lg border cursor-pointer min-w-[130px] ${
                          m.index === currentMeasureIndex ? 'bg-cyan-950/40 border-cyan-500' : 'bg-slate-900 border-slate-800'
                        }`}
                      >
                        <div className="text-[10px] font-mono text-slate-400 font-bold mb-1">M{m.index}</div>
                        <div className="text-xs font-mono text-slate-200">
                          {m.notes.map((n) => n.note).join(' ')}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Synchronized 64-Key Virtual Piano Keyboard */}
          <div className="border-t border-slate-800 bg-slate-950 px-4 py-2 flex flex-col items-center shrink-0">
            <div className="flex items-center justify-between w-full max-w-5xl mb-1 text-[11px] text-slate-500 font-mono">
              <span className="flex items-center gap-1.5">
                <Keyboard className="w-3.5 h-3.5 text-cyan-400" />
                <span>64-Key Virtual Piano Keyboard (C2 – D#7)</span>
              </span>
              <div className="flex items-center gap-3">
                {sheetKeyHint && (
                  <span className="text-cyan-200 font-bold">Pressed {sheetKeyHint}</span>
                )}
                <span className="flex items-center gap-1 text-cyan-400">
                  <span className="w-2 h-2 rounded-full bg-cyan-400" /> Right Hand (Treble)
                </span>
                <span className="flex items-center gap-1 text-emerald-400">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" /> Left Hand (Bass)
                </span>
              </div>
            </div>

            {/* 64 Chromatic Keys (MIDI 36 to 99) */}
            <div
              ref={keyboardRef}
              className="w-full max-w-5xl h-20 relative flex overflow-x-auto select-none bg-slate-900/90 rounded-lg p-1 border border-slate-800 shadow-inner"
            >
              {Array.from({ length: 64 }).map((_, idx) => {
                const midi = 36 + idx;
                const isBlack = [1, 3, 6, 8, 10].includes(midi % 12);
                const isActive = activeMidiNotes.has(midi);
                const isRH = midi >= 60;

                if (isBlack) {
                  return (
                    <button
                      key={midi}
                      type="button"
                      data-midi={midi}
                      aria-pressed={isActive}
                      onClick={() => {
                        audioSynthesizer.playNote(midi, 0.5, 0.85);
                        midiManager.sendNoteOn(midi, 0.85, 0.5);
                      }}
                      className={`
                        w-2.5 h-11 -mx-1.5 z-10 rounded-b transition-all cursor-pointer border
                        ${
                          isActive
                            ? isRH
                              ? 'bg-cyan-400 border-cyan-300 shadow-[0_0_8px_rgba(6,182,212,0.9)]'
                              : 'bg-emerald-400 border-emerald-300 shadow-[0_0_8px_rgba(16,185,129,0.9)]'
                            : 'bg-slate-950 border-slate-800 hover:bg-slate-800'
                        }
                      `}
                    />
                  );
                }

                return (
                  <button
                    key={midi}
                    type="button"
                    data-midi={midi}
                    aria-pressed={isActive}
                    onClick={() => {
                      audioSynthesizer.playNote(midi, 0.5, 0.85);
                      midiManager.sendNoteOn(midi, 0.85, 0.5);
                    }}
                    className={`
                      flex-1 h-16 rounded-b transition-all cursor-pointer border border-slate-700/60
                      ${
                        isActive
                          ? isRH
                            ? 'bg-gradient-to-t from-cyan-400 to-cyan-200 shadow-[0_0_10px_rgba(6,182,212,0.9)]'
                            : 'bg-gradient-to-t from-emerald-400 to-emerald-200 shadow-[0_0_10px_rgba(16,185,129,0.9)]'
                          : 'bg-slate-100 hover:bg-white'
                      }
                    `}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Playback Scrubber & Transport Bar */}
        <div className="px-6 py-3 border-t border-slate-800 bg-slate-950/90 flex flex-col gap-2">
          {/* Timeline Scrubber */}
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs font-bold text-cyan-400 w-11 tabular-nums">
              {formatTime(currentTime)}
            </span>
            <input
              type="range"
              min="0"
              max={Math.max(1, activeSong.duration)}
              step="0.05"
              value={currentTime}
              onChange={(e) => seekToTime(parseFloat(e.target.value))}
              className="flex-1 h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />
            <span className="font-mono text-xs text-slate-400 w-11 tabular-nums text-right">
              {formatTime(activeSong.duration)}
            </span>
          </div>

          {/* Transport Buttons */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRestart}
                className="p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                title="Restart from beginning"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => seekToMeasure(Math.max(1, currentMeasureIndex - 1))}
                className="p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                title="Previous Measure"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={togglePlay}
                className="px-5 py-2 text-xs font-bold rounded-xl bg-gradient-to-r from-cyan-400 to-sky-300 text-slate-950 hover:opacity-95 shadow-md transition-opacity cursor-pointer flex items-center gap-2"
              >
                {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
                <span>{isPlaying ? 'Pause' : 'Play Sheet'}</span>
              </button>

              <button
                type="button"
                onClick={() => seekToMeasure(Math.min(scoreData.totalMeasures, currentMeasureIndex + 1))}
                className="p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                title="Next Measure"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Loop Controls */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsLoopingActive((l) => !l)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                  isLoopingActive
                    ? 'bg-amber-950/60 border-amber-500 text-amber-300 shadow-sm'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
                title="Loop specified measure range"
              >
                <Repeat className="w-3.5 h-3.5" />
                <span>Loop M{loopRange.startM}–M{loopRange.endM}</span>
              </button>

              {isLoopingActive && (
                <div className="flex items-center gap-1 text-[11px] font-mono text-slate-400">
                  <input
                    type="number"
                    min="1"
                    max={scoreData.totalMeasures}
                    value={loopRange.startM}
                    onChange={(e) =>
                      setLoopRange((prev) => ({
                        ...prev,
                        startM: Math.max(1, parseInt(e.target.value, 10) || 1),
                      }))
                    }
                    className="w-12 px-1.5 py-0.5 bg-slate-900 border border-slate-700 rounded text-center text-white"
                  />
                  <span>to</span>
                  <input
                    type="number"
                    min={loopRange.startM}
                    max={scoreData.totalMeasures}
                    value={loopRange.endM}
                    onChange={(e) =>
                      setLoopRange((prev) => ({
                        ...prev,
                        endM: Math.min(scoreData.totalMeasures, parseInt(e.target.value, 10) || prev.startM),
                      }))
                    }
                    className="w-12 px-1.5 py-0.5 bg-slate-900 border border-slate-700 rounded text-center text-white"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
