import { SongData } from '../types/game';
import { parseSongNotation } from './songParser';
function songFromStoredSheet(id: string, notation: string): SongData | null {
  const parsed = parseSongNotation(notation);
  if (!parsed.song || parsed.song.notes.length === 0) return null;
  return {
    ...parsed.song,
    id,
    rawNotation: notation,
    description: parsed.song.description || 'Saved from a converted piano sheet.',
  };
}

export async function loadConvertedSheets(): Promise<SongData[]> {
  const response = await fetch('/api/converted-sheets');
  if (!response.ok) return [];
  const data = await response.json();
  const songs: SongData[] = [];
  for (const sheet of data.sheets || []) {
    if (typeof sheet?.notation !== 'string' || typeof sheet?.id !== 'string') continue;
    const song = songFromStoredSheet(sheet.id, sheet.notation);
    if (song) songs.push(song);
  }
  return songs;
}

export async function saveConvertedSheet(notation: string, title?: string): Promise<SongData | null> {
  const response = await fetch('/api/converted-sheets', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ notation, title }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'Could not save the converted sheet.');
  }
  return songFromStoredSheet(data.id, notation);
}
