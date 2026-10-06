import { convertMusicXml } from './sheetConverter';
import { KeyMode } from '../types/game';
import { OpenScoreEntry } from '../data/openScoreCatalog';

export interface OpenScoreConvertResult {
  notation: string;
  title: string;
  artist: string;
  bpm?: number;
}

export async function fetchOpenScoreMusicXml(url: string): Promise<string> {
  const response = await fetch('/api/openscore/fetch', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'Could not fetch OpenScore sheet.');
  }
  if (typeof data.musicXml !== 'string' || !data.musicXml.trim()) {
    throw new Error('OpenScore response did not include MusicXML.');
  }
  return data.musicXml;
}

export async function convertOpenScoreEntry(
  entry: OpenScoreEntry,
  keyMode: KeyMode = entry.keyMode
): Promise<OpenScoreConvertResult> {
  const musicXml = await fetchOpenScoreMusicXml(entry.musicXmlUrl);
  const result = convertMusicXml(musicXml, keyMode);
  if (result.error) throw new Error(result.error);
  if (!result.notation?.trim()) throw new Error('Conversion produced empty notation.');

  // Prefer catalog titles so library matching stays stable.
  let notation = result.notation;
  if (!/^#\s*Title\s*:/im.test(notation)) {
    notation = `# Title: ${entry.title}\n# Artist: ${entry.composer}\n${notation}`;
  } else {
    notation = notation
      .replace(/^#\s*Title\s*:.*$/im, `# Title: ${entry.title}`)
      .replace(/^#\s*Artist\s*:.*$/im, `# Artist: ${entry.composer}`);
    if (!/^#\s*Artist\s*:/im.test(notation)) {
      notation = notation.replace(/^(#\s*Title\s*:.*)$/im, `$1\n# Artist: ${entry.composer}`);
    }
  }

  return {
    notation,
    title: entry.title,
    artist: entry.composer,
    bpm: result.bpm,
  };
}
