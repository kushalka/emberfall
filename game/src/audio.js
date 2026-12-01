// Sound made from sine waves, so the game ships no audio files and loads nothing.
export function createAudio() {
  let ctx = null;
  let master = null;

  function ensure() {
    if (ctx) return ctx;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    ctx = new AudioCtor();
    master = ctx.createGain();
    master.gain.value = 0.22;
    master.connect(ctx.destination);
    return ctx;
  }

  /** One shaped tone: pitch falls from `from` to `to` over `seconds`. */
  function tone(from, to, seconds, type, gain = 1) {
    const audio = ensure();
    if (!audio) return;
    const osc = audio.createOscillator();
    const env = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, audio.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), audio.currentTime + seconds);
    env.gain.setValueAtTime(0.0001, audio.currentTime);
    env.gain.exponentialRampToValueAtTime(gain, audio.currentTime + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + seconds);
    osc.connect(env);
    env.connect(master);
    osc.start();
    osc.stop(audio.currentTime + seconds + 0.02);
  }

  const voices = {
    chop: () => tone(180, 90, 0.09, 'square', 0.5),
    break: () => tone(120, 50, 0.22, 'triangle', 0.7),
    craft: () => { tone(420, 620, 0.12, 'sine'); tone(620, 820, 0.12, 'sine'); },
    deny: () => tone(160, 110, 0.16, 'sawtooth', 0.4),
    feed: () => tone(300, 500, 0.14, 'sine'),
    eat: () => tone(520, 360, 0.1, 'sine', 0.5),
    hit: () => tone(240, 120, 0.12, 'square', 0.6),
    swing: () => tone(300, 200, 0.07, 'sine', 0.25),
    hurt: () => tone(140, 60, 0.28, 'sawtooth', 0.7),
    wolfDie: () => tone(200, 55, 0.4, 'triangle', 0.6),
    step: () => tone(90, 70, 0.04, 'sine', 0.15),
  };

  return {
    play(name) {
      const voice = voices[name];
      if (voice) voice();
    },
    resume() {
      const audio = ensure();
      if (audio && audio.state === 'suspended') audio.resume();
    },
  };
}
