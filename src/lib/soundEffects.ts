"use client";

let sharedCtx: AudioContext | null = null;
let chimeTimerIds: number[] = [];

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    if (!sharedCtx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) sharedCtx = new AudioCtx();
    }
    if (sharedCtx && sharedCtx.state === "suspended") {
      sharedCtx.resume().catch(() => {});
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

export function playPaperFlipSound() {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const duration = 0.13;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      const t = i / bufferSize;
      // Smooth bell envelope shaped like crisp magazine paper rustle
      const env = Math.sin(t * Math.PI) * Math.pow(1 - t, 0.7);
      data[i] = (Math.random() * 2 - 1) * env * 0.28;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1150, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(
      680,
      ctx.currentTime + duration
    );
    filter.Q.value = 1.1;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.22, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.005, ctx.currentTime + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
  } catch {
    // Ignore audio errors when blocked by browser autoplay settings
  }
}

export function stopMemoryChime() {
  for (const id of chimeTimerIds) {
    window.clearTimeout(id);
  }
  chimeTimerIds = [];
}

export function playMemoryChime(onComplete?: () => void) {
  stopMemoryChime();
  const ctx = getAudioContext();
  if (!ctx) {
    onComplete?.();
    return;
  }

  // Warm nostalgic music-box arpeggio (Fmaj7 -> Cmaj7 -> Dm7 -> Bbmaj7)
  const notes = [
    349.23, 440.0, 523.25, 659.25, // F4 A4 C5 E5
    392.0, 493.88, 587.33, 659.25, // G4 B4 D5 E5
    293.66, 349.23, 440.0, 523.25, // D4 F4 A4 C5
    466.16, 587.33, 698.46, 880.0, // Bb4 D5 F5 A5
  ];

  notes.forEach((freq, idx) => {
    const tid = window.setTimeout(() => {
      try {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.09, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 1.35);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 1.4);
      } catch {
        // Ignore
      }

      if (idx === notes.length - 1) {
        const endTid = window.setTimeout(() => {
          onComplete?.();
        }, 1200);
        chimeTimerIds.push(endTid);
      }
    }, idx * 380);

    chimeTimerIds.push(tid);
  });
}
