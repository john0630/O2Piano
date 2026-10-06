export type KeyMode = '28Key' | '14Key' | '8Key' | '7Key' | '64Key';

export type PlayMode = 'arcade' | 'auto'; // 'arcade' = player plays via keyboard/mouse; 'auto' = auto-playback concert mode

export type JudgmentType = 'MARVELOUS' | 'PERFECT' | 'GREAT' | 'GOOD' | 'MISS';

export interface GameNote {
  id: string;
  note: string; // e.g. "C4", "F#4"
  midi: number; // e.g. 60 for C4
  time: number; // timestamp in seconds from song start
  duration: number; // note duration in seconds (>= 0.1s; >0.3s renders as sustain/hold note)
  lane: number; // 0 to keyCount - 1 (0 to 27 for 28Key)
  tieForward?: boolean; // this note is tied into the next same-pitch note
  tiedToPrevious?: boolean; // continuation of a tie; not a new attack
  hit?: boolean;
  missed?: boolean;
  judgment?: JudgmentType | null;
  hitTimeDelta?: number; // difference in seconds between hit and target time
}

export type Difficulty = 'Easy' | 'Normal' | 'Hard';

export interface SongData {
  id: string;
  title: string;
  artist: string;
  composer?: string;
  bpm: number;
  difficulty: Difficulty;
  keyMode: KeyMode;
  notes: GameNote[];
  rests?: { time: number; duration: number; hand: 'RH' | 'LH' }[];
  duration: number; // total song duration in seconds
  description?: string;
  rawNotation?: string;
  category?: 'Pop' | 'Classical' | 'Soundtrack' | 'Featured';
  isPopular?: boolean;
}

export type SoundTimbre =
  | 'grand_piano'
  | 'stage_keyboard'
  | 'warm_piano'
  | 'crystal_music'
  | 'rhodes'
  | 'music_box'
  | 'synth_8bit';

export interface GameSettings {
  fallSpeed: number; // 1.0 to 5.0 multiplier
  playbackRate: number; // 0.75 to 1.5 multiplier
  volume: number; // 0 to 1
  isMuted: boolean;
  timbre: SoundTimbre;
  latencyOffsetMs: number; // audio calibration offset in ms
  playMode: PlayMode;
  showNoteLabels: boolean;
  enableKeyVibration: boolean;
  enableHitParticles: boolean;
  masterTuningHz?: number; // 432 - 444 Hz (default 440)
  velocityCurve?: 'dynamic' | 'linear' | 'soft' | 'hard';
  soundSource?: 'sampled' | 'modeling' | 'auto';
  midiEnabled?: boolean;
  selectedMidiInput?: string;
  selectedMidiOutput?: string | null;
  customKeyBindings: {
    '64Key': string[];
    '28Key': string[];
    '14Key': string[];
    '8Key': string[];
    '7Key': string[];
  };
}

export interface GameStats {
  score: number;
  combo: number;
  maxCombo: number;
  marvelousCount: number;
  perfectCount: number;
  greatCount: number;
  goodCount: number;
  missCount: number;
  totalNotes: number;
  accuracy: number; // 0 - 100%
  health: number; // 0 - 100%
  grade?: 'S+' | 'S' | 'A' | 'B' | 'C' | 'D' | 'F';
}

export interface LaneConfig {
  lane: number;
  keyLabel: string;
  noteName: string;
  octave: number;
  isBlackKey: boolean;
  hasBlackKeyAbove?: boolean;
  blackKeyName?: string;
  colorTheme: 'cyan' | 'blue' | 'yellow' | 'purple' | 'white' | 'emerald' | 'rose';
}
