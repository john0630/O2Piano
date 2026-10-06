import React, { useEffect, useRef, useState, useCallback } from 'react';
import { SongData, GameNote, GameSettings, GameStats, LaneConfig, JudgmentType } from '../types/game';
import { audioSynthesizer, noteNameToMidi } from '../audio/PianoSynthesizer';
import { selectNotesToSchedule, subscribeHiddenTabTicks } from '../audio/backgroundPlayback';
import { midiManager } from '../audio/MidiManager';
import { assignLaneForNote } from '../utils/songParser';
import { JUDGMENT_WINDOWS, JUDGMENT_SCORES, DEFAULT_KEY_BINDINGS } from '../utils/laneConfig';
import { ParticleSystem } from './ParticleSystem';

// A tie is one held key. Fold the printed continuation into the note that starts it.
function notesForPlay(notes: GameNote[]): GameNote[] {
  const playable: GameNote[] = [];
  for (const note of notes) {
    const previous = playable[playable.length - 1];
    if (
      note.tiedToPrevious &&
      previous &&
      previous.midi === note.midi &&
      Math.abs(previous.time + previous.duration - note.time) < 0.04
    ) {
      previous.duration += note.duration;
      continue;
    }
    playable.push({ ...note });
  }
  return playable;
}

interface GameHighwayProps {
  song: SongData;
  settings: GameSettings;
  isPlaying: boolean;
  isPaused: boolean;
  /** Changes on every Start Play / Play Again so a finished clock cannot linger. */
  playSessionId: number;
  laneConfigs: LaneConfig[];
  onSongEnd: (finalStats: GameStats) => void;
  onStatsUpdate: (stats: GameStats) => void;
  onCurrentTimeUpdate: (time: number) => void;
}

interface ActiveJudgment {
  type: JudgmentType;
  combo: number;
  timestamp: number;
  lane: number;
}

export const GameHighway: React.FC<GameHighwayProps> = ({
  song,
  settings,
  isPlaying,
  isPaused,
  playSessionId,
  laneConfigs,
  onSongEnd,
  onStatsUpdate,
  onCurrentTimeUpdate,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Highway dimensions (adaptive for 28 keys or 7 keys)
  const [highwayWidth, setHighwayWidth] = useState(1064);
  const [highwayHeight, setHighwayHeight] = useState(560);

  // Pressed lanes tracking
  const pressedLanesRef = useRef<Set<number>>(new Set());
  const [pressedLanesState, setPressedLanesState] = useState<number[]>([]);

  // Note runtime tracking
  const notesRef = useRef(
    notesForPlay(song.notes).map((n) => ({
      ...n,
      hit: false,
      missed: false,
      judgment: null as JudgmentType | null,
    }))
  );

  // High precision timekeeping
  const startTimeRef = useRef<number | null>(null);
  const pauseTimeOffsetRef = useRef<number>(0);
  const lastFrameTimeRef = useRef<number>(performance.now());
  const currentSongTimeRef = useRef<number>(0);
  const songEndedRef = useRef(false);

  // Statistics tracker
  const statsRef = useRef<GameStats>({
    score: 0,
    combo: 0,
    maxCombo: 0,
    marvelousCount: 0,
    perfectCount: 0,
    greatCount: 0,
    goodCount: 0,
    missCount: 0,
    totalNotes: notesForPlay(song.notes).length,
    accuracy: 100,
    health: 100,
  });

  const recentJudgmentsRef = useRef<ActiveJudgment[]>([]);
  const particleSystemRef = useRef<ParticleSystem>(new ParticleSystem());
  const animationFrameIdRef = useRef<number | null>(null);

  const resetPlaySession = useCallback(() => {
    notesRef.current = notesForPlay(song.notes).map((n) => ({
      ...n,
      hit: false,
      missed: false,
      judgment: null as JudgmentType | null,
    }));

    statsRef.current = {
      score: 0,
      combo: 0,
      maxCombo: 0,
      marvelousCount: 0,
      perfectCount: 0,
      greatCount: 0,
      goodCount: 0,
      missCount: 0,
      totalNotes: notesForPlay(song.notes).length,
      accuracy: 100,
      health: 100,
    };

    recentJudgmentsRef.current = [];
    particleSystemRef.current.clear();
    pressedLanesRef.current.clear();
    setPressedLanesState([]);
    currentSongTimeRef.current = 0;
    startTimeRef.current = null;
    pauseTimeOffsetRef.current = 0;
    lastFrameTimeRef.current = performance.now();
    songEndedRef.current = false;
    onStatsUpdate(statsRef.current);
    onCurrentTimeUpdate(0);
  }, [song.notes, onStatsUpdate, onCurrentTimeUpdate]);

  // Reset notes and stats when song changes
  useEffect(() => {
    resetPlaySession();
  }, [song, resetPlaySession]);

  // Play Again / Start Play bumps playSessionId so a finished songTime cannot
  // immediately re-fire onSongEnd and stick on the summary modal.
  useEffect(() => {
    if (playSessionId === 0) return;
    resetPlaySession();
  }, [playSessionId, resetPlaySession]);

  // Responsive sizing for 7, 14, 28, and 64 key lanes
  useEffect(() => {
    const handleResize = () => {
      if (containerRef.current) {
        const numLanes = laneConfigs.length;
        let targetLaneWidth = 38;
        if (numLanes >= 50) {
          targetLaneWidth = 18; // 64 keys: 64 * 18 = 1152px
        } else if (numLanes >= 20) {
          targetLaneWidth = 38; // 28 keys: 28 * 38 = 1064px
        } else if (numLanes >= 14) {
          targetLaneWidth = 56; // 14 keys: 14 * 56 = 784px
        } else {
          targetLaneWidth = 84; // 7/8 keys: 7 * 84 = 588px
        }

        const totalTargetWidth = numLanes * targetLaneWidth;
        const availableWidth = window.innerWidth - 32;
        const optimalWidth =
          numLanes <= 14
            ? Math.min(totalTargetWidth, availableWidth)
            : Math.min(totalTargetWidth, Math.max(availableWidth, 900));

        setHighwayWidth(optimalWidth);
        const optimalHeight = Math.min(Math.max(window.innerHeight - 270, 480), 620);
        setHighwayHeight(optimalHeight);
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [laneConfigs.length]);

  const getLaneColor = useCallback((theme: LaneConfig['colorTheme'], alpha = 1) => {
    switch (theme) {
      case 'cyan':
        return `rgba(6, 182, 212, ${alpha})`;
      case 'yellow':
        return `rgba(245, 158, 11, ${alpha})`;
      case 'blue':
        return `rgba(59, 130, 246, ${alpha})`;
      case 'purple':
        return `rgba(168, 85, 247, ${alpha})`;
      case 'emerald':
        return `rgba(16, 185, 129, ${alpha})`;
      case 'rose':
        return `rgba(244, 63, 94, ${alpha})`;
      case 'white':
      default:
        return `rgba(241, 245, 249, ${alpha})`;
    }
  }, []);

  const recordJudgment = useCallback(
    (
      judgment: JudgmentType,
      lane: number,
      targetNoteName: string,
      midi: number,
      duration: number,
      when?: number,
      silent?: boolean
    ) => {
      const stats = statsRef.current;
      const isAuto = settings.playMode === 'auto';

      if (judgment === 'MISS') {
        stats.combo = 0;
        stats.missCount++;
        stats.health = Math.max(0, stats.health - 6);
        if (!isAuto) {
          audioSynthesizer.playHitSound('miss');
        }
      } else {
        stats.combo++;
        if (stats.combo > stats.maxCombo) {
          stats.maxCombo = stats.combo;
        }

        if (judgment === 'MARVELOUS') {
          stats.marvelousCount++;
          stats.health = Math.min(100, stats.health + 2);
        } else if (judgment === 'PERFECT') {
          stats.perfectCount++;
          stats.health = Math.min(100, stats.health + 1.5);
        } else if (judgment === 'GREAT') {
          stats.greatCount++;
          stats.health = Math.min(100, stats.health + 0.8);
        } else if (judgment === 'GOOD') {
          stats.goodCount++;
          stats.health = Math.min(100, stats.health + 0.2);
        }

        const baseNoteScore = 1000000 / stats.totalNotes;
        const weight = JUDGMENT_SCORES[judgment] / 1000;
        const comboMultiplier = Math.min(1.2, 1 + stats.combo * 0.002);
        stats.score = Math.min(1000000, Math.round(stats.score + baseNoteScore * weight * comboMultiplier));

        if (!silent) {
          // `when` is an audio-clock time so a hidden tab can queue the note.
          audioSynthesizer.playNote(midi, duration, 0.9, when);
          const ctx = audioSynthesizer.getAudioContext();
          const midiLead = when === undefined || !ctx ? 0 : when - ctx.currentTime;
          if (midiLead <= 0.05) {
            midiManager.sendNoteOn(midi, 0.9, duration);
          } else if (when !== undefined) {
            audioSynthesizer.runAtTime(when, () => midiManager.sendNoteOn(midi, 0.9, duration));
          }
        }

        // Spawn hit particle burst
        if (!silent && settings.enableHitParticles && canvasRef.current) {
          const numLanes = laneConfigs.length;
          const laneWidth = highwayWidth / numLanes;
          const hitLineY = highwayHeight - 48;
          const hitX = lane * laneWidth + laneWidth / 2;
          const theme = laneConfigs[lane]?.colorTheme || 'cyan';
          particleSystemRef.current.spawnHit(hitX, hitLineY, getLaneColor(theme, 0.9), 16);
        }
      }

      const judgedTotal = stats.marvelousCount + stats.perfectCount + stats.greatCount + stats.goodCount + stats.missCount;
      if (judgedTotal > 0) {
        const weightedHits =
          stats.marvelousCount * 100 +
          stats.perfectCount * 85 +
          stats.greatCount * 55 +
          stats.goodCount * 25;
        stats.accuracy = Math.round((weightedHits / judgedTotal) * 10) / 10;
      }

      recentJudgmentsRef.current.push({
        type: judgment,
        combo: stats.combo,
        timestamp: performance.now(),
        lane,
      });

      if (recentJudgmentsRef.current.length > 4) {
        recentJudgmentsRef.current.shift();
      }

      onStatsUpdate({ ...stats });
    },
    [settings.playMode, settings.enableHitParticles, laneConfigs, highwayWidth, highwayHeight, getLaneColor, onStatsUpdate]
  );

  const handleLanePress = useCallback(
    (laneIndex: number, specificMidi?: number, velocity: number = 0.85) => {
      pressedLanesRef.current.add(laneIndex);
      setPressedLanesState(Array.from(pressedLanesRef.current));

      const noteName = laneConfigs[laneIndex]?.noteName || 'C4';

      if (!isPlaying || isPaused) {
        if (specificMidi !== undefined) {
          audioSynthesizer.playNote(specificMidi, 0.5, velocity);
          midiManager.sendNoteOn(specificMidi, velocity, 0.5);
        } else {
          audioSynthesizer.playNote(noteName, 0.5, velocity);
        }
        return;
      }

      const songTime = currentSongTimeRef.current - settings.latencyOffsetMs / 1000;
      const notes = notesRef.current;

      let closestNote: (typeof notes)[0] | null = null;
      let minDelta = Infinity;

      for (const n of notes) {
        if (n.lane === laneIndex && !n.hit && !n.missed) {
          const delta = Math.abs(n.time - songTime);
          const midiMismatchPenalty = specificMidi !== undefined && n.midi !== specificMidi ? 0.3 : 0;
          if (delta + midiMismatchPenalty < minDelta) {
            minDelta = delta;
            closestNote = n;
          }
        }
      }

      const deltaMs = minDelta * 1000;

      if (closestNote && deltaMs <= JUDGMENT_WINDOWS.GOOD) {
        closestNote.hit = true;
        let judgment: JudgmentType = 'GOOD';
        if (deltaMs <= JUDGMENT_WINDOWS.MARVELOUS) {
          judgment = 'MARVELOUS';
        } else if (deltaMs <= JUDGMENT_WINDOWS.PERFECT) {
          judgment = 'PERFECT';
        } else if (deltaMs <= JUDGMENT_WINDOWS.GREAT) {
          judgment = 'GREAT';
        }
        closestNote.judgment = judgment;
        recordJudgment(judgment, laneIndex, closestNote.note, closestNote.midi, closestNote.duration);
      } else {
        if (specificMidi !== undefined) {
          audioSynthesizer.playNote(specificMidi, 0.4, Math.max(0.4, velocity * 0.8));
          midiManager.sendNoteOn(specificMidi, velocity, 0.4);
        } else {
          audioSynthesizer.playNote(noteName, 0.4, 0.7);
        }
      }
    },
    [isPlaying, isPaused, laneConfigs, settings.latencyOffsetMs, recordJudgment]
  );

  const handleLaneRelease = useCallback((laneIndex: number, specificMidi?: number) => {
    pressedLanesRef.current.delete(laneIndex);
    setPressedLanesState(Array.from(pressedLanesRef.current));
    const noteName = laneConfigs[laneIndex]?.noteName;
    if (specificMidi !== undefined) {
      audioSynthesizer.releaseNote(specificMidi);
    } else if (noteName) {
      audioSynthesizer.releaseNote(noteName);
    }
  }, [laneConfigs]);

  // Keyboard & Physical WebMIDI Event Listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;

      const code = e.code;
      const currentBindings =
        settings.customKeyBindings[song.keyMode] ||
        DEFAULT_KEY_BINDINGS[song.keyMode] ||
        DEFAULT_KEY_BINDINGS['28Key'];

      const laneIndex = currentBindings.indexOf(code);
      if (laneIndex !== -1) {
        e.preventDefault();
        if (!pressedLanesRef.current.has(laneIndex)) {
          handleLanePress(laneIndex);
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      const currentBindings =
        settings.customKeyBindings[song.keyMode] ||
        DEFAULT_KEY_BINDINGS[song.keyMode] ||
        DEFAULT_KEY_BINDINGS['28Key'];

      const laneIndex = currentBindings.indexOf(code);
      if (laneIndex !== -1) {
        e.preventDefault();
        handleLaneRelease(laneIndex);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    // WebMidi.js physical digital piano & keyboard listener (https://webmidijs.org/)
    const unsubNoteOn = midiManager.addNoteOnListener((event) => {
      let targetLane: number = -1;
      if (song.keyMode === '64Key') {
        const lane = event.midi - 36;
        if (lane >= 0 && lane < 64) {
          targetLane = lane;
        }
      } else {
        targetLane = assignLaneForNote(event.midi, song.keyMode);
      }

      if (targetLane >= 0 && targetLane < laneConfigs.length) {
        handleLanePress(targetLane, event.midi, event.velocity);
      } else {
        audioSynthesizer.playNote(event.midi, 0.5, event.velocity);
      }
    });

    const unsubNoteOff = midiManager.addNoteOffListener((event) => {
      let targetLane: number = -1;
      if (song.keyMode === '64Key') {
        const lane = event.midi - 36;
        if (lane >= 0 && lane < 64) {
          targetLane = lane;
        }
      } else {
        targetLane = assignLaneForNote(event.midi, song.keyMode);
      }

      if (targetLane >= 0 && targetLane < laneConfigs.length) {
        handleLaneRelease(targetLane, event.midi);
      } else {
        audioSynthesizer.releaseNote(event.midi);
      }
    });

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      unsubNoteOn();
      unsubNoteOff();
    };
  }, [song.keyMode, settings.customKeyBindings, laneConfigs.length, handleLanePress, handleLaneRelease]);

  // Main 60+ FPS Game Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let isRunning = true;

    const gameLoop = (now: number) => {
      if (!isRunning) return;

      const dt = Math.min((now - lastFrameTimeRef.current) / 1000, 0.1);
      lastFrameTimeRef.current = now;

      if (isPlaying && !isPaused) {
        if (startTimeRef.current === null) {
          startTimeRef.current = now - pauseTimeOffsetRef.current;
        }
        currentSongTimeRef.current = ((now - startTimeRef.current) / 1000) * settings.playbackRate;
        onCurrentTimeUpdate(currentSongTimeRef.current);
      } else if (isPaused && startTimeRef.current !== null) {
        pauseTimeOffsetRef.current = now - startTimeRef.current;
      }

      const songTime = currentSongTimeRef.current;
      const isAuto = settings.playMode === 'auto';
      const notes = notesRef.current;
      const numLanes = laneConfigs.length;
      const laneWidth = highwayWidth / numLanes;
      const hitLineY = highwayHeight - 48;
      const pixelsPerSecond = 340 * settings.fallSpeed;

      // 1. Process notes in game loop
      if (isPlaying && !isPaused) {
        for (const n of notes) {
          if (!n.hit && !n.missed) {
            if (isAuto) {
              if (songTime >= n.time) {
                n.hit = true;
                n.judgment = 'MARVELOUS';
                recordJudgment('MARVELOUS', n.lane, n.note, n.midi, n.duration);
                pressedLanesRef.current.add(n.lane);
                setTimeout(() => {
                  pressedLanesRef.current.delete(n.lane);
                  setPressedLanesState(Array.from(pressedLanesRef.current));
                }, Math.min(n.duration * 1000, 190));
              }
            } else {
              const deltaAfterLine = (songTime - n.time) * 1000;
              if (deltaAfterLine > JUDGMENT_WINDOWS.GOOD) {
                n.missed = true;
                n.judgment = 'MISS';
                recordJudgment('MISS', n.lane, n.note, n.midi, n.duration);
              }
            }
          }
        }

        if (songTime > song.duration) {
          if (!songEndedRef.current) {
            songEndedRef.current = true;
            onSongEnd(statsRef.current);
          }
          return;
        }
      }

      // 2. Render Highway Background
      ctx.clearRect(0, 0, highwayWidth, highwayHeight);

      const bgGrad = ctx.createLinearGradient(0, 0, 0, highwayHeight);
      bgGrad.addColorStop(0, 'rgba(8, 14, 28, 0.95)');
      bgGrad.addColorStop(0.7, 'rgba(12, 19, 36, 0.98)');
      bgGrad.addColorStop(1, 'rgba(15, 23, 42, 1)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, highwayWidth, highwayHeight);

      // Octave dividers & lane borders
      const is28Key = numLanes === 28;
      const is64Key = numLanes > 30;
      ctx.lineWidth = 1;
      for (let i = 0; i <= numLanes; i++) {
        const x = i * laneWidth;
        const cfg = laneConfigs[i];
        const isOctaveBoundary = is28Key
          ? (i === 7 || i === 14 || i === 21)
          : is64Key
          ? cfg?.noteName.startsWith('C') && !cfg?.isBlackKey
          : false;
        const isMiddleCBoundary = cfg?.noteName === 'C4';

        if (isMiddleCBoundary) {
          ctx.strokeStyle = 'rgba(245, 158, 11, 0.75)'; // Amber divider for Middle C
          ctx.lineWidth = 2;
        } else if (isOctaveBoundary) {
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
          ctx.lineWidth = 1.5;
        } else {
          ctx.strokeStyle = i === 0 || i === numLanes ? 'rgba(71, 85, 105, 0.45)' : 'rgba(51, 65, 85, 0.22)';
          ctx.lineWidth = 1;
        }

        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, highwayHeight);
        ctx.stroke();
      }

      // Octave Top Header Labels on canvas
      if (is28Key) {
        ctx.save();
        ctx.font = 'bold 9px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        const octaveLabels = [
          { text: 'OCTAVE 2 (BASS)', centerLane: 3, color: 'rgba(59, 130, 246, 0.7)' },
          { text: 'OCTAVE 3 (TENOR)', centerLane: 10, color: 'rgba(6, 182, 212, 0.7)' },
          { text: 'OCTAVE 4 (MIDDLE C)', centerLane: 17, color: 'rgba(245, 158, 11, 0.85)' },
          { text: 'OCTAVE 5 (TREBLE)', centerLane: 24, color: 'rgba(16, 185, 129, 0.7)' },
        ];
        octaveLabels.forEach((o) => {
          ctx.fillStyle = o.color;
          const x = o.centerLane * laneWidth + laneWidth / 2;
          ctx.fillText(o.text, x, 18);
        });
        ctx.restore();
      } else if (numLanes === 14) {
        ctx.save();
        ctx.font = 'bold 10px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        const octaveLabels = [
          { text: 'OCTAVE 4 (MIDDLE C: C4 - B4)', centerLane: 3, color: 'rgba(245, 158, 11, 0.85)' },
          { text: 'OCTAVE 5 (TREBLE: C5 - B5)', centerLane: 10, color: 'rgba(16, 185, 129, 0.8)' },
        ];
        octaveLabels.forEach((o) => {
          ctx.fillStyle = o.color;
          const x = o.centerLane * laneWidth + laneWidth / 2;
          ctx.fillText(o.text, x, 18);
        });
        ctx.restore();
      } else if (numLanes === 7) {
        ctx.save();
        ctx.font = 'bold 11px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(56, 189, 248, 0.85)';
        ctx.fillText('7-KEY DIATONIC SCALE (C4 - B4)', highwayWidth / 2, 18);
        ctx.restore();
      } else if (is64Key) {
        ctx.save();
        ctx.font = 'bold 8px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        laneConfigs.forEach((cfg, idx) => {
          if (cfg.noteName === 'C4') {
            ctx.fillStyle = 'rgba(245, 158, 11, 0.9)';
            ctx.fillText('MID C', idx * laneWidth + laneWidth / 2, 16);
          } else if (cfg.noteName.startsWith('C') && !cfg.isBlackKey) {
            ctx.fillStyle = 'rgba(148, 163, 184, 0.65)';
            ctx.fillText(cfg.noteName, idx * laneWidth + laneWidth / 2, 16);
          }
        });
        ctx.restore();
      }

      // Active Key Strike Beams
      const currentPressed = pressedLanesRef.current;
      for (let lane = 0; lane < numLanes; lane++) {
        if (currentPressed.has(lane)) {
          const x = lane * laneWidth;
          const theme = laneConfigs[lane]?.colorTheme || 'cyan';
          const beamGrad = ctx.createLinearGradient(0, hitLineY, 0, hitLineY - 300);
          beamGrad.addColorStop(0, getLaneColor(theme, 0.45));
          beamGrad.addColorStop(0.5, getLaneColor(theme, 0.15));
          beamGrad.addColorStop(1, getLaneColor(theme, 0));
          ctx.fillStyle = beamGrad;
          ctx.fillRect(x + 1, 0, laneWidth - 2, hitLineY);
        }
      }

      // 3. Render Falling Notes
      const noteHeight = is28Key ? 16 : 18;
      const noteRadius = 5;

      for (const n of notes) {
        if (n.hit && !isAuto) continue;

        const timeDiff = n.time - songTime;
        const noteHeadY = hitLineY - timeDiff * pixelsPerSecond;

        const isHoldNote = n.duration > 0.25;
        const tailLength = isHoldNote ? n.duration * pixelsPerSecond : 0;
        const noteTailY = noteHeadY - tailLength;

        if (noteTailY > highwayHeight + 50 || noteHeadY < -tailLength - 50) {
          continue;
        }

        const laneX = n.lane * laneWidth;
        const notePadding = is28Key ? 2 : 3;
        const noteW = laneWidth - notePadding * 2;
        const theme = laneConfigs[n.lane]?.colorTheme || 'blue';
        const isSharp = n.note.includes('#');

        // Draw Hold Tail
        if (isHoldNote) {
          ctx.save();
          const tailGrad = ctx.createLinearGradient(0, noteTailY, 0, noteHeadY);
          tailGrad.addColorStop(0, getLaneColor(theme, 0.18));
          tailGrad.addColorStop(1, getLaneColor(theme, 0.65));
          ctx.fillStyle = tailGrad;

          const tailX = laneX + notePadding + 3;
          const tailW = noteW - 6;
          ctx.beginPath();
          ctx.roundRect(tailX, noteTailY, tailW, tailLength, 3);
          ctx.fill();

          ctx.strokeStyle = getLaneColor(theme, 0.85);
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.restore();
        }

        // Draw Note Bar / Capsule Head
        ctx.save();
        ctx.shadowColor = isSharp ? 'rgba(245, 158, 11, 0.7)' : getLaneColor(theme, 0.6);
        ctx.shadowBlur = 8;

        const noteGrad = ctx.createLinearGradient(0, noteHeadY - noteHeight / 2, 0, noteHeadY + noteHeight / 2);
        noteGrad.addColorStop(0, '#ffffff');
        noteGrad.addColorStop(0.35, isSharp ? 'rgba(251, 191, 36, 1)' : getLaneColor(theme, 1));
        noteGrad.addColorStop(1, isSharp ? 'rgba(217, 119, 6, 0.9)' : getLaneColor(theme, 0.8));

        ctx.fillStyle = noteGrad;
        ctx.beginPath();
        ctx.roundRect(laneX + notePadding, noteHeadY - noteHeight / 2, noteW, noteHeight, noteRadius);
        ctx.fill();

        // Inner gloss
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(laneX + notePadding + 4, noteHeadY - noteHeight / 2 + 2.5);
        ctx.lineTo(laneX + notePadding + noteW - 4, noteHeadY - noteHeight / 2 + 2.5);
        ctx.stroke();

        // Note pitch text label
        if (settings.showNoteLabels && laneWidth >= 28) {
          ctx.fillStyle = isSharp ? '#1e293b' : '#ffffff';
          ctx.font = is28Key ? 'bold 9px JetBrains Mono, monospace' : 'bold 10px JetBrains Mono, monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(n.note, laneX + laneWidth / 2, noteHeadY);
        }

        ctx.restore();
      }

      // 4. Hit Line (Neon strike bar)
      ctx.save();
      ctx.shadowColor = 'rgba(6, 182, 212, 0.85)';
      ctx.shadowBlur = 10;

      const hitLineGrad = ctx.createLinearGradient(0, 0, highwayWidth, 0);
      hitLineGrad.addColorStop(0, 'rgba(56, 189, 248, 0.2)');
      hitLineGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.95)');
      hitLineGrad.addColorStop(1, 'rgba(56, 189, 248, 0.2)');

      ctx.fillStyle = hitLineGrad;
      ctx.fillRect(0, hitLineY - 2, highwayWidth, 4);

      for (let i = 0; i < numLanes; i++) {
        const x = i * laneWidth + laneWidth / 2;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.beginPath();
        ctx.arc(x, hitLineY, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 5. Update & Draw Particles
      particleSystemRef.current.update(dt);
      particleSystemRef.current.draw(ctx);

      // 6. Floating Judgments & Combo Animation
      const nowMs = performance.now();
      const recent = recentJudgmentsRef.current;
      for (let i = recent.length - 1; i >= 0; i--) {
        const j = recent[i];
        const age = (nowMs - j.timestamp) / 1000;
        if (age > 0.6) {
          recent.splice(i, 1);
          continue;
        }

        const alpha = Math.max(0, 1 - age / 0.6);
        const yOffset = hitLineY - 65 - age * 30;
        const laneCenterX = j.lane * laneWidth + laneWidth / 2;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.textAlign = 'center';

        let color = '#38bdf8';
        if (j.type === 'MARVELOUS') color = '#fbbf24';
        else if (j.type === 'PERFECT') color = '#06b6d4';
        else if (j.type === 'GREAT') color = '#10b981';
        else if (j.type === 'GOOD') color = '#a855f7';
        else if (j.type === 'MISS') color = '#ef4444';

        ctx.shadowColor = color;
        ctx.shadowBlur = 10;

        ctx.font = is28Key ? '800 13px Syne, sans-serif' : '800 16px Syne, sans-serif';
        ctx.fillStyle = color;
        ctx.fillText(j.type, laneCenterX, yOffset);

        if (j.combo >= 2 && j.type !== 'MISS') {
          ctx.font = is28Key ? '700 11px JetBrains Mono, monospace' : '700 13px JetBrains Mono, monospace';
          ctx.fillStyle = '#ffffff';
          ctx.fillText(`${j.combo} COMBO`, laneCenterX, yOffset + 14);
        }

        ctx.restore();
      }

      animationFrameIdRef.current = requestAnimationFrame(gameLoop);
    };

    animationFrameIdRef.current = requestAnimationFrame(gameLoop);

    return () => {
      isRunning = false;
      if (animationFrameIdRef.current) {
        cancelAnimationFrame(animationFrameIdRef.current);
      }
    };
  }, [
    isPlaying,
    isPaused,
    highwayWidth,
    highwayHeight,
    laneConfigs,
    settings.fallSpeed,
    settings.playbackRate,
    settings.playMode,
    settings.showNoteLabels,
    song.duration,
    getLaneColor,
    recordJudgment,
    onSongEnd,
    onCurrentTimeUpdate,
  ]);

  // Auto concert keeps sounding after the tab is hidden. The frame loop is paused
  // in a background tab, so notes are queued on the audio clock instead.
  useEffect(() => {
    if (!isPlaying || isPaused || settings.playMode !== 'auto') return;

    const scheduleAhead = () => {
      // requestAnimationFrame stops when the tab is hidden, and some browsers
      // pause it without flipping document.hidden. Either case leaves the clock stalled.
      const frameStalled = performance.now() - lastFrameTimeRef.current > 250;
      if (songEndedRef.current || (!document.hidden && !frameStalled)) return;
      if (startTimeRef.current === null) {
        startTimeRef.current = performance.now() - pauseTimeOffsetRef.current;
      }

      const ctx = audioSynthesizer.init();
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      const rate = settings.playbackRate || 1;
      const songTime = ((performance.now() - startTimeRef.current) / 1000) * rate;
      currentSongTimeRef.current = songTime;
      onCurrentTimeUpdate(songTime);

      if (songTime > song.duration) {
        if (!songEndedRef.current) {
          songEndedRef.current = true;
          onSongEnd(statsRef.current);
        }
        return;
      }

      const { play, skipLate } = selectNotesToSchedule(
        notesRef.current,
        songTime,
        rate,
        (note) => note.hit || note.missed,
        0.55
      );
      for (const note of skipLate) {
        note.hit = true;
        note.judgment = 'MARVELOUS';
        recordJudgment('MARVELOUS', note.lane, note.note, note.midi, note.duration, undefined, true);
      }
      for (const note of play) {
        note.hit = true;
        note.judgment = 'MARVELOUS';
        const secondsUntil = Math.max(0, (note.time - songTime) / rate);
        recordJudgment('MARVELOUS', note.lane, note.note, note.midi, note.duration, ctx.currentTime + secondsUntil);
      }
    };

    return subscribeHiddenTabTicks(scheduleAhead);
  }, [isPlaying, isPaused, settings.playMode, settings.playbackRate, song.duration, recordJudgment, onSongEnd, onCurrentTimeUpdate]);

  return (
    <div ref={containerRef} className="flex flex-col items-center select-none w-full max-w-6xl mx-auto overflow-x-auto pb-2">
      {/* Canvas Note Highway */}
      <div
        className="relative rounded-t-xl overflow-hidden shadow-2xl border border-slate-800 bg-slate-950"
        style={{ width: highwayWidth, height: highwayHeight }}
      >
        <canvas
          ref={canvasRef}
          width={highwayWidth}
          height={highwayHeight}
          className="block w-full h-full"
        />

        {/* Ambient Top Glow */}
        <div className="absolute top-0 inset-x-0 h-10 bg-gradient-to-b from-slate-900/60 to-transparent pointer-events-none" />

        {/* Mode Indicator Overlay */}
        <div className="absolute top-2.5 left-3 flex items-center gap-2 text-xs font-mono text-slate-400 pointer-events-none">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
          <span>{settings.playMode === 'auto' ? 'CONCERT (AUTO-PLAY)' : 'ARCADE (PLAY)'}</span>
          <span>·</span>
          <span>{laneConfigs.length} KEYS</span>
          <span>·</span>
          <span>SPEED: {settings.fallSpeed.toFixed(1)}x</span>
        </div>
      </div>

      {/* Authentic Piano Keyboard at Bottom */}
      <div
        className="flex items-stretch bg-slate-900 border-x border-b border-slate-700/80 rounded-b-xl shadow-2xl relative"
        style={{ width: highwayWidth, height: 96 }}
      >
        {laneConfigs.map((laneCfg, idx) => {
          const isPressed = pressedLanesState.includes(idx);
          const theme = laneCfg.colorTheme;
          const isMiddleC = laneCfg.noteName === 'C4';
          const is64Key = laneConfigs.length > 30;
          const isBlack = laneCfg.isBlackKey;

          return (
            <div
              key={laneCfg.lane}
              className={`flex-1 relative flex flex-col justify-end items-center border-r border-slate-800 last:border-r-0 ${
                isBlack && is64Key ? 'z-10' : ''
              }`}
            >
              {/* Piano Key Button */}
              <button
                type="button"
                onMouseDown={() => handleLanePress(idx)}
                onMouseUp={() => handleLaneRelease(idx)}
                onMouseLeave={() => handleLaneRelease(idx)}
                onTouchStart={(e) => {
                  e.preventDefault();
                  handleLanePress(idx);
                }}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  handleLaneRelease(idx);
                }}
                className={`
                  w-full h-full relative flex flex-col justify-end items-center pb-2 transition-all duration-75
                  cursor-pointer outline-none focus-visible:ring-1 focus-visible:ring-cyan-400
                  ${
                    isPressed
                      ? 'bg-slate-750 translate-y-0.5 shadow-inner'
                      : isBlack && is64Key
                      ? 'bg-gradient-to-b from-slate-950 via-slate-900 to-black hover:from-slate-900 border-x border-slate-950 shadow-md h-[82%]'
                      : isMiddleC
                      ? 'bg-gradient-to-b from-slate-800 via-slate-850 to-slate-900 border-t-2 border-t-amber-400'
                      : 'bg-gradient-to-b from-slate-800 via-slate-850 to-slate-900 hover:from-slate-750'
                  }
                `}
                title={`Key: ${laneCfg.keyLabel} · Note: ${laneCfg.noteName}`}
              >
                {/* Active Key Glow */}
                {isPressed && (
                  <div
                    className={`absolute inset-0 opacity-40 pointer-events-none ${
                      theme === 'cyan'
                        ? 'bg-cyan-400'
                        : theme === 'yellow'
                        ? 'bg-amber-400'
                        : theme === 'purple'
                        ? 'bg-purple-400'
                        : theme === 'emerald'
                        ? 'bg-emerald-400'
                        : 'bg-blue-400'
                    }`}
                  />
                )}

                {/* Key Cap Top Accent */}
                <div
                  className={`absolute top-0 inset-x-0 h-1 transition-colors ${
                    isPressed
                      ? theme === 'cyan'
                        ? 'bg-cyan-400'
                        : theme === 'yellow'
                        ? 'bg-amber-400'
                        : theme === 'purple'
                        ? 'bg-purple-400'
                        : theme === 'emerald'
                        ? 'bg-emerald-400'
                        : 'bg-blue-400'
                      : isMiddleC
                      ? 'bg-amber-400'
                      : isBlack && is64Key
                      ? 'bg-slate-800'
                      : 'bg-slate-700/60'
                  }`}
                />

                {/* Middle C Indicator */}
                {isMiddleC && (
                  <span className="text-[8px] font-mono font-bold text-amber-400 tracking-tighter leading-none mb-1">
                    MID C
                  </span>
                )}

                {/* Note Name (e.g. C2, D3, C4) */}
                <span
                  className={`font-mono font-semibold leading-none mb-1 ${
                    is64Key ? 'text-[7px]' : laneConfigs.length <= 8 ? 'text-xs' : 'text-[10px]'
                  } ${
                    isMiddleC
                      ? 'text-amber-300 font-bold'
                      : isBlack && is64Key
                      ? 'text-slate-500 scale-90'
                      : 'text-slate-400'
                  }`}
                >
                  {is64Key
                    ? isMiddleC
                      ? 'C4'
                      : isBlack
                      ? '♯'
                      : laneCfg.noteName.slice(0, 1) + (laneCfg.noteName.startsWith('C') ? laneCfg.octave : '')
                    : laneCfg.noteName}
                </span>

                {/* Computer Keyboard Binding Badge (for non-64 key or when space permits) */}
                {!is64Key && (
                  <span
                    className={`
                      ${laneConfigs.length <= 8 ? 'px-2 py-0.5 text-xs font-extrabold' : 'px-1 py-0.5 text-[10px] font-bold'}
                      font-mono rounded transition-colors
                      ${
                        isPressed
                          ? 'bg-slate-950 text-white'
                          : 'bg-slate-800/90 text-slate-300 border border-slate-700/60'
                      }
                    `}
                  >
                    {laneCfg.keyLabel}
                  </span>
                )}
              </button>

              {/* Elevated Black Piano Key (if lane has a black key above it) */}
              {laneCfg.hasBlackKeyAbove && (
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.stopPropagation();
                    const blackMidi = laneCfg.blackKeyName ? noteNameToMidi(laneCfg.blackKeyName) : undefined;
                    handleLanePress(idx, blackMidi);
                  }}
                  onMouseUp={(e) => {
                    e.stopPropagation();
                    handleLaneRelease(idx);
                  }}
                  onTouchStart={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    const blackMidi = laneCfg.blackKeyName ? noteNameToMidi(laneCfg.blackKeyName) : undefined;
                    handleLanePress(idx, blackMidi);
                  }}
                  onTouchEnd={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handleLaneRelease(idx);
                  }}
                  className="absolute top-0 -right-[7px] w-[14px] h-[50px] z-20 bg-gradient-to-b from-slate-950 via-slate-900 to-black border-x border-b border-slate-800 rounded-b-sm shadow-md hover:from-slate-850 cursor-pointer flex flex-col justify-end items-center pb-1 group"
                  title={`Accidental: ${laneCfg.blackKeyName}`}
                >
                  <span className="text-[7px] font-mono font-bold text-slate-400 group-hover:text-amber-300 scale-90">
                    #
                  </span>
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
