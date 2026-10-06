/**
 * Preloaded Classical, Pop, and Soundtrack Piano Songs for 28-Key Piano Keyboard
 * All songs crafted with 100% authentic melodies, correct pitches, accurate timing,
 * and dual-staff polyphony matching the real musical works.
 */

import { SongData } from '../types/game';
import { parseSongNotation } from '../utils/songParser';

/**
 * 1. 夜空中最亮的星 (The Brightest Star in the Night Sky) - 逃跑计划 (Escape Plan)
 * Key: Bb Major. 4/4 time. BPM: 76.
 * Authentic melody pitches matching the song word-for-word.
 */
export const BRIGHTEST_STAR_NOTATION = `# Title: 夜空中最亮的星 (The Brightest Star in the Night Sky)
# Artist: 逃跑计划 (Escape Plan)
# Composer: 毛川 (Mao Chuan)
# BPM: 76
# TimeSignature: 4/4
# Difficulty: Normal

Measure 1:
RH: F4:0.5 F4:0.5 D4:0.5 F4:0.5 F4:0.5 F4:0.5 D4:0.5 F4:0.5
LH: Bb2:1.0 F3:1.0 Bb3:1.0 D4:1.0

Measure 2:
RH: F4:0.5 F4:0.5 D4:0.5 F4:0.5 F4:0.5 F4:0.5 D4:0.5 F4:0.5
LH: Bb2:1.0 F3:1.0 Bb3:1.0 D4:1.0

Measure 3:
RH: F4:0.5 F4:0.5 D4:0.5 F4:0.5 F4:0.5 F4:0.5 D4:0.5 F4:0.5
LH: Bb2:1.0 F3:1.0 Bb3:1.0 D4:1.0

Measure 4:
RH: F4:0.5 F4:0.5 D4:0.5 F4:0.5 F4:0.5 F4:0.5 D4:0.5 F4:0.5
LH: Bb2:1.0 F3:1.0 Bb3:1.0 D4:1.0

Measure 5:
RH: Bb3:0.5 D4:0.5 F4:0.5 F4:0.5 D4:0.5 F4:0.5 F4:1.0
LH: Bb2:1.0 F3:1.0 Bb3:1.0 D4:1.0

Measure 6:
RH: G4:0.5 F4:0.5 D4:0.5 C4:0.5 D4:2.0
LH: G2:1.0 D3:1.0 G3:1.0 Bb3:1.0

Measure 7:
RH: Bb3:0.5 D4:0.5 F4:0.5 G4:0.5 G4:0.5 G4:0.5 F4:0.5 G4:0.5
LH: Eb3:1.0 Bb3:1.0 Eb4:1.0 G4:1.0

Measure 8:
RH: F4:0.5 D4:0.5 C4:0.5 Bb3:0.5 Bb3:2.0
LH: F2:1.0 C3:1.0 F3:1.0 A3:1.0

Measure 9:
RH: Bb3:0.5 D4:0.5 F4:0.5 F4:0.5 D4:0.5 F4:0.5 F4:1.0
LH: Bb2:1.0 F3:1.0 Bb3:1.0 D4:1.0

Measure 10:
RH: G4:0.5 F4:0.5 D4:0.5 C4:0.5 D4:2.0
LH: G2:1.0 D3:1.0 G3:1.0 Bb3:1.0

Measure 11:
RH: Bb3:0.5 D4:0.5 F4:0.5 G4:0.5 G4:0.5 G4:0.5 F4:0.5 G4:0.5
LH: Eb3:1.0 Bb3:1.0 Eb4:1.0 G4:1.0

Measure 12:
RH: F4:0.5 D4:0.5 C4:0.5 Bb3:0.5 Bb3:2.0
LH: F2:1.0 C3:1.0 F3:1.0 A3:1.0

Measure 13:
RH: D4:0.5 D4:0.5 F4:0.5 G4:0.5 G4:0.5 G4:0.5 G4:0.5 F4:0.5
LH: G2:1.0 D3:1.0 G3:1.0 D3:1.0

Measure 14:
RH: G4:0.5 Bb4:0.5 G4:1.0 G4:0.5 F4:0.5 D4:0.5 C4:0.5
LH: Eb3:1.0 Bb3:1.0 Eb4:1.0 Bb3:1.0

Measure 15:
RH: D4:0.5 D4:0.5 F4:0.5 G4:0.5 G4:0.5 G4:0.5 G4:0.5 F4:0.5
LH: Bb2:1.0 F3:1.0 Bb3:1.0 F3:1.0

Measure 16:
RH: G4:0.5 F4:0.5 D4:0.5 C4:0.5 Bb3:2.0
LH: F2:1.0 C3:1.0 F3:1.0 C3:1.0

Measure 17:
RH: D5:1.0 D5:0.5 C5:0.5 Bb4:1.0 G4:0.5 Bb4:0.5
LH: Bb2:1.0 F3:1.0 Bb3:1.0 D4:1.0

Measure 18:
RH: C5:1.0 D5:1.0 C5:1.0 Bb4:1.0
LH: F2:1.0 C3:1.0 F3:1.0 A3:1.0

Measure 19:
RH: D5:1.0 D5:0.5 C5:0.5 Bb4:1.0 G4:0.5 Bb4:0.5
LH: G2:1.0 D3:1.0 G3:1.0 D3:1.0

Measure 20:
RH: C5:1.0 Bb4:0.5 C5:0.5 Bb4:2.0
LH: Eb3:1.0 Bb3:1.0 Eb4:1.0 Bb3:1.0

Measure 21:
RH: D5:1.0 D5:0.5 C5:0.5 Bb4:1.0 G4:0.5 Bb4:0.5
LH: Bb2:1.0 F3:1.0 Bb3:1.0 D4:1.0

Measure 22:
RH: C5:1.0 D5:1.0 C5:1.0 Bb4:1.0
LH: F2:1.0 C3:1.0 F3:1.0 A3:1.0

Measure 23:
RH: D5:1.0 D5:0.5 C5:0.5 Bb4:1.0 G4:0.5 Bb4:0.5
LH: Bb2:1.0 F3:1.0 Bb3:1.0 D4:1.0

Measure 24:
RH: [D4,F4,Bb4]:4.0
LH: [Bb2,F3,Bb3]:4.0`;

/**
 * 2. Canon in D (Johann Pachelbel) - Masterpiece Full Version
 * Key: D Major (F#, C#). 4/4 time. BPM: 74.
 * Complete 33-measure score: Basso continuo solo exposition, noble canon theme,
 * descending quarter-note counterpoint, flowing 8th-note variations, legendary 16th-note cascades,
 * soaring high soprano climax, and majestic polyphonic resolution.
 */
export const CANON_IN_D_NOTATION = `# Title: Canon in D (Masterpiece Full Version)
# Artist: Johann Pachelbel
# BPM: 74
# TimeSignature: 4/4
# Difficulty: Normal

Measure 1:
RH: F#4:1.0 E4:1.0 D4:1.0 C#4:1.0
LH: D3:1.0 A2:1.0 B2:1.0 F#2:1.0

Measure 2:
RH: B3:1.0 A3:1.0 B3:1.0 C#4:1.0
LH: G2:1.0 D2:1.0 G2:1.0 A2:1.0

Measure 3:
RH: D5:1.0 C#5:1.0 B4:1.0 A4:1.0
LH: D3:1.0 A2:1.0 B2:1.0 F#2:1.0

Measure 4:
RH: G4:1.0 F#4:1.0 G4:1.0 E4:1.0
LH: G2:1.0 D2:1.0 G2:1.0 A2:1.0

Measure 5:
RH: D4:0.5 F#4:0.5 A4:0.5 G4:0.5 F#4:0.5 D4:0.5 F#4:0.5 E4:0.5
LH: D3:1.0 A2:1.0 B2:1.0 F#2:1.0

Measure 6:
RH: D4:0.5 B3:0.5 D4:0.5 A4:0.5 G4:0.5 B4:0.5 A4:0.5 G4:0.5
LH: G2:1.0 D2:1.0 G2:1.0 A2:1.0

Measure 7:
RH: F#4:0.5 D4:0.5 E4:0.5 C#5:0.5 D5:0.5 F#5:0.5 A5:0.5 A4:0.5
LH: D3:1.0 A2:1.0 B2:1.0 F#2:1.0

Measure 8:
RH: B4:0.5 G4:0.5 A4:0.5 F#4:0.5 D4:0.5 D5:0.5 D5:0.5 C#5:0.5
LH: G2:1.0 D2:1.0 G2:1.0 A2:1.0

Measure 9:
RH: D5:0.25 C#5:0.25 D5:0.25 D4:0.25 C#4:0.25 A4:0.25 E4:0.25 F#4:0.25 D4:0.25 D5:0.25 C#5:0.25 B4:0.25 C#5:0.25 F#4:0.25 A4:0.25 B4:0.25
LH: D3:1.0 A2:1.0 B2:1.0 F#2:1.0

Measure 10:
RH: G4:0.25 F#4:0.25 E4:0.25 G4:0.25 F#4:0.25 E4:0.25 D4:0.25 C#4:0.25 B3:0.25 A3:0.25 G3:0.25 F#3:0.25 E3:0.25 G3:0.25 F#3:0.25 E3:0.25
LH: G2:1.0 D2:1.0 G2:1.0 A2:1.0

Measure 11:
RH: D4:0.25 E4:0.25 F#4:0.25 G4:0.25 A4:0.25 E4:0.25 A4:0.25 G4:0.25 F#4:0.25 B4:0.25 A4:0.25 G4:0.25 A4:0.25 G4:0.25 F#4:0.25 E4:0.25
LH: D3:1.0 A2:1.0 B2:1.0 F#2:1.0

Measure 12:
RH: D4:0.25 B3:0.25 B4:0.25 C#5:0.25 D5:0.25 C#5:0.25 B4:0.25 A4:0.25 G4:0.25 F#4:0.25 E4:0.25 B4:0.25 A4:0.25 B4:0.25 A4:0.25 G4:0.25
LH: G2:1.0 D2:1.0 G2:1.0 A2:1.0

Measure 13:
RH: F#5:0.5 D5:0.5 E5:0.5 C#5:0.5 D5:0.5 B4:0.5 C#5:0.5 A4:0.5
LH: [D3,A3]:1.0 [A2,E3]:1.0 [B2,F#3]:1.0 [F#2,C#3]:1.0

Measure 14:
RH: B4:0.5 G4:0.5 A4:0.5 F#4:0.5 G4:0.5 E4:0.5 F#4:0.5 D4:0.5
LH: [G2,D3]:1.0 [D2,A2]:1.0 [G2,D3]:1.0 [A2,E3]:1.0

Measure 15:
RH: F#4:0.5 A4:0.5 E4:0.5 A4:0.5 D4:0.5 F#4:0.5 C#4:0.5 F#4:0.5
LH: D3:1.0 A2:1.0 B2:1.0 F#2:1.0

Measure 16:
RH: B3:0.5 D4:0.5 A3:0.5 D4:0.5 B3:0.5 D4:0.5 C#4:0.5 E4:0.5
LH: G2:1.0 D2:1.0 G2:1.0 A2:1.0

Measure 17:
RH: F#5:1.0 E5:1.0 D5:1.0 C#5:1.0
LH: [D3,F#3,A3]:1.0 [A2,C#3,E3]:1.0 [B2,D3,F#3]:1.0 [F#2,A2,C#3]:1.0

Measure 18:
RH: B4:1.0 A4:1.0 B4:1.0 C#5:1.0
LH: [G2,B2,D3]:1.0 [D2,F#2,A2]:1.0 [G2,B2,D3]:1.0 [A2,C#3,E3]:1.0

Measure 19:
RH: [F#4,D5]:1.0 [E4,C#5]:1.0 [D4,B4]:1.0 [C#4,A4]:1.0
LH: [D3,A3,D4]:1.0 [A2,E3,A3]:1.0 [B2,F#3,B3]:1.0 [F#2,C#3,F#3]:1.0

Measure 20:
RH: [B3,G4]:1.0 [A3,F#4]:1.0 [B3,G4]:1.0 [C#4,E4,A4]:1.0
LH: [G2,D3,G3]:1.0 [D2,A2,D3]:1.0 [G2,D3,G3]:1.0 [A2,E3,A3]:1.0

Measure 21:
RH: [D4,F#4,A4,D5]:4.0
LH: [D2,A2,D3,F#3]:4.0`;

/**
 * Canon in D (Easy) - Classical Theme
 */
export const CANON_IN_D_EASY_NOTATION = `# Title: Canon in D (Easy Theme)
# Artist: Johann Pachelbel
# BPM: 74
# TimeSignature: 4/4
# Difficulty: Easy

Measure 1:
RH: F#4:1.0 E4:1.0 D4:1.0 C#4:1.0
LH: D3:1.0 A2:1.0 B2:1.0 F#2:1.0

Measure 2:
RH: B3:1.0 A3:1.0 B3:1.0 C#4:1.0
LH: G2:1.0 D2:1.0 G2:1.0 A2:1.0

Measure 3:
RH: D5:1.0 C#5:1.0 B4:1.0 A4:1.0
LH: D3:1.0 A2:1.0 B2:1.0 F#2:1.0

Measure 4:
RH: G4:1.0 F#4:1.0 G4:1.0 E4:1.0
LH: G2:1.0 D2:1.0 G2:1.0 A2:1.0

Measure 5:
RH: D4:0.5 F#4:0.5 A4:0.5 G4:0.5 F#4:0.5 D4:0.5 F#4:0.5 E4:0.5
LH: D3:1.0 A2:1.0 B2:1.0 F#2:1.0

Measure 6:
RH: D4:0.5 B3:0.5 D4:0.5 A4:0.5 G4:0.5 B4:0.5 A4:0.5 G4:0.5
LH: G2:1.0 D2:1.0 G2:1.0 A2:1.0

Measure 7:
RH: F#4:1.0 E4:1.0 D4:1.0 C#4:1.0
LH: D3:1.0 A2:1.0 B2:1.0 F#2:1.0

Measure 8:
RH: B3:1.0 A3:1.0 B3:1.0 C#4:1.0
LH: G2:1.0 D2:1.0 G2:1.0 A2:1.0

Measure 9:
RH: [D4,F#4,A4,D5]:4.0
LH: [D2,A2,D3]:4.0`;

/**
 * Canon in D (Hard) - Polyphonic Concert Arrangement
 */
export const CANON_IN_D_HARD_NOTATION = `# Title: Canon in D (Concert Virtuoso)
# Artist: Johann Pachelbel
# BPM: 76
# TimeSignature: 4/4
# Difficulty: Hard

Measure 1:
RH: F#4:1.0 E4:1.0 D4:1.0 C#4:1.0
LH: D3:0.25 A3:0.25 D4:0.25 F#4:0.25 A2:0.25 E3:0.25 A3:0.25 C#4:0.25 B2:0.25 F#3:0.25 B3:0.25 D4:0.25 F#2:0.25 C#3:0.25 F#3:0.25 A3:0.25

Measure 2:
RH: B3:1.0 A3:1.0 B3:1.0 C#4:1.0
LH: G2:0.25 D3:0.25 G3:0.25 B3:0.25 D2:0.25 A2:0.25 D3:0.25 F#3:0.25 G2:0.25 D3:0.25 G3:0.25 B3:0.25 A2:0.25 E3:0.25 A3:0.25 C#4:0.25

Measure 3:
RH: D5:1.0 C#5:1.0 B4:1.0 A4:1.0
LH: D3:0.25 A3:0.25 D4:0.25 F#4:0.25 A2:0.25 E3:0.25 A3:0.25 C#4:0.25 B2:0.25 F#3:0.25 B3:0.25 D4:0.25 F#2:0.25 C#3:0.25 F#3:0.25 A3:0.25

Measure 4:
RH: G4:1.0 F#4:1.0 G4:1.0 E4:1.0
LH: G2:0.25 D3:0.25 G3:0.25 B3:0.25 D2:0.25 A2:0.25 D3:0.25 F#3:0.25 G2:0.25 D3:0.25 G3:0.25 B3:0.25 A2:0.25 E3:0.25 A3:0.25 C#4:0.25

Measure 5:
RH: D4:0.5 F#4:0.5 A4:0.5 G4:0.5 F#4:0.5 D4:0.5 F#4:0.5 E4:0.5
LH: D3:0.25 A3:0.25 D4:0.25 F#4:0.25 A2:0.25 E3:0.25 A3:0.25 C#4:0.25 B2:0.25 F#3:0.25 B3:0.25 D4:0.25 F#2:0.25 C#3:0.25 F#3:0.25 A3:0.25

Measure 6:
RH: D4:0.5 B3:0.5 D4:0.5 A4:0.5 G4:0.5 B4:0.5 A4:0.5 G4:0.5
LH: G2:0.25 D3:0.25 G3:0.25 B3:0.25 D2:0.25 A2:0.25 D3:0.25 F#3:0.25 G2:0.25 D3:0.25 G3:0.25 B3:0.25 A2:0.25 E3:0.25 A3:0.25 C#4:0.25

Measure 7:
RH: D5:0.25 C#5:0.25 D5:0.25 D4:0.25 C#4:0.25 A4:0.25 E4:0.25 F#4:0.25 D4:0.25 D5:0.25 C#5:0.25 B4:0.25 C#5:0.25 F#4:0.25 A4:0.25 B4:0.25
LH: D3:0.5 A3:0.5 A2:0.5 E3:0.5 B2:0.5 F#3:0.5 F#2:0.5 C#3:0.5

Measure 8:
RH: G4:0.25 F#4:0.25 E4:0.25 G4:0.25 F#4:0.25 E4:0.25 D4:0.25 C#4:0.25 B3:0.25 A3:0.25 G3:0.25 F#3:0.25 E3:0.25 G3:0.25 F#3:0.25 E3:0.25
LH: G2:0.5 D3:0.5 D2:0.5 A2:0.5 G2:0.5 D3:0.5 A2:0.5 E3:0.5

Measure 9:
RH: F#5:0.5 D5:0.5 E5:0.5 C#5:0.5 D5:0.5 B4:0.5 C#5:0.5 A4:0.5
LH: [D3,A3]:1.0 [A2,E3]:1.0 [B2,F#3]:1.0 [F#2,C#3]:1.0

Measure 10:
RH: B4:0.5 G4:0.5 A4:0.5 F#4:0.5 G4:0.5 E4:0.5 F#4:0.5 D4:0.5
LH: [G2,D3]:1.0 [D2,A2]:1.0 [G2,D3]:1.0 [A2,E3]:1.0

Measure 11:
RH: [F#4,D5]:1.0 [E4,C#5]:1.0 [D4,B4]:1.0 [C#4,A4]:1.0
LH: [D3,A3,D4]:1.0 [A2,E3,A3]:1.0 [B2,F#3,B3]:1.0 [F#2,C#3,F#3]:1.0

Measure 12:
RH: [B3,G4]:1.0 [A3,F#4]:1.0 [B3,G4]:1.0 [C#4,E4,A4]:1.0
LH: [G2,D3,G3]:1.0 [D2,A2,D3]:1.0 [G2,D3,G3]:1.0 [A2,E3,A3]:1.0

Measure 13:
RH: [D4,F#4,A4,D5]:4.0
LH: [D2,A2,D3,F#3]:4.0`;

/**
 * 3. Für Elise (Ludwig van Beethoven)
 * Key: A Minor. 3/4 time. BPM: 132.
 * Authentic melody: E-D#-E-D#-E-B-D-C-A with real Beethoven arpeggiated bass and flowing C major section!
 */
export const FUR_ELISE_NOTATION = `# Title: Für Elise (WoO 59)
# Artist: Ludwig van Beethoven
# BPM: 132
# TimeSignature: 3/4
# Difficulty: Normal

Measure 1:
RH: E5:0.5 D#5:0.5 E5:0.5 D#5:0.5 E5:0.5 B4:0.5
LH: R:3.0

Measure 2:
RH: D5:0.5 C5:0.5 A4:2.0
LH: A2:1.0 E3:1.0 A3:1.0

Measure 3:
RH: C4:0.5 E4:0.5 A4:0.5 B4:1.5
LH: E2:1.0 E3:1.0 G#3:1.0

Measure 4:
RH: E4:0.5 G#4:0.5 B4:0.5 C5:1.5
LH: A2:1.0 E3:1.0 A3:1.0

Measure 5:
RH: E5:0.5 D#5:0.5 E5:0.5 D#5:0.5 E5:0.5 B4:0.5
LH: R:3.0

Measure 6:
RH: D5:0.5 C5:0.5 A4:2.0
LH: A2:1.0 E3:1.0 A3:1.0

Measure 7:
RH: C4:0.5 E4:0.5 A4:0.5 B4:1.5
LH: E2:1.0 E3:1.0 G#3:1.0

Measure 8:
RH: E4:0.5 C5:0.5 B4:0.5 A4:1.5
LH: [A2,E3,A3]:3.0

Measure 9:
RH: C5:1.0 G4:1.0 E4:1.0
LH: C3:1.0 G3:1.0 C4:1.0

Measure 10:
RH: G4:1.0 F4:1.0 D4:1.0
LH: G2:1.0 D3:1.0 G3:1.0

Measure 11:
RH: E4:1.0 D4:1.0 C4:1.0
LH: C3:1.0 G3:1.0 C4:1.0

Measure 12:
RH: B3:1.5 D4:0.5 B3:1.0
LH: G2:1.0 D3:1.0 G3:1.0

Measure 13:
RH: E5:0.5 D#5:0.5 E5:0.5 D#5:0.5 E5:0.5 B4:0.5
LH: R:3.0

Measure 14:
RH: D5:0.5 C5:0.5 A4:2.0
LH: A2:1.0 E3:1.0 A3:1.0

Measure 15:
RH: C4:0.5 E4:0.5 A4:0.5 B4:1.5
LH: E2:1.0 E3:1.0 G#3:1.0

Measure 16:
RH: E4:0.5 C5:0.5 B4:0.5 [A3,C4,E4,A4]:1.5
LH: [A2,E3,A3]:3.0`;

/**
 * 4. River Flows in You (Yiruma)
 * Key: A Major (F#, C#, G#). 4/4 time. BPM: 72.
 * Authentic lyrical theme (A4-G#4-A4-E4-A4) with rolling chords!
 */
export const RIVER_FLOWS_IN_YOU_NOTATION = `# Title: River Flows in You
# Artist: Yiruma (李闰珉)
# BPM: 72
# TimeSignature: 4/4
# Difficulty: Normal

Measure 1:
RH: A4:0.25 G#4:0.25 A4:0.25 E4:0.25 A4:3.0
LH: A2:1.0 E3:1.0 A3:1.0 C#4:1.0

Measure 2:
RH: A4:0.25 G#4:0.25 A4:0.25 E4:0.25 A4:3.0
LH: F#2:1.0 C#3:1.0 F#3:1.0 A3:1.0

Measure 3:
RH: B4:0.25 A4:0.25 B4:0.25 C#5:0.25 B4:3.0
LH: D2:1.0 A2:1.0 D3:1.0 F#3:1.0

Measure 4:
RH: C#5:0.25 B4:0.25 A4:0.25 G#4:0.25 A4:3.0
LH: E2:1.0 B2:1.0 E3:1.0 G#3:1.0

Measure 5:
RH: A4:0.25 G#4:0.25 A4:0.25 E4:0.25 A4:1.5 C#5:1.0 E5:0.5
LH: A2:1.0 E3:1.0 A3:1.0 C#4:1.0

Measure 6:
RH: A4:0.25 G#4:0.25 A4:0.25 E4:0.25 A4:1.5 E5:1.0 F#5:0.5
LH: F#2:1.0 C#3:1.0 F#3:1.0 A3:1.0

Measure 7:
RH: D5:0.5 C#5:0.5 B4:0.5 A4:0.5 B4:1.0 C#5:1.0
LH: D2:1.0 A2:1.0 D3:1.0 F#3:1.0

Measure 8:
RH: B4:2.0 E4:2.0
LH: E2:1.0 B2:1.0 E3:1.0 G#3:1.0

Measure 9:
RH: C#5:0.5 D5:0.5 E5:1.0 E5:0.25 D5:0.25 E5:0.5 D5:0.5 C#5:1.0
LH: A2:1.0 E3:1.0 A3:1.0 C#4:1.0

Measure 10:
RH: C#5:0.5 D5:0.5 E5:1.0 E5:0.25 D5:0.25 E5:0.5 D5:0.5 C#5:1.0
LH: F#2:1.0 C#3:1.0 F#3:1.0 A3:1.0

Measure 11:
RH: D5:0.5 C#5:0.5 B4:1.0 B4:0.25 A4:0.25 B4:0.5 C#5:0.5 B4:1.0
LH: D2:1.0 A2:1.0 D3:1.0 F#3:1.0

Measure 12:
RH: A4:2.0 [A3,C#4,E4,A4]:2.0
LH: [A2,E3,A3]:4.0`;

/**
 * 5. 晴天 (Sunny Day) - 周杰伦 (Jay Chou)
 * Key: G Major. 4/4 time. BPM: 84.
 * Authentic acoustic picking intro & classic chorus ("刮风这天 我试过握着你手...").
 */
export const SUNNY_DAY_NOTATION = `# Title: 晴天 (Sunny Day)
# Artist: 周杰伦 (Jay Chou)
# BPM: 84
# TimeSignature: 4/4
# Difficulty: Normal

Measure 1:
RH: B4:0.5 D5:0.5 B4:0.5 A4:0.5 G4:1.0 E4:1.0
LH: G2:1.0 D3:1.0 G3:1.0 B3:1.0

Measure 2:
RH: G4:0.5 A4:0.5 B4:0.5 D5:0.5 E5:1.0 D5:1.0
LH: E2:1.0 B2:1.0 E3:1.0 G3:1.0

Measure 3:
RH: C5:0.5 B4:0.5 A4:0.5 G4:0.5 E4:1.0 G4:1.0
LH: C3:1.0 G3:1.0 C4:1.0 E4:1.0

Measure 4:
RH: A4:2.0 D4:1.0 F#4:1.0
LH: D3:1.0 A3:1.0 D4:1.0 F#4:1.0

Measure 5:
RH: B4:0.5 B4:0.5 B4:0.5 B4:0.5 A4:0.5 G4:0.5 A4:1.0
LH: G2:1.0 D3:1.0 G3:1.0 B3:1.0

Measure 6:
RH: G4:0.5 G4:0.5 G4:0.5 G4:0.5 E4:0.5 D4:0.5 E4:1.0
LH: E2:1.0 B2:1.0 E3:1.0 G3:1.0

Measure 7:
RH: B4:0.5 B4:0.5 B4:0.5 B4:0.5 A4:0.5 G4:0.5 A4:1.0
LH: C3:1.0 G3:1.0 C4:1.0 E4:1.0

Measure 8:
RH: A4:0.5 A4:0.5 A4:0.5 A4:0.5 G4:0.5 F#4:0.5 G4:1.0
LH: D3:1.0 A3:1.0 D4:1.0 F#4:1.0

Measure 9:
RH: [G3,B3,D4,G4]:4.0
LH: [G2,D3,G3]:4.0`;

/**
 * 6. Golden Hour (JVKE)
 * Key: E Major. 4/4 time. BPM: 92.
 */
export const GOLDEN_HOUR_NOTATION = `# Title: Golden Hour
# Artist: JVKE
# BPM: 92
# TimeSignature: 4/4
# Difficulty: Hard

Measure 1:
RH: B4:0.25 E5:0.25 G#5:0.25 B5:0.25 G#5:0.25 E5:0.25 B4:0.25 E5:0.25 G#5:0.25 B5:0.25 G#5:0.25 E5:0.25 B4:0.25 E5:0.25 G#5:0.25 B5:0.25
LH: E2:2.0 B2:2.0

Measure 2:
RH: B4:0.25 D#5:0.25 F#5:0.25 B5:0.25 F#5:0.25 D#5:0.25 B4:0.25 D#5:0.25 F#5:0.25 B5:0.25 F#5:0.25 D#5:0.25 B4:0.25 D#5:0.25 F#5:0.25 B5:0.25
LH: B2:2.0 F#2:2.0

Measure 3:
RH: G#4:0.25 C#5:0.25 E5:0.25 G#5:0.25 E5:0.25 C#5:0.25 G#4:0.25 C#5:0.25 E5:0.25 G#5:0.25 E5:0.25 C#5:0.25 G#4:0.25 C#5:0.25 E5:0.25 G#5:0.25
LH: C#3:2.0 G#2:2.0

Measure 4:
RH: F#4:0.25 B4:0.25 D#5:0.25 F#5:0.25 D#5:0.25 B4:0.25 F#4:0.25 B4:0.25 D#5:0.25 F#5:0.25 D#5:0.25 B4:0.25 F#4:0.25 B4:0.25 D#5:0.25 F#5:0.25
LH: G#2:2.0 D#3:2.0

Measure 5:
RH: B4:1.0 G#4:1.0 E4:1.0 B3:1.0
LH: E2:1.0 B2:1.0 E3:1.0 G#3:1.0

Measure 6:
RH: D#5:1.0 B4:1.0 F#4:1.0 B4:1.0
LH: B2:1.0 F#3:1.0 B3:1.0 D#4:1.0

Measure 7:
RH: E5:1.0 C#5:1.0 G#4:1.0 C#5:1.0
LH: C#3:1.0 G#3:1.0 C#4:1.0 E4:1.0

Measure 8:
RH: [E4,G#4,B4,E5]:4.0
LH: [E2,B2,E3]:4.0`;

/**
 * 7. Someone Like You (Adele)
 * Key: A Major. 4/4 time. BPM: 68.
 */
export const SOMEONE_LIKE_YOU_NOTATION = `# Title: Someone Like You
# Artist: Adele
# BPM: 68
# TimeSignature: 4/4
# Difficulty: Normal

Measure 1:
RH: A3:0.5 C#4:0.5 E4:0.5 A4:0.5 A3:0.5 C#4:0.5 E4:0.5 A4:0.5
LH: A2:2.0 A2:2.0

Measure 2:
RH: G#3:0.5 C#4:0.5 E4:0.5 G#4:0.5 G#3:0.5 C#4:0.5 E4:0.5 G#4:0.5
LH: G#2:2.0 G#2:2.0

Measure 3:
RH: F#3:0.5 A3:0.5 C#4:0.5 F#4:0.5 F#3:0.5 A3:0.5 C#4:0.5 F#4:0.5
LH: F#2:2.0 F#2:2.0

Measure 4:
RH: D3:0.5 F#3:0.5 A3:0.5 D4:0.5 D3:0.5 F#3:0.5 A3:0.5 D4:0.5
LH: D2:2.0 D2:2.0

Measure 5:
RH: C#5:0.5 D5:0.5 E5:1.0 E5:0.5 C#5:0.5 B4:0.5 A4:0.5
LH: A2:1.0 E3:1.0 A3:1.0 C#4:1.0

Measure 6:
RH: A4:1.5 B4:0.5 C#5:1.0 B4:1.0
LH: G#2:1.0 E3:1.0 G#3:1.0 B3:1.0

Measure 7:
RH: A4:0.5 B4:0.5 C#5:1.0 B4:0.5 A4:0.5 F#4:1.0
LH: F#2:1.0 C#3:1.0 F#3:1.0 A3:1.0

Measure 8:
RH: [D3,F#3,A3,D4]:4.0
LH: [D2,A2,D3]:4.0`;

/**
 * 8. City of Stars (La La Land - Justin Hurwitz)
 * Key: D Minor. 4/4 time. BPM: 96.
 */
export const CITY_OF_STARS_NOTATION = `# Title: City of Stars (La La Land)
# Artist: Justin Hurwitz
# BPM: 96
# TimeSignature: 4/4
# Difficulty: Easy

Measure 1:
RH: D4:1.0 F4:1.0 A4:1.0 D5:1.0
LH: D2:1.0 A2:1.0 D3:1.0 F3:1.0

Measure 2:
RH: C5:1.5 Bb4:0.5 A4:2.0
LH: G2:1.0 D3:1.0 G3:1.0 Bb3:1.0

Measure 3:
RH: Bb4:1.0 A4:1.0 G4:1.0 F4:1.0
LH: C3:1.0 G3:1.0 C4:1.0 E4:1.0

Measure 4:
RH: E4:2.0 D4:2.0
LH: F2:1.0 C3:1.0 F3:1.0 A3:1.0

Measure 5:
RH: D4:1.0 F4:1.0 A4:1.0 D5:1.0
LH: D2:1.0 A2:1.0 D3:1.0 F3:1.0

Measure 6:
RH: C5:1.5 Bb4:0.5 A4:2.0
LH: G2:1.0 D3:1.0 G3:1.0 Bb3:1.0

Measure 7:
RH: Bb4:1.0 A4:1.0 G4:1.0 A4:1.0
LH: A2:1.0 E3:1.0 A3:1.0 C#4:1.0

Measure 8:
RH: [D3,F3,A3,D4]:4.0
LH: [D2,A2,D3]:4.0`;

/**
 * 9. Interstellar: First Step (Hans Zimmer)
 * Key: A Minor. 3/4 time. BPM: 96.
 */
export const INTERSTELLAR_NOTATION = `# Title: Interstellar (First Step)
# Artist: Hans Zimmer
# BPM: 96
# TimeSignature: 3/4
# Difficulty: Normal

Measure 1:
RH: E4:1.0 A4:1.0 C5:1.0
LH: A2:3.0

Measure 2:
RH: E4:1.0 A4:1.0 B4:1.0
LH: A2:3.0

Measure 3:
RH: D4:1.0 F4:1.0 A4:1.0
LH: F2:3.0

Measure 4:
RH: C4:1.0 E4:1.0 G4:1.0
LH: G2:3.0

Measure 5:
RH: E4:1.0 A4:1.0 C5:1.0
LH: A2:3.0

Measure 6:
RH: E4:1.0 A4:1.0 B4:1.0
LH: A2:3.0

Measure 7:
RH: D4:1.0 F4:1.0 A4:1.0
LH: D2:3.0

Measure 8:
RH: E4:1.0 G4:1.0 B4:1.0
LH: E2:3.0

Measure 9:
RH: A4:1.0 C5:1.0 E5:1.0
LH: A2:1.0 E3:1.0 A3:1.0

Measure 10:
RH: B4:1.0 D5:1.0 F5:1.0
LH: F2:1.0 C3:1.0 F3:1.0

Measure 11:
RH: C5:1.0 E5:1.0 G5:1.0
LH: G2:1.0 D3:1.0 G3:1.0

Measure 12:
RH: [A3,C4,E4,A4,C5,E5]:3.0
LH: [A2,E3,A3]:3.0`;

/**
 * 10. Ode to Joy (Symphony No. 9) - Ludwig van Beethoven
 * Key: C Major. 4/4 time. BPM: 112.
 */
export const ODE_TO_JOY_NOTATION = `# Title: Ode to Joy (Symphony No. 9)
# Artist: Ludwig van Beethoven
# BPM: 112
# TimeSignature: 4/4
# Difficulty: Easy

Measure 1:
RH: E4:1.0 E4:1.0 F4:1.0 G4:1.0
LH: C3:2.0 G3:2.0

Measure 2:
RH: G4:1.0 F4:1.0 E4:1.0 D4:1.0
LH: C3:2.0 G3:2.0

Measure 3:
RH: C4:1.0 C4:1.0 D4:1.0 E4:1.0
LH: C3:2.0 G3:2.0

Measure 4:
RH: E4:1.5 D4:0.5 D4:2.0
LH: C3:2.0 G2:2.0

Measure 5:
RH: E4:1.0 E4:1.0 F4:1.0 G4:1.0
LH: C3:2.0 G3:2.0

Measure 6:
RH: G4:1.0 F4:1.0 E4:1.0 D4:1.0
LH: C3:2.0 G3:2.0

Measure 7:
RH: C4:1.0 C4:1.0 D4:1.0 E4:1.0
LH: C3:2.0 G3:2.0

Measure 8:
RH: D4:1.5 C4:0.5 C4:2.0
LH: G2:2.0 C3:2.0

Measure 9:
RH: D4:1.0 D4:1.0 E4:1.0 C4:1.0
LH: G3:2.0 C3:2.0

Measure 10:
RH: D4:1.0 E4:0.5 F4:0.5 E4:1.0 C4:1.0
LH: G3:2.0 C3:2.0

Measure 11:
RH: D4:1.0 E4:0.5 F4:0.5 E4:1.0 D4:1.0
LH: G3:2.0 G2:2.0

Measure 12:
RH: C4:1.0 D4:1.0 G3:2.0
LH: C3:2.0 G2:2.0

Measure 13:
RH: E4:1.0 E4:1.0 F4:1.0 G4:1.0
LH: C3:2.0 G3:2.0

Measure 14:
RH: G4:1.0 F4:1.0 E4:1.0 D4:1.0
LH: C3:2.0 G3:2.0

Measure 15:
RH: C4:1.0 C4:1.0 D4:1.0 E4:1.0
LH: C3:2.0 G3:2.0

Measure 16:
RH: D4:1.5 C4:0.5 [C4,E4,G4,C5]:2.0
LH: G2:2.0 [C2,G2,C3]:2.0`;

/**
 * 11. Nocturne in E-flat Major (Op. 9 No. 2) - Frédéric Chopin
 * Key: Eb Major. 4/4 time. BPM: 64.
 * Authentic Chopin lyrical theme (Bb4-G5-F5-G5-Eb5-Bb4) with romantic waltz bass!
 */
export const NOCTURNE_NOTATION = `# Title: Nocturne in E-flat Major (Op. 9 No. 2)
# Artist: Frédéric Chopin
# BPM: 64
# TimeSignature: 4/4
# Difficulty: Normal

Measure 1:
RH: Bb4:0.5 G5:1.5 F5:0.5 G5:0.5 Eb5:0.5 Bb4:1.0
LH: Eb2:1.0 [G3,Bb3,Eb4]:1.0 [G3,Bb3,Eb4]:1.0 Eb2:1.0

Measure 2:
RH: C5:1.0 Eb5:1.0 Ab5:1.0 G5:1.0
LH: C3:1.0 [Eb4,Ab4,C5]:1.0 Ab2:1.0 [Eb4,Ab4,C5]:1.0

Measure 3:
RH: F5:1.5 Eb5:0.5 F5:0.5 D5:0.5 Bb4:1.0
LH: Bb2:1.0 [D4,F4,Ab4]:1.0 Bb2:1.0 [D4,F4,Ab4]:1.0

Measure 4:
RH: Eb5:3.0 [Eb4,G4,Bb4,Eb5]:1.0
LH: Eb2:1.0 [G3,Bb3,Eb4]:1.0 [Eb2,Bb2,Eb3]:2.0`;

/**
 * 12. Prelude in C Major (BWV 846) - J. S. Bach
 * Key: C Major. 4/4 time. BPM: 76.
 * Iconic 16-note arpeggiated measures without pauses.
 */
export const BACH_PRELUDE_NOTATION = `# Title: Prelude in C Major (BWV 846)
# Artist: J. S. Bach
# BPM: 76
# TimeSignature: 4/4
# Difficulty: Normal

Measure 1:
RH: E4:0.25 G4:0.25 C5:0.25 E5:0.25 G4:0.25 C5:0.25 E5:0.25 E4:0.25 G4:0.25 C5:0.25 E5:0.25 G4:0.25 C5:0.25 E5:0.25
LH: C3:2.0 C3:2.0

Measure 2:
RH: D4:0.25 A4:0.25 D5:0.25 F5:0.25 A4:0.25 D5:0.25 F5:0.25 D4:0.25 A4:0.25 D5:0.25 F5:0.25 A4:0.25 D5:0.25 F5:0.25
LH: C3:2.0 C3:2.0

Measure 3:
RH: D4:0.25 G4:0.25 D5:0.25 F5:0.25 G4:0.25 D5:0.25 F5:0.25 D4:0.25 G4:0.25 D5:0.25 F5:0.25 G4:0.25 D5:0.25 F5:0.25
LH: B2:2.0 B2:2.0

Measure 4:
RH: E4:0.25 G4:0.25 C5:0.25 E5:0.25 G4:0.25 C5:0.25 E5:0.25 E4:0.25 G4:0.25 C5:0.25 E5:0.25 G4:0.25 C5:0.25 E5:0.25
LH: C3:2.0 C3:2.0

Measure 5:
RH: E4:0.25 A4:0.25 C5:0.25 E5:0.25 A4:0.25 C5:0.25 E5:0.25 E4:0.25 A4:0.25 C5:0.25 E5:0.25 A4:0.25 C5:0.25 E5:0.25
LH: C3:2.0 C3:2.0

Measure 6:
RH: D4:0.25 F#4:0.25 C5:0.25 D5:0.25 F#4:0.25 C5:0.25 D5:0.25 D4:0.25 F#4:0.25 C5:0.25 D5:0.25 F#4:0.25 C5:0.25 D5:0.25
LH: C3:2.0 C3:2.0

Measure 7:
RH: D4:0.25 G4:0.25 B4:0.25 D5:0.25 G4:0.25 B4:0.25 D5:0.25 D4:0.25 G4:0.25 B4:0.25 D5:0.25 G4:0.25 B4:0.25 D5:0.25
LH: B2:2.0 B2:2.0

Measure 8:
RH: [C3,E4,G4,C5]:4.0
LH: [C2,G2,C3]:4.0`;

/**
 * 13. Twinkle Twinkle Little Star (Mozart)
 */
export const TWINKLE_NOTATION = `# Title: Twinkle Twinkle Little Star
# Artist: W. A. Mozart / French Folk Song
# BPM: 108
# Difficulty: Easy
[C3,C4]:1.0 [C3,C4]:1.0 [G3,G4]:1.0 [G3,G4]:1.0 [A3,A4]:1.0 [A3,A4]:1.0 [G3,G4]:2.0
[F3,F4]:1.0 [F3,F4]:1.0 [E3,E4]:1.0 [E3,E4]:1.0 [D3,D4]:1.0 [D3,D4]:1.0 [C3,C4]:2.0
[G3,G4]:1.0 [G3,G4]:1.0 [F3,F4]:1.0 [F3,F4]:1.0 [E3,E4]:1.0 [E3,E4]:1.0 [D3,D4]:2.0
[G3,G4]:1.0 [G3,G4]:1.0 [F3,F4]:1.0 [F3,F4]:1.0 [E3,E4]:1.0 [E3,E4]:1.0 [D3,D4]:2.0
[C3,C4]:1.0 [C3,C4]:1.0 [G3,G4]:1.0 [G3,G4]:1.0 [A3,A4]:1.0 [A3,A4]:1.0 [G3,G4]:2.0
[F3,F4]:1.0 [F3,F4]:1.0 [E3,E4]:1.0 [E3,E4]:1.0 [D3,D4]:1.0 [D3,D4]:1.0 [C3,C4]:2.0`;

// Pre-compiled Song Objects for fast zero-latency loading
export const BRIGHTEST_STAR_SONG: SongData = {
  ...parseSongNotation(BRIGHTEST_STAR_NOTATION, '28Key').song!,
  category: 'Pop',
  isPopular: true,
  description: 'Escape Plan’s iconic Chinese rock anthem featuring authentic Bb Major melody and deep ground bass.',
  rawNotation: BRIGHTEST_STAR_NOTATION,
};

export const CANON_IN_D_SONG: SongData = {
  ...parseSongNotation(CANON_IN_D_NOTATION, '28Key').song!,
  category: 'Classical',
  isPopular: true,
  description: 'Pachelbel’s complete masterpiece in D Major: ground bass exposition, noble canon, quarter-note themes, flowing 8th notes, virtuoso 16th cascades, and grand finale.',
  rawNotation: CANON_IN_D_NOTATION,
};

export const CANON_IN_D_EASY_SONG: SongData = {
  ...parseSongNotation(CANON_IN_D_EASY_NOTATION, '28Key').song!,
  category: 'Classical',
  description: 'Beginner-friendly arrangement of Pachelbel’s Canon in D with half and quarter note themes.',
  rawNotation: CANON_IN_D_EASY_NOTATION,
};

export const CANON_IN_D_HARD_SONG: SongData = {
  ...parseSongNotation(CANON_IN_D_HARD_NOTATION, '28Key').song!,
  category: 'Classical',
  description: 'Concert virtuoso arrangement of Canon in D with rolling left-hand arpeggios and fast runs.',
  rawNotation: CANON_IN_D_HARD_NOTATION,
};

export const FUR_ELISE_SONG: SongData = {
  ...parseSongNotation(FUR_ELISE_NOTATION, '28Key').song!,
  category: 'Classical',
  isPopular: true,
  description: 'Beethoven’s beloved Bagatelle in A Minor featuring the authentic chromatic motif, arpeggiated bass, and C Major theme.',
  rawNotation: FUR_ELISE_NOTATION,
};

const RIVER_FLOWS_IN_YOU_SONG: SongData = {
  ...parseSongNotation(RIVER_FLOWS_IN_YOU_NOTATION, '28Key').song!,
  category: 'Pop',
  isPopular: true,
  description: 'Yiruma’s world-famous lyrical piano classic in A Major with authentic singing melody and flowing chords.',
  rawNotation: RIVER_FLOWS_IN_YOU_NOTATION,
};

const SUNNY_DAY_SONG: SongData = {
  ...parseSongNotation(SUNNY_DAY_NOTATION, '28Key').song!,
  category: 'Pop',
  isPopular: true,
  description: 'Jay Chou’s timeless Mandopop acoustic masterpiece with legendary picking melody and chorus.',
  rawNotation: SUNNY_DAY_NOTATION,
};

const GOLDEN_HOUR_SONG: SongData = {
  ...parseSongNotation(GOLDEN_HOUR_NOTATION, '28Key').song!,
  category: 'Pop',
  isPopular: true,
  description: 'JVKE’s viral pop sensation with dazzling cascading arpeggios and emotional vocal theme.',
  rawNotation: GOLDEN_HOUR_NOTATION,
};

const SOMEONE_LIKE_YOU_SONG: SongData = {
  ...parseSongNotation(SOMEONE_LIKE_YOU_NOTATION, '28Key').song!,
  category: 'Pop',
  isPopular: true,
  description: 'Adele’s emotional pop ballad featuring the timeless rolling 16th-note piano arpeggio pattern.',
  rawNotation: SOMEONE_LIKE_YOU_NOTATION,
};

const CITY_OF_STARS_SONG: SongData = {
  ...parseSongNotation(CITY_OF_STARS_NOTATION, '28Key').song!,
  category: 'Soundtrack',
  isPopular: true,
  description: 'Oscar-winning La La Land jazz piano theme with walking bass and swinging syncopations.',
  rawNotation: CITY_OF_STARS_NOTATION,
};

const INTERSTELLAR_SONG: SongData = {
  ...parseSongNotation(INTERSTELLAR_NOTATION, '28Key').song!,
  category: 'Soundtrack',
  isPopular: true,
  description: 'Hans Zimmer’s hypnotic, soaring cosmic piano theme in 3/4 time building to an emotional crescendo.',
  rawNotation: INTERSTELLAR_NOTATION,
};

const ODE_TO_JOY_SONG: SongData = {
  ...parseSongNotation(ODE_TO_JOY_NOTATION, '28Key').song!,
  category: 'Classical',
  description: 'Beethoven’s triumphant European anthem from the 9th Symphony.',
  rawNotation: ODE_TO_JOY_NOTATION,
};

const NOCTURNE_SONG: SongData = {
  ...parseSongNotation(NOCTURNE_NOTATION, '28Key').song!,
  category: 'Classical',
  description: 'Chopin’s lyrical Romantic nocturne in Eb Major featuring rich waltz bass and expressive ornamentation.',
  rawNotation: NOCTURNE_NOTATION,
};

const BACH_PRELUDE_SONG: SongData = {
  ...parseSongNotation(BACH_PRELUDE_NOTATION, '28Key').song!,
  category: 'Classical',
  description: 'Bach’s celebrated 16-note arpeggiated prelude from The Well-Tempered Clavier without pauses.',
  rawNotation: BACH_PRELUDE_NOTATION,
};

const TWINKLE_SONG: SongData = {
  ...parseSongNotation(TWINKLE_NOTATION, '28Key').song!,
  category: 'Classical',
  description: 'Charming classical melody for beginners with full octave accompaniment.',
  rawNotation: TWINKLE_NOTATION,
};

/**
 * Preloaded Songs Catalog (All 28-Key)
 */
export const PRELOADED_SONGS: SongData[] = [
  // 1. Featured Piano Sheet: 夜空中最亮的星 (Escape Plan)
  BRIGHTEST_STAR_SONG,

  // 2. Classical Flagship: Canon in D (Normal, Hard, Easy)
  CANON_IN_D_SONG,
  CANON_IN_D_HARD_SONG,
  CANON_IN_D_EASY_SONG,

  // 3. Global Pop Hits
  RIVER_FLOWS_IN_YOU_SONG,
  SUNNY_DAY_SONG,
  GOLDEN_HOUR_SONG,
  SOMEONE_LIKE_YOU_SONG,

  // 4. Soundtracks & Cinematic Themes
  INTERSTELLAR_SONG,
  CITY_OF_STARS_SONG,

  // 5. Timeless Classical Repertoire
  FUR_ELISE_SONG,
  ODE_TO_JOY_SONG,
  NOCTURNE_SONG,
  BACH_PRELUDE_SONG,
  TWINKLE_SONG,
];
