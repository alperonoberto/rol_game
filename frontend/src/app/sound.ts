// Efectos de sonido sintetizados con WebAudio: no hace falta ningún archivo de audio.
export type SoundId =
  | 'step' | 'hit' | 'crit' | 'hurt' | 'dodge' | 'death' | 'coin' | 'potion' | 'levelup'
  | 'door' | 'chest' | 'break' | 'magic' | 'note' | 'descend' | 'boss' | 'defeat' | 'click' | 'block';

class SoundEngine {
  private ctx?: AudioContext;
  private master?: GainNode;
  private noiseBuffer?: AudioBuffer;
  muted = false;

  constructor() {
    try { this.muted = localStorage.getItem('umbra.muted') === '1'; } catch { /* sin almacenamiento */ }
  }

  setMuted(value: boolean): void {
    this.muted = value;
    try { localStorage.setItem('umbra.muted', value ? '1' : '0'); } catch { /* sin almacenamiento */ }
  }

  private context(): AudioContext | undefined {
    if (this.muted) return undefined;
    try {
      if (!this.ctx) {
        const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        this.ctx = new Ctor();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.32;
        this.master.connect(this.ctx.destination);
        const length = this.ctx.sampleRate * 0.5;
        this.noiseBuffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return this.ctx;
    } catch {
      return undefined;
    }
  }

  private tone(freq: number, duration: number, type: OscillatorType, volume: number, delay = 0, slideTo?: number): void {
    const ctx = this.context();
    if (!ctx || !this.master) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + duration);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain).connect(this.master);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  private noise(duration: number, volume: number, filterFreq: number, delay = 0, type: BiquadFilterType = 'lowpass'): void {
    const ctx = this.context();
    if (!ctx || !this.master || !this.noiseBuffer) return;
    const t = ctx.currentTime + delay;
    const source = ctx.createBufferSource();
    source.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    source.connect(filter).connect(gain).connect(this.master);
    source.start(t);
    source.stop(t + duration + 0.02);
  }

  play(id: SoundId): void {
    if (this.muted) return;
    switch (id) {
      case 'step': this.noise(0.05, 0.08, 900); break;
      case 'click': this.tone(660, 0.05, 'square', 0.05); break;
      case 'hit': this.noise(0.09, 0.35, 2200); this.tone(180, 0.09, 'square', 0.12, 0, 90); break;
      case 'crit':
        this.noise(0.14, 0.5, 3200); this.tone(260, 0.16, 'sawtooth', 0.18, 0, 70);
        this.tone(1200, 0.12, 'square', 0.08, 0.02, 600); break;
      case 'block': this.tone(900, 0.12, 'triangle', 0.15, 0, 700); this.noise(0.05, 0.2, 5000, 0, 'highpass'); break;
      case 'hurt': this.tone(220, 0.18, 'sawtooth', 0.16, 0, 110); this.noise(0.1, 0.25, 1200); break;
      case 'dodge': this.noise(0.12, 0.15, 3000, 0, 'highpass'); this.tone(500, 0.1, 'sine', 0.06, 0, 900); break;
      case 'death': this.tone(300, 0.35, 'square', 0.1, 0, 60); this.noise(0.3, 0.2, 700); break;
      case 'coin': this.tone(988, 0.07, 'square', 0.07); this.tone(1319, 0.14, 'square', 0.07, 0.06); break;
      case 'potion': [523, 659, 784].forEach((f, i) => this.tone(f, 0.12, 'sine', 0.12, i * 0.05)); break;
      case 'levelup': [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.22, 'square', 0.07, i * 0.07)); break;
      case 'door': this.tone(110, 0.25, 'sawtooth', 0.08, 0, 80); this.noise(0.2, 0.12, 400); break;
      case 'chest': this.noise(0.1, 0.2, 600); [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, 0.18, 'triangle', 0.08, 0.08 + i * 0.06)); break;
      case 'break': this.noise(0.22, 0.4, 1400); this.tone(140, 0.12, 'square', 0.1, 0, 70); break;
      case 'magic': this.tone(400, 0.25, 'sawtooth', 0.08, 0, 1600); this.noise(0.2, 0.12, 4000, 0.05, 'highpass'); break;
      case 'note': this.tone(784, 0.18, 'triangle', 0.12); this.tone(1175, 0.2, 'triangle', 0.08, 0.06); break;
      case 'descend': [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.25, 'triangle', 0.1, i * 0.09)); break;
      case 'boss': this.tone(55, 1.2, 'sawtooth', 0.18, 0, 40); this.noise(1, 0.2, 200); break;
      case 'defeat': [330, 294, 262, 196].forEach((f, i) => this.tone(f, 0.45, 'sawtooth', 0.08, i * 0.22)); break;
    }
  }
}

export const sound = new SoundEngine();
