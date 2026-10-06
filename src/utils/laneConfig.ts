import { KeyMode, LaneConfig } from '../types/game';
import { midiToNoteName } from '../audio/PianoSynthesizer';

export const DEFAULT_KEY_BINDINGS: Record<KeyMode, string[]> = {
  '64Key': [
    // 64 chromatic keys C2 (MIDI 36) to D#7 (MIDI 99)
    'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal',
    'KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP', 'BracketLeft', 'BracketRight',
    'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote', 'Backslash',
    'KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'Comma', 'Period', 'Slash',
    'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12',
    'Numpad1', 'Numpad2', 'Numpad3', 'Numpad4', 'Numpad5', 'Numpad6'
  ],
  '28Key': [
    // Octave 2 (Bass: 1 - 7)
    'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7',
    // Octave 3 (Tenor: Q - U)
    'KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU',
    // Octave 4 (Alto/Middle C: A - J)
    'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ',
    // Octave 5 (Soprano: Z - M)
    'KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM',
  ],
  '14Key': [
    'KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM',
    'KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU'
  ],
  '8Key': ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon'],
  '7Key': ['KeyS', 'KeyD', 'KeyF', 'Space', 'KeyJ', 'KeyK', 'KeyL'],
};

export const KEY_DISPLAY_LABELS: Record<string, string> = {
  Digit1: '1',
  Digit2: '2',
  Digit3: '3',
  Digit4: '4',
  Digit5: '5',
  Digit6: '6',
  Digit7: '7',
  Digit8: '8',
  Digit9: '9',
  Digit0: '0',
  Minus: '-',
  Equal: '=',
  KeyA: 'A',
  KeyS: 'S',
  KeyD: 'D',
  KeyF: 'F',
  KeyG: 'G',
  KeyH: 'H',
  KeyJ: 'J',
  KeyK: 'K',
  KeyL: 'L',
  KeyZ: 'Z',
  KeyX: 'X',
  KeyC: 'C',
  KeyV: 'V',
  KeyB: 'B',
  KeyN: 'N',
  KeyM: 'M',
  KeyQ: 'Q',
  KeyW: 'W',
  KeyE: 'E',
  KeyR: 'R',
  KeyT: 'T',
  KeyY: 'Y',
  KeyU: 'U',
  KeyI: 'I',
  KeyO: 'O',
  KeyP: 'P',
  BracketLeft: '[',
  BracketRight: ']',
  Backslash: '\\',
  Quote: "'",
  Comma: ',',
  Period: '.',
  Slash: '/',
  F1: 'F1',
  F2: 'F2',
  F3: 'F3',
  F4: 'F4',
  F5: 'F5',
  F6: 'F6',
  F7: 'F7',
  F8: 'F8',
  F9: 'F9',
  F10: 'F10',
  F11: 'F11',
  F12: 'F12',
  Numpad1: 'N1',
  Numpad2: 'N2',
  Numpad3: 'N3',
  Numpad4: 'N4',
  Numpad5: 'N5',
  Numpad6: 'N6',
  Space: 'SPC',
  Semicolon: ';',
};

export function getLaneConfigs(keyMode: KeyMode, customKeys?: string[]): LaneConfig[] {
  const keys = customKeys && customKeys.length > 0 ? customKeys : DEFAULT_KEY_BINDINGS[keyMode];

  if (keyMode === '28Key') {
    const octaves = [2, 3, 4, 5];
    const notesInOctave = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
    const blackKeyInfo = [
      { hasBlack: true, name: 'C#' },
      { hasBlack: true, name: 'D#' },
      { hasBlack: false, name: '' },
      { hasBlack: true, name: 'F#' },
      { hasBlack: true, name: 'G#' },
      { hasBlack: true, name: 'A#' },
      { hasBlack: false, name: '' },
    ];
    const colorThemes: LaneConfig['colorTheme'][] = ['blue', 'cyan', 'yellow', 'emerald'];

    const configs: LaneConfig[] = [];
    for (let octIdx = 0; octIdx < octaves.length; octIdx++) {
      const oct = octaves[octIdx];
      const theme = colorThemes[octIdx];

      for (let noteIdx = 0; noteIdx < notesInOctave.length; noteIdx++) {
        const lane = octIdx * 7 + noteIdx;
        const code = keys[lane] || `Key${lane}`;
        const noteName = `${notesInOctave[noteIdx]}${oct}`;
        const bInfo = blackKeyInfo[noteIdx];

        configs.push({
          lane,
          keyLabel: KEY_DISPLAY_LABELS[code] || code.replace('Key', '').replace('Digit', ''),
          noteName,
          octave: oct,
          isBlackKey: false,
          hasBlackKeyAbove: bInfo.hasBlack,
          blackKeyName: bInfo.hasBlack ? `${bInfo.name}${oct}` : undefined,
          colorTheme: theme,
        });
      }
    }
    return configs;
  }

  if (keyMode === '7Key') {
    const themes: LaneConfig['colorTheme'][] = [
      'blue', 'yellow', 'blue', 'yellow', 'blue', 'yellow', 'blue'
    ];
    const defaultNotes = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4'];

    return keys.map((code, idx) => ({
      lane: idx,
      keyLabel: KEY_DISPLAY_LABELS[code] || code.replace('Key', ''),
      noteName: defaultNotes[idx] || `L${idx + 1}`,
      octave: 4,
      isBlackKey: false,
      colorTheme: themes[idx] || 'blue',
    }));
  }

  if (keyMode === '8Key') {
    const defaultNotes = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'];
    return keys.map((code, idx) => ({
      lane: idx,
      keyLabel: KEY_DISPLAY_LABELS[code] || code.replace('Key', ''),
      noteName: defaultNotes[idx] || `L${idx + 1}`,
      octave: idx === 7 ? 5 : 4,
      isBlackKey: false,
      colorTheme: idx % 2 === 0 ? 'cyan' : 'purple',
    }));
  }

  // 14Key (Two full octaves C4 to B5)
  const notes14 = [
    'C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4',
    'C5', 'D5', 'E5', 'F5', 'G5', 'A5', 'B5'
  ];

  if (keyMode === '64Key') {
    // 64 Chromatic Keys from C2 (MIDI 36) to D#7 (MIDI 99)
    const baseMidi = 36;
    const colorThemes: LaneConfig['colorTheme'][] = [
      'blue',    // Octave 2
      'cyan',    // Octave 3
      'yellow',  // Octave 4 (Middle C)
      'emerald', // Octave 5
      'purple',  // Octave 6
      'rose',    // Octave 7
    ];

    const configs: LaneConfig[] = [];
    for (let i = 0; i < 64; i++) {
      const midi = baseMidi + i;
      const noteName = midiToNoteName(midi);
      const isBlack = noteName.includes('#') || noteName.includes('b');
      const octave = Math.floor(midi / 12) - 1;
      const themeIdx = Math.max(0, Math.min(colorThemes.length - 1, octave - 2));
      const code = keys[i] || `K${i + 1}`;

      configs.push({
        lane: i,
        keyLabel: KEY_DISPLAY_LABELS[code] || code.replace('Key', '').replace('Digit', ''),
        noteName,
        octave,
        isBlackKey: isBlack,
        colorTheme: isBlack ? 'purple' : colorThemes[themeIdx],
      });
    }
    return configs;
  }

  return keys.map((code, idx) => ({
    lane: idx,
    keyLabel: KEY_DISPLAY_LABELS[code] || code.replace('Key', ''),
    noteName: notes14[idx] || `K${idx + 1}`,
    octave: idx >= 7 ? 5 : 4,
    isBlackKey: false,
    colorTheme: idx >= 7 ? 'cyan' : 'yellow',
  }));
}

// Judgment time windows in milliseconds
export const JUDGMENT_WINDOWS = {
  MARVELOUS: 45, // ms
  PERFECT: 85,   // ms
  GREAT: 140,    // ms
  GOOD: 200,     // ms
  MISS: 260,     // ms
};

// Judgment score weights (out of 1,000,000 max score)
export const JUDGMENT_SCORES = {
  MARVELOUS: 1000,
  PERFECT: 850,
  GREAT: 550,
  GOOD: 250,
  MISS: 0,
};
