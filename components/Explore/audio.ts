// A quiet, looping electric-piano progression. Only start audio from a user gesture.
export function soundtrack() {
  const ctx = new AudioContext();
  const volume = ctx.createGain();
  volume.gain.value = 0.16;
  volume.connect(ctx.destination);
  function note(midi: number, when: number, length: number, level: number) {
    const osc = ctx.createOscillator(),
      gain = ctx.createGain();
    osc.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
    osc.type = "sine";
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(level, when + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + length);
    osc.connect(gain).connect(volume);
    osc.start(when);
    osc.stop(when + length);
  }
  // Reuse a short noise buffer. The thump is pitched separately from the
  // soles so a change of surface is audible without changing the cadence.
  const noise = ctx.createBuffer(
    1,
    Math.ceil(ctx.sampleRate * 0.22),
    ctx.sampleRate,
  );
  const grain = noise.getChannelData(0);
  for (let i = 0; i < grain.length; i++) grain[i] = Math.random() * 2 - 1;
  let alternate = 0;
  function footfall(district: number, speed: number, impact: boolean) {
    const when = ctx.currentTime;
    const wood = district === 3,
      dirt = district === 2;
    const tone = wood ? 49 : dirt ? 39 : 42;
    const weight = impact ? 1.4 : Math.min(1, 0.36 + speed * 0.12);
    const sole = ctx.createBufferSource();
    sole.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value =
      (dirt ? 3700 : wood ? 1700 : 2200) + Math.random() * 190;
    const gain = ctx.createGain();
    const length = impact ? 0.179 : dirt ? 0.129 : 0.084;
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(
      weight * (wood ? 0.238 : dirt ? 0.432 : 0.324),
      when + 0.004,
    );
    gain.gain.exponentialRampToValueAtTime(0.0001, when + length);
    sole.connect(filter).connect(gain).connect(volume);
    sole.start(when);
    sole.stop(when + length);
    note(
      tone + alternate,
      when + 0.006,
      wood ? 0.175 : 0.126,
      weight * (dirt ? 0.117 : 0.285),
    );
    if (wood) note(tone + 12, when + 0.016, 0.104, weight * 0.093);
    alternate = 1 - alternate;
  }
  function token(last: boolean) {
    const when = ctx.currentTime;
    (last ? [72, 76, 79, 83, 86, 91] : [79, 86, 88]).forEach((pitch, i) => {
      note(pitch, when + i * 0.079, 0.497, 0.321);
      note(pitch + 12, when + i * 0.079, 0.255, 0.059);
    });
  }
  const chords = [
    [41, 57, 60, 64, 67],
    [40, 55, 59, 62, 67],
    [38, 53, 57, 60, 64],
    [43, 53, 57, 59, 64],
  ];
  const tune = [72, 76, 79, 81, 79, 76, 74, 71, 69, 72, 76, 79, 74, 71, 67, 69];
  let next = ctx.currentTime,
    step = 0;
  const timer = setInterval(() => {
    if (next < ctx.currentTime) next = ctx.currentTime;
    while (next < ctx.currentTime + 0.25) {
      const [bass, ...keys] = chords[Math.floor(step / 8) % 4];
      if (step % 4 === 0) note(bass + (step % 8 ? 7 : 0), next, 1.45, 0.41);
      if (step % 8 === 0 || step % 8 === 5)
        keys.forEach((k, i) => note(k, next + i * 0.026, 1.93, 0.156));
      if ([0, 3, 4, 7].includes(step % 8))
        note(tune[Math.floor(step / 2) % 16], next, 1.18, 0.211);
      next += step % 2 ? 0.28 : 0.4;
      step++;
    }
  }, 90);
  const visibility = () => {
    if (document.hidden) void ctx.suspend();
    else void ctx.resume();
  };
  document.addEventListener("visibilitychange", visibility);
  return {
    footfall,
    token,
    stop() {
      document.removeEventListener("visibilitychange", visibility);
      clearInterval(timer);
      void ctx.close();
    },
  };
}
