type RingPattern = "incoming" | "outgoing";

const cadenceMs = 3000;
const toneMs = 1;

let context: AudioContext | null = null;
let desired: RingPattern | null = null;
let playing: RingPattern | null = null;
let cadenceTimer: ReturnType<typeof setInterval> | null = null;
const oscillators = new Set<OscillatorNode>();
let unlockArmed = false;

function audioContext() {
  if (context) return context;
  context = new AudioContext();
  return context;
}

function playTone(ctx: AudioContext, frequency: number, gainValue: number) {
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  const now = ctx.currentTime;
  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(frequency, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainValue, now + 0.03);
  gain.gain.setValueAtTime(gainValue, now + toneMs - 0.08);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + toneMs);
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillators.add(oscillator);
  oscillator.onended = () => {
    oscillators.delete(oscillator);
  };
  oscillator.start(now);
  oscillator.stop(now + toneMs);
}

function playBurst(pattern: RingPattern) {
  if (!context || context.state !== "running") return;
  if (pattern === "incoming") {
    playTone(context, 440, 0.05);
    playTone(context, 480, 0.05);
    return;
  }
  playTone(context, 440, 0.022);
}

function begin(pattern: RingPattern) {
  if (!context || context.state !== "running") return;
  if (cadenceTimer !== null) {
    clearInterval(cadenceTimer);
    cadenceTimer = null;
  }
  playing = pattern;
  playBurst(pattern);
  cadenceTimer = setInterval(() => {
    if (desired === pattern) playBurst(pattern);
  }, cadenceMs);
}

function armUnlock() {
  if (unlockArmed || typeof window === "undefined") return;
  unlockArmed = true;
  const unlock = () => {
    resumeCallAudio();
  };
  window.addEventListener("pointerdown", unlock, true);
  window.addEventListener("keydown", unlock, true);
}

/** Call from the click that starts a call, before any await. */
export function resumeCallAudio() {
  armUnlock();
  const ctx = audioContext();
  if (ctx.state === "suspended") {
    void ctx.resume().then(() => {
      if (desired && playing !== desired) begin(desired);
    });
    return;
  }
  if (desired && playing !== desired) begin(desired);
}

export function startRing(pattern: RingPattern) {
  armUnlock();
  desired = pattern;
  audioContext();
  if (playing === pattern && cadenceTimer !== null) return;
  begin(pattern);
  if (playing !== pattern) resumeCallAudio();
}

export function stopRing() {
  desired = null;
  playing = null;
  if (cadenceTimer !== null) {
    clearInterval(cadenceTimer);
    cadenceTimer = null;
  }
  for (const oscillator of oscillators) {
    try {
      oscillator.stop();
    } catch {
      // Already stopped at the end of its burst.
    }
  }
  oscillators.clear();
}
