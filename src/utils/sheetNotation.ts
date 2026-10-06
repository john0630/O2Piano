/**
 * Playable sheet notation uses staff lines such as:
 *   RH: F4:0.5 Bb4:1.0 [C4,E4,G4]:1.0
 *   LH: Bb2:2.0 R:1.0
 * Prose, chord names, and example mentions in a paragraph do not count.
 */
const NOTE_TOKEN =
  /(?:\[[A-Ga-g][#b]?\d(?:\s*,\s*[A-Ga-g][#b]?\d)+\]|[A-Ga-g][#b]?\d+|R)\s*:\s*\d+(?:\.\d+)?/g;

export function countPlayableNoteTokens(text: string): number {
  let count = 0;
  for (const rawLine of text.split('\n')) {
    const staff = rawLine.trim().match(/^(?:RH|LH|Treble|Bass|Right Hand|Left Hand)\s*[:\-]\s*(.*)$/i);
    if (!staff) continue;
    const tokens = staff[1].match(NOTE_TOKEN);
    count += tokens?.length ?? 0;
  }
  return count;
}

export function hasPlayableNotation(text: string): boolean {
  return countPlayableNoteTokens(text) >= 4;
}

/** True when the text contains at least one Pitch:duration token, including sequential lines. */
export function hasAnyNoteToken(text: string): boolean {
  return new RegExp(NOTE_TOKEN.source).test(text);
}
