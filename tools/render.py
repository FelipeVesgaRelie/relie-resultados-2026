# Render del video vertical 1080x1920 cuadro por cuadro.
# Requisitos: pip install playwright  ·  python -m playwright install chromium  ·  ffmpeg en el PATH
# Uso (PowerShell, desde la raíz del proyecto):
#   python tools/render.py              -> renderiza todos los cuadros + audio en frames/
#   python tools/render.py 1500 1981    -> solo un tramo (los cuadros existentes se saltan)
# Luego:
#   ffmpeg -y -framerate 30 -i frames/f%05d.jpg -i frames/track.wav -c:v libx264 -preset veryfast -crf 18 -pix_fmt yuv420p -af "loudnorm=I=-20:TP=-2:LRA=11" -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart Relie_Resultados_2026_vertical.mp4
import sys, subprocess, time, base64, os, math
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WEB = os.path.join(ROOT, 'web'); OUT = os.path.join(ROOT, 'frames'); os.makedirs(OUT, exist_ok=True)
PORT = 8790
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '-d', WEB], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
try:
    with sync_playwright() as p:
        # Con GPU local no hacen falta flags; en servidores sin GPU agrega: args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
        br = p.chromium.launch()
        pg = br.new_page(viewport={'width': 1080, 'height': 1920})
        pg.goto(f'http://localhost:{PORT}/index.html?video=1')
        pg.wait_for_function('window.__vframe && window.__vready', timeout=90000); pg.evaluate('window.__vready')
        total = pg.evaluate('window.__video.total'); n = math.ceil(total * 30)
        a = int(sys.argv[1]) if len(sys.argv) > 1 else 0
        b = int(sys.argv[2]) if len(sys.argv) > 2 else n
        if a == 0:
            open(os.path.join(OUT, 'track.wav'), 'wb').write(base64.b64decode(pg.evaluate('window.__vaudio()')))
        t0 = time.time()
        for i in range(a, b):
            f = os.path.join(OUT, f'f{i:05d}.jpg')
            if os.path.exists(f): continue
            pg.evaluate(f'window.__vframe({i / 30})'); pg.screenshot(path=f, type='jpeg', quality=93)
            if i % 100 == 0: print(i, '/', n, round(time.time() - t0), 's', flush=True)
        br.close()
finally:
    srv.terminate()
