// All sound is synthesized with WebAudio: no audio files, no network.
// A tiny plucked banjo-ish loop runs under play; one-shot effects cover
// jump, corn, stumble, gobble, caught and escaped.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;
  // A cheerful autumn-yard loop: root notes with a fifth above, in A major.
  const MELODY = [220, 277, 330, 277, 220, 196, 220, 330, 277, 330, 392, 330, 277, 220, 196, 220];
  const BASS = [110, 110, 110, 110, 82, 82, 110, 110, 98, 98, 110, 110, 123, 123, 110, 110];

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, when = 0, slideTo = null) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function startMusic() {
    if (musicTimer || muted) return;
    ensure();
    musicTimer = window.setInterval(() => {
      if (muted) return;
      const i = musicStep % MELODY.length;
      tone(MELODY[i], 0.22, 'triangle', 0.05);
      if (i % 4 === 0) tone(BASS[i], 0.4, 'sine', 0.06);
      musicStep += 1;
    }, 210);
  }
  function stopMusic() {
    if (musicTimer) {
      window.clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      if (muted) stopMusic();
      return muted;
    },
    isMuted() {
      return muted;
    },
    startMusic,
    stopMusic,
    jump() {
      tone(320, 0.16, 'sine', 0.12, 0, 640);
    },
    doubleJump() {
      tone(420, 0.14, 'sine', 0.1, 0, 760);
    },
    corn() {
      tone(880, 0.09, 'triangle', 0.12);
      tone(1318, 0.14, 'triangle', 0.1, 0.07);
    },
    golden() {
      tone(880, 0.1, 'triangle', 0.12);
      tone(1108, 0.1, 'triangle', 0.12, 0.08);
      tone(1318, 0.2, 'triangle', 0.12, 0.16);
    },
    stumble() {
      tone(180, 0.22, 'sawtooth', 0.14, 0, 70);
    },
    gobble() {
      // Three quick low wobbles: gobble-gobble-gobble.
      for (let i = 0; i < 3; i += 1) {
        tone(190, 0.12, 'square', 0.07, i * 0.13, 120);
        tone(150, 0.1, 'square', 0.06, i * 0.13 + 0.06, 90);
      }
    },
    caught() {
      tone(392, 0.18, 'sawtooth', 0.12, 0, 370);
      tone(311, 0.18, 'sawtooth', 0.12, 0.16, 294);
      tone(233, 0.4, 'sawtooth', 0.12, 0.32, 180);
    },
    escaped() {
      const notes = [523, 659, 784, 1046];
      notes.forEach((n, i) => tone(n, 0.3, 'triangle', 0.12, i * 0.12));
    },
    levelUp() {
      tone(660, 0.1, 'triangle', 0.1);
      tone(990, 0.16, 'triangle', 0.1, 0.09);
    },
  };
}
