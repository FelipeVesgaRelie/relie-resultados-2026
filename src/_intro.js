// ---------- Modo ----------
const VIDEO = new URLSearchParams(location.search).has('video');   // render local del video vertical
if (VIDEO) document.documentElement.classList.add('vid');

// ---------- Sonido (Web Audio, sintetizado: sin archivos) ----------
function buildSynth(c, dest) {
  const master = c.createGain(); master.gain.value = .6;
  const comp = c.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 3; comp.attack.value = .01; comp.release.value = .3;
  master.connect(comp); comp.connect(dest);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const len = c.sampleRate * 3.2, ir = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (rnd() * 2 - 1) * Math.pow(1 - i / len, 3.4); }
  const conv = c.createConvolver(); conv.buffer = ir; const wet = c.createGain(); wet.gain.value = .32; conv.connect(wet); wet.connect(master);
  const nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); { const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; }
  const noise = (at, dur) => { const s = c.createBufferSource(); s.buffer = nb; s.loop = true; s.start(at); s.stop(at + dur + .05); return s; };
  const S = { master };
  // campana de vidrio suave
  S.chime = (f, at, v = .14, pan = 0) => {
    const p = c.createStereoPanner(); p.pan.value = pan; p.connect(master); p.connect(conv);
    [[1, 1], [2.001, .28], [3.0, .08], [4.2, .03]].forEach(([m, a]) => { const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f * m; const g = c.createGain(); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v * a, at + .012); g.gain.exponentialRampToValueAtTime(.0001, at + 2.6 / Math.sqrt(m)); o.connect(g); g.connect(p); o.start(at); o.stop(at + 2.8); });
  };
  // colchón armónico cálido
  S.pad = (freqs, at, dur, v = .035) => {
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = .4;
    const g = c.createGain(); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + dur * .4); g.gain.linearRampToValueAtTime(0, at + dur);
    lp.connect(g); g.connect(master); g.connect(conv);
    freqs.forEach(f => [-5, 5].forEach(dt => { const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = dt; o.connect(lp); o.start(at); o.stop(at + dur + .1); }));
  };
  // soplo de aire filtrado
  S.whoosh = (at, dur = 1.4, v = .07, f0 = 250, f1 = 2200, p0 = 0, p1 = 0) => {
    const s = noise(at, dur), bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = .9;
    bp.frequency.setValueAtTime(f0, at); bp.frequency.exponentialRampToValueAtTime(f1, at + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + dur * .45); g.gain.linearRampToValueAtTime(0, at + dur);
    const p = c.createStereoPanner(); p.pan.setValueAtTime(p0, at); p.pan.linearRampToValueAtTime(p1, at + dur);
    s.connect(bp); bp.connect(g); g.connect(p); p.connect(master); p.connect(conv);
  };
  // ambiente: aire de ciudad lejano, muy bajo
  S.air = (at, dur, v = .022) => {
    const s = noise(at, dur), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    const g = c.createGain(); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + 3); g.gain.setValueAtTime(v, at + dur - 2); g.gain.linearRampToValueAtTime(0, at + dur);
    s.connect(lp); lp.connect(g); g.connect(master);
  };
  // avioneta lejana: zumbido grave con trémolo; ganancia y paneo se controlan desde fuera
  S.prop = (at, dur) => {
    const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 74;
    const o2 = c.createOscillator(); o2.type = 'sawtooth'; o2.frequency.value = 111.5;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520;
    const trem = c.createGain(); trem.gain.value = .7; const lfo = c.createOscillator(); lfo.frequency.value = 28; const lg = c.createGain(); lg.gain.value = .3; lfo.connect(lg); lg.connect(trem.gain);
    const g = c.createGain(); g.gain.value = 0; const p = c.createStereoPanner();
    o.connect(lp); o2.connect(lp); lp.connect(trem); trem.connect(g); g.connect(p); p.connect(master); p.connect(conv);
    [o, o2, lfo].forEach(x => { x.start(at); x.stop(at + dur); });
    return { g: g.gain, p: p.pan };
  };
  return S;
}
const NOTE = { F3: 174.61, A3: 220, C4: 261.63, E4: 329.63, G4: 392, A4: 440, C5: 523.25, F5: 698.46, G5: 783.99, A5: 880, C6: 1046.5, D6: 1174.66, F6: 1396.91, A6: 1760 };
const CHORD = [NOTE.F3, NOTE.C4, NOTE.E4, NOTE.G4, NOTE.A4];
// guion sonoro de la intro (ms desde que empieza)
const INTRO_SFX = S => [
  [300, at => { S.pad(CHORD, at, 5.2, .03); S.whoosh(at, 1.8, .05, 180, 1600); }],
  [6000, at => S.chime(NOTE.F5, at, .1)],
  [6480, at => S.chime(NOTE.C6, at, .06)],
  [9780, at => S.whoosh(at, .9, .045, 900, 3200, 0, .3)],
  [11270, at => { S.chime(NOTE.C6, at, .09); S.chime(NOTE.F6, at + .32, .07); S.pad(CHORD.map(f => f * 2), at, 5, .022); }],
  [13110, at => { S.chime(NOTE.A6, at, .035, -.3); S.chime(NOTE.D6 * 2, at + .14, .025, .3); }],
  [17810, at => S.whoosh(at, 1.2, .06, 300, 2600)],
];
const Snd = { ctx: null, S: null, on: false, prop: null }; window.__snd = Snd;
Snd.start = () => {
  if (Snd.ctx) return;
  try { Snd.ctx = new (window.AudioContext || window.webkitAudioContext)(); Snd.S = buildSynth(Snd.ctx, Snd.ctx.destination); Snd.on = true; } catch (e) { Snd.ctx = null; }
};
Snd.now = () => Snd.ctx ? Snd.ctx.currentTime + .03 : 0;
Snd.fire = fn => { if (Snd.ctx && Snd.on) try { fn(Snd.S, Snd.now()); } catch (e) {} };
Snd.setOn = v => { Snd.on = v; if (Snd.ctx) Snd.S.master.gain.setTargetAtTime(v ? .6 : 0, Snd.ctx.currentTime, .15); };

// ---------- Intro: Rêlie → Rêsultados (línea de tiempo determinista) ----------
const intro = document.getElementById('intro');
const mkChars = (el, txt) => { el.innerHTML = [...txt].map(c => `<span class="ch"><span>${c}</span></span>`).join(''); return [...el.querySelectorAll('.ch>span')]; };
const eo = x => 1 - Math.pow(1 - x, 3), ei = x => x * x * x, eio = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const seg = (t, a, d) => Math.min(1, Math.max(0, (t - a) / d));
const IT = { seal: 300, hold: 2100, sealOut: 4500, rel: 6000, lieOut: 9780, box: 10570, sul: 11270, line: 13110, sub: 14010, exit: 16810, wipe: 17810, end: 18710 };
let introResolve; const introP = new Promise(r => introResolve = r);
// mientras corre la intro la página no se desplaza (en celular el gesto de deslizar movía la escena por debajo
// y el letrero "Desliza hacia abajo" se descartaba antes de aparecer); se libera cuando entra la cortina
if (!VIDEO) { document.documentElement.classList.add('lock'); introP.then(() => document.documentElement.classList.remove('lock')); }
let introAt = () => true, introReady = false;
const introSetup = (async () => {
  await document.fonts.load('700 120px "Playfair Display"').catch(() => {});
  const reC = mkChars(document.getElementById('re'), 'Re');
  const eSpan = reC[1]; eSpan.parentElement.classList.add('e');
  const bl = document.createElement('i'); bl.className = 'bl'; eSpan.appendChild(bl);
  const hat = document.createElement('i'); hat.className = 'hat'; eSpan.appendChild(hat);
  const placeHat = () => {   // flecha del logo sobre la "e", con las proporciones del sello
    const fs = parseFloat(getComputedStyle(eSpan).fontSize), cv = document.createElement('canvas').getContext('2d');
    cv.font = `700 ${fs}px "Playfair Display"`; const m = cv.measureText('e');
    const eh = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, ew = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
    const r = eSpan.getBoundingClientRect(), base = bl.getBoundingClientRect().top - r.top, inkTop = base - m.actualBoundingBoxAscent, inkLeft = -m.actualBoundingBoxLeft;
    const hw = ew * .87, hh = hw * 83 / 148;
    Object.assign(hat.style, { width: hw + 'px', height: hh + 'px', left: (inkLeft + ew * .118) + 'px', top: (inkTop - eh * .028 - hh) + 'px' });
  };
  const lieC = mkChars(document.getElementById('lie'), 'lie'), sulC = mkChars(document.getElementById('sul'), 'sultados');
  const sul = document.getElementById('sul'), lie = document.getElementById('lie'), box = sul.parentElement;
  const wLie = lie.offsetWidth, wSul = sul.offsetWidth; lie.style.position = 'absolute';
  placeHat(); addEventListener('resize', placeHat);
  const seal = document.getElementById('seal'), line = document.getElementById('line'), sub = document.getElementById('sub'), word = document.getElementById('word');
  introAt = t => {
    const a = eo(seg(t, IT.seal, 1800)), h = eio(seg(t, IT.hold, 2400)), o = ei(seg(t, IT.sealOut, 1000));
    seal.style.opacity = a * (1 - o);
    seal.style.transform = `translateY(${-24 * o}px) scale(${(.8 + .2 * a) * (1 + .03 * h) * (1 + .12 * o)}) rotate(${-8 * (1 - a)}deg)`;
    seal.style.filter = `blur(${10 * (1 - a) + 8 * o}px)`; seal.style.clipPath = `circle(${75 * a}% at 50% 50%)`;
    [...reC, ...lieC].forEach((s, i) => { const k = eo(seg(t, IT.rel + i * 120, 1100)), out = i >= 2 ? ei(seg(t, IT.lieOut + (i - 2) * 70, 650)) : 0; s.style.transform = `translateY(${110 * (1 - k) - 115 * out}%)`; });
    box.style.width = (wLie + (wSul - wLie) * eio(seg(t, IT.box, 700))) + 'px';
    sul.style.visibility = t >= IT.sul ? 'visible' : 'hidden';
    sulC.forEach((s, i) => { s.style.transform = `translateY(${110 * (1 - eo(seg(t, IT.sul + i * 70, 950)))}%)`; });
    line.style.transform = `scaleX(${eio(seg(t, IT.line, 900))})`;
    const si = eo(seg(t, IT.sub, 800)), so = seg(t, IT.exit, 500); sub.style.opacity = si * (1 - so); sub.style.transform = `translateY(${8 * (1 - si)}px)`;
    const wo = ei(seg(t, IT.exit, 800)); word.style.opacity = 1 - wo; word.style.transform = `translateY(${-24 * wo}px) scale(${1 - .04 * wo})`;
    intro.style.clipPath = `inset(0 0 ${eio(seg(t, IT.wipe, 900)) * 100}% 0)`;
    if (t >= IT.wipe) introResolve();
    return t >= IT.end;
  };
  introAt(0); introReady = true;
})();
window.__skipIntro = () => { intro.remove(); introResolve(); };
if (!VIDEO) {
  // pantalla de inicio: el clic habilita el sonido (los navegadores lo exigen)
  const gate = document.getElementById('gate');
  let t0 = 0, fired = 0, skipped = false; const sfx = [];
  const run = now => {
    const t = skipped ? Math.max(IT.wipe, now - t0) : now - t0;
    while (fired < sfx.length && sfx[fired][0] <= t) { const f = sfx[fired++][1]; if (!skipped) Snd.fire((S, at) => f(at)); }
    if (introAt(t)) { intro.remove(); return; }
    requestAnimationFrame(run);
  };
  const begin = async withSound => {
    if (withSound) Snd.start();
    gate.classList.add('gone'); await introSetup;
    if (reduced) { window.__skipIntro(); return; }
    sfx.push(...INTRO_SFX({ pad: (...a) => Snd.S.pad(...a), chime: (...a) => Snd.S.chime(...a), whoosh: (...a) => Snd.S.whoosh(...a) }));
    t0 = performance.now(); requestAnimationFrame(run);
  };
  document.getElementById('go').addEventListener('click', () => begin(true));
  document.getElementById('mute0').addEventListener('click', () => begin(false));
  document.getElementById('skip').addEventListener('click', () => { if (!t0) return begin(false).then(() => { skipped = true; t0 = performance.now() - IT.wipe; }); skipped = true; t0 = performance.now() - IT.wipe; });
}
