// Synthesized Web Audio API KBC sound engine (no external audio assets)

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    audioCtx = new Ctor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume = 0.08,
  delay = 0,
  endFreq?: number
) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export const soundEngine = {
  click(enabled: boolean) {
    if (!enabled) return;
    playTone(540, 0.06, 'triangle', 0.045, 0, 680);
  },

  lock(enabled: boolean) {
    if (!enabled) return;
    // Dramatic KBC lock chime
    playTone(392, 0.22, 'triangle', 0.075, 0);
    playTone(587.33, 0.34, 'sine', 0.065, 0.06);
  },

  correct(enabled: boolean) {
    if (!enabled) return;
    // Triumphant warm major chord arpeggio
    playTone(523.25, 0.28, 'triangle', 0.08, 0);
    playTone(659.25, 0.3, 'triangle', 0.08, 0.08);
    playTone(783.99, 0.35, 'triangle', 0.085, 0.16);
    playTone(1046.5, 0.55, 'sine', 0.09, 0.24);
  },

  wrong(enabled: boolean) {
    if (!enabled) return;
    // Low somber brass-like drop
    playTone(233.08, 0.36, 'sawtooth', 0.055, 0, 196);
    playTone(174.61, 0.52, 'triangle', 0.075, 0.12, 130.81);
  },

  lifeline(enabled: boolean) {
    if (!enabled) return;
    // Subtle harp shimmer
    const notes = [523.25, 659.25, 783.99, 987.77, 1318.5];
    notes.forEach((n, idx) => {
      playTone(n, 0.22, 'sine', 0.048, idx * 0.045);
    });
  },

  tick(enabled: boolean, urgent = false) {
    if (!enabled) return;
    playTone(urgent ? 880 : 620, 0.045, 'square', urgent ? 0.032 : 0.018);
  },

  fanfare(enabled: boolean) {
    if (!enabled) return;
    const seq = [
      [523.25, 0],
      [659.25, 0.11],
      [783.99, 0.22],
      [1046.5, 0.34],
      [783.99, 0.48],
      [1046.5, 0.6],
    ];
    for (const [f, d] of seq) {
      playTone(f, 0.42, 'triangle', 0.075, d);
    }
  },
};
