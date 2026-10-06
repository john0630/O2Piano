import React, { useState, useEffect } from 'react';
import { GameSettings, SoundTimbre, KeyMode } from '../types/game';
import {
  X,
  Volume2,
  Sliders,
  Music,
  Zap,
  Keyboard,
  RotateCcw,
  Radio,
  Cable,
  Activity,
  ExternalLink,
  CheckCircle2,
  Sparkles,
  Layers,
} from 'lucide-react';
import { DEFAULT_KEY_BINDINGS, KEY_DISPLAY_LABELS } from '../utils/laneConfig';
import { audioSynthesizer } from '../audio/PianoSynthesizer';
import { midiManager, MidiDevice, MidiNoteEvent } from '../audio/MidiManager';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: GameSettings;
  onUpdateSettings: (newSettings: GameSettings) => void;
  currentKeyMode: KeyMode;
  onSelectKeyMode?: (mode: KeyMode) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  currentKeyMode,
  onSelectKeyMode,
}) => {
  const [activeTab, setActiveTab] = useState<'gameplay' | 'audio' | 'midi' | 'controls'>('audio');
  const [rebindingIndex, setRebindingIndex] = useState<number | null>(null);

  // WebMidi Live Device State (https://webmidijs.org/)
  const [midiStatus, setMidiStatus] = useState<{
    isSupported: boolean;
    isEnabled: boolean;
    inputs: MidiDevice[];
    outputs: MidiDevice[];
    activeInputName: string | null;
  }>({
    isSupported: midiManager.getIsSupported(),
    isEnabled: midiManager.getIsEnabled(),
    inputs: midiManager.getInputs(),
    outputs: midiManager.getOutputs(),
    activeInputName: null,
  });

  const [lastMidiNote, setLastMidiNote] = useState<MidiNoteEvent | null>(null);
  const [isPedalDown, setIsPedalDown] = useState<boolean>(midiManager.getIsSustainPedalDown());

  useEffect(() => {
    if (!isOpen) return;

    const unsubStatus = midiManager.addStatusListener(setMidiStatus);
    const unsubNote = midiManager.addNoteOnListener(setLastMidiNote);
    const unsubPedal = midiManager.addPedalListener((e) => setIsPedalDown(e.isDown));

    // Try to ensure MIDI is initialized
    midiManager.init().catch(() => {});

    return () => {
      unsubStatus();
      unsubNote();
      unsubPedal();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleFallSpeedChange = (val: number) => {
    onUpdateSettings({ ...settings, fallSpeed: Math.round(val * 10) / 10 });
  };

  const handleBpmRateChange = (val: number) => {
    onUpdateSettings({ ...settings, playbackRate: Math.round(val * 100) / 100 });
  };

  const handleVolumeChange = (val: number) => {
    audioSynthesizer.setVolume(val);
    onUpdateSettings({ ...settings, volume: Math.round(val * 100) / 100 });
  };

  const handleTimbreChange = (timbre: SoundTimbre) => {
    audioSynthesizer.setTimbre(timbre);
    audioSynthesizer.playNote(timbre === 'crystal_music' ? 'E5' : 'C4', 0.6, 0.9);
    onUpdateSettings({ ...settings, timbre });
  };

  const handleMasterTuningChange = (hz: number) => {
    audioSynthesizer.setMasterTuning(hz);
    audioSynthesizer.playNote('A4', 0.5, 0.85); // Audition 440 Hz / new pitch
    onUpdateSettings({ ...settings, masterTuningHz: hz });
  };

  const handleVelocityCurveChange = (curve: 'dynamic' | 'linear' | 'soft' | 'hard') => {
    audioSynthesizer.setVelocityCurve(curve);
    audioSynthesizer.playNote('C4', 0.5, 0.85);
    onUpdateSettings({ ...settings, velocityCurve: curve });
  };

  const handleSoundSourceChange = (src: 'sampled' | 'modeling' | 'auto') => {
    audioSynthesizer.setSoundEngineSource(src);
    audioSynthesizer.playNote('C4', 0.6, 0.9);
    onUpdateSettings({ ...settings, soundSource: src });
  };

  const handleLatencyChange = (offset: number) => {
    onUpdateSettings({ ...settings, latencyOffsetMs: Math.round(offset) });
  };

  const handleKeyDownRebind = (e: React.KeyboardEvent, laneIndex: number) => {
    e.preventDefault();
    const newCode = e.code;
    const currentKeys = [
      ...(settings.customKeyBindings[currentKeyMode] || DEFAULT_KEY_BINDINGS[currentKeyMode]),
    ];
    currentKeys[laneIndex] = newCode;

    onUpdateSettings({
      ...settings,
      customKeyBindings: {
        ...settings.customKeyBindings,
        [currentKeyMode]: currentKeys,
      },
    });
    setRebindingIndex(null);
  };

  const handleResetKeys = () => {
    onUpdateSettings({
      ...settings,
      customKeyBindings: {
        ...settings.customKeyBindings,
        [currentKeyMode]: [...DEFAULT_KEY_BINDINGS[currentKeyMode]],
      },
    });
    setRebindingIndex(null);
  };

  const currentKeys = settings.customKeyBindings[currentKeyMode] || DEFAULT_KEY_BINDINGS[currentKeyMode];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[88vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-slate-100 font-display flex items-center gap-2">
              <span>Settings & Audio Calibration</span>
            </h2>
            <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
              <span>Acoustic piano sound tuning, WebMIDI controllers & key mappings</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            aria-label="Close settings"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab bar */}
        <div className="px-6 py-2.5 border-b border-slate-800 flex items-center gap-2 bg-slate-900/50 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('audio')}
            className={`
              flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap
              ${
                activeTab === 'audio'
                  ? 'bg-slate-800 text-cyan-300 ring-1 ring-cyan-500/30'
                  : 'text-slate-400 hover:text-slate-200'
              }
            `}
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>Piano Sound & Timbre</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('midi')}
            className={`
              flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap
              ${
                activeTab === 'midi'
                  ? 'bg-slate-800 text-emerald-400 ring-1 ring-emerald-500/30'
                  : 'text-slate-400 hover:text-slate-200'
              }
            `}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>MIDI Keyboard (WebMIDI)</span>
            {midiStatus.inputs.length > 0 && (
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('gameplay')}
            className={`
              flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap
              ${
                activeTab === 'gameplay'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }
            `}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Gameplay & Speed</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('controls')}
            className={`
              flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap
              ${
                activeTab === 'controls'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }
            `}
          >
            <Keyboard className="w-3.5 h-3.5" />
            <span>Key Mapping</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* TAB: Piano Sound & Timbre */}
          {activeTab === 'audio' && (
            <div className="space-y-6">
              {/* Sound Engine Architecture */}
              <div className="p-4 rounded-xl border border-cyan-500/30 bg-gradient-to-r from-cyan-950/30 to-slate-900 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-cyan-400" />
                    <span className="text-xs font-bold text-slate-100 uppercase tracking-wider">
                      Acoustic Instrument Sound Engine
                    </span>
                  </div>
                  <span className="text-[11px] font-mono font-bold text-cyan-400">
                    {audioSynthesizer.getIsSampledReady() ? '● High-Res Samples Ready' : '○ Standby / Modeling Active'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleSoundSourceChange('sampled')}
                    className={`
                      p-3 rounded-lg border text-left transition-all cursor-pointer
                      ${
                        (settings.soundSource ?? 'sampled') === 'sampled'
                          ? 'bg-cyan-500/15 border-cyan-400 text-cyan-200 shadow-sm'
                          : 'bg-slate-850/60 border-slate-800 text-slate-400 hover:text-slate-200'
                      }
                    `}
                  >
                    <div className="text-xs font-bold text-slate-100">Sampled Real Piano</div>
                    <div className="text-[11px] text-slate-400 mt-1 leading-snug">
                      Authentic Steinway Model D acoustic recording samples with string bloom & damper release.
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSoundSourceChange('modeling')}
                    className={`
                      p-3 rounded-lg border text-left transition-all cursor-pointer
                      ${
                        settings.soundSource === 'modeling'
                          ? 'bg-cyan-500/15 border-cyan-400 text-cyan-200 shadow-sm'
                          : 'bg-slate-850/60 border-slate-800 text-slate-400 hover:text-slate-200'
                      }
                    `}
                  >
                    <div className="text-xs font-bold text-slate-100">Physical Modeling</div>
                    <div className="text-[11px] text-slate-400 mt-1 leading-snug">
                      Zero-latency string inharmonicity (f_k = k·f0·√(1+Bk²)), dual-stage decay & soundboard.
                    </div>
                  </button>
                </div>
              </div>

              {/* Master Volume */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-slate-200">Master Output Volume</span>
                  <span className="font-mono font-bold text-cyan-400 tabular-nums">
                    {Math.round(settings.volume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={settings.volume}
                  onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                  className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                />
              </div>

              {/* Master Reference Tuning (A4 Hz) */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-slate-200">Master Pitch Tuning (A4 Calibration)</span>
                  <span className="font-mono font-bold text-cyan-400 tabular-nums">
                    {settings.masterTuningHz ?? 440} Hz
                  </span>
                </div>
                <input
                  type="range"
                  min="432"
                  max="444"
                  step="1"
                  value={settings.masterTuningHz ?? 440}
                  onChange={(e) => handleMasterTuningChange(parseInt(e.target.value, 10))}
                  className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                />
                <div className="flex justify-between items-center text-[11px]">
                  <button
                    type="button"
                    onClick={() => handleMasterTuningChange(432)}
                    className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
                  >
                    432 Hz (Verdi / Harmonious)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMasterTuningChange(440)}
                    className="px-2 py-0.5 rounded bg-cyan-950/80 border border-cyan-700/60 text-cyan-300 font-bold hover:text-white cursor-pointer"
                  >
                    440 Hz (Standard Concert Pitch)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMasterTuningChange(442)}
                    className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
                  >
                    442 Hz (European Symphony)
                  </button>
                </div>
              </div>

              {/* Dynamic Velocity Touch Curve */}
              <div className="space-y-2.5">
                <span className="text-sm font-semibold text-slate-200 block">
                  Hammer Velocity Touch Dynamics
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: 'dynamic', name: 'Dynamic Grand', desc: 'Acoustic hammer S-curve' },
                    { id: 'linear', name: 'Linear (1:1)', desc: 'Direct proportional touch' },
                    { id: 'soft', name: 'Soft Touch', desc: 'Lighter force for loud notes' },
                    { id: 'hard', name: 'Hard Touch', desc: 'Firm strike for forte' },
                  ].map((vc) => (
                    <button
                      key={vc.id}
                      type="button"
                      onClick={() => handleVelocityCurveChange(vc.id as any)}
                      className={`
                        p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between
                        ${
                          (settings.velocityCurve ?? 'dynamic') === vc.id
                            ? 'bg-slate-800 border-cyan-500 text-white shadow-sm ring-1 ring-cyan-500/20'
                            : 'bg-slate-850/60 border-slate-800 text-slate-400 hover:text-slate-200'
                        }
                      `}
                    >
                      <div className="text-xs font-bold text-slate-100">{vc.name}</div>
                      <div className="text-[10px] text-slate-400 mt-1 leading-tight">{vc.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Piano Timbre Selector */}
              <div className="space-y-3">
                <span className="text-sm font-semibold text-slate-200 block">Instrument Preset Timbre</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    {
                      id: 'grand_piano',
                      name: 'Concert Grand Piano',
                      desc: 'Authentic Steinway Model D acoustic recording with deep copper bass',
                      badge: 'Primary Realistic',
                    },
                    {
                      id: 'stage_keyboard',
                      name: '64-Key Digital Piano',
                      desc: 'Punchy, articulate stage keyboard with defined bass & crisp attack',
                      badge: 'Stage',
                    },
                    {
                      id: 'warm_piano',
                      name: 'Warm Upright Piano',
                      desc: 'Intimate felt hammers with rich wooden soundboard acoustic resonance',
                      badge: 'Studio',
                    },
                    {
                      id: 'rhodes',
                      name: 'Electric Piano (Rhodes)',
                      desc: 'Classic vintage electric piano with bell tine chime harmonics',
                      badge: 'Vintage',
                    },
                    {
                      id: 'crystal_music',
                      name: 'Crystal Music (Glass Harp)',
                      desc: 'Ethereal crystalline chime with shimmering glass harp resonance',
                      badge: 'Ethereal',
                    },
                    {
                      id: 'music_box',
                      name: 'Music Box / Celesta',
                      desc: 'Pure metallic harmonic overtone rings with delicate hammer drop',
                      badge: 'Acoustic',
                    },
                    {
                      id: 'synth_8bit',
                      name: '8-Bit Retro Chiptune',
                      desc: 'Crisp square wave arcade sound reminiscent of classic game consoles',
                      badge: 'Chiptune',
                    },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => handleTimbreChange(t.id as SoundTimbre)}
                      className={`
                        p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between
                        ${
                          settings.timbre === t.id
                            ? 'bg-slate-800 border-cyan-500 text-white shadow-sm ring-1 ring-cyan-500/20'
                            : 'bg-slate-850/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                        }
                      `}
                    >
                      <div className="font-semibold text-xs text-slate-100 flex items-center justify-between">
                        <span>{t.name}</span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300">
                          {t.badge}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1 leading-snug">
                        {t.desc}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB: WebMidi.js Hardware & Digital Piano */}
          {activeTab === 'midi' && (
            <div className="space-y-6">
              {/* WebMidi.js Documentation Banner */}
              <div className="p-4 rounded-xl border border-emerald-500/30 bg-gradient-to-r from-emerald-950/40 via-slate-900 to-slate-900 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Radio className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs font-bold text-emerald-300 uppercase tracking-wider">
                      WebMidi.js Controller Integration
                    </span>
                  </div>
                  <a
                    href="https://webmidijs.org/"
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1 text-[11px] text-emerald-400 hover:underline"
                  >
                    <span>webmidijs.org</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Plug in any real USB or Bluetooth MIDI digital piano (Yamaha, Roland, Casio, Kawai, Korg, Arturia)
                  to play notes directly into the highway. Velocity touch dynamics and damper sustain pedals (CC 64)
                  are fully supported!
                </p>
              </div>

              {/* Connection Status */}
              <div className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-3 h-3 rounded-full ${
                      midiStatus.inputs.length > 0
                        ? 'bg-emerald-400 animate-pulse'
                        : midiStatus.isEnabled
                        ? 'bg-amber-400'
                        : 'bg-rose-500'
                    }`}
                  />
                  <div>
                    <div className="text-xs font-bold text-slate-200">
                      {midiStatus.inputs.length > 0
                        ? `${midiStatus.inputs.length} MIDI Device(s) Connected`
                        : midiStatus.isEnabled
                        ? 'MIDI Engine Ready (Plug in USB Keyboard)'
                        : 'Web MIDI Disabled or Not Supported'}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {midiStatus.activeInputName || 'Awaiting hardware connection...'}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => midiManager.init()}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-700 hover:bg-slate-600 text-white cursor-pointer transition-colors"
                >
                  Refresh Devices
                </button>
              </div>

              {/* Connected Inputs Selector */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-slate-300 block">
                  Active MIDI Keyboard Input Device:
                </span>
                {midiStatus.inputs.length === 0 ? (
                  <div className="p-4 rounded-xl border border-dashed border-slate-800 text-center text-xs text-slate-500">
                    No physical MIDI keyboards detected. Connect your digital piano via USB and click &quot;Refresh Devices&quot;.
                  </div>
                ) : (
                  <div className="space-y-2">
                    <label className="flex items-center gap-2 p-3 rounded-lg border border-slate-800 bg-slate-850/50 cursor-pointer hover:border-slate-700">
                      <input
                        type="radio"
                        name="midiInput"
                        checked={(settings.selectedMidiInput ?? 'all') === 'all'}
                        onChange={() => {
                          midiManager.setSelectedInput('all');
                          onUpdateSettings({ ...settings, selectedMidiInput: 'all' });
                        }}
                        className="text-emerald-500 focus:ring-emerald-400"
                      />
                      <span className="text-xs font-semibold text-slate-200">
                        Omni (Listen to All Connected MIDI Devices)
                      </span>
                    </label>

                    {midiStatus.inputs.map((inp) => (
                      <label
                        key={inp.id}
                        className="flex items-center justify-between p-3 rounded-lg border border-slate-800 bg-slate-850/50 cursor-pointer hover:border-slate-700"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="radio"
                            name="midiInput"
                            checked={settings.selectedMidiInput === inp.id}
                            onChange={() => {
                              midiManager.setSelectedInput(inp.id);
                              onUpdateSettings({ ...settings, selectedMidiInput: inp.id });
                            }}
                            className="text-emerald-500 focus:ring-emerald-400"
                          />
                          <span className="text-xs font-semibold text-slate-200">{inp.name}</span>
                        </div>
                        <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded border border-emerald-800/40">
                          {inp.state}
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* MIDI Output Routing */}
              {midiStatus.outputs.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-slate-300 block">
                    MIDI Output Routing (Forward notes to External Synthesizer / DAW):
                  </span>
                  <select
                    value={settings.selectedMidiOutput || ''}
                    onChange={(e) => {
                      const val = e.target.value ? e.target.value : null;
                      midiManager.setSelectedOutput(val);
                      onUpdateSettings({ ...settings, selectedMidiOutput: val });
                    }}
                    className="w-full px-3 py-2 text-xs bg-slate-800 border border-slate-700 rounded-lg text-slate-200"
                  >
                    <option value="">Disabled (Internal Synth Only)</option>
                    {midiStatus.outputs.map((out) => (
                      <option key={out.id} value={out.id}>
                        {out.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Live MIDI Activity Monitor */}
              <div className="p-4 rounded-xl border border-slate-800 bg-slate-950/60 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Activity className="w-3.5 h-3.5 text-cyan-400" />
                    <span className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                      Live MIDI Activity Monitor
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-500">
                    Press any key on your keyboard
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                    <div className="text-[10px] text-slate-400 uppercase">Note / Octave</div>
                    <div className="text-sm font-bold font-mono text-cyan-400 mt-0.5">
                      {lastMidiNote ? `${lastMidiNote.noteName} (#${lastMidiNote.midi})` : '—'}
                    </div>
                  </div>

                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                    <div className="text-[10px] text-slate-400 uppercase">Velocity</div>
                    <div className="text-sm font-bold font-mono text-amber-400 mt-0.5">
                      {lastMidiNote ? `${lastMidiNote.rawVelocity} / 127` : '—'}
                    </div>
                  </div>

                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                    <div className="text-[10px] text-slate-400 uppercase">Sustain Pedal</div>
                    <div className={`text-sm font-bold font-mono mt-0.5 ${isPedalDown ? 'text-emerald-400' : 'text-slate-400'}`}>
                      {isPedalDown ? 'HELD (CC 64)' : 'RELEASED'}
                    </div>
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      audioSynthesizer.playNote('C4', 0.6, 0.9);
                      midiManager.sendNoteOn(60, 0.9, 0.6);
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:text-white bg-cyan-950/80 border border-cyan-800 rounded-lg cursor-pointer transition-colors"
                  >
                    🔊 Test Middle C (MIDI 60)
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB: Gameplay & Speed */}
          {activeTab === 'gameplay' && (
            <div className="space-y-6">
              {/* Fall Speed */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-slate-200">Note Fall Speed (Scroll Rate)</span>
                  <span className="font-mono font-bold text-cyan-400 tabular-nums">
                    {settings.fallSpeed.toFixed(1)}x
                  </span>
                </div>
                <input
                  type="range"
                  min="1.0"
                  max="5.0"
                  step="0.2"
                  value={settings.fallSpeed}
                  onChange={(e) => handleFallSpeedChange(parseFloat(e.target.value))}
                  className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                />
                <div className="flex justify-between text-[11px] font-mono text-slate-500">
                  <span>1.0x (Relaxed)</span>
                  <span>2.6x (Optimal)</span>
                  <span>5.0x (Extreme)</span>
                </div>
              </div>

              {/* Tempo / Playback Rate */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-slate-200">Song Tempo (BPM Multiplier)</span>
                  <span className="font-mono font-bold text-cyan-400 tabular-nums">
                    {Math.round(settings.playbackRate * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0.75"
                  max="1.5"
                  step="0.05"
                  value={settings.playbackRate}
                  onChange={(e) => handleBpmRateChange(parseFloat(e.target.value))}
                  className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                />
                <div className="flex justify-between text-[11px] font-mono text-slate-500">
                  <span>75% (Practice)</span>
                  <span>100% (Standard)</span>
                  <span>150% (Speedup)</span>
                </div>
              </div>

              {/* Latency Calibration Offset */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-slate-200">Audio Latency Calibration (ms)</span>
                  <span className="font-mono font-bold text-cyan-400 tabular-nums">
                    {settings.latencyOffsetMs > 0 ? `+${settings.latencyOffsetMs}` : settings.latencyOffsetMs} ms
                  </span>
                </div>
                <input
                  type="range"
                  min="-150"
                  max="150"
                  step="5"
                  value={settings.latencyOffsetMs}
                  onChange={(e) => handleLatencyChange(parseInt(e.target.value, 10))}
                  className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                />
                <div className="flex justify-between text-[11px] font-mono text-slate-500">
                  <span>-150ms (Earlier)</span>
                  <span>0ms (Balanced)</span>
                  <span>+150ms (Later)</span>
                </div>
              </div>

              {/* Toggles */}
              <div className="space-y-3 pt-2 border-t border-slate-800">
                <label className="flex items-center justify-between p-3 rounded-xl bg-slate-850/50 border border-slate-800 hover:border-slate-700 cursor-pointer">
                  <div>
                    <div className="text-xs font-semibold text-slate-200">Show Note Pitch Labels on Highway</div>
                    <div className="text-[11px] text-slate-400">Displays note letters (e.g. C4, G4) on incoming falling notes</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.showNoteLabels}
                    onChange={(e) => onUpdateSettings({ ...settings, showNoteLabels: e.target.checked })}
                    className="w-4 h-4 rounded text-cyan-500 focus:ring-cyan-400 bg-slate-900 border-slate-700"
                  />
                </label>

                <label className="flex items-center justify-between p-3 rounded-xl bg-slate-850/50 border border-slate-800 hover:border-slate-700 cursor-pointer">
                  <div>
                    <div className="text-xs font-semibold text-slate-200">Piano Key Strike Animation</div>
                    <div className="text-[11px] text-slate-400">Tactile physical key depression animation on hit</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.enableKeyVibration}
                    onChange={(e) => onUpdateSettings({ ...settings, enableKeyVibration: e.target.checked })}
                    className="w-4 h-4 rounded text-cyan-500 focus:ring-cyan-400 bg-slate-900 border-slate-700"
                  />
                </label>

                <label className="flex items-center justify-between p-3 rounded-xl bg-slate-850/50 border border-slate-800 hover:border-slate-700 cursor-pointer">
                  <div>
                    <div className="text-xs font-semibold text-slate-200">Hit Burst Particle Effects</div>
                    <div className="text-[11px] text-slate-400">Spawns radiant judgment sparks when hitting notes</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.enableHitParticles}
                    onChange={(e) => onUpdateSettings({ ...settings, enableHitParticles: e.target.checked })}
                    className="w-4 h-4 rounded text-cyan-500 focus:ring-cyan-400 bg-slate-900 border-slate-700"
                  />
                </label>
              </div>
            </div>
          )}

          {/* TAB: Key Mapping & Keyboard Layout */}
          {activeTab === 'controls' && (
            <div className="space-y-6">
              {/* Keyboard Layout Selector (7K, 14K, 28K, 64K) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-200">
                    Keyboard Layout & Key Count
                  </span>
                  <span className="text-xs font-mono font-bold text-cyan-400">
                    Active: {currentKeyMode}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    {
                      id: '7Key' as KeyMode,
                      name: '7 Keys',
                      desc: '1 Diatonic Octave · Classic 7K',
                      badge: 'Beginner',
                    },
                    {
                      id: '14Key' as KeyMode,
                      name: '14 Keys',
                      desc: '2 Octaves · Dual Hand',
                      badge: 'Intermediate',
                    },
                    {
                      id: '28Key' as KeyMode,
                      name: '28 Keys',
                      desc: '4 Full Octaves · Grand Piano',
                      badge: 'Standard',
                    },
                    {
                      id: '64Key' as KeyMode,
                      name: '64 Keys',
                      desc: 'C2-D#7 Full Chromatic Stage',
                      badge: 'Concert',
                    },
                  ].map((m) => {
                    const isSelected = currentKeyMode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => onSelectKeyMode?.(m.id)}
                        className={`
                          p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between
                          ${
                            isSelected
                              ? 'bg-slate-800 border-cyan-500 text-white shadow-sm ring-1 ring-cyan-500/30'
                              : 'bg-slate-850/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                          }
                        `}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-100">{m.name}</span>
                          <span
                            className={`text-[9px] font-semibold px-1.5 py-0.5 rounded ${
                              isSelected
                                ? 'bg-cyan-500 text-slate-950 font-bold'
                                : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {m.badge}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1 leading-snug">
                          {m.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Computer Keyboard Remapping */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-200">
                    Computer Keyboard Bindings ({currentKeyMode})
                  </span>
                  <button
                    type="button"
                    onClick={handleResetKeys}
                    className="flex items-center gap-1 text-xs text-slate-400 hover:text-cyan-400 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Default Keys</span>
                  </button>
                </div>

                <div className="max-h-60 overflow-y-auto pr-1 grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {currentKeys.map((code, idx) => {
                    const isRebinding = rebindingIndex === idx;
                    const displayLabel = KEY_DISPLAY_LABELS[code] || code.replace('Key', '');

                    return (
                      <div
                        key={idx}
                        className={`
                          p-2.5 rounded-lg border flex flex-col items-center justify-center transition-all
                          ${
                            isRebinding
                              ? 'bg-cyan-500/20 border-cyan-400 ring-2 ring-cyan-400/40'
                              : 'bg-slate-800/80 border-slate-700/80 hover:border-slate-600'
                          }
                        `}
                      >
                        <span className="text-[10px] font-mono text-slate-400 mb-1">
                          Lane {idx + 1}
                        </span>
                        {isRebinding ? (
                          <input
                            type="text"
                            autoFocus
                            onKeyDown={(e) => handleKeyDownRebind(e, idx)}
                            onBlur={() => setRebindingIndex(null)}
                            placeholder="Press Key..."
                            className="w-full text-center text-xs font-mono font-bold text-cyan-300 bg-slate-900 border border-cyan-400 rounded py-1 outline-none"
                          />
                        ) : (
                          <button
                            type="button"
                            onClick={() => setRebindingIndex(idx)}
                            className="w-full py-1 text-xs font-mono font-bold text-slate-100 hover:text-cyan-300 cursor-pointer text-center bg-slate-900/60 rounded"
                          >
                            {displayLabel}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-800 bg-slate-900/60">
          <div className="text-xs text-slate-500">
            Changes are saved automatically to session
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-bold text-slate-950 bg-gradient-to-r from-cyan-400 to-sky-300 rounded-lg hover:opacity-95 transition-opacity shadow-sm cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
