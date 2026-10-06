/**
 * Sheet Music Notation Engine & Grand Staff Layout Processor
 * Modeled after Scan2Notes (https://scan2notes.klang.io/)
 *
 * Provides:
 * - Dual-staff Grand Staff layout (Treble Clef 𝄞 for Right Hand, Bass Clef 𝄢 for Left Hand)
 * - Diatonic step & pitch vertical staff position calculations
 * - Ledger line generation for notes above/below the 5 staff lines
 * - Accidentals (Sharps ♯, Flats ♭, Naturals ♮)
 * - Measure grouping, measure beat positions, and time tracking
 * - Notehead styling based on duration (Whole, Half, Quarter, Eighth, Sixteenth)
 */

import { GameNote, SongData } from '../types/game';

export interface RenderedStaffNote {
  id: string;
  note: string;
  midi: number;
  time: number;
  duration: number;
  measureIndex: number; // 1-based
  beatInMeasure: number; // 0.0 to 4.0
  staff: 'treble' | 'bass';
  staffY: number; // Y position relative to staff top line
  diatonicStep: number;
  accidental: '#' | 'b' | null;
  hasLedgerLines: boolean;
  ledgerLineYs: number[]; // Y coordinates for ledger lines
  stemDirection: 'up' | 'down';
  headType: 'whole' | 'half' | 'quarter';
  hasFlag: boolean;
  hasDoubleFlag: boolean;
  dotted: boolean;
  tieForward: boolean;
  tiedToPrevious: boolean;
  hand: 'RH' | 'LH';
}

export interface SheetRest {
  id: string;
  time: number;
  duration: number;
  durationInBeats: number;
  measureIndex: number;
  beatInMeasure: number;
  staff: 'treble' | 'bass';
  hand: 'RH' | 'LH';
}

export interface SheetMeasure {
  index: number; // 1-based
  startTime: number; // seconds
  endTime: number; // seconds
  duration: number; // seconds
  notes: RenderedStaffNote[];
  rhNotes: RenderedStaffNote[];
  lhNotes: RenderedStaffNote[];
  rests: SheetRest[];
}

export interface SheetScoreData {
  title: string;
  artist: string;
  bpm: number;
  timeSignature: { beats: number; beatType: number };
  totalMeasures: number;
  duration: number;
  measures: SheetMeasure[];
  allNotes: RenderedStaffNote[];
}

// Semitone offset to diatonic step within octave: C=0, D=1, E=2, F=3, G=4, A=5, B=6
const SEMITONE_TO_DIATONIC: number[] = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];
const SEMITONE_IS_ACCIDENTAL: boolean[] = [false, true, false, true, false, false, true, false, true, false, true, false];

/**
 * Calculate diatonic step relative to Middle C (C4 = 0)
 * D4 = 1, E4 = 2, F4 = 3, G4 = 4, A4 = 5, B4 = 6, C5 = 7, etc.
 * B3 = -1, A3 = -2, G3 = -3, F3 = -4, E3 = -5, D3 = -6, C3 = -7, etc.
 */
export function midiToDiatonicStep(midi: number): { step: number; isSharp: boolean } {
  const octave = Math.floor(midi / 12) - 1;
  const semitone = ((midi % 12) + 12) % 12;
  const stepInOctave = SEMITONE_TO_DIATONIC[semitone];
  const step = (octave - 4) * 7 + stepInOctave;
  const isSharp = SEMITONE_IS_ACCIDENTAL[semitone];
  return { step, isSharp };
}

/**
 * Line spacing on staff in pixels
 * 5 lines = 4 spaces of 10px each = 40px total staff height
 */
export const LINE_SPACING = 10;
export const HALF_SPACING = LINE_SPACING / 2; // 5px between line and space

/**
 * Treble Staff lines (from top line 5 to bottom line 1):
 * Line 5 (top): F5 (step 10 relative to C4) -> Y = 0
 * Line 4: D5 (step 8) -> Y = 10
 * Line 3: B4 (step 6) -> Y = 20
 * Line 2: G4 (step 4) -> Y = 30
 * Line 1 (bottom): E4 (step 2) -> Y = 40
 *
 * Bass Staff lines:
 * Line 5 (top): A3 (step -2 relative to C4) -> Y = 0
 * Line 4: F3 (step -4) -> Y = 10
 * Line 3: D3 (step -6) -> Y = 20
 * Line 2: B2 (step -8) -> Y = 30
 * Line 1 (bottom): G2 (step -10) -> Y = 40
 */
export function calculateStaffPosition(midi: number, writtenNote?: string): {
  staff: 'treble' | 'bass';
  staffY: number;
  diatonicStep: number;
  accidental: '#' | 'b' | null;
  ledgerLineYs: number[];
  stemDirection: 'up' | 'down';
  hand: 'RH' | 'LH';
} {
  const fromMidi = midiToDiatonicStep(midi);
  let step = fromMidi.step;
  let accidental: '#' | 'b' | null = fromMidi.isSharp ? '#' : null;
  // Use the written name so Bb sits on B, not on A with a sharp.
  const spelled = writtenNote?.match(/^([A-G])([#b]?)(-?\d+)$/);
  if (spelled) {
    const letterStep = 'CDEFGAB'.indexOf(spelled[1]);
    const octave = Number(spelled[3]);
    step = (octave - 4) * 7 + letterStep;
    accidental = spelled[2] === '#' ? '#' : spelled[2] === 'b' ? 'b' : null;
  }

  // Decide clef: Middle C (C4, step 0, MIDI 60) and above goes to Treble (Right Hand)
  // Below C4 goes to Bass (Left Hand)
  const isTreble = midi >= 60;
  const staff: 'treble' | 'bass' = isTreble ? 'treble' : 'bass';
  const hand: 'RH' | 'LH' = isTreble ? 'RH' : 'LH';

  let staffY = 0;
  const ledgerLineYs: number[] = [];

  if (isTreble) {
    // Reference: F5 (step 10) is Y = 0 (top line of treble staff)
    // Each diatonic step lowers Y by HALF_SPACING (5px)
    staffY = (10 - step) * HALF_SPACING;

    // Treble staff lines are Y = 0, 10, 20, 30, 40
    // Notes below bottom line (Y > 40): Middle C (C4, step 0) is at Y = 50 (ledger line at 50)
    if (staffY >= 50) {
      for (let y = 50; y <= staffY + 2; y += LINE_SPACING) {
        ledgerLineYs.push(y);
      }
    }
    // Notes above top line (Y < 0): A5 (step 12) is at Y = -10 (ledger line at -10)
    if (staffY <= -10) {
      for (let y = -10; y >= staffY - 2; y -= LINE_SPACING) {
        ledgerLineYs.push(y);
      }
    }
  } else {
    // Reference: A3 (step -2) is Y = 0 (top line of bass staff)
    staffY = (-2 - step) * HALF_SPACING;

    // Bass staff lines are Y = 0, 10, 20, 30, 40
    // Notes above top line (Y < 0): Middle C (C4, step 0) is at Y = -10 (ledger line at -10)
    if (staffY <= -10) {
      for (let y = -10; y >= staffY - 2; y -= LINE_SPACING) {
        ledgerLineYs.push(y);
      }
    }
    // Notes below bottom line (Y > 40): E2 (step -12) is at Y = 50 (ledger line at 50)
    if (staffY >= 50) {
      for (let y = 50; y <= staffY + 2; y += LINE_SPACING) {
        ledgerLineYs.push(y);
      }
    }
  }

  // Middle line of staff is Y = 20 (Line 3).
  // Notes below middle line (staffY > 20) have stems pointing UP.
  // Notes on or above middle line (staffY <= 20) have stems pointing DOWN.
  const stemDirection: 'up' | 'down' = staffY > 20 ? 'up' : 'down';

  return {
    staff,
    staffY,
    diatonicStep: step,
    accidental,
    ledgerLineYs,
    stemDirection,
    hand,
  };
}

/**
 * Convert SongData into fully processed SheetScoreData with measures, staves & layout
 */
export function buildScoreFromSong(song: SongData): SheetScoreData {
  const bpm = Math.max(30, Math.min(240, song.bpm || 100));
  const beatsPerMeasure = 4; // Standard 4/4
  const beatDuration = 60 / bpm;
  const measureDuration = beatDuration * beatsPerMeasure;

  const totalSongDuration = song.duration > 0 ? song.duration : Math.max(10, ...song.notes.map((n) => n.time + n.duration));
  const totalMeasures = Math.max(1, Math.ceil(totalSongDuration / measureDuration));

  const measuresMap = new Map<number, SheetMeasure>();

  for (let m = 1; m <= totalMeasures; m++) {
    const startTime = (m - 1) * measureDuration;
    const endTime = m * measureDuration;
    measuresMap.set(m, {
      index: m,
      startTime,
      endTime,
      duration: measureDuration,
      notes: [],
      rhNotes: [],
      lhNotes: [],
      rests: [],
    });
  }

  const allNotes: RenderedStaffNote[] = [];

  // Sort notes chronologically
  const sortedNotes = [...song.notes].sort((a, b) => a.time - b.time || a.midi - b.midi);

  for (const n of sortedNotes) {
    const measureIndex = Math.max(1, Math.floor(n.time / measureDuration) + 1);
    const measureStart = (measureIndex - 1) * measureDuration;
    const timeInMeasure = Math.max(0, n.time - measureStart);
    const beatInMeasure = (timeInMeasure / beatDuration);

    const pos = calculateStaffPosition(n.midi, n.note);

    // Duration in beats to determine notehead and flags
    const durationInBeats = Math.max(0.2, n.duration / beatDuration);
    const dotted =
      Math.abs(durationInBeats - 0.75) < 0.04 ||
      Math.abs(durationInBeats - 1.5) < 0.04 ||
      Math.abs(durationInBeats - 3) < 0.04;
    const baseBeats = dotted ? durationInBeats / 1.5 : durationInBeats;
    let headType: 'whole' | 'half' | 'quarter' = 'quarter';
    let hasFlag = false;
    let hasDoubleFlag = false;

    if (baseBeats >= 3.5) {
      headType = 'whole';
    } else if (baseBeats >= 1.7) {
      headType = 'half';
    } else {
      headType = 'quarter';
      if (baseBeats < 0.3) {
        hasDoubleFlag = true;
      } else if (baseBeats < 0.75) {
        hasFlag = true;
      }
    }

    const staffNote: RenderedStaffNote = {
      id: n.id,
      note: n.note,
      midi: n.midi,
      time: n.time,
      duration: n.duration,
      measureIndex,
      beatInMeasure,
      staff: pos.staff,
      staffY: pos.staffY,
      diatonicStep: pos.diatonicStep,
      accidental: pos.accidental,
      hasLedgerLines: pos.ledgerLineYs.length > 0,
      ledgerLineYs: pos.ledgerLineYs,
      stemDirection: pos.stemDirection,
      headType,
      hasFlag,
      hasDoubleFlag,
      dotted,
      tieForward: n.tieForward === true,
      tiedToPrevious: n.tiedToPrevious === true,
      hand: pos.hand,
    };

    allNotes.push(staffNote);

    let mObj = measuresMap.get(measureIndex);
    if (!mObj) {
      mObj = {
        index: measureIndex,
        startTime: (measureIndex - 1) * measureDuration,
        endTime: measureIndex * measureDuration,
        duration: measureDuration,
        notes: [],
        rhNotes: [],
        lhNotes: [],
        rests: [],
      };
      measuresMap.set(measureIndex, mObj);
    }

    mObj.notes.push(staffNote);
    if (staffNote.hand === 'RH') {
      mObj.rhNotes.push(staffNote);
    } else {
      mObj.lhNotes.push(staffNote);
    }
  }

  (song.rests ?? []).forEach((rest, index) => {
    const measureIndex = Math.max(1, Math.floor(rest.time / measureDuration) + 1);
    const measureStart = (measureIndex - 1) * measureDuration;
    const beatInMeasure = Math.max(0, (rest.time - measureStart) / beatDuration);
    const sheetRest: SheetRest = {
      id: `rest_${index}`,
      time: rest.time,
      duration: rest.duration,
      durationInBeats: Math.max(0.2, rest.duration / beatDuration),
      measureIndex,
      beatInMeasure,
      staff: rest.hand === 'LH' ? 'bass' : 'treble',
      hand: rest.hand,
    };
    const mObj = measuresMap.get(measureIndex);
    if (mObj) mObj.rests.push(sheetRest);
  });

  const measures = Array.from(measuresMap.values()).sort((a, b) => a.index - b.index);

  return {
    title: song.title,
    artist: song.artist,
    bpm,
    timeSignature: { beats: 4, beatType: 4 },
    totalMeasures: measures.length,
    duration: totalSongDuration,
    measures,
    allNotes,
  };
}
