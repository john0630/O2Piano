/**
 * Piano Sheet Music Converter
 * Handles:
 * 1. Image/PDF sheet music conversion via high-precision AI OMR backend (/api/convert-sheet)
 * 2. MusicXML (.musicxml, .xml) client-side parser with dual-staff (RH/LH) precision
 * 3. Standard MIDI (.mid, .midi) file parser with polyphonic timing preservation
 * 4. ABC notation (.abc) client-side parser
 */

import { noteNameToMidi, midiToNoteName } from '../audio/PianoSynthesizer';
import { normalizePitch } from './songParser';
import { hasPlayableNotation } from './sheetNotation';
import { KeyMode } from '../types/game';

export type SheetAiProvider = 'gemini' | 'codex';

export interface SheetConversionResult {
  notation: string;
  sourceType: 'image' | 'musicxml' | 'abc' | 'midi' | 'text';
  title?: string;
  artist?: string;
  bpm?: number;
  timeSignature?: string;
  keySignature?: string;
  measuresCount?: number;
  noteCount?: number;
  analysis?: string;
  provider?: SheetAiProvider;
  modelUsed?: string;
  error?: string;
}

/**
 * Call server-side optical music recognition for sheet images / PDFs.
 * The user chooses Gemini or Codex; an optional API key overrides the server env key.
 */
export async function convertSheetImage(
  file: File | Blob,
  fileName: string = 'sheet.png',
  targetKeyMode: KeyMode = '64Key',
  provider: SheetAiProvider = 'gemini',
  apiKey?: string
): Promise<SheetConversionResult> {
  const base64Data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1] || result;
      resolve(base64);
    };
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });

  const response = await fetch('/api/convert-sheet', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      imageBase64: base64Data,
      mimeType: file.type || (fileName.endsWith('.pdf') ? 'application/pdf' : 'image/png'),
      fileName,
      targetKeyMode,
      provider,
      apiKey: apiKey?.trim() || undefined,
    }),
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    const message = errData.error || `Server responded with status ${response.status}`;
    throw new Error(`Sheet Reading Error: ${message}`);
  }

  const data = await response.json();

  if (!data.notation || data.notation.includes('(No musical data found)') || !hasPlayableNotation(data.notation)) {
    throw new Error(
      'The model described the sheet but did not return playable RH/LH notes such as "RH: Bb4:1.0 F4:0.5". Try the other engine, or upload a straighter scan.'
    );
  }

  return {
    notation: data.notation,
    analysis: data.analysis,
    sourceType: 'image',
    title: data.title || data.fileName || fileName.replace(/\.[^/.]+$/, ''),
    artist: data.artist || 'Classical Composer',
    bpm: data.bpm || 100,
    timeSignature: data.timeSignature,
    keySignature: data.keySignature,
    measuresCount: data.measuresCount,
    provider: data.provider,
    modelUsed: data.modelUsed,
  };
}

/**
 * Parse MusicXML format (.musicxml, .xml) with full dual-staff (Treble/Bass) tracking
 */
export function convertMusicXml(
  xmlText: string,
  targetKeyMode: KeyMode = '64Key'
): SheetConversionResult {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xmlText, 'text/xml');

    const parserError = doc.querySelector('parsererror');
    if (parserError) {
      throw new Error('Invalid XML document format');
    }

    const titleElem = doc.querySelector('work-title, movement-title');
    const title = titleElem?.textContent?.trim() || 'Imported Sheet Music';

    const composerElem = doc.querySelector('creator[type="composer"], creator');
    const artist = composerElem?.textContent?.trim() || 'Classical';

    // Divisions per quarter note
    const divisionsElem = doc.querySelector('divisions');
    const divisions = divisionsElem ? Math.max(1, parseInt(divisionsElem.textContent || '1', 10)) : 1;

    // Tempo / BPM
    const soundElem = doc.querySelector('sound[tempo]');
    const bpm = soundElem ? Math.round(parseFloat(soundElem.getAttribute('tempo') || '100')) : 100;

    // Time signature
    const beatsElem = doc.querySelector('time > beats');
    const beatTypeElem = doc.querySelector('time > beat-type');
    const timeSig = beatsElem && beatTypeElem ? `${beatsElem.textContent}/${beatTypeElem.textContent}` : '4/4';

    // Key signature (fifths)
    const fifthsElem = doc.querySelector('key > fifths');
    const fifths = fifthsElem ? parseInt(fifthsElem.textContent || '0', 10) : 0;
    const keyMap: Record<number, string> = {
      0: 'C Major',
      1: 'G Major (1#)',
      2: 'D Major (2#)',
      3: 'A Major (3#)',
      4: 'E Major (4#)',
      5: 'B Major (5#)',
      '-1': 'F Major (1b)',
      '-2': 'Bb Major (2b)',
      '-3': 'Eb Major (3b)',
      '-4': 'Ab Major (4b)',
    };
    const keySignature = keyMap[fifths] || `${fifths} accidentals`;

    const measures = doc.querySelectorAll('measure');
    const outputLines: string[] = [
      `# Title: ${title}`,
      `# Artist: ${artist}`,
      `# BPM: ${bpm}`,
      `# TimeSignature: ${timeSig}`,
      `# KeyMode: ${targetKeyMode}`,
      `# Difficulty: Normal`,
      '',
    ];

    let totalNotes = 0;

    measures.forEach((measure, mIdx) => {
      const measureNum = measure.getAttribute('number') || `${mIdx + 1}`;
      const rhTokens: string[] = [];
      const lhTokens: string[] = [];

      // Current position in measure in divisions
      let currentDivisions = 0;
      let lastNoteStaff = 1;

      // Children of measure can be <note>, <backup>, <forward>
      const children = Array.from(measure.children);

      children.forEach((child) => {
        const tagName = child.tagName.toLowerCase();

        if (tagName === 'backup') {
          const durElem = child.querySelector('duration');
          const durUnits = durElem ? parseInt(durElem.textContent || '0', 10) : 0;
          currentDivisions = Math.max(0, currentDivisions - durUnits);
          return;
        }

        if (tagName === 'forward') {
          const durElem = child.querySelector('duration');
          const durUnits = durElem ? parseInt(durElem.textContent || '0', 10) : 0;
          currentDivisions += durUnits;
          return;
        }

        if (tagName === 'note') {
          const isRest = child.querySelector('rest') !== null;
          const isChord = child.querySelector('chord') !== null;
          const staffElem = child.querySelector('staff');
          const staff = staffElem ? parseInt(staffElem.textContent || '1', 10) : lastNoteStaff;
          lastNoteStaff = staff;

          const durationElem = child.querySelector('duration');
          const durUnits = durationElem ? parseInt(durationElem.textContent || '1', 10) : divisions;
          const durBeats = Math.max(0.125, durUnits / divisions);

          const targetList = staff === 2 ? lhTokens : rhTokens;

          if (isRest) {
            targetList.push(`R:${durBeats.toFixed(2).replace(/\.?0+$/, '')}`);
            if (!isChord) {
              currentDivisions += durUnits;
            }
            return;
          }

          const stepElem = child.querySelector('step');
          const octaveElem = child.querySelector('octave');
          const alterElem = child.querySelector('alter');

          if (stepElem && octaveElem) {
            const step = stepElem.textContent?.trim().toUpperCase() || 'C';
            const octave = octaveElem.textContent?.trim() || '4';
            const alter = alterElem ? parseInt(alterElem.textContent || '0', 10) : 0;
            const accidental = alter === 1 ? '#' : alter === -1 ? 'b' : '';
            const noteStr = normalizePitch(`${step}${accidental}${octave}`, 7);
            const durStr = durBeats.toFixed(2).replace(/\.?0+$/, '');
            const tieTypes = Array.from(child.querySelectorAll('tie, tied')).map((el) => el.getAttribute('type'));
            const tieStops = tieTypes.includes('stop');
            const tieStarts = tieTypes.includes('start');

            if (tieStops && !isChord && targetList.length > 0) {
              const lastToken = targetList[targetList.length - 1].replace(/~$/, '');
              const tied = lastToken.match(/^([A-G][#b]?\d+):(\d+(?:\.\d+)?)$/);
              if (tied && tied[1] === noteStr) {
                const summed = (parseFloat(tied[2]) + parseFloat(durStr)).toFixed(2).replace(/\.?0+$/, '');
                targetList[targetList.length - 1] = tieStarts ? `${noteStr}:${summed}~` : `${noteStr}:${summed}`;
                if (!isChord) currentDivisions += durUnits;
                return;
              }
            }

            if (isChord && targetList.length > 0) {
              const lastToken = targetList[targetList.length - 1];
              if (lastToken.includes(':')) {
                const [prevNotes, prevDur] = lastToken.split(':');
                const cleanPrev = prevNotes.replace(/^\[/, '').replace(/\]$/, '');
                targetList[targetList.length - 1] = `[${cleanPrev},${noteStr}]:${prevDur}`;
              }
            } else {
              targetList.push(tieStarts ? `${noteStr}:${durStr}~` : `${noteStr}:${durStr}`);
            }
            totalNotes++;
          }

          if (!isChord) {
            currentDivisions += durUnits;
          }
        }
      });

      if (rhTokens.length > 0 || lhTokens.length > 0) {
        outputLines.push(`Measure ${measureNum}:`);
        if (rhTokens.length > 0) {
          outputLines.push(`RH: ${rhTokens.join(' ')}`);
        }
        if (lhTokens.length > 0) {
          outputLines.push(`LH: ${lhTokens.join(' ')}`);
        }
        outputLines.push('');
      }
    });

    return {
      notation: outputLines.join('\n').trim(),
      sourceType: 'musicxml',
      title,
      artist,
      bpm,
      timeSignature: timeSig,
      keySignature,
      measuresCount: measures.length,
      noteCount: totalNotes,
    };
  } catch (err: any) {
    return {
      notation: '',
      sourceType: 'musicxml',
      error: `MusicXML parsing failed: ${err.message}`,
    };
  }
}

/**
 * Standard MIDI file parser (.mid, .midi) with polyphonic chord & timestamp preservation
 */
export function convertMidiFile(
  arrayBuffer: ArrayBuffer,
  targetKeyMode: KeyMode = '64Key'
): SheetConversionResult {
  try {
    const data = new DataView(arrayBuffer);
    let offset = 0;

    const headerChunk = String.fromCharCode(
      data.getUint8(offset++),
      data.getUint8(offset++),
      data.getUint8(offset++),
      data.getUint8(offset++)
    );

    if (headerChunk !== 'MThd') {
      throw new Error('Invalid MIDI file: MThd header chunk not found');
    }

    const headerLength = data.getUint32(offset);
    offset += 4;
    const format = data.getUint16(offset);
    offset += 2;
    const numTracks = data.getUint16(offset);
    offset += 2;
    const division = data.getUint16(offset);
    offset += 2;

    const ticksPerQuarter = (division & 0x8000) === 0 ? division : 480;

    interface MidiRawNote {
      noteNumber: number;
      startBeat: number;
      durationBeats: number;
    }

    const rawNotes: MidiRawNote[] = [];
    let bpm = 120;
    let trackName = 'Imported MIDI Piano Sheet';

    for (let t = 0; t < numTracks; t++) {
      if (offset >= data.byteLength) break;

      const trackChunk = String.fromCharCode(
        data.getUint8(offset++),
        data.getUint8(offset++),
        data.getUint8(offset++),
        data.getUint8(offset++)
      );

      if (trackChunk !== 'MTrk') {
        break;
      }

      const trackLength = data.getUint32(offset);
      offset += 4;
      const trackEnd = offset + trackLength;

      let currentTicks = 0;
      let runningStatus = 0;
      const activeNotes = new Map<number, number>();

      while (offset < trackEnd) {
        let delta = 0;
        let byte = 0;
        do {
          byte = data.getUint8(offset++);
          delta = (delta << 7) | (byte & 0x7f);
        } while (byte & 0x80);

        currentTicks += delta;

        let status = data.getUint8(offset++);
        if ((status & 0x80) === 0) {
          status = runningStatus;
          offset--;
        } else {
          runningStatus = status;
        }

        const eventType = status & 0xf0;

        if (status === 0xff) {
          const metaType = data.getUint8(offset++);
          let metaLen = 0;
          let mByte = 0;
          do {
            mByte = data.getUint8(offset++);
            metaLen = (metaLen << 7) | (mByte & 0x7f);
          } while (mByte & 0x80);

          if (metaType === 0x03 && metaLen > 0) {
            let nameStr = '';
            for (let k = 0; k < metaLen; k++) {
              nameStr += String.fromCharCode(data.getUint8(offset + k));
            }
            if (nameStr.trim()) trackName = nameStr.trim();
          } else if (metaType === 0x51 && metaLen === 3) {
            const microsecondsPerQuarter =
              (data.getUint8(offset) << 16) |
              (data.getUint8(offset + 1) << 8) |
              data.getUint8(offset + 2);
            bpm = Math.round(60000000 / microsecondsPerQuarter);
          }
          offset += metaLen;
        } else if (eventType === 0x90) {
          const noteNumber = data.getUint8(offset++);
          const velocity = data.getUint8(offset++);

          if (velocity > 0) {
            activeNotes.set(noteNumber, currentTicks);
          } else {
            const startTicks = activeNotes.get(noteNumber);
            if (startTicks !== undefined) {
              const durTicks = Math.max(ticksPerQuarter / 4, currentTicks - startTicks);
              rawNotes.push({
                noteNumber,
                startBeat: startTicks / ticksPerQuarter,
                durationBeats: durTicks / ticksPerQuarter,
              });
              activeNotes.delete(noteNumber);
            }
          }
        } else if (eventType === 0x80) {
          const noteNumber = data.getUint8(offset++);
          data.getUint8(offset++);
          const startTicks = activeNotes.get(noteNumber);
          if (startTicks !== undefined) {
            const durTicks = Math.max(ticksPerQuarter / 4, currentTicks - startTicks);
            rawNotes.push({
              noteNumber,
              startBeat: startTicks / ticksPerQuarter,
              durationBeats: durTicks / ticksPerQuarter,
            });
            activeNotes.delete(noteNumber);
          }
        } else if (eventType === 0xc0 || eventType === 0xd0) {
          offset += 1;
        } else if (eventType === 0xb0 || eventType === 0xe0) {
          offset += 2;
        }
      }
    }

    rawNotes.sort((a, b) => a.startBeat - b.startBeat);

    // Group notes by beat to generate clean, polyphonic notation with exact start beats
    const formattedLines: string[] = [
      `# Title: ${trackName}`,
      `# Artist: Piano MIDI Arrangement`,
      `# BPM: ${bpm}`,
      `# KeyMode: ${targetKeyMode}`,
      `# Difficulty: Hard`,
      '',
    ];

    // Format notes as beat-aligned timestamps: e.g. "0.00 [C3,E4,G4] 1.00"
    const beatGroups = new Map<number, { notes: string[]; maxDur: number }>();

    rawNotes.slice(0, 1200).forEach((n) => {
      // Quantize to nearest 1/16th beat (0.25) or 1/32th beat for clean alignment
      const roundedBeat = Math.round(n.startBeat * 16) / 16;
      let midiNum = n.noteNumber;

      if (targetKeyMode === '64Key') {
        // 64 Chromatic Keys: C2 (MIDI 36) to D#7 (MIDI 99)
        while (midiNum < 36) midiNum += 12;
        while (midiNum > 99) midiNum -= 12;
      } else if (targetKeyMode === '28Key') {
        while (midiNum < 36) midiNum += 12;
        while (midiNum > 83) midiNum -= 12;
      }

      const noteName = normalizePitch(midiToNoteName(midiNum), 7);
      const dur = Math.max(0.25, Math.round(n.durationBeats * 4) / 4);

      if (!beatGroups.has(roundedBeat)) {
        beatGroups.set(roundedBeat, { notes: [noteName], maxDur: dur });
      } else {
        const group = beatGroups.get(roundedBeat)!;
        if (!group.notes.includes(noteName)) {
          group.notes.push(noteName);
        }
        if (dur > group.maxDur) {
          group.maxDur = dur;
        }
      }
    });

    const sortedBeats = Array.from(beatGroups.keys()).sort((a, b) => a - b);

    sortedBeats.forEach((beat) => {
      const group = beatGroups.get(beat)!;
      const durStr = group.maxDur.toFixed(2).replace(/\.?0+$/, '');
      const noteToken = group.notes.length === 1 ? group.notes[0] : `[${group.notes.join(',')}]`;
      formattedLines.push(`${beat.toFixed(2)} ${noteToken} ${durStr}`);
    });

    return {
      notation: formattedLines.join('\n'),
      sourceType: 'midi',
      title: trackName,
      bpm,
      noteCount: rawNotes.length,
    };
  } catch (err: any) {
    return {
      notation: '',
      sourceType: 'midi',
      error: `MIDI parsing failed: ${err.message}`,
    };
  }
}

/**
 * Parse ABC notation format (.abc)
 */
export function convertAbcNotation(
  abcText: string,
  targetKeyMode: KeyMode = '64Key'
): SheetConversionResult {
  try {
    const lines = abcText.split('\n');
    let title = 'ABC Sheet Music';
    let artist = 'Traditional';
    let bpm = 110;
    let defaultLength = 1 / 8; // L:1/8
    let key = 'C';
    const noteTokens: string[] = [];

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;

      if (line.startsWith('T:')) {
        title = line.substring(2).trim();
      } else if (line.startsWith('C:')) {
        artist = line.substring(2).trim();
      } else if (line.startsWith('Q:')) {
        const qMatch = line.match(/(\d+)/);
        if (qMatch) bpm = parseInt(qMatch[1], 10);
      } else if (line.startsWith('L:')) {
        const lMatch = line.match(/1\/(\d+)/);
        if (lMatch) defaultLength = 1 / parseInt(lMatch[1], 10);
      } else if (line.startsWith('K:')) {
        key = line.substring(2).trim();
      } else if (!line.match(/^[A-Za-z]:/)) {
        // Music body line
        const regex = /([_^_=]?)([A-Ga-g])([,']*)(\d*)/g;
        let match;
        while ((match = regex.exec(line)) !== null) {
          const accidental = match[1] === '^' ? '#' : match[1] === '_' ? 'b' : '';
          const letter = match[2];
          const octaveMod = match[3];
          const durMultiplier = match[4] ? parseInt(match[4], 10) : 1;

          let baseOctave = letter === letter.toUpperCase() ? 4 : 5;
          if (octaveMod) {
            for (const char of octaveMod) {
              if (char === ',') baseOctave--;
              if (char === "'") baseOctave++;
            }
          }

          const pitch = normalizePitch(`${letter.toUpperCase()}${accidental}${baseOctave}`, 7);
          const durationBeats = durMultiplier * defaultLength * 4; // in quarter beats
          const durStr = durationBeats.toFixed(2).replace(/\.?0+$/, '');
          noteTokens.push(`${pitch}:${durStr}`);
        }
      }
    }

    const outputNotation = [
      `# Title: ${title}`,
      `# Artist: ${artist}`,
      `# BPM: ${bpm}`,
      `# Key: ${key}`,
      `# KeyMode: ${targetKeyMode}`,
      `# Difficulty: Normal`,
      '',
      noteTokens.join(' '),
    ].join('\n');

    return {
      notation: outputNotation,
      sourceType: 'abc',
      title,
      artist,
      bpm,
      keySignature: key,
      noteCount: noteTokens.length,
    };
  } catch (err: any) {
    return {
      notation: '',
      sourceType: 'abc',
      error: `ABC parsing failed: ${err.message}`,
    };
  }
}
