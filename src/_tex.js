// ---------- Texturas de fachada (una por nivel, repetidas en ancho) ----------
const CONC = '#A7A9A9';
function noise(g, w, h, base, amt = .07) { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < w * h / 40; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},${Math.random() * amt})`; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 3, 2); } }
function glass(g, x, y, w, h, dark) { const gr = g.createLinearGradient(x, y, x + w * .6, y + h); gr.addColorStop(0, dark ? '#6F87A8' : '#A9C3E0'); gr.addColorStop(.55, dark ? '#3D5170' : '#6283B0'); gr.addColorStop(1, dark ? '#2A3950' : '#46618A'); g.fillStyle = gr; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x + w * .12, y, w * .1, h); }
const mk = draw => { const t = tex(textCanvas(256, 256, draw)); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const T = {
  // bloque: ventanas altas y estrechas, escalonadas
  block: mk((g, w, h) => { noise(g, w, h, CONC); glass(g, .14 * w, .06 * h, .15 * w, .86 * h, true); glass(g, .64 * w, .06 * h, .15 * w, .86 * h, true); g.fillStyle = 'rgba(0,0,0,.07)'; g.fillRect(0, h - 3, w, 3); }),
  // muro ciego con juntas de paneles
  blank: mk((g, w, h) => { noise(g, w, h, CONC); g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(0, 0, 2, h); g.fillRect(w / 2, 0, 2, h); g.fillRect(0, h - 2, w, 2); }),
  slit: mk((g, w, h) => { noise(g, w, h, CONC); g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(0, 0, 2, h); g.fillRect(w / 2, 0, 2, h); g.fillRect(0, h - 2, w, 2); glass(g, .3 * w, 0, .035 * w, h, false); }),
  // fuste: concreto con franjas de vidrio
  grid: mk((g, w, h) => { noise(g, w, h, CONC); glass(g, .08 * w, .05 * h, .34 * w, .9 * h); glass(g, .58 * w, .05 * h, .34 * w, .9 * h); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(.25 * w, .05 * h, 2, .9 * h); g.fillRect(.75 * w, .05 * h, 2, .9 * h); }),
  // podio: celosía de huecos profundos
  cell: mk((g, w, h) => { noise(g, w, h, '#A3A5A5'); for (let i = 0; i < 3; i++) { const x = i * w / 3 + 12, s = w / 3 - 24; const gr = g.createLinearGradient(x, 12, x + s, h - 12); gr.addColorStop(0, '#2F343C'); gr.addColorStop(1, '#6B7079'); g.fillStyle = gr; g.fillRect(x, 14, s, h - 28); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x + s - 8, 14, 8, h - 28); g.fillRect(x, h - 22, s, 8); } }),
  // planta baja: vitrina
  store: mk((g, w, h) => { glass(g, 0, 0, w, h, true); g.fillStyle = '#A9ACAD'; g.fillRect(0, 0, 10, h); g.fillRect(w / 2, 0, 6, h); g.fillRect(0, 0, w, 10); g.fillStyle = 'rgba(255,230,190,.25)'; g.fillRect(20, h * .55, w - 40, h * .4); }),
  // volúmenes superiores: muro cortina
  curtain: mk((g, w, h) => { glass(g, 0, 0, w, h); g.fillStyle = 'rgba(235,240,245,.85)'; for (const x of [0, w / 3, 2 * w / 3]) g.fillRect(x, 0, 3, h); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, h * .78, w, 3); }),
};
const UNIT = { block: .85, blank: 1.8, slit: 1.8, grid: 1.0, cell: .75, store: 1.2, curtain: .95 };
const cache = new Map();
function fm(kind, width, off = 0) {
  const key = kind + width.toFixed(2) + off;
  if (!cache.has(key)) {
    const t = T[kind].clone(); t.repeat.set(Math.max(1, Math.round(width / UNIT[kind])), 1); t.offset.x = off; t.needsUpdate = true;
    const isGlass = kind === 'curtain' || kind === 'store';
    cache.set(key, new THREE.MeshStandardMaterial({ map: t, roughness: isGlass ? .18 : .92, metalness: isGlass ? .3 : 0 }));
  }
  return cache.get(key);
}
const concTop = std(0xAEB0B0), slabMat = std(0xDDE0E1, { roughness: .6 }), under = std(0x8F9292);
const railMat = new THREE.MeshStandardMaterial({ color: 0xD4E6F5, transparent: true, opacity: .38, roughness: .08, metalness: .2, depthWrite: false });
const metal = std(0x8D9296, { metalness: .6, roughness: .4 });
const leafMats = [0x3F7A45, 0x4E8C4F, 0x2F6A3E, 0x6A9A4A].map(c => std(c, { flatShading: true }));
const leafGeo = new THREE.IcosahedronGeometry(1, 0);
function bush(p, x, y, z, s) { const m = new THREE.Mesh(leafGeo, leafMats[Math.floor(rng() * 4)]); m.scale.setScalar(s); m.position.set(x, y, z); m.castShadow = true; p.add(m); return m; }
function tree(p, x, y, z, s = 1) { box(.08 * s, .6 * s, .08 * s, std(0x6B5040), x, y + .3 * s, z, p); bush(p, x, y + .8 * s, z, .42 * s); bush(p, x + .25 * s, y + .65 * s, z + .1 * s, .3 * s); bush(p, x - .2 * s, y + .7 * s, z - .15 * s, .32 * s); }
function vol(x0, x1, z0, z1, y0, h, mats, p) { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, h, z1 - z0), mats); m.position.set((x0 + x1) / 2, y0 + h / 2, (z0 + z1) / 2); m.castShadow = m.receiveShadow = true; p.add(m); return m; }
function railRect(p, x0, x1, z0, z1, y, h = .22, sides = 'nsew') {
  if (sides.includes('s')) box(x1 - x0, h, .02, railMat, (x0 + x1) / 2, y + h / 2, z1, p);
  if (sides.includes('n')) box(x1 - x0, h, .02, railMat, (x0 + x1) / 2, y + h / 2, z0, p);
  if (sides.includes('e')) box(.02, h, z1 - z0, railMat, x1, y + h / 2, (z0 + z1) / 2, p);
  if (sides.includes('w')) box(.02, h, z1 - z0, railMat, x0, y + h / 2, (z0 + z1) / 2, p);
}

