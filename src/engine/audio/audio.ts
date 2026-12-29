import { makeAmbience, makeEffect, type RoomSound, type SoundEffect } from './soundDesign';

class GameAudio {
  private context?: AudioContext;
  private master?: GainNode;
  private effects = new Map<SoundEffect, AudioBuffer>();
  private ambience = new Map<RoomSound, AudioBuffer>();
  private voices = new Set<AudioBufferSourceNode>();
  private volume = 0;
  private muted = false;
  private visible = true;
  private resuming = false;
  private room: RoomSound | null = null;
  private loop?: { room: RoomSound; source: AudioBufferSourceNode; gain: GainNode; start: number };
  private loopEnd = 0;
  private entry?: AudioBufferSourceNode;
  private entryUntil = 0;

  unlock() {
    try {
      if (!this.context) {
        const Audio = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Audio) return;
        const context = new Audio();
        const master = context.createGain();
        master.gain.value = this.muted ? 0 : this.volume;
        master.connect(context.destination);
        this.context = context;
        this.master = master;
        this.syncRoom();
      }
      if (this.context.state !== 'running' && !this.resuming) {
        this.resuming = true;
        void this.context.resume().catch(() => {}).finally(() => { this.resuming = false; });
      }
    } catch {
      // Audio can be unavailable in a restricted browser. Gameplay still works.
    }
  }

  setSettings(volume: number, muted: boolean) {
    this.volume = volume / 100;
    this.muted = muted;
    if (this.master && this.context) {
      const now = this.context.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(muted ? 0 : this.volume, now, .015);
    }
    if (muted || volume === 0) this.stopEffects();
    this.syncRoom();
  }

  setVisible(visible: boolean) {
    this.visible = visible;
    if (!visible) this.stopEffects();
    this.syncRoom();
  }

  setRoom(room: RoomSound | null) {
    this.room = room;
    this.syncRoom();
  }

  play(effect: SoundEffect, delay = 0) {
    const { context, master } = this;
    if (!context || !master || this.muted || !this.volume || !this.visible) return;
    let buffer = this.effects.get(effect);
    if (!buffer) {
      buffer = makeEffect(context, effect);
      this.effects.set(effect, buffer);
    }
    if (this.voices.size >= 12) {
      const oldest = this.voices.values().next().value;
      if (oldest) {
        oldest.stop();
        this.voices.delete(oldest);
      }
    }
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(master);
    source.onended = () => {
      this.voices.delete(source);
      if (this.entry === source) this.entry = undefined;
      source.disconnect();
    };
    this.voices.add(source);
    source.start(context.currentTime + delay);
    return source;
  }

  playEntry() {
    this.stopEntry();
    const source = this.play('entry');
    if (!source?.buffer || !this.context) return;
    this.entry = source;
    this.entryUntil = this.context.currentTime + source.buffer.duration;
  }

  stopEntry() {
    if (this.entry && this.voices.delete(this.entry)) this.entry.stop();
    this.entry = undefined;
    this.entryUntil = 0;
  }

  playEscape(room: RoomSound) {
    this.play('correct');
    this.play(room === 'study' ? 'door-study' : 'door-archive', .14);
    this.play('complete', room === 'study' ? .93 : 1.02);
  }

  private stopEffects() {
    this.stopEntry();
    for (const source of this.voices) source.stop();
    this.voices.clear();
  }

  private syncRoom() {
    const { context, master } = this;
    if (!context || !master) return;
    const room = this.visible && !this.muted && this.volume > 0 ? this.room : null;
    if (room === this.loop?.room) return;
    const now = context.currentTime;
    if (this.loop) {
      const { source, gain, start } = this.loop;
      if (start > now) {
        source.stop(now);
      } else {
        gain.gain.cancelScheduledValues(now);
        gain.gain.setTargetAtTime(0, now, .016);
        this.loopEnd = now + .085;
        source.stop(this.loopEnd);
      }
      this.loop = undefined;
    }
    if (!room) return;

    let buffer = this.ambience.get(room);
    if (!buffer) {
      buffer = makeAmbience(context, room);
      this.ambience.set(room, buffer);
    }
    const source = context.createBufferSource();
    const gain = context.createGain();
    const start = Math.max(context.currentTime, this.loopEnd);
    source.buffer = buffer;
    source.loop = true;
    gain.gain.value = 0;
    const swell = this.entryUntil - .7;
    if (swell > start) {
      gain.gain.setTargetAtTime(.28, start, .16);
      gain.gain.setTargetAtTime(1, swell, .36);
    } else {
      gain.gain.setTargetAtTime(1, start, .13);
    }
    source.connect(gain).connect(master);
    source.onended = () => { source.disconnect(); gain.disconnect(); };
    this.loop = { room, source, gain, start };
    source.start(start);
  }

  dispose() {
    this.stopEffects();
    this.setRoom(null);
    void this.context?.close().catch(() => {});
  }
}

export const audio = new GameAudio();

if (import.meta.hot) import.meta.hot.dispose(() => audio.dispose());
