// Original synthesized audio for AURELIA — The Gilded Labyrinth.
// No audio files: a slow dorian pad with a wandering plucked melody
// for the halls, a warmer swell for victory, and small crafted
// effects for steps, gems, the seal key, sentinels and the portal.
// Everything runs through one master gain with volume and mute.

export class AureliaAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.volume = 0.8;
    this.muted = false;
    this.mode = "off"; // off | menu | explore | victory
    this.step = 0;
    this.timer = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : this.volume;
    const comp = this.ctx.createDynamicsCompressor();
    this.master.connect(comp);
    comp.connect(this.ctx.destination);
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.5;
    this.musicGain.connect(this.master);
    return true;
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.master && !this.muted) this.master.gain.value = this.volume;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : this.volume;
    return this.muted;
  }

  setMode(mode) {
    if (mode === this.mode) return;
    this.mode = mode;
    if (mode === "off") {
      if (this.timer) clearInterval(this.timer);
      this.timer = null;
      return;
    }
    if (!this.ensure()) return;
    if (!this.timer) {
      this.playBar();
      this.timer = setInterval(() => this.playBar(), 4200);
    }
  }

  tone(freq, at, dur, type, gain, dest) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(gain, at + 0.04);
    env.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(env);
    env.connect(dest || this.master);
    osc.start(at);
    osc.stop(at + dur + 0.05);
  }

  // One slow bar of the hall music: a pad chord plus sparse plucks.
  playBar() {
    if (!this.ctx || this.mode === "off") return;
    const t = this.ctx.currentTime + 0.05;
    const roots = [110, 87.31, 98, 130.81]; // A2 F2 G2 C3
    const root = roots[this.step % roots.length];
    const warm = this.mode === "victory";
    const chord = warm ? [1, 1.25, 1.5, 2] : [1, 1.189, 1.498, 2];
    for (const ratio of chord) {
      this.tone(root * ratio, t, 4.4, "triangle", 0.045, this.musicGain);
      this.tone(root * ratio * 2.003, t, 4.4, "sine", 0.012, this.musicGain);
    }
    const scale = [2, 2.378, 2.67, 3, 3.564, 4];
    const plucks = warm ? 5 : 3;
    for (let i = 0; i < plucks; i++) {
      const note = scale[(this.step * 2 + i * 3) % scale.length];
      this.tone(root * note, t + 0.6 + i * 0.85, 1.6, "sine", 0.05, this.musicGain);
    }
    this.step++;
  }

  stepSound() {
    if (!this.ensure()) return;
    const t = this.ctx.currentTime;
    this.tone(180 + Math.random() * 40, t, 0.07, "sine", 0.018);
  }

  bump() {
    if (!this.ensure()) return;
    this.tone(72, this.ctx.currentTime, 0.12, "triangle", 0.05);
  }

  gem() {
    if (!this.ensure()) return;
    const t = this.ctx.currentTime;
    this.tone(1318.5, t, 0.35, "sine", 0.06);
    this.tone(1975.5, t + 0.07, 0.45, "sine", 0.045);
  }

  keyPickup() {
    if (!this.ensure()) return;
    const t = this.ctx.currentTime;
    [659.25, 987.77, 1318.5].forEach((f, i) => this.tone(f, t + i * 0.1, 0.5, "triangle", 0.06));
  }

  unseal() {
    if (!this.ensure()) return;
    const t = this.ctx.currentTime;
    this.tone(55, t, 1.1, "sawtooth", 0.03);
    [440, 554.37, 659.25, 880].forEach((f, i) => this.tone(f, t + 0.15 + i * 0.13, 0.8, "triangle", 0.055));
  }

  sentinelHit() {
    if (!this.ensure()) return;
    const t = this.ctx.currentTime;
    this.tone(466.16, t, 0.5, "sawtooth", 0.05);
    this.tone(440, t + 0.09, 0.6, "sawtooth", 0.05);
    this.tone(110, t, 0.7, "triangle", 0.09);
  }

  uiClick() {
    if (!this.ensure()) return;
    this.tone(880, this.ctx.currentTime, 0.09, "sine", 0.035);
  }

  fanfare() {
    if (!this.ensure()) return;
    const t = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) =>
      this.tone(f, t + i * 0.16, 1.1, "triangle", 0.07));
    this.tone(261.63, t, 1.6, "sine", 0.06);
  }

  defeat() {
    if (!this.ensure()) return;
    const t = this.ctx.currentTime;
    [392, 311.13, 261.63, 196].forEach((f, i) =>
      this.tone(f, t + i * 0.28, 0.9, "triangle", 0.06));
  }
}
