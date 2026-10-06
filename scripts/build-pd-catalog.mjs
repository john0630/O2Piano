import fs from 'fs';
import path from 'path';

const files = [
  'Clair de lune.txt',
  'Gymnopédie No. 1.txt',
  'Moonlight Sonata (Op. 27 No. 2).txt',
  'The Entertainer.txt',
  'Rondo alla Turca (Turkish March).txt',
  'Liebestraum No. 3.txt',
  'Waltz in A minor (B. 150).txt',
  'Für Elise (WoO 59).txt',
  'Ode to Joy (Symphony No. 9).txt',
  'Prelude in C Major (BWV 846).txt',
  'Nocturne in E-flat Major (Op. 9 No. 2).txt',
  'Twinkle Twinkle Little Star.txt',
];

function slug(name) {
  return name
    .replace(/\.txt$/i, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

function escTemplate(s) {
  return s.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');
}

let out = `import { Difficulty, KeyMode, SongData } from '../types/game';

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
    notation.match(new RegExp('#\\\\s*' + k + '\\\\s*:\\\\s*(.+)', 'i'))?.[1]?.trim() || '';
  const bpm = parseFloat(g('BPM')) || 100;
  const diff = g('Difficulty');
  const difficulty = (diff === 'Easy' || diff === 'Hard' ? diff : 'Normal') as Difficulty;
  const km = g('KeyMode').replace(/\\s+/g, '');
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
`;

for (const f of files) {
  const id = slug(f);
  const text = fs.readFileSync(path.join('converted-sheets', f), 'utf8').replace(/\r\n/g, '\n').trimEnd();
  out += `  ${JSON.stringify(id)}: \`${escTemplate(text)}\`,\n\n`;
}

// Catalog-only extras (not pre-installed) so Download is exerciseable
const extras = {
  minuet_in_g: `# Title: Minuet in G (BWV Anh. 114)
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
LH: [G2,D3,G3]:3.0
`,
  green_sleeves: `# Title: Greensleeves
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
LH: [A2,E3,A3]:3.0
`,
};

for (const [id, text] of Object.entries(extras)) {
  out += `  ${JSON.stringify(id)}: \`${escTemplate(text.trim())}\`,\n\n`;
}

out += `};

export const PUBLIC_DOMAIN_CATALOG: PublicDomainEntry[] = Object.entries(NOTATIONS)
  .map(([id, notation]) => ({
    id: \`pd:\${id}\`,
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
`;

fs.mkdirSync('src/data', { recursive: true });
fs.writeFileSync('src/data/publicDomainCatalog.ts', out);
console.log('Wrote src/data/publicDomainCatalog.ts', 'entries', files.length + Object.keys(extras).length);
