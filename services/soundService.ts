
// Simple synthesizer using Web Audio API to avoid external asset dependencies
// and ensure low-latency feedback for high-frequency clinical logging.

let audioCtx: AudioContext | null = null;

const getCtx = () => {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
};

const playTone = (freq: number, type: OscillatorType, duration: number, delay: number = 0, vol: number = 0.1) => {
  const ctx = getCtx();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.value = freq;
  
  osc.connect(gain);
  gain.connect(ctx.destination);

  const startTime = ctx.currentTime + delay;
  const endTime = startTime + duration;

  osc.start(startTime);
  
  // Envelope to avoid clicking
  gain.gain.setValueAtTime(0, startTime);
  gain.gain.linearRampToValueAtTime(vol, startTime + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, endTime);

  osc.stop(endTime);
};

export const SoundService = {
  playClick: () => {
    // Soft, short "pop"
    playTone(600, 'sine', 0.05, 0, 0.05);
  },

  playSuccess: () => {
    // Ascending major third "Ding-Dong"
    playTone(523.25, 'sine', 0.1, 0, 0.1); // C5
    playTone(659.25, 'sine', 0.2, 0.1, 0.1); // E5
  },

  playError: () => {
    // Low descending "Thud"
    playTone(150, 'triangle', 0.15, 0, 0.1);
    playTone(100, 'sine', 0.15, 0.05, 0.1);
  },

  playPrompt: () => {
    // Neutral mid-tone
    playTone(440, 'sine', 0.1, 0, 0.08);
  },

  playAlert: () => {
    // Urgent double beep
    playTone(800, 'square', 0.1, 0, 0.05);
    playTone(800, 'square', 0.1, 0.15, 0.05);
  },

  playMastery: () => {
    // Victory arpeggio
    playTone(523.25, 'sine', 0.1, 0, 0.1);
    playTone(659.25, 'sine', 0.1, 0.1, 0.1);
    playTone(783.99, 'sine', 0.1, 0.2, 0.1);
    playTone(1046.50, 'sine', 0.4, 0.3, 0.1);
  }
};
