// Short procedural cues. All times are seconds on the audio clock.
(() => {
  'use strict';
  const Context = window.AudioContext || window.webkitAudioContext;
  const scale = [62, 64, 66, 69, 71, 74]; // Six latch tones, D4 to D5.
  const hz = note => 440 * 2 ** ((note - 69) / 12);
  const groups = new Set();
  let ctx, master, limiter, noise, current, pending, engaged = false, muted = false;

  function init() {
    ctx = new Context();
    master = ctx.createGain();
    master.gain.value = .8;
    limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.knee.value = 5;
    limiter.ratio.value = 10;
    limiter.attack.value = .002;
    limiter.release.value = .08;
    limiter.connect(master);
    master.connect(ctx.destination);

    // Reuse the same dry noise for metal contacts, cardboard and air.
    noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .4), ctx.sampleRate);
    const samples = noise.getChannelData(0);
    let seed = 481;
    for (let i = 0; i < samples.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      samples[i] = seed / 2147483648 - 1;
    }
    ctx.onstatechange = drain;
  }

  function drain() {
    if (!pending || ctx.state !== 'running') return;
    const cue = pending;
    pending = null;
    if (Date.now() - cue.at < 200) play(cue.kind, cue.step);
  }

  function unlock() {
    engaged = true;
    if (!Context || muted) return;
    try {
      if (!ctx || ctx.state === 'closed') init();
      master.gain.value = .8;
      if (ctx.state && ctx.state !== 'running') ctx.resume()?.then(drain, () => {});
    } catch { /* Sound is optional in a restricted iframe. */ }
  }

  function stop(group, fade) {
    const t = ctx.currentTime;
    const gain = group.bus.gain;
    gain.cancelScheduledValues(t);
    if (fade) {
      gain.setValueAtTime(1, t);
      gain.linearRampToValueAtTime(0, t + fade);
    } else {
      gain.value = 0;
      group.bus.disconnect();
      groups.delete(group);
    }
    for (const source of group.sources) {
      try { source.stop(t + fade); } catch { /* Already ended. */ }
    }
  }

  function mute(value) {
    if (muted === !!value) return;
    muted = !!value;
    if (!muted) {
      if (engaged) unlock();
      return;
    }
    pending = current = null;
    if (!ctx || !master) return;
    master.gain.value = 0;
    for (const group of groups) stop(group, 0);
    try {
      ctx.suspend()?.then(() => { if (!muted) unlock(); }, () => {});
    } catch { /* Master and cue buses are already silent. */ }
  }

  function render(group, kind, step) {
    function voice(type, from, to, amp, length, delay = 0, attack = .004) {
      const t = group.at + delay;
      const source = type === 'noise' ? ctx.createBufferSource() : ctx.createOscillator();
      const tone = type === 'noise' ? ctx.createBiquadFilter() : source;
      if (type === 'noise') {
        source.buffer = noise;
        tone.type = 'bandpass';
        tone.Q.value = .85;
        source.connect(tone);
      } else source.type = type;
      tone.frequency.setValueAtTime(from, t);
      tone.frequency.exponentialRampToValueAtTime(to, t + length * .78);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(amp, t + attack);
      env.gain.exponentialRampToValueAtTime(.0001, t + length);
      tone.connect(env);
      env.connect(group.bus);
      group.sources.add(source);
      source.onended = () => {
        source.disconnect();
        if (tone !== source) tone.disconnect();
        env.disconnect();
        group.sources.delete(source);
        if (group.sources.size === 0) {
          group.bus.disconnect();
          groups.delete(group);
          if (current === group) current = null;
        }
      };
      source.start(t);
      source.stop(t + length + .005);
    }
    function chime(notes, gap, amp = .15, length = .26, delay = 0) {
      notes.forEach((note, i) => {
        const pitch = hz(note);
        voice('sine', pitch * 1.005, pitch, amp, length, delay + i * gap, .007);
        voice('triangle', pitch * 2.003, pitch * 1.995, amp * .16, length * .48, delay + i * gap);
      });
    }
    function click(delay, weight) {
      voice('triangle', 250, 69, .23 * weight, .074, delay, .002);
      voice('noise', 2600, 960, .32 * weight, .048, delay, .001);
    }
    const note = scale[Math.max(0, Math.min(5, Math.round(step) - 1))];
    switch (kind) {
      case 'tap':
        click(0, .78);
        voice('sine', 412, 289, .09, .066);
        break;
      case 'pick':
        click(0, .68);
        voice('sine', 324, 510, .13, .116, .012);
        break;
      case 'fit':
        click(0, 1.1);
        voice('sine', 143, 74, .19, .13);
        chime(step >= 6 ? [74, 78, 81] : [note], .058, .18, step >= 6 ? .32 : .22, .021);
        break;
      case 'wire':
        click(0, .65); click(.035, .91);
        chime([66], 0, .115, .16, .05);
        break;
      case 'boot':
        voice('sine', 75, 147, .22, .51, 0, .08);
        chime([50, 57, 62, 66, 69], .07, .16, .45);
        break;
      case 'order': chime([69, 74], .066, .14, .23); break;
      case 'box':
        voice('noise', 460, 1700, .47, .22, 0, .025);
        click(.08, .8);
        chime([62, 69], .058, .14, .24, .1);
        break;
      case 'cash': chime([76, 81], .046, .085, .22); break;
      case 'train':
        voice('triangle', 147, 294, .14, .245);
        chime([57, 64, 69], .075);
        break;
      case 'correct': chime([note, note + 7], .055, .125, .23); break;
      case 'wrong': voice('sine', 330, 194, .175, .23); break;
      case 'ship':
        voice('sine', 146, 73, .21, .28);
        chime([62, 66, 69, 74, 81, 78], .079, .17, .46);
        break;
      case 'alert': chime([71, 71], .145, .155, .18); break;
      case 'repair': click(0, 1); chime([62, 69, 74], .06, .15, .3, .028); break;
      case 'error': chime([54, 50], .09, .17, .19); break;
      case 'move':
        voice('noise', 370, 1210, .31, .36, 0, .093);
        chime([57, 62, 69], .065, .16, .35, .115);
        break;
      case 'upgrade': click(0, .92); chime([57, 62, 66, 74], .074, .18, .36, .024); break;
    }
  }

  // A new action fades the previous one. Background ticks cannot steal a fanfare.
  const priority = { tap: 0, cash: 0, pick: 1, wire: 1, fit: 2, box: 2, order: 2, train: 2,
    correct: 2, wrong: 2, alert: 2, repair: 2, error: 2, boot: 3, move: 3, upgrade: 3, ship: 4 };
  function play(kind, step = 0) {
    if (muted || !ctx || !Object.prototype.hasOwnProperty.call(priority, kind)) return;
    if (ctx.state && ctx.state !== 'running') {
      if (!pending || Date.now() - pending.at > 200 || priority[kind] >= priority[pending.kind]) {
        pending = { kind, step, at: Date.now() };
      }
      return;
    }
    const at = ctx.currentTime;
    if (current) {
      const elapsed = at - current.at;
      if (elapsed < .06 && priority[kind] <= priority[current.kind]) return;
      if (priority[kind] < priority[current.kind] && elapsed < [.08, .10, .14, .31, .49][priority[current.kind]]) return;
      stop(current, elapsed > 0 ? .008 : 0);
    }
    try {
      current = { kind, at, bus: ctx.createGain(), sources: new Set() };
      groups.add(current);
      current.bus.connect(limiter);
      render(current, kind, Number.isFinite(step) ? step : 0);
    } catch { mute(true); }
  }

  window.SFX = { unlock, mute, play };
})();
