/**
 * WebMidi.js Hardware & MIDI Controller Integration Manager
 * Powered by WebMidi.js (https://webmidijs.org/)
 *
 * Provides:
 * - Automatic detection of USB and Bluetooth MIDI keyboards (Yamaha, Roland, Casio, Kawai, Korg, etc.)
 * - Note-on and Note-off event dispatching with high-precision velocity touch sensitivity
 * - Control Change messages (CC 64 Damper/Sustain Pedal)
 * - MIDI Output routing to external hardware synthesizers, virtual MIDI ports, or DAWs
 * - Live device connection state tracking & listener notifications
 */

import { WebMidi, Input, Output, NoteMessageEvent, ControlChangeMessageEvent } from 'webmidi';

export interface MidiDevice {
  id: string;
  name: string;
  manufacturer?: string;
  state: string;
  connection: string;
}

export interface MidiNoteEvent {
  midi: number;
  noteName: string;
  octave: number;
  velocity: number; // 0.0 to 1.0
  rawVelocity: number; // 0 to 127
  channel: number;
  timestamp: number;
  deviceId: string;
  deviceName: string;
}

export interface MidiPedalEvent {
  isDown: boolean;
  value: number; // 0 to 127
  channel: number;
  timestamp: number;
}

export type MidiNoteListener = (event: MidiNoteEvent) => void;
export type MidiNoteOffListener = (event: { midi: number; noteName: string; channel: number; timestamp: number }) => void;
export type MidiPedalListener = (event: MidiPedalEvent) => void;
export type MidiStatusListener = (status: {
  isSupported: boolean;
  isEnabled: boolean;
  inputs: MidiDevice[];
  outputs: MidiDevice[];
  activeInputName: string | null;
}) => void;

class MidiManager {
  private isSupported: boolean = false;
  private isEnabled: boolean = false;
  private isInitializing: boolean = false;
  private selectedInputId: string | 'all' = 'all';
  private selectedOutputId: string | null = null;
  private isSustainPedalDown: boolean = false;

  private noteOnListeners: Set<MidiNoteListener> = new Set();
  private noteOffListeners: Set<MidiNoteOffListener> = new Set();
  private pedalListeners: Set<MidiPedalListener> = new Set();
  private statusListeners: Set<MidiStatusListener> = new Set();

  private lastActiveNote: MidiNoteEvent | null = null;

  constructor() {
    this.checkSupport();
  }

  /**
   * Check if Web MIDI API is supported in current browser environment
   */
  public checkSupport(): boolean {
    if (typeof window === 'undefined') return false;
    this.isSupported = typeof navigator !== 'undefined' && 'requestMIDIAccess' in navigator;
    return this.isSupported;
  }

  public getIsSupported(): boolean {
    return this.isSupported;
  }

  public getIsEnabled(): boolean {
    return this.isEnabled;
  }

  public getIsSustainPedalDown(): boolean {
    return this.isSustainPedalDown;
  }

  public getLastActiveNote(): MidiNoteEvent | null {
    return this.lastActiveNote;
  }

  /**
   * Initialize WebMidi.js
   */
  public async init(): Promise<boolean> {
    if (this.isEnabled) return true;
    if (this.isInitializing) return false;

    if (!this.checkSupport()) {
      this.notifyStatus();
      return false;
    }

    this.isInitializing = true;

    try {
      await WebMidi.enable({ sysex: false });
      this.isEnabled = true;
      this.isInitializing = false;

      // Register device connection listeners
      WebMidi.addListener('connected', (e) => {
        this.bindInputEvents();
        this.notifyStatus();
      });

      WebMidi.addListener('disconnected', (e) => {
        this.notifyStatus();
      });

      this.bindInputEvents();
      this.notifyStatus();
      return true;
    } catch (err) {
      console.warn('[WebMidi.js] Web MIDI access could not be enabled:', err);
      this.isEnabled = false;
      this.isInitializing = false;
      this.notifyStatus();
      return false;
    }
  }

  /**
   * Bind event listeners to all connected MIDI inputs
   */
  private bindInputEvents(): void {
    if (!this.isEnabled) return;

    WebMidi.inputs.forEach((input: Input) => {
      // Remove any existing listeners first to avoid duplicate bindings
      input.removeListener('noteon');
      input.removeListener('noteoff');
      input.removeListener('controlchange');

      // Listen for Note On
      input.addListener('noteon', (e: NoteMessageEvent) => {
        if (this.selectedInputId !== 'all' && input.id !== this.selectedInputId) return;

        const midi = e.note.number;
        const rawVel = e.note.rawAttack ?? 85;
        const velocity = Math.max(0.05, Math.min(1.0, rawVel / 127));

        const noteEvent: MidiNoteEvent = {
          midi,
          noteName: `${e.note.name}${e.note.octave}`,
          octave: e.note.octave,
          velocity,
          rawVelocity: rawVel,
          channel: e.message.channel,
          timestamp: performance.now(),
          deviceId: input.id,
          deviceName: input.name || 'MIDI Keyboard',
        };

        this.lastActiveNote = noteEvent;
        this.noteOnListeners.forEach((listener) => {
          try {
            listener(noteEvent);
          } catch (err) {
            console.error('[WebMidi.js] NoteOn listener error:', err);
          }
        });
      });

      // Listen for Note Off
      input.addListener('noteoff', (e: NoteMessageEvent) => {
        if (this.selectedInputId !== 'all' && input.id !== this.selectedInputId) return;

        const midi = e.note.number;
        const offEvent = {
          midi,
          noteName: `${e.note.name}${e.note.octave}`,
          channel: e.message.channel,
          timestamp: performance.now(),
        };

        this.noteOffListeners.forEach((listener) => {
          try {
            listener(offEvent);
          } catch (err) {
            console.error('[WebMidi.js] NoteOff listener error:', err);
          }
        });
      });

      // Listen for Control Change (CC 64 = Sustain / Damper Pedal)
      input.addListener('controlchange', (e: ControlChangeMessageEvent) => {
        if (this.selectedInputId !== 'all' && input.id !== this.selectedInputId) return;

        // Controller 64 is standard MIDI Sustain / Damper Pedal
        if (e.controller.number === 64) {
          const rawVal = e.rawValue ?? 0;
          const isDown = rawVal >= 64;
          this.isSustainPedalDown = isDown;

          this.pedalListeners.forEach((listener) => {
            try {
              listener({
                isDown,
                value: rawVal,
                channel: e.message.channel,
                timestamp: performance.now(),
              });
            } catch (err) {
              console.error('[WebMidi.js] Pedal listener error:', err);
            }
          });
        }
      });
    });
  }

  /**
   * Send note to active MIDI output device (if configured)
   */
  public sendNoteOn(midi: number, velocity: number = 0.85, duration: number = 0.5): void {
    if (!this.isEnabled || !this.selectedOutputId) return;

    try {
      const output = WebMidi.getOutputById(this.selectedOutputId);
      if (output) {
        output.sendNoteOn(midi, {
          rawAttack: Math.round(Math.max(1, Math.min(127, velocity * 127))),
          channels: 1,
        });

        setTimeout(() => {
          try {
            output.sendNoteOff(midi, { channels: 1 });
          } catch {}
        }, duration * 1000);
      }
    } catch (err) {
      // Ignore output send errors
    }
  }

  public getInputs(): MidiDevice[] {
    if (!this.isEnabled) return [];
    return WebMidi.inputs.map((inp: Input) => ({
      id: inp.id,
      name: inp.name || 'USB MIDI Device',
      manufacturer: inp.manufacturer,
      state: inp.state,
      connection: inp.connection,
    }));
  }

  public getOutputs(): MidiDevice[] {
    if (!this.isEnabled) return [];
    return WebMidi.outputs.map((out: Output) => ({
      id: out.id,
      name: out.name || 'MIDI Output Port',
      manufacturer: out.manufacturer,
      state: out.state,
      connection: out.connection,
    }));
  }

  public setSelectedInput(id: string | 'all'): void {
    this.selectedInputId = id;
    this.notifyStatus();
  }

  public getSelectedInput(): string | 'all' {
    return this.selectedInputId;
  }

  public setSelectedOutput(id: string | null): void {
    this.selectedOutputId = id;
    this.notifyStatus();
  }

  public getSelectedOutput(): string | null {
    return this.selectedOutputId;
  }

  public addNoteOnListener(fn: MidiNoteListener): () => void {
    this.noteOnListeners.add(fn);
    return () => this.noteOnListeners.delete(fn);
  }

  public addNoteOffListener(fn: MidiNoteOffListener): () => void {
    this.noteOffListeners.add(fn);
    return () => this.noteOffListeners.delete(fn);
  }

  public addPedalListener(fn: MidiPedalListener): () => void {
    this.pedalListeners.add(fn);
    return () => this.pedalListeners.delete(fn);
  }

  public addStatusListener(fn: MidiStatusListener): () => void {
    this.statusListeners.add(fn);
    this.notifyStatus();
    return () => this.statusListeners.delete(fn);
  }

  private notifyStatus(): void {
    const inputs = this.getInputs();
    const outputs = this.getOutputs();
    let activeInputName: string | null = null;

    if (inputs.length > 0) {
      if (this.selectedInputId === 'all') {
        activeInputName = inputs[0].name;
      } else {
        const found = inputs.find((i) => i.id === this.selectedInputId);
        activeInputName = found ? found.name : inputs[0].name;
      }
    }

    const status = {
      isSupported: this.isSupported,
      isEnabled: this.isEnabled,
      inputs,
      outputs,
      activeInputName,
    };

    this.statusListeners.forEach((fn) => {
      try {
        fn(status);
      } catch {}
    });
  }
}

export const midiManager = new MidiManager();
