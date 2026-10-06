import React, { useState, useEffect, useRef } from 'react';
import { SongData, KeyMode, SoundTimbre } from '../types/game';
import {
  parseSongNotation,
  parseSongJson,
  exportSongToJson,
  transposeNotation,
  shiftNotationOctaves,
} from '../utils/songParser';
import {
  CANON_IN_D_NOTATION,
  BRIGHTEST_STAR_NOTATION,
  RIVER_FLOWS_IN_YOU_NOTATION,
  GOLDEN_HOUR_NOTATION,
} from '../songs/preloadedSongs';
import { audioSynthesizer } from '../audio/PianoSynthesizer';
import { saveConvertedSheet } from '../utils/convertedSheets';
import {
  X,
  Play,
  Pause,
  Upload,
  Download,
  Save,
  FileText,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  FileImage,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Volume2,
  Music,
  Gem,
  Sliders,
  Keyboard,
} from 'lucide-react';

interface SongEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoadCustomSong: (song: SongData) => void;
  onConvertedSheetSaved?: (song: SongData) => void;
  onOpenSheetUpload: () => void;
  initialNotation?: string;
  initialKeyMode?: KeyMode;
}

const SAMPLE_CANON = `# Title: Canon in D (Theme)
# Artist: Johann Pachelbel
# BPM: 76
# TimeSignature: 4/4
# Difficulty: Normal

Measure 1:
RH: F#4:2.0 E4:2.0
LH: D3:2.0 A2:2.0

Measure 2:
RH: D4:2.0 C#4:2.0
LH: B2:2.0 F#2:2.0

Measure 3:
RH: B3:2.0 A3:2.0
LH: G2:2.0 D2:2.0

Measure 4:
RH: B3:2.0 C#4:2.0
LH: G2:2.0 A2:2.0

Measure 5:
RH: D5:1.0 C#5:1.0 B4:1.0 A4:1.0
LH: D3:2.0 A2:2.0

Measure 6:
RH: G4:1.0 F#4:1.0 G4:1.0 E4:1.0
LH: B2:2.0 F#2:2.0

Measure 7:
RH: F#4:1.0 D4:1.0 F#4:1.0 G4:1.0
LH: G2:2.0 D2:2.0

Measure 8:
RH: A4:1.0 F#4:1.0 G4:1.0 A4:1.0
LH: G2:2.0 A2:2.0

Measure 9:
RH: [D4,F#4,A4,D5]:4.0
LH: [D2,A2,D3]:4.0`;

const SAMPLE_TWINKLE = `# Title: Twinkle Twinkle Little Star
# Artist: W. A. Mozart / French Folk Song
# BPM: 108
# Difficulty: Easy

[C3,C4]:1.0 [C3,C4]:1.0 [G3,G4]:1.0 [G3,G4]:1.0 [A3,A4]:1.0 [A3,A4]:1.0 [G3,G4]:2.0
[F3,F4]:1.0 [F3,F4]:1.0 [E3,E4]:1.0 [E3,E4]:1.0 [D3,D4]:1.0 [D3,D4]:1.0 [C3,C4]:2.0
[G3,G4]:1.0 [G3,G4]:1.0 [F3,F4]:1.0 [F3,F4]:1.0 [E3,E4]:1.0 [E3,E4]:1.0 [D3,D4]:2.0
[C2,G2,C3,E4,G4,C5]:3.5`;

const SAMPLE_ODE = `# Title: Ode to Joy Theme
# Artist: Ludwig van Beethoven
# BPM: 116
# Difficulty: Easy

[C3,E4]:1.0 [C3,E4]:1.0 [D3,F4]:1.0 [E3,G4]:1.0 [E3,G4]:1.0 [D3,F4]:1.0 [C3,E4]:1.0 [B2,D4]:1.0
[A2,C4]:1.0 [A2,C4]:1.0 [B2,D4]:1.0 [C3,E4]:1.0 [C3,E4]:1.5 [B2,D4]:0.5 [B2,D4]:2.0
[C3,E4]:1.0 [C3,E4]:1.0 [D3,F4]:1.0 [E3,G4]:1.0 [E3,G4]:1.0 [D3,F4]:1.0 [C3,E4]:1.0 [B2,D4]:1.0
[A2,C4]:1.0 [A2,C4]:1.0 [B2,D4]:1.0 [C3,E4]:1.0 [B2,D4]:1.5 [A2,C4]:0.5 [A2,C4]:2.0`;

export const SongEditorModal: React.FC<SongEditorModalProps> = ({
  isOpen,
  onClose,
  onLoadCustomSong,
  onConvertedSheetSaved,
  onOpenSheetUpload,
  initialNotation,
  initialKeyMode = '64Key',
}) => {
  const [notationText, setNotationText] = useState<string>(initialNotation || SAMPLE_CANON);
  const [keyMode, setKeyMode] = useState<KeyMode>(initialKeyMode);
  const [parseErrors, setParseErrors] = useState<string[]>([]);
  const [parsedSongPreview, setParsedSongPreview] = useState<SongData | null>(null);

  // Key Adjustment & Transposition State
  const [transposeOffset, setTransposeOffset] = useState<number>(0);
  const [transpositionStatus, setTranspositionStatus] = useState<string | null>(null);

  // Audio Audition State
  const [isPlayingAudition, setIsPlayingAudition] = useState<boolean>(false);
  const [isSavingSheet, setIsSavingSheet] = useState<boolean>(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [currentTimbre, setCurrentTimbre] = useState<SoundTimbre>(audioSynthesizer.getTimbre());
  const auditionTimersRef = useRef<NodeJS.Timeout[]>([]);

  useEffect(() => {
    if (initialKeyMode) {
      setKeyMode(initialKeyMode);
    }
  }, [initialKeyMode, isOpen]);

  useEffect(() => {
    if (initialNotation) {
      setNotationText(initialNotation);
      setTransposeOffset(0);
      setTranspositionStatus(null);
    }
  }, [initialNotation]);

  const handleSelectKeyMode = (newMode: KeyMode) => {
    setKeyMode(newMode);
    stopAuditionAudio();
    const parsed = parseSongNotation(notationText, newMode);
    setParseErrors(parsed.errors);
    setParsedSongPreview(parsed.song);
  };

  useEffect(() => {
    setCurrentTimbre(audioSynthesizer.getTimbre());
  }, [isOpen]);

  const stopAuditionAudio = () => {
    auditionTimersRef.current.forEach((t) => clearTimeout(t));
    auditionTimersRef.current = [];
    setIsPlayingAudition(false);
  };

  const handleClose = () => {
    stopAuditionAudio();
    onClose();
  };

  if (!isOpen) return null;

  const handleVerify = () => {
    const trimmed = notationText.trim();
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      const result = parseSongJson(trimmed);
      setParseErrors(result.errors);
      setParsedSongPreview(result.song);
      return result.song;
    }

    const result = parseSongNotation(notationText, keyMode, 100);
    setParseErrors(result.errors);
    setParsedSongPreview(result.song);
    return result.song;
  };

  const handleSaveSheet = async (): Promise<SongData | null> => {
    const song = handleVerify();
    if (!song || song.notes.length === 0) {
      setSaveMessage(null);
      if (song && song.notes.length === 0) {
        setParseErrors(['No playable notes to save. Use tokens such as C4:1.0 or RH: Bb4:1.0.']);
      }
      return null;
    }
    setIsSavingSheet(true);
    setSaveMessage(null);
    try {
      const saved = await saveConvertedSheet(notationText, song.title);
      if (!saved) {
        setParseErrors(['No playable notes to save. Use tokens such as C4:1.0 or RH: Bb4:1.0.']);
        return null;
      }
      onConvertedSheetSaved?.(saved);
      setSaveMessage(`Saved “${saved.title}” to converted-sheets.`);
      return saved;
    } catch (err: any) {
      setParseErrors([err.message || 'Could not save the sheet.']);
      return null;
    } finally {
      setIsSavingSheet(false);
    }
  };

  const handlePlayNow = async () => {
    stopAuditionAudio();
    const saved = await handleSaveSheet();
    if (!saved) return;
    onLoadCustomSong(saved);
    onClose();
  };

  /**
   * Adjust key pitch by semitone delta (+1, -1)
   */
  const handleTranspose = (semitones: number) => {
    stopAuditionAudio();
    const updated = transposeNotation(notationText, semitones);
    setNotationText(updated);
    const newOffset = transposeOffset + semitones;
    setTransposeOffset(newOffset);

    const sign = newOffset > 0 ? `+${newOffset}` : `${newOffset}`;
    setTranspositionStatus(
      semitones > 0
        ? `Key raised +${semitones} semitone (${sign} total)`
        : `Key lowered ${semitones} semitone (${sign} total)`
    );

    // Auto-parse & verify new pitch range
    const parsed = parseSongNotation(updated, keyMode);
    setParseErrors(parsed.errors);
    setParsedSongPreview(parsed.song);

    // Audition the new key root note
    audioSynthesizer.init();
    if (parsed.song && parsed.song.notes.length > 0) {
      audioSynthesizer.playNote(parsed.song.notes[0].midi, 0.45, 0.85);
    }
  };

  /**
   * Shift octave up or down (+1, -1 octave = ±12 semitones)
   */
  const handleOctaveShift = (octaveDelta: number) => {
    stopAuditionAudio();
    const updated = shiftNotationOctaves(notationText, octaveDelta);
    setNotationText(updated);
    const semitoneChange = octaveDelta * 12;
    const newOffset = transposeOffset + semitoneChange;
    setTransposeOffset(newOffset);

    setTranspositionStatus(
      octaveDelta > 0
        ? `Shifted up 1 Octave (8va ↑)`
        : `Shifted down 1 Octave (8va ↓)`
    );

    const parsed = parseSongNotation(updated, keyMode);
    setParseErrors(parsed.errors);
    setParsedSongPreview(parsed.song);

    audioSynthesizer.init();
    if (parsed.song && parsed.song.notes.length > 0) {
      audioSynthesizer.playNote(parsed.song.notes[0].midi, 0.45, 0.85);
    }
  };

  /**
   * Reset key pitch to original 0
   */
  const handleResetKey = () => {
    stopAuditionAudio();
    if (transposeOffset === 0) return;
    const updated = transposeNotation(notationText, -transposeOffset);
    setNotationText(updated);
    setTransposeOffset(0);
    setTranspositionStatus('Reset to original key (0 semitones)');

    const parsed = parseSongNotation(updated, keyMode);
    setParseErrors(parsed.errors);
    setParsedSongPreview(parsed.song);

    audioSynthesizer.init();
    if (parsed.song && parsed.song.notes.length > 0) {
      audioSynthesizer.playNote(parsed.song.notes[0].midi, 0.45, 0.85);
    }
  };

  /**
   * Play / Stop Audio Audition inside the Song Studio
   */
  const handleToggleAudition = () => {
    if (isPlayingAudition) {
      stopAuditionAudio();
      return;
    }

    const parsed = parseSongNotation(notationText, keyMode);
    if (!parsed.song || parsed.song.notes.length === 0) {
      setParseErrors(parsed.errors.length ? parsed.errors : ['No playable notes to audition.']);
      return;
    }

    setIsPlayingAudition(true);
    audioSynthesizer.init();

    // Play first 36 notes to audition transposed key & harmony
    const notesToPlay = parsed.song.notes.slice(0, 36);
    const startBase = notesToPlay[0].time;

    notesToPlay.forEach((n) => {
      const delayMs = (n.time - startBase) * 1000;
      const timer = setTimeout(() => {
        audioSynthesizer.playNote(n.midi, Math.min(n.duration, 0.85), 0.85);
      }, delayMs);
      auditionTimersRef.current.push(timer);
    });

    const totalDurationMs =
      ((notesToPlay[notesToPlay.length - 1]?.time || 2) - startBase + 1.2) * 1000;
    const endTimer = setTimeout(() => {
      setIsPlayingAudition(false);
    }, totalDurationMs);
    auditionTimersRef.current.push(endTimer);
  };

  /**
   * Change Timbre on the fly
   */
  const handleTimbreSelect = (timbre: SoundTimbre) => {
    audioSynthesizer.setTimbre(timbre);
    setCurrentTimbre(timbre);
    audioSynthesizer.playNote(timbre === 'crystal_music' ? 'E5' : 'C4', 0.5, 0.85);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    stopAuditionAudio();
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        setNotationText(content);
        setTransposeOffset(0);
        setTranspositionStatus(null);
        if (content.trim().startsWith('{')) {
          const res = parseSongJson(content);
          if (res.song?.keyMode) {
            setKeyMode(res.song.keyMode);
          }
          setParseErrors(res.errors);
          setParsedSongPreview(res.song);
        } else {
          let detectedMode = keyMode;
          const kmMatch = content.match(/^[#/]+\s*(?:keymode|keys|mode)\s*[:=]\s*(.+)$/im);
          if (kmMatch) {
            const cleanVal = kmMatch[1].trim().toLowerCase();
            if (cleanVal.includes('64')) detectedMode = '64Key';
            else if (cleanVal.includes('28')) detectedMode = '28Key';
            else if (cleanVal.includes('14')) detectedMode = '14Key';
            else if (cleanVal.includes('8')) detectedMode = '8Key';
            else if (cleanVal.includes('7')) detectedMode = '7Key';
            setKeyMode(detectedMode);
          }
          const res = parseSongNotation(content, detectedMode);
          setParseErrors(res.errors);
          setParsedSongPreview(res.song);
        }
      }
    };
    reader.readAsText(file);
  };

  const handleExportJson = () => {
    const song = handleVerify();
    if (!song) return;

    const json = exportSongToJson(song);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${song.title.toLowerCase().replace(/\s+/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/90">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-100 font-display">Song Studio</h2>
              <span className="text-xs px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-800/60 font-semibold">
                {keyMode === '64Key'
                  ? '64-Key Chromatic Roll (C2–D#7)'
                  : keyMode === '28Key'
                  ? '28-Key Piano Roll (C2–B5)'
                  : `${keyMode} Layout`}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Compose, edit dual-staff measures, adjust pitch key up/down & audition with authentic timbres
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            aria-label="Close song studio"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Code / Notation Editor & Key Adjust Controls */}
          <div className="lg:col-span-7 flex flex-col gap-3">
            {/* Presets & External Sheet Upload */}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950/40 p-2.5 rounded-xl border border-slate-800/70">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    handleClose();
                    onOpenSheetUpload();
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-cyan-300 bg-cyan-950/70 border border-cyan-700/80 hover:bg-cyan-900/60 rounded-lg transition-colors cursor-pointer"
                >
                  <FileImage className="w-3.5 h-3.5" />
                  <span>Upload & Convert Sheet</span>
                </button>

                {/* Key Mode Selector */}
                <div
                  className="flex items-center bg-slate-900 border border-slate-800 rounded-lg p-0.5"
                  title="Target Keyboard Mode"
                >
                  {(['64Key', '28Key', '14Key', '7Key'] as const).map((km) => (
                    <button
                      key={km}
                      type="button"
                      onClick={() => handleSelectKeyMode(km)}
                      className={`px-2 py-1 rounded text-xs font-semibold transition-all cursor-pointer ${
                        keyMode === km
                          ? 'bg-cyan-500 text-slate-950 font-bold shadow-sm'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {km === '64Key' ? '64K' : km === '28Key' ? '28K' : km.replace('Key', 'K')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] font-semibold text-slate-400 mr-1">Presets:</span>
                <button
                  type="button"
                  onClick={() => {
                    stopAuditionAudio();
                    setNotationText(CANON_IN_D_NOTATION);
                    setKeyMode('64Key');
                    setTransposeOffset(0);
                    setTranspositionStatus(null);
                  }}
                  className="px-2 py-1 text-xs font-bold text-cyan-300 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/40 rounded-lg transition-colors cursor-pointer"
                  title="Pachelbel Canon in D - Masterpiece Full Version (64 Keys)"
                >
                  Canon 64K
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopAuditionAudio();
                    setNotationText(BRIGHTEST_STAR_NOTATION);
                    setTransposeOffset(0);
                    setTranspositionStatus(null);
                  }}
                  className="px-2 py-1 text-xs font-medium text-cyan-300 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 rounded-lg transition-colors cursor-pointer"
                  title="夜空中最亮的星 (Escape Plan) - Full Score"
                >
                  最亮的星
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopAuditionAudio();
                    setNotationText(RIVER_FLOWS_IN_YOU_NOTATION);
                    setTransposeOffset(0);
                    setTranspositionStatus(null);
                  }}
                  className="px-2 py-1 text-xs font-medium text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 rounded-lg transition-colors cursor-pointer"
                >
                  River Flows
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopAuditionAudio();
                    setNotationText(GOLDEN_HOUR_NOTATION);
                    setTransposeOffset(0);
                    setTranspositionStatus(null);
                  }}
                  className="px-2 py-1 text-xs font-medium text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 rounded-lg transition-colors cursor-pointer"
                >
                  Golden Hour
                </button>
              </div>
            </div>

            {/* KEY ADJUSTMENT & AUDITION TOOLBAR */}
            <div className="bg-slate-950 border border-slate-800 p-3 rounded-xl flex flex-wrap items-center justify-between gap-3 shadow-inner">
              {/* Pitch Transpose Buttons */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] font-semibold text-slate-300 flex items-center gap-1 mr-1">
                  <Sliders className="w-3.5 h-3.5 text-cyan-400" />
                  Key:
                </span>

                <button
                  type="button"
                  onClick={() => handleTranspose(-1)}
                  className="px-2.5 py-1 text-xs font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 hover:text-white border border-slate-700 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                  title="Transpose down 1 semitone (half step)"
                >
                  <ArrowDown className="w-3 h-3 text-cyan-400" />
                  <span>Key Down (♭ -1)</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleTranspose(1)}
                  className="px-2.5 py-1 text-xs font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 hover:text-white border border-slate-700 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                  title="Transpose up 1 semitone (half step)"
                >
                  <ArrowUp className="w-3 h-3 text-cyan-400" />
                  <span>Key Up (♯ +1)</span>
                </button>

                <div className="h-4 w-px bg-slate-800 mx-1 hidden sm:block" />

                <button
                  type="button"
                  onClick={() => handleOctaveShift(-1)}
                  className="px-2 py-1 text-[11px] font-medium text-slate-400 hover:text-slate-200 bg-slate-850 hover:bg-slate-800 border border-slate-800 rounded-lg transition-colors cursor-pointer"
                  title="Shift all notes down 1 octave"
                >
                  8va ↓
                </button>

                <button
                  type="button"
                  onClick={() => handleOctaveShift(1)}
                  className="px-2 py-1 text-[11px] font-medium text-slate-400 hover:text-slate-200 bg-slate-850 hover:bg-slate-800 border border-slate-800 rounded-lg transition-colors cursor-pointer"
                  title="Shift all notes up 1 octave"
                >
                  8va ↑
                </button>

                {transposeOffset !== 0 && (
                  <button
                    type="button"
                    onClick={handleResetKey}
                    className="p-1 text-slate-400 hover:text-amber-300 rounded hover:bg-slate-800 transition-colors cursor-pointer"
                    title="Reset key to original"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}

                {/* Transposition Badge */}
                <span
                  className={`
                    text-[11px] font-mono font-bold px-2 py-0.5 rounded-md ml-1
                    ${
                      transposeOffset === 0
                        ? 'bg-slate-850 text-slate-400 border border-slate-800'
                        : transposeOffset > 0
                        ? 'bg-cyan-950 text-cyan-300 border border-cyan-800/80 shadow-sm'
                        : 'bg-indigo-950 text-indigo-300 border border-indigo-800/80 shadow-sm'
                    }
                  `}
                >
                  {transposeOffset === 0 ? 'Original (0)' : `${transposeOffset > 0 ? '+' : ''}${transposeOffset} st`}
                </span>
              </div>

              {/* Audition Play Button */}
              <button
                type="button"
                onClick={handleToggleAudition}
                className={`
                  flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap
                  ${
                    isPlayingAudition
                      ? 'bg-rose-500 text-white animate-pulse shadow-md'
                      : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 hover:bg-cyan-500/30'
                  }
                `}
                title="Audition current score with synthesizer"
              >
                {isPlayingAudition ? (
                  <>
                    <Pause className="w-3.5 h-3.5 fill-current" />
                    <span>Stop Audition</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Audition Key</span>
                  </>
                )}
              </button>
            </div>

            {/* Quick Timbre Bar in Studio */}
            <div className="flex items-center justify-between text-xs px-1">
              <span className="text-slate-400 text-[11px]">Timbre for Audition & Play:</span>
              <div className="flex items-center gap-1 overflow-x-auto">
                {[
                  { id: 'grand_piano', label: 'Grand Piano' },
                  { id: 'stage_keyboard', label: '64-Key Digital' },
                  { id: 'crystal_music', label: 'Crystal Music', isCrystal: true },
                  { id: 'warm_piano', label: 'Warm Upright' },
                  { id: 'rhodes', label: 'Rhodes' },
                ].map((t) => {
                  const active = currentTimbre === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => handleTimbreSelect(t.id as SoundTimbre)}
                      className={`
                        px-2 py-0.5 text-[11px] rounded transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1
                        ${
                          active
                            ? t.isCrystal
                              ? 'bg-cyan-500 text-slate-950 font-bold shadow-sm'
                              : 'bg-slate-700 text-white font-semibold'
                            : t.isCrystal
                            ? 'text-cyan-300 hover:bg-cyan-950/40 border border-cyan-800/50'
                            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                        }
                      `}
                    >
                      {t.isCrystal && <Gem className="w-2.5 h-2.5" />}
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live Transposition Feedback Toast */}
            {transpositionStatus && (
              <div className="px-3 py-1.5 bg-cyan-950/40 border border-cyan-800/50 rounded-lg text-xs text-cyan-300 flex items-center justify-between">
                <span>{transpositionStatus}</span>
                <button
                  type="button"
                  onClick={() => setTranspositionStatus(null)}
                  className="text-cyan-400 hover:text-cyan-200 p-0.5"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}

            {/* Editor Textarea */}
            <div className="relative flex-1 min-h-[300px] flex flex-col">
              <textarea
                value={notationText}
                onChange={(e) => {
                  setNotationText(e.target.value);
                  setTranspositionStatus(null);
                }}
                placeholder="# Enter song directives and notes (e.g. Measure 1: RH: ... LH: ...)"
                className="w-full h-full min-h-[300px] p-3.5 bg-slate-950 border border-slate-800 rounded-xl font-mono text-xs text-slate-200 focus:outline-none focus:border-cyan-500/80 resize-none selection:bg-cyan-500/30 leading-relaxed"
                spellCheck={false}
              />
            </div>

            {/* Validation message */}
            {parseErrors.length > 0 ? (
              <div className="p-3 bg-rose-950/40 border border-rose-800/60 rounded-xl text-xs text-rose-300 space-y-1">
                <div className="flex items-center gap-1.5 font-semibold text-rose-200">
                  <AlertCircle className="w-4 h-4 text-rose-400" />
                  <span>Syntax Issue Detected</span>
                </div>
                {parseErrors.map((err, i) => (
                  <p key={i} className="pl-5 text-rose-300/90 font-mono">
                    {err}
                  </p>
                ))}
              </div>
            ) : parsedSongPreview ? (
              <div className="p-3 bg-emerald-950/30 border border-emerald-800/50 rounded-xl flex items-center justify-between text-xs text-emerald-300">
                <div className="flex items-center gap-2 flex-wrap">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="font-semibold">Ready to play:</span>
                  <span className="font-mono tabular-nums">{parsedSongPreview.notes.length} notes</span>
                  <span>·</span>
                  <span className="font-mono tabular-nums">{parsedSongPreview.bpm} BPM</span>
                  <span>·</span>
                  <span className="font-mono tabular-nums">~{Math.round(parsedSongPreview.duration)}s</span>
                  <span>·</span>
                  <span className="font-mono text-cyan-300">
                    {parsedSongPreview.keyMode === '64Key' ? '64-Key Chromatic' : `${parsedSongPreview.keyMode} Layout`}
                  </span>
                  {transposeOffset !== 0 && (
                    <span className="text-amber-300 font-semibold font-mono">
                      (Key {transposeOffset > 0 ? `+${transposeOffset}` : transposeOffset})
                    </span>
                  )}
                </div>
              </div>
            ) : null}

            {saveMessage && (
              <div className="px-3 py-1.5 bg-emerald-950/40 border border-emerald-800/50 rounded-lg text-xs text-emerald-300">
                {saveMessage}
              </div>
            )}

            {/* Action Bar */}
            <div className="flex items-center gap-3 pt-2">
              <label className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-750 border border-slate-700/80 rounded-xl transition-colors cursor-pointer whitespace-nowrap">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload File</span>
                <input
                  type="file"
                  accept=".txt,.json"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={handleExportJson}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-750 border border-slate-700/80 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export JSON</span>
              </button>

              <button
                type="button"
                onClick={handleSaveSheet}
                disabled={isSavingSheet}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-750 border border-slate-700/80 rounded-xl transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 ml-auto"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isSavingSheet ? 'Saving...' : 'Save Sheet'}</span>
              </button>

              <button
                type="button"
                onClick={handleVerify}
                className="px-4 py-2 text-xs font-medium text-cyan-300 bg-cyan-950/60 hover:bg-cyan-900/60 border border-cyan-800/80 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              >
                Verify
              </button>

              <button
                type="button"
                onClick={handlePlayNow}
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-slate-950 bg-gradient-to-r from-cyan-400 to-sky-300 hover:opacity-95 rounded-xl shadow transition-opacity cursor-pointer whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Load & Play ({keyMode === '64Key' ? '64K' : keyMode.replace('Key', 'K')})</span>
              </button>
            </div>
          </div>

          {/* Right Column: 64-Key & 28-Key Notation Reference & Guide */}
          <div className="lg:col-span-5 bg-slate-950/60 border border-slate-800/80 rounded-xl p-4 flex flex-col gap-4 text-xs">
            <div>
              <h3 className="font-bold text-slate-200 text-sm font-display flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-cyan-400" />
                <span>64-Key & 28-Key Piano Syntax</span>
              </h3>
              <p className="text-slate-400 mt-1 leading-relaxed">
                Supports polyphony, chords, and dual staff across 64 chromatic keys (C2 to D#7) or 28 diatonic keys (C2 to B5).
              </p>
            </div>

            <div className="space-y-3 font-mono">
              <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800">
                <div className="font-semibold text-cyan-300 mb-1">1. Dual-Staff Measures (RH & LH)</div>
                <div className="text-slate-400 text-[11px] leading-relaxed">
                  Measure 1:<br />
                  RH: E4:0.5 G4:0.5 C5:1.0<br />
                  LH: C3:2.0<br />
                  <span className="text-slate-500">// Right & Left hands play simultaneously!</span>
                </div>
              </div>

              <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800">
                <div className="font-semibold text-cyan-300 mb-1">2. 64-Key Chromatic Pitch Range</div>
                <div className="text-slate-400 text-[11px] leading-relaxed">
                  C2, C#2, D2 ... C4 (Mid C) ... B5, C6, D#7<br />
                  <span className="text-cyan-300 font-bold"># KeyMode: 64Key</span><br />
                  <span className="text-slate-500">// Maps 64 chromatic semitones to individual lanes</span>
                </div>
              </div>

              <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800">
                <div className="font-semibold text-cyan-300 mb-1">3. Key Adjustment / Transposition</div>
                <div className="text-slate-400 text-[11px] leading-relaxed">
                  Use <span className="text-cyan-300 font-bold">Key Up (♯ +1)</span> or <span className="text-cyan-300 font-bold">Key Down (♭ -1)</span> to transpose without rewriting notes!
                </div>
              </div>

              <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800">
                <div className="font-semibold text-cyan-300 mb-1">4. Polyphonic Chords & Rests</div>
                <div className="text-slate-400 text-[11px] leading-relaxed">
                  [D2,F#4,A4]:2.0 R:1.0<br />
                  <span className="text-slate-500">// Chords in brackets, rests denoted by R:&lt;dur&gt;</span>
                </div>
              </div>
            </div>

            <div className="mt-auto p-3 bg-cyan-950/30 border border-cyan-800/40 rounded-xl text-cyan-300/90 text-[11px] leading-relaxed">
              <span className="font-bold flex items-center gap-1 text-cyan-300 mb-0.5">
                <Gem className="w-3.5 h-3.5 text-cyan-400" /> Crystal Music Available
              </span>
              Switch timbre to <strong>Crystal Music</strong> to hear your arrangement chime with pure quartz crystal bell resonance!
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
