# Ensambla web/index.html a partir de src/ (template + piezas).
# Uso:  python tools/build.py
from pathlib import Path
root = Path(__file__).resolve().parent.parent
src = root / 'src'
t = (src / 'template.html').read_text(encoding='utf-8')
for key, part in [('/*INTRO*/', '_intro.js'), ('/*LOOP*/', '_loop.js'), ('/*TEX*/', '_tex.js'), ('/*TOWER*/', '_tower.js')]:
    t = t.replace(key, (src / part).read_text(encoding='utf-8'))
(root / 'web' / 'index.html').write_text(t, encoding='utf-8')
print('web/index.html actualizado')
