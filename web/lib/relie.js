// Datos de ejemplo y utilidades compartidas por las tres propuestas.
// En la versión final, este objeto se reemplaza por los datos de cada cliente (JSON / CRM).
export const CLIENTE = {
  nombre: 'Residencial Arboleda',
  anio: 2026,
  metricas: [
    { id: 'leads',  label: 'Leads generados',     valor: 4812,  fmt: 'n',  frase: ['Re', 'conectamos con 4,812 personas interesadas en tu desarrollo'] },
    { id: 'citas',  label: 'Citas agendadas',     valor: 612,   fmt: 'n',  frase: ['Re', 'cibimos 612 citas agendadas por tu equipo'] },
    { id: 'visitas',label: 'Visitas a showroom',  valor: 388,   fmt: 'n',  frase: ['Re', 'corrieron tu showroom 388 familias'] },
    { id: 'ventas', label: 'Ventas cerradas',     valor: 74,    fmt: 'n',  frase: ['Re', 'sultado: 74 unidades vendidas'] },
    { id: 'roi',    label: 'Retorno de inversión',valor: 6.8,   fmt: 'x',  frase: ['Re', 'tornaste 6.8 veces tu inversión en pauta'] },
    { id: 'alcance',label: 'Alcance en redes',    valor: 1.9,   fmt: 'M',  frase: ['Re', 'basamos 1.9 millones de personas alcanzadas'] },
    { id: 'cpl',    label: 'Costo por lead',      valor: 182,   fmt: '$',  frase: ['Re', 'dujimos el costo por lead a $182 MXN'] },
    { id: 'seg',    label: 'Nuevos seguidores',   valor: 12400, fmt: 'n',  frase: ['Re', 'unimos 12,400 nuevos seguidores'] },
  ]
};

export function fmt(m) {
  if (m.fmt === 'x') return m.valor.toFixed(1) + 'x';
  if (m.fmt === 'M') return m.valor.toFixed(1) + 'M';
  if (m.fmt === '$') return '$' + m.valor.toLocaleString('es-MX');
  return m.valor.toLocaleString('es-MX');
}

export const C = { ink: 0x1B1F3B, ink2: 0x262B52, coral: 0xFF5A3C, sand: 0xEFE7DD, sky: 0x9EC5E8, white: 0xffffff };

// Crea una textura de texto en canvas (para letreros, ventanas, banderolas…)
export function textCanvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h); return c;
}

// Ajusta renderer + cámara al tamaño del contenedor
export function fit(renderer, camera, el) {
  const ro = new ResizeObserver(() => {
    const w = el.clientWidth, h = el.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  });
  ro.observe(el); return ro;
}

export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
