import React, { useState, useRef, useEffect } from 'react';
import { SongData, KeyMode } from '../types/game';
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
import {
  convertSheetImage,
  convertMusicXml,
  convertAbcNotation,
  convertMidiFile,
  SheetConversionResult,
  SheetAiProvider,
} from '../utils/sheetConverter';
import { saveConvertedSheet } from '../utils/convertedSheets';
import {
  X,
  Upload,
  FileImage,
  FileText,
  Music,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Play,
  Pause,
  Download,
  Save,
  FileCode,
  Volume2,
  ArrowUpDown,
  HelpCircle,
  Sliders,
  Layers,
  Keyboard,
  Info,
  Eye,
  EyeOff,
} from 'lucide-react';

interface PianoSheetUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoadSong: (song: SongData) => void;
  onOpenSongStudioWithNotation: (notation: string, keyMode?: KeyMode) => void;
  onOpenSheetPlayerWithSong?: (song: SongData, originalUrl?: string | null) => void;
  onConvertedSheetSaved?: (song: SongData) => void;
  initialKeyMode?: KeyMode;
}

const PROVIDER_STORAGE_KEY = 'o2piano-sheet-ai-provider';
const GEMINI_KEY_STORAGE = 'o2piano-gemini-api-key';
const CODEX_KEY_STORAGE = 'o2piano-codex-api-key';

function readStored(key: string): string {
  try {
    return localStorage.getItem(key) || '';
  } catch {
    return '';
  }
}

function readStoredProvider(): SheetAiProvider {
  return readStored(PROVIDER_STORAGE_KEY) === 'codex' ? 'codex' : 'gemini';
}

const SAMPLE_SHEET_PRESETS = [
  {
    id: 'canon_in_d_masterpiece',
    title: 'Canon in D (Masterpiece Full)',
    composer: 'Johann Pachelbel',
    description: 'Complete 21-measure masterpiece with grand walking bass, syncopations, and 16th-note cascades across 64 keys.',
    notation: CANON_IN_D_NOTATION,
    recommendedKeyMode: '64Key' as KeyMode,
  },
  {
    id: 'brightest_star',
    title: '夜空中最亮的星 (Full Score)',
    composer: '逃跑计划 (Escape Plan)',
    description: 'Featured 3-page piano sheet in Bb Major with deep Bb2 ground bass & soaring emotional chorus melody.',
    notation: BRIGHTEST_STAR_NOTATION,
    recommendedKeyMode: '64Key' as KeyMode,
  },
  {
    id: 'river_flows_in_you',
    title: 'River Flows in You',
    composer: 'Yiruma (李闰珉)',
    description: 'Iconic lyrical piano classic with flowing A Major arpeggios and beloved singing melody.',
    notation: RIVER_FLOWS_IN_YOU_NOTATION,
    recommendedKeyMode: '28Key' as KeyMode,
  },
  {
    id: 'golden_hour',
    title: 'Golden Hour (JVKE)',
    composer: 'JVKE',
    description: 'Viral pop smash with shimmering rapid arpeggios and deep bass impacts across 4+ octaves.',
    notation: GOLDEN_HOUR_NOTATION,
    recommendedKeyMode: '64Key' as KeyMode,
  },
];

export const PianoSheetUploadModal: React.FC<PianoSheetUploadModalProps> = ({
  isOpen,
  onClose,
  onLoadSong,
  onOpenSongStudioWithNotation,
  onOpenSheetPlayerWithSong,
  onConvertedSheetSaved,
  initialKeyMode = '64Key',
}) => {
  const [targetKeyMode, setTargetKeyMode] = useState<KeyMode>(initialKeyMode);
  const [sheetProvider, setSheetProvider] = useState<SheetAiProvider>(readStoredProvider);
  const [geminiApiKey, setGeminiApiKey] = useState(() => readStored(GEMINI_KEY_STORAGE));
  const [codexApiKey, setCodexApiKey] = useState(() => readStored(CODEX_KEY_STORAGE));
  const [showApiKey, setShowApiKey] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [processStep, setProcessStep] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [convertedResult, setConvertedResult] = useState<SheetConversionResult | null>(null);
  const [editableNotation, setEditableNotation] = useState<string>('');
  const [isPlayingPreview, setIsPlayingPreview] = useState<boolean>(false);
  const [sheetSaveMessage, setSheetSaveMessage] = useState<string | null>(null);
  const previewTimerRef = useRef<NodeJS.Timeout[]>([]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (initialKeyMode) {
      setTargetKeyMode(initialKeyMode);
    }
  }, [initialKeyMode, isOpen]);

  useEffect(() => {
    try {
      localStorage.setItem(PROVIDER_STORAGE_KEY, sheetProvider);
      localStorage.setItem(GEMINI_KEY_STORAGE, geminiApiKey);
      localStorage.setItem(CODEX_KEY_STORAGE, codexApiKey);
    } catch {
      // Storage can be unavailable in private browsing.
    }
  }, [sheetProvider, geminiApiKey, codexApiKey]);

  if (!isOpen) return null;

  const stopPreviewAudio = () => {
    previewTimerRef.current.forEach((t) => clearTimeout(t));
    previewTimerRef.current = [];
    setIsPlayingPreview(false);
  };

  const handleClose = () => {
    stopPreviewAudio();
    onClose();
  };

  const handleFileChange = (file: File) => {
    stopPreviewAudio();
    setSelectedFile(file);
    setErrorMessage(null);
    setConvertedResult(null);

    if (file.type.startsWith('image/')) {
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    } else {
      setPreviewUrl(null);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  const handleSelectTargetKeyMode = (newMode: KeyMode) => {
    setTargetKeyMode(newMode);
    stopPreviewAudio();
    if (editableNotation) {
      // Keep KeyMode directive synchronized with user selection
      let updatedNotation = editableNotation;
      if (/#\s*KeyMode\s*:\s*[A-Za-z0-9]+/i.test(updatedNotation)) {
        updatedNotation = updatedNotation.replace(/#\s*KeyMode\s*:\s*[A-Za-z0-9]+/i, `# KeyMode: ${newMode}`);
      } else {
        updatedNotation = `# KeyMode: ${newMode}\n` + updatedNotation;
      }
      setEditableNotation(updatedNotation);
    }
  };

  const storeConvertedSheet = async (notation: string, title?: string) => {
    const parsed = parseSongNotation(notation, targetKeyMode);
    if (!parsed.song || parsed.song.notes.length === 0) {
      setSheetSaveMessage(null);
      setErrorMessage('Add playable notes such as C4:1.0 or RH: Bb4:1.0 before saving.');
      return;
    }
    try {
      const saved = await saveConvertedSheet(notation, title || parsed.song.title);
      if (saved) {
        onConvertedSheetSaved?.(saved);
        setSheetSaveMessage(`Saved “${saved.title}” to converted-sheets.`);
        setErrorMessage(null);
      }
    } catch (err: any) {
      setSheetSaveMessage(null);
      setErrorMessage(err.message || 'The sheet could not be saved.');
    }
  };

  const handleConvert = async () => {
    if (!selectedFile) return;

    stopPreviewAudio();
    setIsProcessing(true);
    setErrorMessage(null);
    setConvertedResult(null);

    const fileName = selectedFile.name.toLowerCase();
    let notationToStore = '';
    let titleToStore: string | undefined;

    try {
      if (fileName.endsWith('.musicxml') || fileName.endsWith('.xml')) {
        setProcessStep(
          targetKeyMode === '64Key'
            ? 'Parsing MusicXML staves, clefs & note durations across 64 chromatic keys...'
            : `Parsing MusicXML staves for ${targetKeyMode} layout...`
        );
        const text = await selectedFile.text();
        const result = convertMusicXml(text, targetKeyMode);
        if (result.error) throw new Error(result.error);
        setConvertedResult(result);
        setEditableNotation(result.notation);
        notationToStore = result.notation;
        titleToStore = result.title;
      } else if (fileName.endsWith('.abc')) {
        setProcessStep(`Parsing ABC notation tunes and measures for ${targetKeyMode}...`);
        const text = await selectedFile.text();
        const result = convertAbcNotation(text, targetKeyMode);
        if (result.error) throw new Error(result.error);
        setConvertedResult(result);
        setEditableNotation(result.notation);
        notationToStore = result.notation;
        titleToStore = result.title;
      } else if (fileName.endsWith('.mid') || fileName.endsWith('.midi')) {
        setProcessStep(
          targetKeyMode === '64Key'
            ? 'Extracting polyphonic MIDI tracks & mapping to 64 chromatic keys (C2 to D#7)...'
            : `Extracting polyphonic MIDI tracks for ${targetKeyMode} layout...`
        );
        const buffer = await selectedFile.arrayBuffer();
        const result = convertMidiFile(buffer, targetKeyMode);
        if (result.error) throw new Error(result.error);
        setConvertedResult(result);
        setEditableNotation(result.notation);
        notationToStore = result.notation;
        titleToStore = result.title;
      } else if (fileName.endsWith('.json')) {
        setProcessStep('Parsing JSON song structure...');
        const text = await selectedFile.text();
        const parsed = parseSongJson(text);
        if (parsed.errors.length) throw new Error(parsed.errors.join('; '));
        if (parsed.song) {
          const res: SheetConversionResult = {
            notation: parsed.song.rawNotation || exportSongToJson(parsed.song),
            sourceType: 'text',
            title: parsed.song.title,
            artist: parsed.song.artist,
            bpm: parsed.song.bpm,
            noteCount: parsed.song.notes.length,
            analysis: `Imported JSON song (${parsed.song.notes.length} notes, ${parsed.song.keyMode} layout).`,
          };
          setConvertedResult(res);
          setEditableNotation(res.notation);
          notationToStore = res.notation;
          titleToStore = res.title;
        }
      } else if (fileName.endsWith('.txt')) {
        setProcessStep(`Parsing song notation for ${targetKeyMode}...`);
        const text = await selectedFile.text();
        const parsed = parseSongNotation(text, targetKeyMode);
        if (parsed.errors.length && !parsed.song) throw new Error(parsed.errors.join('; '));
        const res: SheetConversionResult = {
          notation: text,
          sourceType: 'text',
          title: parsed.song?.title || selectedFile.name.replace(/\.txt$/i, ''),
          artist: parsed.song?.artist || 'Custom Sheet',
          bpm: parsed.song?.bpm,
          noteCount: parsed.song?.notes.length,
          analysis: `Imported Text notation (${parsed.song?.notes.length || 0} notes).`,
        };
        setConvertedResult(res);
        setEditableNotation(text);
        notationToStore = text;
        titleToStore = res.title;
      } else {
        // Image or PDF sheet music
        setProcessStep('Step 1/3: Reading Grand Staves (Treble & Bass clefs)...');
        await new Promise((r) => setTimeout(r, 250));

        const engineName = sheetProvider === 'codex' ? 'Codex' : 'Gemini';
        setProcessStep(`Step 2/3: ${engineName} is reading the key signature, clefs, and noteheads...`);
        const activeApiKey = sheetProvider === 'codex' ? codexApiKey : geminiApiKey;
        const result = await convertSheetImage(
          selectedFile,
          selectedFile.name,
          targetKeyMode,
          sheetProvider,
          activeApiKey
        );

        setProcessStep(
          targetKeyMode === '64Key'
            ? 'Step 3/3: Transcribing polyphonic measures across 64 chromatic keys (C2 to D#7)...'
            : `Step 3/3: Transcribing polyphonic measures across ${targetKeyMode} layout...`
        );
        setConvertedResult(result);
        setEditableNotation(result.notation);
        notationToStore = result.notation;
        titleToStore = result.title;
      }

      if (notationToStore) {
        setProcessStep('Saving converted sheet...');
        await storeConvertedSheet(notationToStore, titleToStore);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to convert piano sheet music.');
    } finally {
      setIsProcessing(false);
      setProcessStep('');
    }
  };

  const handleLoadSampleSheet = (preset: typeof SAMPLE_SHEET_PRESETS[0]) => {
    stopPreviewAudio();
    setSelectedFile(null);
    setPreviewUrl(null);
    setErrorMessage(null);
    if (preset.recommendedKeyMode) {
      setTargetKeyMode(preset.recommendedKeyMode);
    }
    const res: SheetConversionResult = {
      notation: preset.notation,
      sourceType: 'text',
      title: preset.title,
      artist: preset.composer,
      analysis: `Selected Preset: ${preset.title}\n${preset.description}\nOptimized for ${preset.recommendedKeyMode || targetKeyMode} layout.`,
    };
    setConvertedResult(res);
    setEditableNotation(preset.notation);
  };

  const handlePlayAudioPreview = () => {
    if (isPlayingPreview) {
      stopPreviewAudio();
      return;
    }

    const parsed = parseSongNotation(editableNotation, targetKeyMode);
    if (!parsed.song || parsed.song.notes.length === 0) {
      setErrorMessage('No notes to preview.');
      return;
    }

    setIsPlayingPreview(true);
    audioSynthesizer.init();

    // Play first 36 notes to audition accuracy
    const previewNotes = parsed.song.notes.slice(0, 36);
    const baseTime = previewNotes[0].time;

    previewNotes.forEach((n) => {
      const delayMs = (n.time - baseTime) * 1000;
      const timer = setTimeout(() => {
        audioSynthesizer.playNote(n.midi, Math.min(n.duration, 0.8), 0.85);
      }, delayMs);
      previewTimerRef.current.push(timer);
    });

    const totalDurationMs =
      ((previewNotes[previewNotes.length - 1]?.time || 3) - baseTime + 1.2) * 1000;
    const endTimer = setTimeout(() => {
      setIsPlayingPreview(false);
    }, totalDurationMs);
    previewTimerRef.current.push(endTimer);
  };

  const handleTranspose = (semitoneDelta: number) => {
    const transposed = transposeNotation(editableNotation, semitoneDelta);
    setEditableNotation(transposed);
  };

  const handleOctaveShift = (shiftDelta: number) => {
    const shifted = shiftNotationOctaves(editableNotation, shiftDelta);
    setEditableNotation(shifted);
  };

  const handlePlayNow = async () => {
    stopPreviewAudio();
    const parsed = parseSongNotation(editableNotation, targetKeyMode);
    if (parsed.song) {
      await storeConvertedSheet(editableNotation, parsed.song.title);
      onLoadSong(parsed.song);
      handleClose();
    } else {
      setErrorMessage('Could not compile parsed song for keyboard playback.');
    }
  };

  const handleOpenInStudio = () => {
    stopPreviewAudio();
    onOpenSongStudioWithNotation(editableNotation, targetKeyMode);
    handleClose();
  };

  const handleOpenInSheetPlayer = () => {
    stopPreviewAudio();
    const parsed = parseSongNotation(editableNotation, targetKeyMode);
    if (parsed.song && onOpenSheetPlayerWithSong) {
      onOpenSheetPlayerWithSong(parsed.song, previewUrl);
      handleClose();
    } else {
      setErrorMessage('Could not compile parsed song for sheet reader.');
    }
  };

  const handleDownloadFile = () => {
    const parsed = parseSongNotation(editableNotation, targetKeyMode);
    const songData = parsed.song;
    const json = JSON.stringify(
      songData || { notation: editableNotation, keyMode: targetKeyMode },
      null,
      2
    );
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(convertedResult?.title || 'piano_sheet')
      .toLowerCase()
      .replace(/\s+/g, '_')}_${targetKeyMode.toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Live parsed stats for preview badge
  const parsedPreviewSong = editableNotation
    ? parseSongNotation(editableNotation, targetKeyMode).song
    : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-slate-100 font-display flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <span>Convert Sheet & Files to {targetKeyMode === '64Key' ? '64-Key' : targetKeyMode.replace('Key', '-Key')} Song</span>
            </h2>
            <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
              <span>Supports 64-Key Chromatic & 28-Key Multi-Staff Sheet Conversion</span>
              <span aria-hidden="true">·</span>
              <span>Images, PDFs, MusicXML, MIDI, ABC & Notation</span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            aria-label="Close sheet converter"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* TARGET KEY MODE CONVERSION SELECTOR */}
          <div className="p-3.5 bg-slate-950/90 border border-slate-800 rounded-2xl space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                <Keyboard className="w-4 h-4 text-cyan-400" />
                <span>Target Keyboard Conversion Mode:</span>
              </span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {[
                  {
                    id: '64Key' as KeyMode,
                    label: '64 Keys',
                    badge: 'Full C2–D#7',
                    highlight: true,
                  },
                  {
                    id: '28Key' as KeyMode,
                    label: '28 Keys',
                    badge: '4 Octaves',
                    highlight: false,
                  },
                  {
                    id: '14Key' as KeyMode,
                    label: '14 Keys',
                    badge: '2 Octaves',
                    highlight: false,
                  },
                  {
                    id: '7Key' as KeyMode,
                    label: '7 Keys',
                    badge: '1 Octave',
                    highlight: false,
                  },
                ].map((m) => {
                  const active = targetKeyMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleSelectTargetKeyMode(m.id)}
                      className={`
                        flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer
                        ${
                          active
                            ? 'bg-gradient-to-r from-cyan-400 to-sky-300 text-slate-950 font-bold shadow-md ring-2 ring-cyan-400/40'
                            : 'bg-slate-900 text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-800'
                        }
                      `}
                    >
                      <span>{m.label}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono font-medium ${
                          active
                            ? 'bg-slate-950/30 text-slate-950'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {m.badge}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Mode Feature Note */}
            <div className="text-[11px] text-cyan-300/90 bg-cyan-950/30 border border-cyan-800/40 px-3 py-1.5 rounded-xl flex items-center justify-between">
              {targetKeyMode === '64Key' ? (
                <span>
                  ✨ <strong>64-Key Chromatic Mode:</strong> Maps each of the 64 keys (C2 to D#7) to its own dedicated lane. Preserves full sharps/flats, bass walk (octave 2), and soaring treble (octaves 6-7) without compression.
                </span>
              ) : targetKeyMode === '28Key' ? (
                <span>
                  🎹 <strong>28-Key Mode:</strong> 4 diatonic octaves (C2 through B5) with black key accidental overlays.
                </span>
              ) : (
                <span>
                  🎮 <strong>{targetKeyMode} Mode:</strong> Compact rhythm game keyboard layout.
                </span>
              )}
            </div>
          </div>

          {/* Recognition engine for image / PDF sheets */}
          <div className="p-3.5 bg-slate-950/90 border border-slate-800 rounded-2xl space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                <span>Photo &amp; PDF recognition:</span>
              </span>
              <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Sheet recognition engine">
                {([
                  { id: 'gemini' as SheetAiProvider, label: 'Gemini' },
                  { id: 'codex' as SheetAiProvider, label: 'Codex' },
                ]).map((option) => {
                  const active = sheetProvider === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => {
                        setSheetProvider(option.id);
                        setShowApiKey(false);
                      }}
                      className={`
                        px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer
                        ${
                          active
                            ? 'bg-gradient-to-r from-cyan-400 to-sky-300 text-slate-950 font-bold shadow-md ring-2 ring-cyan-400/40'
                            : 'bg-slate-900 text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-800'
                        }
                      `}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-slate-400">
                {sheetProvider === 'codex' ? 'Codex API key' : 'Gemini API key'}
              </span>
              <div className="flex items-center gap-2">
                <input
                  type={showApiKey ? 'text' : 'password'}
                  autoComplete="off"
                  spellCheck={false}
                  value={sheetProvider === 'codex' ? codexApiKey : geminiApiKey}
                  onChange={(e) => {
                    if (sheetProvider === 'codex') setCodexApiKey(e.target.value);
                    else setGeminiApiKey(e.target.value);
                  }}
                  placeholder={
                    sheetProvider === 'codex'
                      ? 'sk-... or leave blank to use the server key'
                      : 'Leave blank to use the server GEMINI_API_KEY'
                  }
                  className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 font-mono focus:outline-none focus:border-cyan-500/70"
                />
                <button
                  type="button"
                  onClick={() => setShowApiKey((visible) => !visible)}
                  className="shrink-0 p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 cursor-pointer"
                  aria-label={showApiKey ? 'Hide API key' : 'Show API key'}
                >
                  {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </label>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              {sheetProvider === 'codex'
                ? 'Codex reads the sheet with gpt-5.3-codex. A key typed here is saved in this browser and sent only to this app. Leave it blank to use CODEX_API_KEY, or OPENAI_API_KEY, from the server.'
                : 'Gemini reads the sheet with the existing flash models. A key typed here is saved in this browser and sent only to this app. Leave it blank to use GEMINI_API_KEY from the server.'}
              {' '}MusicXML, MIDI, ABC, and text files stay on this device and do not use a key.
            </p>
          </div>

          {/* Preset Sample Sheets */}
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-400">
              Or convert preloaded classical piano masterworks:
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {SAMPLE_SHEET_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleLoadSampleSheet(p)}
                  className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-750 hover:bg-slate-850/80 text-left transition-colors cursor-pointer group"
                >
                  <div className="flex items-center justify-between">
                    <div className="font-bold text-xs text-slate-200 group-hover:text-cyan-300 truncate">
                      {p.title}
                    </div>
                    {p.recommendedKeyMode === '64Key' && (
                      <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-800/60 shrink-0">
                        64K
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate mt-0.5">
                    {p.composer}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Drag & Drop Upload Zone */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`
              p-6 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center text-center cursor-pointer transition-all
              ${
                selectedFile
                  ? 'border-cyan-500/80 bg-cyan-950/20'
                  : 'border-slate-800 hover:border-slate-700 bg-slate-950/60 hover:bg-slate-950'
              }
            `}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,.pdf,.xml,.musicxml,.abc,.mid,.midi,.json,.txt"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  handleFileChange(e.target.files[0]);
                }
              }}
              className="hidden"
            />

            {previewUrl ? (
              <div className="space-y-3">
                <img
                  src={previewUrl}
                  alt="Piano sheet preview"
                  className="max-h-44 max-w-full rounded-xl object-contain mx-auto shadow-md border border-slate-800"
                />
                <div className="text-xs text-slate-300 font-mono">
                  {selectedFile?.name} ({(selectedFile!.size / 1024).toFixed(1)} KB) · Click to change file
                </div>
              </div>
            ) : selectedFile ? (
              <div className="space-y-2">
                <FileText className="w-10 h-10 text-cyan-400 mx-auto" />
                <div className="font-semibold text-sm text-slate-200">
                  {selectedFile.name}
                </div>
                <div className="text-xs text-slate-400 font-mono">
                  {(selectedFile.size / 1024).toFixed(1)} KB · Ready to convert for{' '}
                  <span className="text-cyan-300 font-bold">{targetKeyMode}</span>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <Upload className="w-10 h-10 text-slate-500 mx-auto" />
                <div className="font-semibold text-sm text-slate-200">
                  Drag & drop piano sheet music or audio/notation files here
                </div>
                <p className="text-xs text-slate-400 max-w-lg leading-relaxed">
                  Upload a photo or scan of sheet music (PNG, JPG, PDF), MusicXML (.xml, .musicxml), Standard MIDI (.mid), ABC notation (.abc), or JSON/TXT songs. Converts directly to{' '}
                  <strong className="text-cyan-300">{targetKeyMode === '64Key' ? '64-Key Chromatic' : targetKeyMode}</strong>.
                </p>
              </div>
            )}
          </div>

          {/* Accuracy Tips Hint */}
          <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-[11px] text-slate-400">
            <HelpCircle className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>
              <strong>Conversion Precision:</strong> Optical recognition analyzes both Treble clef (RH) and Bass clef (LH) staves with full chromatic sharps & flats, mapping all notes across the piano range.
            </span>
          </div>

          {/* Convert Action Button */}
          {selectedFile && !convertedResult && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleConvert}
                disabled={isProcessing}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-xs text-slate-950 bg-gradient-to-r from-cyan-400 to-sky-300 hover:opacity-95 shadow transition-all cursor-pointer disabled:opacity-50"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Transcribing for {targetKeyMode}...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 fill-current" />
                    <span>Convert to {targetKeyMode === '64Key' ? '64 Keys' : targetKeyMode}</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* Processing Indicator */}
          {isProcessing && (
            <div className="p-4 bg-slate-950/80 border border-slate-800 rounded-2xl flex items-center gap-3">
              <Loader2 className="w-5 h-5 text-cyan-400 animate-spin shrink-0" />
              <div className="space-y-0.5">
                <div className="text-xs font-semibold text-slate-200">
                  Transcribing Sheet for {targetKeyMode === '64Key' ? '64-Key Chromatic Piano' : targetKeyMode}
                </div>
                <div className="text-xs text-cyan-300 font-mono">
                  {processStep}
                </div>
              </div>
            </div>
          )}

          {/* Error Message */}
          {errorMessage && (
            <div className="p-4 bg-rose-950/40 border border-rose-800/60 rounded-2xl flex items-start gap-3 text-xs text-rose-300">
              <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="font-bold text-rose-200">Conversion Alert</div>
                <p className="text-rose-300/90 leading-relaxed">{errorMessage}</p>
                <p className="text-rose-400/80 text-[11px]">
                  Please ensure the file has valid piano musical staves or note data, or test one of the preloaded classical samples above.
                </p>
              </div>
            </div>
          )}

          {/* Conversion Result Section */}
          {convertedResult && (
            <div className="space-y-4 pt-2 border-t border-slate-800 animate-in fade-in duration-200">
              <div className="p-3 bg-emerald-950/30 border border-emerald-800/50 rounded-2xl flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-300">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span className="font-bold">
                    Transcribed Successfully for {targetKeyMode === '64Key' ? '64-Key Chromatic Piano' : targetKeyMode}!
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {parsedPreviewSong && (
                    <span className="font-mono text-[11px] text-cyan-300 bg-cyan-950/60 border border-cyan-800/50 px-2 py-0.5 rounded-full">
                      {parsedPreviewSong.notes.length} notes · ~{Math.round(parsedPreviewSong.duration)}s
                    </span>
                  )}
                  <span className="font-mono text-[11px] text-emerald-400 uppercase bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-800/60">
                    Source: {convertedResult.sourceType}
                  </span>
                  {convertedResult.modelUsed && (
                    <span className="font-mono text-[11px] text-sky-300 bg-sky-950/60 px-2 py-0.5 rounded-full border border-sky-800/60">
                      {convertedResult.provider === 'codex' ? 'Codex' : 'Gemini'} · {convertedResult.modelUsed}
                    </span>
                  )}
                </div>
              </div>

              {/* Music Theory Analysis Inspector */}
              {convertedResult.analysis && (
                <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-1.5 text-xs">
                  <div className="font-bold text-cyan-300 flex items-center gap-1.5">
                    <Music className="w-3.5 h-3.5" />
                    <span>Musical Score Analysis:</span>
                  </div>
                  <p className="text-slate-300 font-mono text-[11px] whitespace-pre-wrap leading-relaxed">
                    {convertedResult.analysis}
                  </p>
                </div>
              )}

              {/* Notation Preview & Adjustment Toolbar */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                  <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-cyan-400" />
                    <span>
                      {targetKeyMode === '64Key' ? '64-Key Chromatic' : targetKeyMode} Notation (Dual-Staff / Measures):
                    </span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] text-slate-400 mr-1">Pitch Tuning:</span>
                    <button
                      type="button"
                      onClick={() => handleTranspose(-1)}
                      className="px-2 py-0.5 text-[11px] font-mono text-slate-300 bg-slate-800 hover:bg-slate-700 rounded transition-colors cursor-pointer"
                      title="Transpose -1 semitone down"
                    >
                      -1 Semi
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTranspose(1)}
                      className="px-2 py-0.5 text-[11px] font-mono text-slate-300 bg-slate-800 hover:bg-slate-700 rounded transition-colors cursor-pointer"
                      title="Transpose +1 semitone up"
                    >
                      +1 Semi
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOctaveShift(-1)}
                      className="px-2 py-0.5 text-[11px] font-mono text-slate-300 bg-slate-800 hover:bg-slate-700 rounded transition-colors cursor-pointer ml-1"
                      title="Shift all notes 1 octave down"
                    >
                      -1 Oct
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOctaveShift(1)}
                      className="px-2 py-0.5 text-[11px] font-mono text-slate-300 bg-slate-800 hover:bg-slate-700 rounded transition-colors cursor-pointer"
                      title="Shift all notes 1 octave up"
                    >
                      +1 Oct
                    </button>
                    <button
                      type="button"
                      onClick={handlePlayAudioPreview}
                      className={`
                        flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-semibold rounded transition-colors cursor-pointer ml-1
                        ${
                          isPlayingPreview
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                            : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 hover:bg-cyan-500/30'
                        }
                      `}
                    >
                      {isPlayingPreview ? (
                        <>
                          <Pause className="w-3 h-3 fill-current" />
                          <span>Stop Preview</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3 h-3" />
                          <span>Audition Audio</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <textarea
                  value={editableNotation}
                  onChange={(e) => setEditableNotation(e.target.value)}
                  rows={8}
                  className="w-full p-3 bg-slate-950 border border-slate-800 rounded-xl font-mono text-xs text-slate-200 leading-relaxed resize-none focus:outline-none focus:border-cyan-500/80 selection:bg-cyan-500/30"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 justify-end pt-1">
                {sheetSaveMessage && (
                  <span className="mr-auto text-xs text-emerald-300">{sheetSaveMessage}</span>
                )}
                <button
                  type="button"
                  onClick={() => storeConvertedSheet(editableNotation, convertedResult?.title)}
                  className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-300 bg-slate-800 hover:bg-slate-750 border border-slate-700 rounded-xl transition-colors cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Sheet</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadFile}
                  className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-300 bg-slate-800 hover:bg-slate-750 border border-slate-700 rounded-xl transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download .JSON ({targetKeyMode})</span>
                </button>

                <button
                  type="button"
                  onClick={handleOpenInStudio}
                  className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-cyan-300 bg-cyan-950/60 hover:bg-cyan-900/60 border border-cyan-800/80 rounded-xl transition-colors cursor-pointer"
                >
                  <FileCode className="w-3.5 h-3.5" />
                  <span>Edit in Song Studio</span>
                </button>

                {onOpenSheetPlayerWithSong && (
                  <button
                    type="button"
                    onClick={handleOpenInSheetPlayer}
                    className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-cyan-200 bg-cyan-950/90 hover:bg-cyan-900 border border-cyan-500/80 rounded-xl transition-all cursor-pointer shadow-md"
                    title="Read, follow along, and play the score with Grand Staff notation like Scan2Notes"
                  >
                    <span className="font-serif text-sm text-cyan-400">𝄞</span>
                    <span>Read in Sheet Player</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handlePlayNow}
                  className="flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-slate-950 bg-gradient-to-r from-cyan-400 to-sky-300 hover:opacity-95 shadow transition-all rounded-xl cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>
                    Play Track on {targetKeyMode === '64Key' ? '64 Keys' : targetKeyMode.replace('Key', ' Keys')}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
