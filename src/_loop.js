// ---------- Eventos sonoros del recorrido (umbrales de avance) ----------
const PENTA = [NOTE.F5, NOTE.A5, NOTE.C6, NOTE.G5, NOTE.D6, NOTE.F6];
const SCENE_SFX = [
  [.1, (S, at) => S.pad([NOTE.F3, NOTE.C4, NOTE.A4], at, 4.5, .022)],
  ...DATA.map((d, i) => [d.p - W2 * .9, (S, at) => { const front = d.depth < 15; S.chime(front ? PENTA[i] : PENTA[i] / 2, at, front ? .12 : .09, front ? -.35 : .35); S.whoosh(at, 2.2, .035, 400, 1800, front ? -.7 : .7, front ? .7 : -.7); }]),
  [.8, (S, at) => S.pad(CHORD, at, 5, .03)],
  [.99, (S, at) => { S.pad(CHORD.map(f => f * 2), at, 6, .03); S.chime(NOTE.F5, at + .2, .1); S.chime(NOTE.C6, at + .55, .08); S.chime(NOTE.F6, at + .95, .06); }],
];
const FLY0 = .84, FLY1 = .985;
const flyAt = p => sm(FLY0, FLY1, p);
const propLevel = f => (f > 0 && f < 1 ? Math.sin(Math.PI * f) : 0) * .045;

// ---------- Paso de animación (compartido por la web y el video) ----------
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), tPos = new THREE.Vector3(), tLook = new THREE.Vector3();
let lastCap = '', capTimer, lastFov = 0;
const prog = document.getElementById('prog'), lvl = document.getElementById('lvl'), endEl = document.getElementById('end');
function step(dt, t) {
  const fov = camera.aspect < 1 ? 52 : 40; if (fov !== lastFov) { camera.fov = lastFov = fov; camera.updateProjectionMatrix(); }
  const build = buildAt(pS);
  lv.forEach((g, i) => { const k = Math.min(1, Math.max(0, build - i)); g.visible = k > 0; const e = 1 - Math.pow(1 - k, 3); g.scale.set(1, Math.max(.001, e), 1); g.position.y = baseY(i) + (1 - e) * .35; });
  slew.rotation.y = -.6 + Math.sin(t * .12) * .55; trolley.position.x = -8 + Math.sin(t * .2) * 3.5;
  const drop = 6 + Math.sin(t * .25) * 3; hookG.position.y = -drop; [cab1, cab2].forEach(c => { c.scale.y = drop; c.position.y = -drop / 2; });
  movers.forEach(m => { const x = ((t * 5 * m.dir + m.off) % 90 + 90) % 90 - 45; m.c.position.set(x, 0, m.z); });
  pose(pS, tPos, tLook);
  const k = snap || reduced ? 1 : 1 - Math.pow(.015, dt);
  camPos.lerp(tPos, k); camLook.lerp(tLook, k); camera.position.copy(camPos); camera.up.set(0, 1, 0); camera.lookAt(camLook);
  snap = false;
  items.forEach(it => {
    it.g.visible = pS > it.p - W2 && pS < it.p + W2;
    if (!it.g.visible) return;
    placeItem(it, pS);
    const enter = sm(it.p - W2, it.p - W2 * .35, pS), leave = sm(it.p + W2 * .35, it.p + W2, pS);
    it.glyphs.forEach((gm, j) => { const n = it.glyphs.length, a = Math.min(1, Math.max(0, enter * (n + 1.5) - j)), b = Math.min(1, Math.max(0, leave * (n + 1.5) - (n - 1 - j))); const e = 1 - Math.pow(1 - a, 3), f = b * b; gm.scale.set(1, Math.max(.001, e * (1 - f)), 1); gm.position.y = (1 - e) * -it.size * .3 + f * it.size * .3; gm.rotation.y = Math.sin(t * .6 + j) * .03; });
    it.card.material.opacity = sm(.25, .7, enter) * (1 - sm(0, .6, leave));
    it.card.position.y = -it.size * .7 - (1 - sm(.25, .8, enter)) * it.size * .15;
  });
  const fly = flyAt(pS); plane.visible = fly > 0 && fly < 1;
  if (plane.visible) {
    const th = theta(pS), rx = Math.cos(th), rz = -Math.sin(th), fx = -Math.sin(th), fz = -Math.cos(th);
    const por = camera.aspect < 1, u = 2 * fly - 1;
    // en vertical vuela más lejos y más lento al centro, para que la banderola entre completa en el cuadro
    const s = por ? 8.2 + (.4 * u + .6 * u * u * u) * 30 : lerp(-22, 30, fly), dep = por ? 4 : 12;
    plane.position.set(C.x + rx * s - fx * dep, (por ? 21.5 : 18.2) + Math.sin(t * 1.2) * .15, C.z + rz * s - fz * dep);
    plane.rotation.set(0, th, Math.sin(t * .9) * .03);
  }
  prop.rotation.x = t * 50;
  const a = banGeo.attributes.position; for (let i = 0; i < a.count; i++) { const x = banBase[i * 3], y = banBase[i * 3 + 1], d = (BW / 2 - x) / BW; a.setZ(i, Math.sin(x * 1.1 + t * 7) * .22 * (1 - d) + Math.sin(y * 2 + t * 5) * .03); } a.needsUpdate = true;
  let si = 0; story.forEach((st, i) => { if (pS >= st[0]) si = i; });
  const s = story[si];
  if (VIDEO) {   // en video el cambio de tarjeta es función del avance (determinista)
    if (lastCap !== s[2]) { lastCap = s[2]; capK.textContent = s[1]; capT.textContent = s[2]; capD.textContent = s[3]; }
    const nx = story[si + 1] ? story[si + 1][0] : 2, fi = si ? Math.min(1, (pS - s[0]) / .01) : 1, fo = Math.min(1, (nx - pS) / .01);
    capEl.style.opacity = Math.max(0, Math.min(fi, fo)) * (1 - sm(.97, .985, pS)); capEl.style.transform = `translateY(${(1 - Math.min(fi, fo)) * 12}px)`;
  } else {
    if (lastCap !== s[2]) { lastCap = s[2]; capEl.classList.add('swap'); clearTimeout(capTimer); capTimer = setTimeout(() => { capK.textContent = s[1]; capT.textContent = s[2]; capD.textContent = s[3]; capEl.classList.remove('swap'); }, 260); }
    railEls.forEach((e, i) => { e.classList.toggle('on', i === si); e.classList.toggle('done', i < si); });
    endEl.classList.toggle('on', pS > .988);
    capEl.style.opacity = pS > .988 ? 0 : '';
  }
  lvl.innerHTML = build < .5 ? 'Planta baja' : build >= NL - .02 ? '<b>Obra terminada</b>' : 'Nivel <b>' + Math.ceil(build) + '</b> de ' + NL;
  prog.style.width = (pS * 100) + '%';
  renderer.render(scene, camera);
}

// ---------- Web: bucle en vivo con scroll ----------
if (!VIDEO) {
  const clock = new THREE.Clock(); let prevS = 0;
  const sndBtn = document.getElementById('snd');
  const sndUI = () => { const on = Snd.ctx && Snd.on; sndBtn.setAttribute('aria-pressed', on); sndBtn.setAttribute('aria-label', on ? 'Silenciar' : 'Activar sonido'); sndBtn.innerHTML = on ? ICON.snd : ICON.mute; };
  sndBtn.addEventListener('click', () => { if (!Snd.ctx) Snd.start(); else Snd.setOn(!Snd.on); if (Snd.ctx && Snd.on && !Snd.air) { Snd.S.air(Snd.now(), 3600); Snd.air = true; } sndUI(); });
  sndUI();
  await introP;
  // Letrero "Desliza hacia abajo": entra cuando termina la cortina de la intro y se va al primer scroll
  {
    const hint = document.getElementById('hint'), capBox = document.getElementById('cap');
    let gone = false;
    const place = () => {   // si choca con la tarjeta de la escena, sube justo encima de ella
      hint.style.removeProperty('--hint-b');
      const a = hint.getBoundingClientRect(), b = capBox.getBoundingClientRect();
      if (a.left < b.right + 12 && a.right > b.left - 12) hint.style.setProperty('--hint-b', (capBox.offsetHeight + 22 + 14) + 'px');
    };
    const hide = () => { if (gone) return; gone = true; removeEventListener('scroll', onScroll); removeEventListener('resize', place); hint.classList.add('off'); setTimeout(() => hint.remove(), 700); };
    const onScroll = () => { if (p > .002) hide(); };
    if (p > .002) hint.remove();
    else {
      addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', place);
      autoBtn.addEventListener('click', hide, { once: true });
      setTimeout(() => { if (gone) return; place(); hint.classList.add('on'); }, 1100);
    }
  }
  Snd.fire((S, at) => { S.air(at, 3600); Snd.air = true; });
  sndUI();
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime;
    if (auto) { scrollBy(0, span() / 80 * dt); readScroll(); if (p >= .999) setAuto(false); }
    pS += (p - pS) * (reduced || snap ? 1 : 1 - Math.pow(.06, dt));
    if (pS > prevS) SCENE_SFX.forEach(([th, fn]) => { if (prevS < th && pS >= th) Snd.fire(fn); });
    if (Snd.ctx && Snd.on) { if (!Snd.prop) Snd.prop = Snd.S.prop(Snd.now(), 36000); const f = flyAt(pS); Snd.prop.g.setTargetAtTime(propLevel(f), Snd.ctx.currentTime, .2); Snd.prop.p.setTargetAtTime(Math.max(-.9, Math.min(.9, f * 1.8 - .9)), Snd.ctx.currentTime, .2); }
    prevS = pS;
    step(dt, t);
    if (p >= .995 && !auto && autoTxt.textContent !== 'Repetir') setAuto(false);
  });
}

// ---------- Video vertical: cuadro a cuadro y pista de audio fuera de línea ----------
if (VIDEO) {
  const TOUR0 = IT.wipe / 1000, TOUR = 44, HOLD = 4.2, TOTAL = TOUR0 + TOUR + HOLD;
  const ACC_T = .08;   // perfil trapezoidal de velocidad: arranca y frena suave
  const pAt = T => { const x = Math.min(1, Math.max(0, (T - TOUR0) / TOUR)), a = ACC_T, vm = 1 / (1 - a);
    if (x < a) return vm * x * x / (2 * a); if (x > 1 - a) return 1 - vm * (1 - x) * (1 - x) / (2 * a); return vm * (x - a / 2); };
  const tAtP = pv => { let lo = TOUR0, hi = TOUR0 + TOUR; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; pAt(m) < pv ? lo = m : hi = m; } return lo; };
  window.__video = { fps: 30, total: TOTAL }; window.__tp = tAtP;
  window.__vready = (async () => { await introSetup; })();
  window.__vframe = T => {
    const ms = T * 1000;
    if (intro.isConnected) { if (introAt(ms)) intro.remove(); }
    p = pS = pAt(T); snap = true;
    step(1 / 30, T);
    const e = sm(TOUR0 + TOUR + .1, TOUR0 + TOUR + 1.0, T); endEl.style.opacity = e; endEl.firstElementChild.style.transform = `translateY(${(1 - e) * 20}px)`;
  };
  window.__vaudio = async () => {
    const sr = 48000, off = new OfflineAudioContext(2, Math.ceil(sr * TOTAL), sr), S = buildSynth(off, off.destination);
    INTRO_SFX(S).forEach(([ms, f]) => f(ms / 1000));
    S.air(TOUR0, TOTAL - TOUR0);
    SCENE_SFX.forEach(([th, fn]) => fn(S, th >= .99 ? TOUR0 + TOUR + .1 : tAtP(th)));
    const pr = S.prop(0, TOTAL); for (let T = 0; T < TOTAL; T += .05) { const f = flyAt(pAt(T)); pr.g.setValueAtTime(propLevel(f), T); pr.p.setValueAtTime(Math.max(-.9, Math.min(.9, f * 1.8 - .9)), T); }
    const buf = await off.startRendering();
    // WAV 16 bits → base64
    const n = buf.length, L = buf.getChannelData(0), R = buf.getChannelData(1), ab = new ArrayBuffer(44 + n * 4), v = new DataView(ab);
    const w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 4, true);
    for (let i = 0; i < n; i++) { v.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true); v.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i])) * 32767, true); }
    let bin = ''; const u8 = new Uint8Array(ab); for (let i = 0; i < u8.length; i += 32768) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 32768));
    return btoa(bin);
  };
}
}
