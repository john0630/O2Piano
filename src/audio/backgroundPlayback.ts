// Background tabs pause requestAnimationFrame and clamp timers to about 1 second.
// Queue more than that gap so the audio clock can keep sounding notes.
export const HIDDEN_TAB_LOOKAHEAD_SEC = 2.2;

export function subscribeHiddenTabTicks(onTick: () => void): () => void {
  const onVisibility = () => {
    if (document.hidden) onTick();
  };
  document.addEventListener('visibilitychange', onVisibility);
  // Always tick. The caller no-ops while frames are still arriving, and queues
  // notes when the frame loop has stalled even if document.hidden stayed false.
  const timer = window.setInterval(onTick, 250);
  return () => {
    document.removeEventListener('visibilitychange', onVisibility);
    window.clearInterval(timer);
  };
}

export interface TimedNote {
  time: number;
}

// Notes whose start falls in the queued window. Notes already far behind are
// separated so a stalled tick does not sound them all at once.
export function selectNotesToSchedule<T extends TimedNote>(
  notes: T[],
  songTime: number,
  playbackRate: number,
  isDone: (note: T) => boolean,
  lateGraceSec = 0.3
): { play: T[]; skipLate: T[] } {
  const horizon = songTime + HIDDEN_TAB_LOOKAHEAD_SEC * playbackRate;
  const play: T[] = [];
  const skipLate: T[] = [];
  for (const note of notes) {
    if (isDone(note) || note.time > horizon) continue;
    if (songTime - note.time > lateGraceSec) skipLate.push(note);
    else play.push(note);
  }
  play.sort((a, b) => a.time - b.time);
  return { play, skipLate };
}
