/**
 * High-Accuracy Song Notation Parser and Polyphonic Converter
 * Supports:
 * - Dual-Staff Measure Format (Measure 1: RH: ... LH: ...)
 * - Polyphonic Parallel Tracks (RH: ... LH: ...)
 * - Timestamp / Beat Grid Format (0.0 [C3,E4] 1.0)
 * - Sequential Chord & Note Format ([C3,E4,G4]:1.0 D4:0.5)
 * - Fractional Durations (1/2, 1/4, 3/4, 1/8, 1/16, 3/8)
 * - All Accidentals (#, b) and Natural Notes across C2 to B5
 * - JSON Song Import & Export
 */

import { GameNote, KeyMode, SongData, Difficulty } from '../types/game';
import { noteNameToMidi, midiToNoteName } from '../audio/PianoSynthesizer';

export interface ParseResult {
  song: SongData | null;
  errors: string[];
}

/**
 * Assigns a note's pitch (MIDI number) to a piano key lane (0 to keyCount - 1)
 */
export function assignLaneForNote(midi: number, keyMode: KeyMode): number {
  if (keyMode === '28Key') {
    // 28 keys = 4 full diatonic octaves:
    // Octave 2: C2 (MIDI 36) to B2 (MIDI 47) -> Lanes 0-6
    // Octave 3: C3 (MIDI 48) to B3 (MIDI 59) -> Lanes 7-13
    // Octave 4: C4 (MIDI 60) to B4 (MIDI 71) -> Lanes 14-20
    // Octave 5: C5 (MIDI 72) to B5 (MIDI 83) -> Lanes 21-27
    const semitone = ((midi % 12) + 12) % 12;
    // Map chromatic semitone (0=C, 1=C#, 2=D, 3=D#, 4=E, 5=F, 6=F#, 7=G, 8=G#, 9=A, 10=A#, 11=B)
    // to diatonic lane within octave (0 to 6)
    const diatonicMap: Record<number, number> = {
      0: 0, // C
      1: 0, // C# (shares C lane, with black key button)
      2: 1, // D
      3: 1, // D# (shares D lane, with black key button)
      4: 2, // E
      5: 3, // F
      6: 3, // F# (shares F lane, with black key button)
      7: 4, // G
      8: 4, // G# (shares G lane, with black key button)
      9: 5, // A
      10: 5, // A# (shares A lane, with black key button)
      11: 6, // B
    };

    const octave = Math.floor(midi / 12) - 1; // MIDI 60 is C4 -> 60/12 - 1 = 4
    const clampedOctave = Math.max(2, Math.min(5, octave));
    const octaveOffset = clampedOctave - 2;
    const laneInOctave = diatonicMap[semitone] ?? 0;
    const lane = octaveOffset * 7 + laneInOctave;
    return Math.max(0, Math.min(27, lane));
  }

  if (keyMode === '7Key') {
    const semitone = ((midi % 12) + 12) % 12;
    const diatonicMap: Record<number, number> = {
      0: 0, 1: 0, 2: 1, 3: 1, 4: 2, 5: 3, 6: 3, 7: 4, 8: 4, 9: 5, 10: 5, 11: 6,
    };
    const octave = Math.floor(midi / 12) - 4;
    let lane = (diatonicMap[semitone] ?? 0) + octave;
    lane = ((lane % 7) + 7) % 7;
    return lane;
  }

  if (keyMode === '8Key') {
    const semitone = ((midi % 12) + 12) % 12;
    const diatonicMap: Record<number, number> = {
      0: 0, 1: 0, 2: 1, 3: 1, 4: 2, 5: 3, 6: 3, 7: 4, 8: 4, 9: 5, 10: 5, 11: 6,
    };
    const isHigherOctave = midi >= 72; // C5 or higher
    if (isHigherOctave) return 7;
    return diatonicMap[semitone] ?? 0;
  }

  // 14Key: 2 full octaves (C4 to B5) -> 14 lanes
  if (keyMode === '14Key') {
    const semitone = ((midi % 12) + 12) % 12;
    const diatonicMap: Record<number, number> = {
      0: 0, 1: 0, 2: 1, 3: 1, 4: 2, 5: 3, 6: 3, 7: 4, 8: 4, 9: 5, 10: 5, 11: 6,
    };
    const octave = Math.floor(midi / 12) - 1;
    const octOffset = octave <= 4 ? 0 : 7;
    return octOffset + (diatonicMap[semitone] ?? 0);
  }

  if (keyMode === '64Key') {
    // 64 Chromatic Keys from C2 (MIDI 36) to D#7 (MIDI 99)
    let midiNum = midi;
    while (midiNum < 36) midiNum += 12;
    while (midiNum > 99) midiNum -= 12;
    const lane = midiNum - 36;
    return Math.max(0, Math.min(63, lane));
  }

  return 0;
}

/**
 * Adapts an existing SongData to a new KeyMode (7Key, 14Key, 28Key, 64Key)
 */
export function adaptSongToKeyMode(song: SongData, newKeyMode: KeyMode): SongData {
  if (song.rawNotation) {
    const parsed = parseSongNotation(
      song.rawNotation,
      newKeyMode,
      song.bpm,
      song.title,
      song.artist
    );
    if (parsed.song) {
      return {
        ...parsed.song,
        id: song.id,
        category: song.category,
        isPopular: song.isPopular,
        description: song.description,
        rawNotation: song.rawNotation,
      };
    }
  }

  return {
    ...song,
    keyMode: newKeyMode,
    notes: song.notes.map((n) => ({
      ...n,
      lane: assignLaneForNote(n.midi, newKeyMode),
    })),
  };
}

/**
 * Parses duration strings supporting fractions (1/2, 1/4, 3/4, 1/8, 1/16, 3/8) and decimals
 */
export function parseDurationValue(rawDur: string): number {
  const clean = rawDur.trim();
  if (clean.includes('/')) {
    const [num, den] = clean.split('/').map(Number);
    if (!isNaN(num) && !isNaN(den) && den > 0) {
      // In music notation:
      // 1/4 = quarter note = 1.0 beat
      // 1/2 = half note = 2.0 beats
      // 1/1 = whole note = 4.0 beats
      // 1/8 = eighth note = 0.5 beat
      // 1/16 = sixteenth note = 0.25 beat
      // 3/4 = dotted half = 3.0 beats
      // 3/8 = dotted quarter = 1.5 beats
      return (num / den) * 4.0;
    }
  }
  const parsed = parseFloat(clean);
  if (!isNaN(parsed) && parsed > 0) {
    return parsed;
  }
  return 1.0;
}

/**
 * Normalizes musical note string and clamps octave to piano range (1 to 7)
 */
export function normalizePitch(noteStr: string, maxOctave: number = 7): string {
  const match = noteStr.trim().match(/^([A-Ga-g])([#b]?)(-?\d*)$/);
  if (!match) return noteStr.toUpperCase();
  const letter = match[1].toUpperCase();
  const accidental = match[2];
  let octave = match[3] !== '' ? parseInt(match[3], 10) : 4;
  octave = Math.max(1, Math.min(maxOctave, octave));
  return `${letter}${accidental}${octave}`;
}

/**
 * Transposes musical notation by a number of semitones
 */
export function transposeNotation(notation: string, semitones: number): string {
  if (semitones === 0) return notation;
  return notation.replace(/\b([A-Ga-g][#b]?)([1-7])\b/g, (match, pitch, octStr) => {
    const midi = noteNameToMidi(`${pitch}${octStr}`);
    const newMidi = Math.max(36, Math.min(99, midi + semitones));
    return midiToNoteName(newMidi);
  });
}

/**
 * Shifts musical notation by an integer number of octaves
 */
export function shiftNotationOctaves(notation: string, octaveDelta: number): string {
  if (octaveDelta === 0) return notation;
  return notation.replace(/\b([A-Ga-g][#b]?)([1-7])\b/g, (match, pitch, octStr) => {
    const oct = parseInt(octStr, 10);
    const newOct = Math.max(1, Math.min(7, oct + octaveDelta));
    return `${pitch}${newOct}`;
  });
}

/**
 * Extracts note list from token like "[C3,E4,G4]" or "(C3,E4)" or "C4"
 */
function extractNoteListFromToken(notePart: string): string[] {
  let list: string[] = [];
  if (
    (notePart.startsWith('[') && notePart.endsWith(']')) ||
    (notePart.startsWith('(') && notePart.endsWith(')'))
  ) {
    list = notePart
      .slice(1, -1)
      .split(/[,+]/)
      .map((n) => n.trim())
      .filter(Boolean);
  } else if (notePart.includes('+')) {
    list = notePart
      .split('+')
      .map((n) => n.trim())
      .filter(Boolean);
  } else {
    list = [notePart];
  }
  return list.filter((n) => /^[A-Ga-g][#b]?-?\d*$/.test(n));
}

/**
 * Parses user input text supporting:
 * 1. Measure-based Dual-Staff (Measure X: RH: ... LH: ...)
 * 2. Independent Polyphonic Tracks (RH: ... LH: ...)
 * 3. Timestamped Beats (0.0 [C3,E4] 1.0)
 * 4. Sequential Chord Notation ([C3,E4]:1.0 D4:0.5)
 */
export function parseSongNotation(
  input: string,
  keyMode: KeyMode = '28Key',
  defaultBpm: number = 100,
  title: string = 'Custom Song',
  artist: string = 'User'
): ParseResult {
  const errors: string[] = [];

  // Strip analysis or thinking block if present from AI OMR output
  let cleanInput = input;
  if (input.includes('--- NOTATION ---')) {
    cleanInput = input.split('--- NOTATION ---')[1];
  } else if (input.includes('--- ANALYSIS ---')) {
    const parts = input.split('--- ANALYSIS ---');
    cleanInput = parts[parts.length - 1];
  }

  // Remove code fences ```
  cleanInput = cleanInput.replace(/```[a-z]*\n?/gi, '').trim();

  const lines = cleanInput.split('\n');

  let bpm = defaultBpm;
  let songTitle = title;
  let songArtist = artist;
  let difficulty: Difficulty = 'Normal';
  let beatsPerMeasure = 4.0; // Default 4/4
  let resolvedKeyMode: KeyMode = keyMode;
  let description: string | undefined;
  let category: SongData['category'];
  let isPopular = false;

  const rawNotes: {
    note: string;
    midi: number;
    startBeat: number;
    durBeats: number;
    tieForward?: boolean;
    tiedToPrevious?: boolean;
  }[] = [];
  const rawRests: { startBeat: number; durBeats: number; hand: 'RH' | 'LH' }[] = [];
  // A trailing ~ on a token ties that note into the next same-pitch note.
  let pendingTie: { index: number; note: string; hand: 'RH' | 'LH' | 'MONO' } | null = null;

  // Measure tracking state
  let currentMeasureStartBeat = 0;
  let inMeasureMode = false;
  let currentStaff: 'RH' | 'LH' | 'MONO' = 'MONO';
  let staffBeat = 0;
  let maxBeatInCurrentMeasure = 0;
  let globalSequentialBeat = 0;

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    const rawLine = lines[lineIdx].trim();
    if (!rawLine) continue;

    // Metadata Directives (# Title:, # Artist:, # BPM:, # TimeSignature:)
    if (rawLine.startsWith('#') || rawLine.startsWith('//')) {
      const directiveMatch = rawLine.match(/^[#/]+\s*([A-Za-z]+)\s*[:=]\s*(.+)$/);
      if (directiveMatch) {
        const key = directiveMatch[1].toLowerCase();
        const value = directiveMatch[2].trim();
        if (key === 'title') songTitle = value;
        if (key === 'artist' || key === 'composer') songArtist = value;
        if (key === 'bpm' || key === 'tempo') {
          const parsedBpm = parseFloat(value);
          if (!isNaN(parsedBpm) && parsedBpm > 20 && parsedBpm < 400) {
            bpm = parsedBpm;
          }
        }
        if (key === 'timesignature' || key === 'meter') {
          const m = value.match(/(\d+)\s*\/\s*(\d+)/);
          if (m) {
            const num = parseInt(m[1], 10);
            const den = parseInt(m[2], 10);
            if (den > 0) beatsPerMeasure = (num / den) * 4.0;
          }
        }
        if (key === 'difficulty') {
          if (['Easy', 'Normal', 'Hard'].includes(value)) {
            difficulty = value as Difficulty;
          }
        }
        if (key === 'description') description = value;
        if (key === 'category') {
          if (value === 'Pop' || value === 'Classical' || value === 'Soundtrack' || value === 'Featured') {
            category = value;
          }
        }
        if (key === 'popular') {
          isPopular = /^(1|true|yes)$/i.test(value);
        }
        if (key === 'keymode' || key === 'keys' || key === 'mode') {
          const cleanVal = value.replace(/\s+/g, '');
          if (cleanVal === '64' || cleanVal.toLowerCase() === '64key' || cleanVal.toLowerCase() === '64keys') {
            resolvedKeyMode = '64Key';
          } else if (cleanVal === '28' || cleanVal.toLowerCase() === '28key' || cleanVal.toLowerCase() === '28keys') {
            resolvedKeyMode = '28Key';
          } else if (cleanVal === '14' || cleanVal.toLowerCase() === '14key' || cleanVal.toLowerCase() === '14keys') {
            resolvedKeyMode = '14Key';
          } else if (cleanVal === '8' || cleanVal.toLowerCase() === '8key' || cleanVal.toLowerCase() === '8keys') {
            resolvedKeyMode = '8Key';
          } else if (cleanVal === '7' || cleanVal.toLowerCase() === '7key' || cleanVal.toLowerCase() === '7keys') {
            resolvedKeyMode = '7Key';
          }
        }
      }
      continue;
    }

    // Measure Header: "Measure 1:", "Bar 2:", "Measure 3 (4/4):"
    const measureHeaderMatch = rawLine.match(/^(?:Measure|Bar)\s*(\d+)(?:\s*\(.*?\))?\s*[:\-]?\s*(.*)$/i);
    if (measureHeaderMatch) {
      if (inMeasureMode) {
        // Advance to next measure boundary
        const measureDuration = Math.max(beatsPerMeasure, maxBeatInCurrentMeasure - currentMeasureStartBeat);
        currentMeasureStartBeat += measureDuration;
      }
      inMeasureMode = true;
      maxBeatInCurrentMeasure = currentMeasureStartBeat;
      currentStaff = 'MONO';
      staffBeat = currentMeasureStartBeat;

      const restOfLine = measureHeaderMatch[2].trim();
      if (!restOfLine) continue;
      // If measure header has tokens on same line, continue processing restOfLine
      processContentLine(restOfLine);
      continue;
    }

    // Check if line specifies staff: "RH:", "LH:", "Treble:", "Bass:"
    const staffMatch = rawLine.match(/^(RH|LH|Treble|Bass|Right Hand|Left Hand)\s*[:\-]\s*(.*)$/i);
    if (staffMatch) {
      const staffType = staffMatch[1].toUpperCase();
      const newStaff = staffType.startsWith('R') || staffType.startsWith('T') ? 'RH' : 'LH';
      currentStaff = newStaff;
      // Reset hand cursor back to measure start beat!
      staffBeat = currentMeasureStartBeat;
      const content = staffMatch[2].trim();
      if (content) {
        processContentLine(content);
      }
      continue;
    }

    // Timestamped Format Check: "0.0 C3 2.0" or "0.0 [C3,E4] 1.0" or "beat 0.0: C3:2.0"
    const beatPrefixMatch = rawLine.match(/^(?:beat|time)?\s*(\d+(?:\.\d+)?)\s*[:\s]\s*(.+)$/i);
    const firstToken = rawLine.split(/\s+/)[0];
    const isTimestampLine = !isNaN(parseFloat(firstToken)) && !firstToken.includes(':') && !firstToken.includes('/');

    if (isTimestampLine || beatPrefixMatch) {
      const tokens = rawLine.replace(/^(?:beat|time)\s*/i, '').trim().split(/\s+/);
      const beatNum = parseFloat(tokens[0]);
      if (!isNaN(beatNum) && tokens.length >= 2) {
        let noteToken = tokens[1];
        let durToken = tokens[2] || '1.0';

        if (noteToken.includes(':')) {
          const colIdx = noteToken.lastIndexOf(':');
          durToken = noteToken.substring(colIdx + 1);
          noteToken = noteToken.substring(0, colIdx);
        }

        const durBeats = parseDurationValue(durToken);
        const noteList = extractNoteListFromToken(noteToken);

        for (const n of noteList) {
          const normNote = normalizePitch(n);
          const midi = noteNameToMidi(normNote);
          rawNotes.push({
            note: normNote,
            midi,
            startBeat: beatNum,
            durBeats,
          });
        }
        continue;
      }
    }

    // Standard content line
    processContentLine(rawLine);
  }

  function processContentLine(lineText: string) {
    const tokens = lineText.split(/\s+/);

    for (const rawToken of tokens) {
      const token = rawToken.trim();
      if (!token) continue;

      // Check inline staff markers: e.g. "RH:" or "LH:"
      if (/^(?:RH|LH|Treble|Bass):$/i.test(token)) {
        const staffType = token.toUpperCase();
        currentStaff = staffType.startsWith('R') || staffType.startsWith('T') ? 'RH' : 'LH';
        staffBeat = currentMeasureStartBeat;
        continue;
      }

      // Ignore measure barlines | or ||
      if (/^\|+$/.test(token) || token === '|:' || token === ':|') {
        if (inMeasureMode) {
          const measureDuration = Math.max(beatsPerMeasure, maxBeatInCurrentMeasure - currentMeasureStartBeat);
          currentMeasureStartBeat += measureDuration;
          maxBeatInCurrentMeasure = currentMeasureStartBeat;
          staffBeat = currentMeasureStartBeat;
        }
        continue;
      }

      const tiedForward = token.endsWith('~');
      const playableToken = tiedForward ? token.slice(0, -1) : token;

      let notePart = playableToken;
      let durationInBeats = 1.0;

      if (playableToken.includes(':')) {
        const colonIdx = playableToken.lastIndexOf(':');
        notePart = playableToken.substring(0, colonIdx);
        const durStr = playableToken.substring(colonIdx + 1);
        durationInBeats = parseDurationValue(durStr);
      }

      // Rest detection (e.g. R:1.0, REST:0.5)
      if (notePart.toUpperCase() === 'R' || notePart.toUpperCase() === 'REST') {
        if (pendingTie && pendingTie.hand === currentStaff) pendingTie = null;
        const restHand = currentStaff === 'LH' ? 'LH' : 'RH';
        rawRests.push({
          startBeat: inMeasureMode ? staffBeat : globalSequentialBeat,
          durBeats: durationInBeats,
          hand: restHand,
        });
        if (inMeasureMode) {
          staffBeat += durationInBeats;
          if (staffBeat > maxBeatInCurrentMeasure) maxBeatInCurrentMeasure = staffBeat;
        } else {
          globalSequentialBeat += durationInBeats;
        }
        continue;
      }

      const noteList = extractNoteListFromToken(notePart);
      if (noteList.length === 0) continue;

      const currentStartBeat = inMeasureMode ? staffBeat : globalSequentialBeat;
      const sameHandTie = pendingTie !== null && pendingTie.hand === currentStaff;
      const canContinueTie = sameHandTie && noteList.length === 1;

      if (canContinueTie && normalizePitch(noteList[0]) === pendingTie!.note) {
        // Keep the printed notehead. Playback holds through it instead of striking again.
        rawNotes.push({
          note: pendingTie!.note,
          midi: noteNameToMidi(pendingTie!.note),
          startBeat: currentStartBeat,
          durBeats: durationInBeats,
          tiedToPrevious: true,
          tieForward: tiedForward || undefined,
        });
        pendingTie = tiedForward
          ? { index: rawNotes.length - 1, note: pendingTie!.note, hand: currentStaff }
          : null;
      } else if (!sameHandTie && pendingTie) {
        for (const n of noteList) {
          const normNote = normalizePitch(n);
          const midi = noteNameToMidi(normNote);
          rawNotes.push({
            note: normNote,
            midi,
            startBeat: currentStartBeat,
            durBeats: durationInBeats,
          });
        }
      } else {
        pendingTie = null;
        for (const n of noteList) {
          const normNote = normalizePitch(n);
          const midi = noteNameToMidi(normNote);
          rawNotes.push({
            note: normNote,
            midi,
            startBeat: currentStartBeat,
            durBeats: durationInBeats,
            tieForward: tiedForward && noteList.length === 1 ? true : undefined,
          });
        }
        if (tiedForward && noteList.length === 1) {
          pendingTie = {
            index: rawNotes.length - 1,
            note: normalizePitch(noteList[0]),
            hand: currentStaff,
          };
        }
      }

      if (inMeasureMode) {
        staffBeat += durationInBeats;
        if (staffBeat > maxBeatInCurrentMeasure) {
          maxBeatInCurrentMeasure = staffBeat;
        }
      } else {
        globalSequentialBeat += durationInBeats;
      }
    }
  }

  // Sort notes chronologically by start beat, then by pitch
  rawNotes.sort((a, b) => {
    if (Math.abs(a.startBeat - b.startBeat) > 0.001) {
      return a.startBeat - b.startBeat;
    }
    return a.midi - b.midi;
  });

  const secondsPerBeat = 60 / bpm;
  let noteCounter = 0;
  const gameNotes: GameNote[] = [];
  const rests = rawRests.map((rest) => ({
    time: Math.max(0, rest.startBeat * secondsPerBeat),
    duration: Math.max(0.05, rest.durBeats * secondsPerBeat),
    hand: rest.hand,
  }));

  for (const rn of rawNotes) {
    const time = Math.max(0, rn.startBeat * secondsPerBeat);
    const duration = Math.max(0.12, rn.durBeats * secondsPerBeat);
    const lane = assignLaneForNote(rn.midi, resolvedKeyMode);

    gameNotes.push({
      id: `note_${++noteCounter}`,
      note: rn.note,
      midi: rn.midi,
      time,
      duration,
      lane,
      tieForward: rn.tieForward,
      tiedToPrevious: rn.tiedToPrevious,
    });
  }

  const duration =
    gameNotes.length > 0
      ? gameNotes[gameNotes.length - 1].time + (gameNotes[gameNotes.length - 1].duration || 1) + 2.5
      : 0;

  if (gameNotes.length === 0 && errors.length === 0) {
    errors.push('No playable notes detected. Please provide notes like C4:1.0 D4:0.5 or [C3,E4]:1.0');
  }

  const song: SongData = {
    id: `song_${Date.now()}`,
    title: songTitle,
    artist: songArtist,
    bpm,
    difficulty,
    keyMode: resolvedKeyMode,
    notes: gameNotes,
    rests,
    duration,
    description,
    category,
    isPopular: isPopular || undefined,
    rawNotation: input,
  };

  return { song, errors };
}

/**
 * Validates and parses a JSON song file
 */
export function parseSongJson(jsonString: string): ParseResult {
  try {
    const data = JSON.parse(jsonString);
    if (!data.notes || !Array.isArray(data.notes)) {
      return { song: null, errors: ['Invalid JSON format: missing "notes" array.'] };
    }

    const keyMode = data.keyMode || '28Key';
    const notes: GameNote[] = data.notes.map((n: Partial<GameNote>, idx: number) => ({
      id: n.id || `json_note_${idx + 1}`,
      note: n.note ? normalizePitch(n.note) : 'C4',
      midi: n.midi || noteNameToMidi(n.note || 'C4'),
      time: Math.max(0, n.time || 0),
      duration: Math.max(0.1, n.duration || 0.4),
      lane: n.lane !== undefined ? n.lane : assignLaneForNote(n.midi || 60, keyMode),
    }));

    notes.sort((a, b) => a.time - b.time);

    const song: SongData = {
      id: data.id || `imported_${Date.now()}`,
      title: data.title || 'Imported Song',
      artist: data.artist || 'Unknown Artist',
      bpm: data.bpm || 120,
      difficulty: data.difficulty || 'Normal',
      keyMode,
      notes,
      duration: data.duration || (notes[notes.length - 1]?.time + 2 || 10),
      description: data.description,
      rawNotation: data.rawNotation,
    };

    return { song, errors: [] };
  } catch (err) {
    return { song: null, errors: [`JSON Parse Error: ${(err as Error).message}`] };
  }
}

/**
 * Export song to downloadable JSON
 */
export function exportSongToJson(song: SongData): string {
  return JSON.stringify(song, null, 2);
}
