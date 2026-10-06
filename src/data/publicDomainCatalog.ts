import { Difficulty, KeyMode, SongData } from '../types/game';

export interface PublicDomainEntry {
  id: string;
  title: string;
  artist: string;
  bpm: number;
  difficulty: Difficulty;
  keyMode: KeyMode;
  category: NonNullable<SongData['category']>;
  description: string;
  notation: string;
}

function meta(notation: string) {
  const g = (k: string) =>
    notation.match(new RegExp('#\\s*' + k + '\\s*:\\s*(.+)', 'i'))?.[1]?.trim() || '';
  const bpm = parseFloat(g('BPM')) || 100;
  const diff = g('Difficulty');
  const difficulty = (diff === 'Easy' || diff === 'Hard' ? diff : 'Normal') as Difficulty;
  const km = g('KeyMode').replace(/\s+/g, '');
  const keyMode = (km === '64Key' ? '64Key' : '28Key') as KeyMode;
  return {
    title: g('Title') || 'Untitled',
    artist: g('Artist') || g('Composer') || 'Unknown',
    bpm,
    difficulty,
    keyMode,
    category: 'Classical' as const,
    description: g('Description') || 'Public-domain piano sheet for O2Piano.',
  };
}

const NOTATIONS: Record<string, string> = {
  "clair_de_lune": `# Title: Clair de lune
# Artist: Claude Debussy
# BPM: 50
# TimeSignature: 3/4
# Difficulty: Normal
# KeyMode: 28Key
# Category: Classical
# Description: Debussy’s shimmering Impressionist nocturne in Db Major from Suite bergamasque, evoking moonlit tranquility and luminous arpeggios.
# Popular: true

Measure 1:
RH: [F4,Ab4]:1.0 [Eb4,F4]:1.0 [Db4,Eb4]:1.0
LH: R:3.0

Measure 2:
RH: [C4,Eb4]:2.0 [Db4,F4]:1.0
LH: [Db2,Ab2,F3]:3.0

Measure 3:
RH: [Eb4,Ab4]:1.0 [Db4,Eb4]:1.0 [C4,Db4]:1.0
LH: [Db2,Ab2,Eb3]:3.0

Measure 4:
RH: [Bb3,Db4]:2.0 [C4,Eb4]:1.0
LH: [Gb2,Db3,Bb3]:3.0

Measure 5:
RH: [Db4,F4]:1.0 [C4,Eb4]:1.0 [Bb3,Db4]:1.0
LH: [F2,C3,A3]:3.0

Measure 6:
RH: [Ab3,C4]:2.0 [Bb3,Db4]:1.0
LH: [B2,F3,Ab3]:3.0

Measure 7:
RH: [C4,Eb4]:1.0 [Bb3,Db4]:1.0 [Ab3,C4]:1.0
LH: [Eb2,Bb2,G3]:3.0

Measure 8:
RH: [F3,Ab3]:2.0 [G3,Bb3]:1.0
LH: [Ab2,Eb3,C4]:3.0

Measure 9:
RH: [Ab3,C4,Eb4]:3.0
LH: [Db2,Ab2,Db3]:3.0

Measure 10:
RH: Ab4:0.5 C5:0.5 Eb5:0.5 Ab5:0.5 Eb5:0.5 C5:0.5
LH: Db2:1.0 Ab2:1.0 F3:1.0

Measure 11:
RH: Gb4:0.5 Bb4:0.5 Db5:0.5 Gb5:0.5 Db5:0.5 Bb4:0.5
LH: Gb2:1.0 Db3:1.0 Bb3:1.0

Measure 12:
RH: F4:0.5 Ab4:0.5 C5:0.5 F5:0.5 C5:0.5 Ab4:0.5
LH: F2:1.0 C3:1.0 A3:1.0

Measure 13:
RH: [Db4,F4,Ab4,Db5]:3.0
LH: [Db2,Ab2,Db3,F3]:3.0`,

  "gymnop_die_no_1": `# Title: Gymnopédie No. 1
# Artist: Erik Satie
# BPM: 68
# TimeSignature: 3/4
# Difficulty: Normal
# KeyMode: 28Key
# Category: Classical
# Description: Satie’s serene, minimalist masterpiece in D Major featuring atmospheric seventh chords and poignant, unhurried melody.
# Popular: true

Measure 1:
RH: R:3.0
LH: G2:1.0 [B3,D4,F#4]:2.0

Measure 2:
RH: R:3.0
LH: D2:1.0 [A3,C#4,F#4]:2.0

Measure 3:
RH: R:3.0
LH: G2:1.0 [B3,D4,F#4]:2.0

Measure 4:
RH: R:3.0
LH: D2:1.0 [A3,C#4,F#4]:2.0

Measure 5:
RH: F#5:2.0 E5:1.0
LH: G2:1.0 [B3,D4,F#4]:2.0

Measure 6:
RH: D5:1.0 B4:1.0 C#5:1.0
LH: D2:1.0 [A3,C#4,F#4]:2.0

Measure 7:
RH: D5:2.0 E5:1.0
LH: G2:1.0 [B3,D4,F#4]:2.0

Measure 8:
RH: B4:3.0
LH: D2:1.0 [A3,C#4,F#4]:2.0

Measure 9:
RH: F#4:2.0 G4:1.0
LH: G2:1.0 [B3,D4,F#4]:2.0

Measure 10:
RH: A4:1.0 B4:1.0 C#5:1.0
LH: D2:1.0 [A3,C#4,F#4]:2.0

Measure 11:
RH: D5:2.0 E5:1.0
LH: G2:1.0 [B3,D4,F#4]:2.0

Measure 12:
RH: C#5:3.0
LH: C#3:1.0 [G#3,B3,E4]:2.0

Measure 13:
RH: B4:2.0 C#5:1.0
LH: B2:1.0 [F#3,A3,D4]:2.0

Measure 14:
RH: D5:2.0 E5:1.0
LH: A2:1.0 [E3,G3,C#4]:2.0

Measure 15:
RH: F#5:2.0 E5:1.0
LH: G2:1.0 [B3,D4,F#4]:2.0

Measure 16:
RH: D5:1.0 B4:1.0 C#5:1.0
LH: D2:1.0 [A3,C#4,F#4]:2.0

Measure 17:
RH: D5:3.0
LH: [D2,A2,D3,F#3]:3.0`,

  "moonlight_sonata_op_27_no_2": `# Title: Moonlight Sonata (Op. 27 No. 2)
# Artist: Ludwig van Beethoven
# BPM: 54
# TimeSignature: 4/4
# Difficulty: Normal
# KeyMode: 28Key
# Category: Classical
# Description: Beethoven’s iconic Adagio sostenuto in C# minor, featuring rolling hypnotic triplets and the mournful singing melody.
# Popular: true

Measure 1:
RH: G#3:0.33 C#4:0.33 E4:0.33 G#3:0.33 C#4:0.33 E4:0.33 G#3:0.33 C#4:0.33 E4:0.33 G#3:0.33 C#4:0.33 E4:0.33
LH: [C#2,C#3]:4.0

Measure 2:
RH: G#3:0.33 C#4:0.33 E4:0.33 G#3:0.33 C#4:0.33 E4:0.33 G#3:0.33 C#4:0.33 E4:0.33 G#3:0.33 C#4:0.33 E4:0.33
LH: [B1,B2]:4.0

Measure 3:
RH: A3:0.33 C#4:0.33 E4:0.33 A3:0.33 C#4:0.33 E4:0.33 A3:0.33 D4:0.33 F#4:0.33 A3:0.33 D4:0.33 F#4:0.33
LH: [A1,A2]:2.0 [F#1,F#2]:2.0

Measure 4:
RH: G#3:0.33 C#4:0.33 E4:0.33 G#3:0.33 C#4:0.33 D#4:0.33 G#3:0.33 C#4:0.33 E4:0.33 G#3:0.33 C#4:0.33 D#4:0.33
LH: [G#1,G#2]:4.0

Measure 5:
RH: G#3:0.33 C#4:0.33 E4:0.33 G#3:0.33 C#4:0.33 E4:0.33 [G#3,G#4]:0.33 C#4:0.33 E4:0.33 G#3:0.33 C#4:0.33 [E4,G#4]:0.33
LH: [C#2,C#3]:4.0

Measure 6:
RH: [G#3,G#4]:0.33 C#4:0.33 E4:0.33 G#3:0.33 C#4:0.33 [E4,F#4]:0.33 [G#3,E4]:0.33 C#4:0.33 [E4,D#4]:0.33 G#3:0.33 C#4:0.33 [E4,D#4]:0.33
LH: [C#2,C#3]:4.0

Measure 7:
RH: [G#3,E4]:0.33 C#4:0.33 E4:0.33 G#3:0.33 C#4:0.33 E4:0.33 [G#3,E4]:0.33 C#4:0.33 E4:0.33 G#3:0.33 C#4:0.33 [E4,E4]:0.33
LH: [C#2,C#3]:4.0

Measure 8:
RH: [G#3,D#4]:0.33 C4:0.33 D#4:0.33 G#3:0.33 C4:0.33 D#4:0.33 [G#3,D#4]:0.33 C4:0.33 D#4:0.33 G#3:0.33 C4:0.33 D#4:0.33
LH: [G#1,G#2]:4.0

Measure 9:
RH: [G#3,E4]:0.33 B3:0.33 E4:0.33 G#3:0.33 B3:0.33 E4:0.33 [G#3,B4]:0.33 E4:0.33 G#4:0.33 G#3:0.33 E4:0.33 [G#4,B4]:0.33
LH: [E2,E3]:4.0

Measure 10:
RH: [G#3,B4]:0.33 E4:0.33 G#4:0.33 G#3:0.33 E4:0.33 [G#4,A4]:0.33 [G#3,G#4]:0.33 E4:0.33 [G#4,F#4]:0.33 G#3:0.33 E4:0.33 [G#4,F#4]:0.33
LH: [E2,E3]:4.0

Measure 11:
RH: [G#3,G#4]:0.33 E4:0.33 B4:0.33 [A3,F#4]:0.33 D#4:0.33 A4:0.33 [G#3,E4]:0.33 E4:0.33 G#4:0.33 [F#3,D#4]:0.33 B3:0.33 F#4:0.33
LH: [E2,B2]:1.0 [B1,F#2]:1.0 [C#2,G#2]:1.0 [G#1,D#2]:1.0

Measure 12:
RH: [E3,G#3,C#4,E4]:4.0
LH: [C#2,G#2,C#3]:4.0`,

  "the_entertainer": `# Title: The Entertainer
# Artist: Scott Joplin
# BPM: 90
# TimeSignature: 2/4
# Difficulty: Normal
# KeyMode: 28Key
# Category: Classical
# Description: Joplin’s legendary 1902 ragtime two-step featuring syncopated melodies, lively chromatic hooks, and classic stride bass.
# Popular: true

Measure 1:
RH: D4:0.25 D#4:0.25 E4:0.25 C5:0.5 E4:0.25 C5:0.5
LH: R:2.0

Measure 2:
RH: E4:0.25 C5:1.75
LH: R:2.0

Measure 3:
RH: C5:0.25 D5:0.25 D#5:0.25 E5:0.25 C5:0.25 D5:0.25 E5:0.5
LH: R:2.0

Measure 4:
RH: B4:0.5 D5:0.5 C5:1.0
LH: [G3,B3,D4]:1.0 [C3,E3,G3,C4]:1.0

Measure 5:
RH: R:1.0 D4:0.25 D#4:0.25 E4:0.25 C5:0.5
LH: C3:0.5 [E3,G3,C4]:0.5 G2:0.5 [E3,G3,C4]:0.5

Measure 6:
RH: E4:0.25 C5:0.5 E4:0.25 C5:1.0
LH: C3:0.5 [E3,G3,C4]:0.5 G2:0.5 [E3,G3,C4]:0.5

Measure 7:
RH: R:0.5 A4:0.25 B4:0.25 C5:0.25 D5:0.25 D#5:0.25 E5:0.25
LH: C3:0.5 [E3,G3,C4]:0.5 G2:0.5 [E3,G3,C4]:0.5

Measure 8:
RH: C5:0.25 D5:0.25 E5:0.5 C5:0.25 D5:0.25 C5:0.5
LH: F3:0.5 [A3,C4,F4]:0.5 C3:0.5 [A3,C4,F4]:0.5

Measure 9:
RH: E5:0.5 C5:0.25 D5:0.25 E5:0.5 C5:0.25 D5:0.25
LH: C3:0.5 [E3,G3,C4]:0.5 G2:0.5 [E3,G3,C4]:0.5

Measure 10:
RH: C5:1.0 R:1.0
LH: C3:0.5 [E3,G3,C4]:0.5 [C3,E3,G3,C4]:1.0

Measure 11:
RH: D4:0.25 D#4:0.25 E4:0.25 C5:0.5 E4:0.25 C5:0.5
LH: C3:0.5 [E3,G3,C4]:0.5 G2:0.5 [E3,G3,C4]:0.5

Measure 12:
RH: E4:0.25 C5:1.75
LH: C3:0.5 [E3,G3,C4]:0.5 G2:0.5 [E3,G3,C4]:0.5

Measure 13:
RH: C5:0.25 D5:0.25 D#5:0.25 E5:0.25 C5:0.25 D5:0.25 E5:0.5
LH: C3:0.5 [E3,G3,C4]:0.5 G2:0.5 [E3,G3,C4]:0.5

Measure 14:
RH: B4:0.5 D5:0.5 C5:1.0
LH: [G2,G3]:0.5 [F3,G3,B3]:0.5 [C3,E3,G3,C4]:1.0

Measure 15:
RH: D5:0.25 D#5:0.25 E5:0.25 C5:0.5 D5:0.25 E5:0.5
LH: C3:0.5 [E3,G3,C4]:0.5 G2:0.5 [E3,G3,C4]:0.5

Measure 16:
RH: B4:0.5 D5:0.5 C5:1.0
LH: G2:0.5 [F3,G3,B3]:0.5 [C3,E3,G3,C4]:1.0`,

  "rondo_alla_turca_turkish_march": `# Title: Rondo alla Turca (Turkish March)
# Artist: Wolfgang Amadeus Mozart
# BPM: 124
# TimeSignature: 2/4
# Difficulty: Normal
# KeyMode: 28Key
# Category: Classical
# Description: Mozart’s exuberant Turkish March from Piano Sonata No. 11 (K. 331), featuring crisp 16th-note runs and grand marching chords.
# Popular: true

Measure 1:
RH: R:1.0 B4:0.25 A4:0.25 G#4:0.25 A4:0.25
LH: R:2.0

Measure 2:
RH: C5:0.5 R:0.5 D5:0.25 C5:0.25 B4:0.25 C5:0.25
LH: [A2,E3,A3]:0.5 R:0.5 [A2,E3,A3]:0.5 R:0.5

Measure 3:
RH: E5:0.5 R:0.5 F5:0.25 E5:0.25 D#5:0.25 E5:0.25
LH: [A2,E3,A3]:0.5 R:0.5 [A2,E3,A3]:0.5 R:0.5

Measure 4:
RH: B5:0.25 A5:0.25 G#5:0.25 A5:0.25 B5:0.25 A5:0.25 G#5:0.25 A5:0.25
LH: [A2,E3,A3]:1.0 [A2,E3,A3]:1.0

Measure 5:
RH: C6:1.0 A5:0.5 C6:0.5
LH: [A2,C3,E3]:1.0 [A2,C3,E3]:1.0

Measure 6:
RH: B5:0.5 G5:0.5 A5:0.5 F#5:0.5
LH: [G2,B2,D3]:1.0 [D2,F#2,A2]:1.0

Measure 7:
RH: G5:1.0 E5:0.5 G5:0.5
LH: [E2,G2,B2]:1.0 [E2,G2,B2]:1.0

Measure 8:
RH: F#5:0.5 D#5:0.5 E5:0.5 C#5:0.5
LH: [B1,D#2,F#2]:1.0 [E2,G2,B2]:1.0

Measure 9:
RH: B4:0.5 R:0.5 B4:0.25 A4:0.25 G#4:0.25 A4:0.25
LH: [B1,F#2,B2]:1.0 R:1.0

Measure 10:
RH: C5:0.5 R:0.5 D5:0.25 C5:0.25 B4:0.25 C5:0.25
LH: [A2,E3,A3]:0.5 R:0.5 [A2,E3,A3]:0.5 R:0.5

Measure 11:
RH: E5:0.5 R:0.5 F5:0.25 E5:0.25 D#5:0.25 E5:0.25
LH: [A2,E3,A3]:0.5 R:0.5 [A2,E3,A3]:0.5 R:0.5

Measure 12:
RH: B5:0.25 A5:0.25 G#5:0.25 A5:0.25 B5:0.25 A5:0.25 G#5:0.25 A5:0.25
LH: [A2,E3,A3]:1.0 [A2,E3,A3]:1.0

Measure 13:
RH: C6:1.0 A5:0.5 C6:0.5
LH: [A2,C3,E3]:1.0 [A2,C3,E3]:1.0

Measure 14:
RH: B5:0.5 A5:0.5 B5:0.5 G#5:0.5
LH: [D3,F3,A3]:1.0 [E2,G#2,B2]:1.0

Measure 15:
RH: A5:1.5 R:0.5
LH: [A2,E3,A3]:1.0 [A2,E3,A3]:1.0

Measure 16:
RH: [C#5,A5]:0.5 [C#5,A5]:0.5 [D5,B5]:0.5 [D5,B5]:0.5
LH: [A2,A3]:0.5 [E3,C#4]:0.5 [A2,A3]:0.5 [E3,C#4]:0.5

Measure 17:
RH: [E5,C#6]:1.0 [D5,B5]:0.5 [C#5,A5]:0.5
LH: [A2,A3]:0.5 [E3,C#4]:0.5 [A2,A3]:0.5 [E3,C#4]:0.5

Measure 18:
RH: [B4,G#5]:0.5 [C#5,A5]:0.5 [D5,B5]:0.5 [B4,G#5]:0.5
LH: [E2,E3]:0.5 [B2,G#3]:0.5 [E2,E3]:0.5 [B2,G#3]:0.5

Measure 19:
RH: [C#5,A5]:1.5 R:0.5
LH: [A2,A3]:0.5 [E3,C#4]:0.5 [A2,A3]:1.0

Measure 20:
RH: [C#5,A5]:0.5 [C#5,A5]:0.5 [D5,B5]:0.5 [D5,B5]:0.5
LH: [A2,A3]:0.5 [E3,C#4]:0.5 [A2,A3]:0.5 [E3,C#4]:0.5

Measure 21:
RH: [E5,C#6]:1.0 [D5,B5]:0.5 [C#5,A5]:0.5
LH: [A2,A3]:0.5 [E3,C#4]:0.5 [A2,A3]:0.5 [E3,C#4]:0.5

Measure 22:
RH: [B4,G#5]:0.5 [C#5,A5]:0.5 [D5,B5]:0.5 [B4,G#5]:0.5
LH: [E2,E3]:0.5 [B2,G#3]:0.5 [E2,E3]:0.5 [B2,G#3]:0.5

Measure 23:
RH: [C#5,A5]:1.0 [A4,C#5,E5,A5]:1.0
LH: [A2,A3]:1.0 [A2,E3,A3]:1.0`,

  "liebestraum_no_3": `# Title: Liebestraum No. 3
# Artist: Franz Liszt
# BPM: 68
# TimeSignature: 4/4
# Difficulty: Normal
# KeyMode: 28Key
# Category: Classical
# Description: Liszt’s beloved Romantic nocturne in Ab Major, featuring an ardent singing melody amidst delicate arpeggiated accompaniment.
# Popular: true

Measure 1:
RH: [Eb4,Ab4]:1.0 [Eb4,C5]:1.0 [Eb4,Ab4]:1.0 [Eb4,C5]:1.0
LH: Ab2:1.0 Eb3:1.0 C4:1.0 Eb3:1.0

Measure 2:
RH: [Eb4,Ab4]:1.0 [Eb4,C5]:1.0 [Eb4,Ab4]:1.0 [Eb4,C5]:1.0
LH: Ab2:1.0 Eb3:1.0 C4:1.0 Eb3:1.0

Measure 3:
RH: C5:1.5 Bb4:0.5 Ab4:1.0 G4:1.0
LH: Ab2:1.0 [Eb3,C4]:1.0 C3:1.0 [Eb3,Ab3]:1.0

Measure 4:
RH: Ab4:2.0 C5:2.0
LH: Db3:1.0 [F3,Ab3]:1.0 Ab2:1.0 [Eb3,Ab3]:1.0

Measure 5:
RH: Eb5:1.5 Db5:0.5 C5:1.0 Bb4:1.0
LH: C3:1.0 [Eb3,Ab3]:1.0 Eb2:1.0 [Eb3,G3,Bb3]:1.0

Measure 6:
RH: C5:2.0 Ab4:2.0
LH: Ab2:1.0 [Eb3,Ab3,C4]:1.0 C3:1.0 [Eb3,Ab3]:1.0

Measure 7:
RH: F5:1.5 Eb5:0.5 Db5:1.0 C5:1.0
LH: Db3:1.0 [F3,Ab3,Db4]:1.0 F2:1.0 [Db3,F3,Ab3]:1.0

Measure 8:
RH: Bb4:2.0 Db5:2.0
LH: Eb2:1.0 [G3,Bb3,Db4]:1.0 G2:1.0 [Eb3,Bb3]:1.0

Measure 9:
RH: C5:1.5 Bb4:0.5 Ab4:1.0 G4:1.0
LH: Ab2:1.0 [Eb3,Ab3,C4]:1.0 C3:1.0 [Eb3,Ab3]:1.0

Measure 10:
RH: Ab4:3.0 [Eb4,Ab4,C5]:1.0
LH: Db3:1.0 [F3,Ab3]:1.0 [Ab2,Eb3,Ab3]:2.0

Measure 11:
RH: [Eb4,G4,Db5]:2.0 [Eb4,Ab4,C5]:2.0
LH: Eb2:2.0 [Ab2,Eb3,Ab3]:2.0

Measure 12:
RH: [Ab3,C4,Eb4,Ab4]:4.0
LH: [Ab1,Eb2,Ab2]:4.0`,

  "waltz_in_a_minor_b_150": `# Title: Waltz in A minor (B. 150)
# Artist: Frédéric Chopin
# BPM: 132
# TimeSignature: 3/4
# Difficulty: Normal
# KeyMode: 28Key
# Category: Classical
# Description: Chopin’s nostalgic posthumous waltz in A Minor featuring poignant cantabile phrasing and classic waltz bass.
# Popular: true

Measure 1:
RH: R:3.0
LH: A2:1.0 [C4,E4,A4]:1.0 [C4,E4,A4]:1.0

Measure 2:
RH: R:3.0
LH: A2:1.0 [C4,E4,A4]:1.0 [C4,E4,A4]:1.0

Measure 3:
RH: R:3.0
LH: A2:1.0 [C4,E4,A4]:1.0 [C4,E4,A4]:1.0

Measure 4:
RH: R:3.0
LH: A2:1.0 [C4,E4,A4]:1.0 [C4,E4,A4]:1.0

Measure 5:
RH: E5:1.5 D5:0.5 C5:0.5 B4:0.5
LH: A2:1.0 [C4,E4,A4]:1.0 [C4,E4,A4]:1.0

Measure 6:
RH: A4:1.0 C5:1.0 E5:1.0
LH: A2:1.0 [C4,E4,A4]:1.0 [C4,E4,A4]:1.0

Measure 7:
RH: B4:2.0 E4:1.0
LH: E2:1.0 [B3,D4,G#4]:1.0 [B3,D4,G#4]:1.0

Measure 8:
RH: G#4:2.0 E4:1.0
LH: E2:1.0 [B3,D4,G#4]:1.0 [B3,D4,G#4]:1.0

Measure 9:
RH: A4:2.0 C5:1.0
LH: A2:1.0 [C4,E4,A4]:1.0 [C4,E4,A4]:1.0

Measure 10:
RH: D5:2.0 F5:1.0
LH: D3:1.0 [F4,A4,D5]:1.0 [F4,A4,D5]:1.0

Measure 11:
RH: E5:1.5 D5:0.5 C5:0.5 B4:0.5
LH: A2:1.0 [C4,E4,A4]:1.0 [C4,E4,A4]:1.0

Measure 12:
RH: A4:1.0 C5:1.0 E5:1.0
LH: A2:1.0 [C4,E4,A4]:1.0 [C4,E4,A4]:1.0

Measure 13:
RH: B4:2.0 G#4:1.0
LH: E2:1.0 [B3,D4,G#4]:1.0 [B3,D4,G#4]:1.0

Measure 14:
RH: A4:3.0
LH: A2:1.0 [C4,E4,A4]:1.0 [C4,E4,A4]:1.0

Measure 15:
RH: C5:1.0 B4:1.0 C5:1.0
LH: C3:1.0 [E4,G4,C5]:1.0 [E4,G4,C5]:1.0

Measure 16:
RH: E5:2.0 D5:1.0
LH: G2:1.0 [D4,F4,G4,B4]:1.0 [D4,F4,G4,B4]:1.0

Measure 17:
RH: C5:1.0 B4:1.0 C5:1.0
LH: C3:1.0 [E4,G4,C5]:1.0 [E4,G4,C5]:1.0

Measure 18:
RH: G5:2.0 F5:1.0
LH: G2:1.0 [D4,F4,G4,B4]:1.0 [D4,F4,G4,B4]:1.0

Measure 19:
RH: E5:1.5 D5:0.5 C5:0.5 B4:0.5
LH: C3:1.0 [E4,G4,C5]:1.0 [E4,G4,C5]:1.0

Measure 20:
RH: A4:1.0 C5:1.0 E5:1.0
LH: A2:1.0 [C4,E4,A4]:1.0 [C4,E4,A4]:1.0

Measure 21:
RH: B4:2.0 G#4:1.0
LH: E2:1.0 [B3,D4,G#4]:1.0 [B3,D4,G#4]:1.0

Measure 22:
RH: [C4,E4,A4]:3.0
LH: [A2,E3,A3]:3.0`,

  "f_r_elise_woo_59": `# Title: Für Elise (WoO 59)
# Artist: Ludwig van Beethoven
# BPM: 132
# TimeSignature: 3/4
# Difficulty: Normal
# KeyMode: 28Key
# Category: Classical
# Description: Beethoven’s beloved Bagatelle in A Minor featuring the authentic chromatic motif, arpeggiated bass, and C Major theme.
# Popular: true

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
LH: [A2,E3,A3]:3.0`,

  "ode_to_joy_symphony_no_9": `# Title: Ode to Joy (Symphony No. 9)
# Artist: Ludwig van Beethoven
# BPM: 112
# TimeSignature: 4/4
# Difficulty: Easy
# KeyMode: 28Key
# Category: Classical
# Description: Beethoven’s triumphant European anthem from the 9th Symphony.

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
LH: G2:2.0 [C2,G2,C3]:2.0`,

  "prelude_in_c_major_bwv_846": `# Title: Prelude in C Major (BWV 846)
# Artist: J. S. Bach
# BPM: 76
# TimeSignature: 4/4
# Difficulty: Normal
# KeyMode: 28Key
# Category: Classical
# Description: Bach’s celebrated 16-note arpeggiated prelude from The Well-Tempered Clavier without pauses.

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
LH: [C2,G2,C3]:4.0`,

  "nocturne_in_e_flat_major_op_9_no_2": `# Title: Nocturne in E-flat Major (Op. 9 No. 2)
# Artist: Frédéric Chopin
# BPM: 64
# TimeSignature: 4/4
# Difficulty: Normal
# KeyMode: 28Key
# Category: Classical
# Description: Chopin’s lyrical Romantic nocturne in Eb Major featuring rich waltz bass and expressive ornamentation.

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
LH: Eb2:1.0 [G3,Bb3,Eb4]:1.0 [Eb2,Bb2,Eb3]:2.0`,

  "twinkle_twinkle_little_star": `# Title: Twinkle Twinkle Little Star
# Artist: W. A. Mozart / French Folk Song
# BPM: 108
# Difficulty: Easy
# KeyMode: 28Key
# Category: Classical
# Description: Charming classical melody for beginners with full octave accompaniment.
[C3,C4]:1.0 [C3,C4]:1.0 [G3,G4]:1.0 [G3,G4]:1.0 [A3,A4]:1.0 [A3,A4]:1.0 [G3,G4]:2.0
[F3,F4]:1.0 [F3,F4]:1.0 [E3,E4]:1.0 [E3,E4]:1.0 [D3,D4]:1.0 [D3,D4]:1.0 [C3,C4]:2.0
[G3,G4]:1.0 [G3,G4]:1.0 [F3,F4]:1.0 [F3,F4]:1.0 [E3,E4]:1.0 [E3,E4]:1.0 [D3,D4]:2.0
[G3,G4]:1.0 [G3,G4]:1.0 [F3,F4]:1.0 [F3,F4]:1.0 [E3,E4]:1.0 [E3,E4]:1.0 [D3,D4]:2.0
[C3,C4]:1.0 [C3,C4]:1.0 [G3,G4]:1.0 [G3,G4]:1.0 [A3,A4]:1.0 [A3,A4]:1.0 [G3,G4]:2.0
[F3,F4]:1.0 [F3,F4]:1.0 [E3,E4]:1.0 [E3,E4]:1.0 [D3,D4]:1.0 [D3,D4]:1.0 [C3,C4]:2.0`,

  "minuet_in_g": `# Title: Minuet in G (BWV Anh. 114)
# Artist: Christian Petzold (attr. J. S. Bach)
# BPM: 108
# TimeSignature: 3/4
# Difficulty: Easy
# KeyMode: 28Key
# Category: Classical
# Description: The famous Baroque minuet from the Notebook for Anna Magdalena Bach — graceful dance theme with classic bass.
# Popular: true

Measure 1:
RH: D5:1.0 G4:0.5 A4:0.5 B4:0.5 C5:0.5
LH: G2:1.0 [B3,D4]:1.0 [B3,D4]:1.0

Measure 2:
RH: D5:1.0 G4:0.5 A4:0.5 B4:0.5 C5:0.5
LH: G2:1.0 [B3,D4]:1.0 [B3,D4]:1.0

Measure 3:
RH: D5:0.5 G5:0.5 F#5:0.5 E5:0.5 D5:0.5 C5:0.5
LH: G2:1.0 [B3,D4]:1.0 [A3,C4,D4]:1.0

Measure 4:
RH: B4:0.5 A4:0.5 G4:1.0 [G4,B4,D5]:1.0
LH: G2:1.0 [B3,D4]:1.0 [G2,D3,G3]:1.0

Measure 5:
RH: D5:1.0 G4:0.5 A4:0.5 B4:0.5 C5:0.5
LH: G2:1.0 [B3,D4]:1.0 [B3,D4]:1.0

Measure 6:
RH: D5:1.0 G4:0.5 A4:0.5 B4:0.5 C5:0.5
LH: G2:1.0 [B3,D4]:1.0 [B3,D4]:1.0

Measure 7:
RH: D5:0.5 G5:0.5 F#5:0.5 E5:0.5 D5:0.5 C5:0.5
LH: G2:1.0 [B3,D4]:1.0 [A3,C4,D4]:1.0

Measure 8:
RH: B4:2.0 [G3,B3,D4,G4]:1.0
LH: [G2,D3,G3]:3.0`,

  "green_sleeves": `# Title: Greensleeves
# Artist: Traditional English Folk
# BPM: 84
# TimeSignature: 6/8
# Difficulty: Easy
# KeyMode: 28Key
# Category: Classical
# Description: Timeless English folk melody in A minor — lyrical cantabile theme with simple waltz accompaniment.
# Popular: true

Measure 1:
RH: A4:1.0 C5:1.0 D5:0.5 E5:0.5
LH: A2:1.0 [C4,E4]:2.0

Measure 2:
RH: F5:1.5 E5:0.5 D5:1.0
LH: D3:1.0 [F4,A4]:2.0

Measure 3:
RH: C5:1.0 A4:0.5 B4:0.5 C5:0.5 D5:0.5
LH: A2:1.0 [C4,E4]:2.0

Measure 4:
RH: B4:1.5 G4:0.5 E4:1.0
LH: E2:1.0 [B3,E4]:2.0

Measure 5:
RH: A4:1.0 C5:1.0 D5:0.5 E5:0.5
LH: A2:1.0 [C4,E4]:2.0

Measure 6:
RH: F5:1.5 E5:0.5 D5:1.0
LH: D3:1.0 [F4,A4]:2.0

Measure 7:
RH: C5:0.5 B4:0.5 A4:1.0 G#4:1.0
LH: A2:1.0 [C4,E4]:1.0 [E2,B3,E4]:1.0

Measure 8:
RH: A4:2.0 [A3,C4,E4,A4]:1.0
LH: [A2,E3,A3]:3.0`,

};

export const PUBLIC_DOMAIN_CATALOG: PublicDomainEntry[] = Object.entries(NOTATIONS)
  .map(([id, notation]) => ({
    id: `pd:${id}`,
    ...meta(notation),
    notation,
  }))
  .sort((a, b) => a.title.localeCompare(b.title));

export function isPublicDomainInstalled(
  entry: PublicDomainEntry,
  libraryTitles: string[]
): boolean {
  const target = entry.title.trim().toLowerCase();
  return libraryTitles.some((t) => t.trim().toLowerCase() === target);
}
