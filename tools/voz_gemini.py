# Genera la locución con la API de Google AI Studio (Gemini TTS) y la mezcla con la pista del video.
# Requisitos: pip install requests  ·  ffmpeg en el PATH  ·  clave de Google AI Studio en GEMINI_API_KEY
#   o en un archivo .env en la raíz del proyecto (no se sube a git):  GEMINI_API_KEY=tu_clave
# Uso:  python tools/voz_gemini.py                 -> genera voz/*.wav y frames/track_con_voz.wav
#       python tools/voz_gemini.py --toma-unica    -> TODO el guion en una sola petición (cuida la cuota diaria);
#                                                    se corta por silencios en voz/v00..v13.wav y se mezcla igual
#       python tools/voz_gemini.py --muestra       -> solo la primera línea con cada voz de VOCES_MUESTRA (voz/muestras/)
# Formato vigente (dic 2026): https://ai.google.dev/gemini-api/docs/speech-generation
import os, re, sys, time, base64, wave, subprocess, requests

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
envf = os.path.join(ROOT, '.env')
if os.path.exists(envf):
    for ln in open(envf, encoding='utf-8-sig'):
        k, _, v = ln.strip().partition('=')
        if k and v and not k.startswith('#'): os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))
MODEL = os.environ.get('GEMINI_TTS_MODEL', 'gemini-3.8-flash-tts')
VOICE = os.environ.get('GEMINI_VOICE', 'Charon')        # elegida por el usuario (dic 2026) entre Sulafat, Achernar, Gacrux, Charon, Algieba, Vindemiatrix
VOCES_MUESTRA = ['Sulafat', 'Achernar', 'Gacrux', 'Charon', 'Algieba', 'Vindemiatrix']
STYLE = 'warm, calm and elegant, speaking slowly, like a premium real estate film'
VOZ = os.path.join(ROOT, 'voz'); os.makedirs(VOZ, exist_ok=True)

# (segundo de inicio en el video, texto) — sincronizado con la línea de tiempo del video de 66 s
GUION = [
    (0.8,  'Reliê. Real estate marketing.'),
    (6.2,  'Este año construimos algo más que campañas.'),
    (11.4, 'Construimos resultados.'),
    (18.6, 'Bienvenido a tu dos mil veintiséis, Chapultepec cuatro veintisiete.'),
    (23.4, 'Cada nivel, un mes de trabajo juntos.'),
    (26.8, 'Reconectamos con cuatro mil ochocientas doce personas interesadas en tu desarrollo.'),
    (31.2, 'Seiscientas doce citas agendadas para tu equipo.'),
    (35.2, 'Trescientas ochenta y ocho familias recorrieron tu showroom.'),
    (39.3, 'Setenta y cuatro unidades vendidas.'),
    (43.3, 'Retornaste seis punto ocho veces tu inversión.'),
    (47.4, 'Y alcanzamos a un punto nueve millones de personas.'),
    (51.8, 'Tu torre dos mil veintiséis, terminada.'),
    (56.0, 'Gracias por construir resultados con nosotros.'),
    (62.2, 'Nos vemos en dos mil veintisiete.'),
]

def tts(text, out, voice=VOICE):
    url = f'https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent'
    body = {'contents': [{'role': 'user', 'parts': [{'text': text, 'speech_metadata': {'style': STYLE}}]}],
            'generationConfig': {'responseModalities': ['AUDIO'], 'speechConfig': {'voiceConfig': {'voice': voice}}}}
    for intento in range(8):   # el plan gratuito permite pocas peticiones por minuto: esperar y reintentar
        r = requests.post(url, headers={'x-goog-api-key': os.environ['GEMINI_API_KEY']}, json=body, timeout=180)
        if r.status_code != 429 or 'per day' in r.text.lower() or 'perday' in r.text.lower(): break
        m = re.search(r'retry in ([\d.]+)s', r.text); espera = float(m.group(1)) + 2 if m else 30
        print(f'  límite por minuto; espero {espera:.0f} s'); time.sleep(espera)
    if not r.ok: sys.exit(f'Error {r.status_code}: {r.text[:600]}')
    data = base64.b64decode(r.json()['candidates'][0]['content']['parts'][0]['inlineData']['data'])
    if data[:4] == b'RIFF':           # respuesta normal: WAV completo (24 kHz, mono, 16 bits)
        open(out, 'wb').write(data)
    else:                             # PCM sin encabezado
        with wave.open(out, 'wb') as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes(data)

if '--muestra' in sys.argv:
    d = os.path.join(VOZ, 'muestras'); os.makedirs(d, exist_ok=True)
    for v in VOCES_MUESTRA:
        f = os.path.join(d, f'{v}.wav')
        if os.path.exists(f): continue
        print('muestra', v); tts(GUION[1][1] + ' ' + GUION[2][1], f, v)
    print('Muestras en', d); sys.exit()

def toma_unica():
    """Una sola petición con todo el guion separado por pausas largas; luego se corta en los silencios."""
    take = os.path.join(VOZ, f'toma_unica_{VOICE}.wav')
    if not os.path.exists(take):
        print('toma única:', len(GUION), 'frases con', VOICE, '·', MODEL)
        tts(' <long pause> '.join(t for _, t in GUION), take)
    with wave.open(take) as w: sr, sw, ch, pcm = w.getframerate(), w.getsampwidth(), w.getnchannels(), w.readframes(w.getnframes())
    dur = len(pcm) / (sr * sw * ch)
    log = subprocess.run(['ffmpeg', '-hide_banner', '-i', take, '-af', 'silencedetect=noise=-42dB:d=0.3', '-f', 'null', '-'], capture_output=True, text=True).stderr
    ini = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', log)]; fin = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', log)]
    sil = [(a, b) for a, b in zip(ini, fin) if a > .05 and b < dur - .05]          # silencios internos
    cortes = sorted(sorted(sil, key=lambda x: x[0] - x[1])[:len(GUION) - 1])     # los N-1 más largos, en orden
    if len(cortes) != len(GUION) - 1: sys.exit(f'Se esperaban {len(GUION)-1} pausas y salieron {len(cortes)}; revisa {take}')
    voz0 = next((b for a, b in zip(ini, fin) if a <= .05), 0)                    # fin del silencio inicial
    vozN = next((a for a in ini if a > dur - 1.5 and a > cortes[-1][1]), dur)    # inicio del silencio final
    starts = [voz0] + [b for _, b in cortes]; ends = [a for a, _ in cortes] + [vozN]
    for i in range(len(GUION)):
        a, b = starts[i], ends[i]
        a, b = max(0, a - .04), min(dur, b + .08)                                  # pequeño margen para no comer consonantes
        k = lambda s: int(s * sr) * sw * ch
        with wave.open(os.path.join(VOZ, f'v{i:02d}.wav'), 'wb') as o: o.setnchannels(ch); o.setsampwidth(sw); o.setframerate(sr); o.writeframes(pcm[k(a):k(b)])

if '--toma-unica' in sys.argv: toma_unica()

files = []
for i, (t, text) in enumerate(GUION):
    f = os.path.join(VOZ, f'v{i:02d}.wav')
    if not os.path.exists(f): print('voz', i, text); tts(text, f)
    files.append((t, f))

# Mezcla: música/efectos existentes + voz en sus tiempos; la pista de fondo baja cuando habla la voz (ducking)
music = os.path.join(ROOT, 'frames', 'track.wav')
if not os.path.exists(music): music = os.path.join(ROOT, 'tools', 'track_sin_voz.wav')
# si una frase aún no termina cuando toca la siguiente, la siguiente se recorre lo justo (0.3 s de respiro)
fin_prev = 0; colocadas = []
for (t, f), (_, text) in zip(files, GUION):
    with wave.open(f) as w: d = w.getnframes() / w.getframerate()
    t2 = max(t, fin_prev + .3); fin_prev = t2 + d; colocadas.append((t2, f))
    print(f'{t:5.1f}s -> {t2:5.1f}s  ({d:4.1f}s)  {text}')
files = colocadas
inputs = ['-i', music]; chains = []
for k, (t, f) in enumerate(files):
    inputs += ['-i', f]; ms = int(t * 1000)
    chains.append(f'[{k+1}:a]aresample=48000,pan=stereo|c0=c0|c1=c0,adelay={ms}|{ms},volume=1.6[v{k}]')
mix = ''.join(f'[v{k}]' for k in range(len(files)))
fc = ';'.join(chains) + f';{mix}amix=inputs={len(files)}:normalize=0,apad[voice];[voice]asplit[vk][vo];' \
     f'[0:a][vk]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=400[bed];[bed][vo]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-16:TP=-1.5[out]'
out = os.path.join(ROOT, 'frames', 'track_con_voz.wav')
subprocess.run(['ffmpeg', '-v', 'error', '-y', *inputs, '-filter_complex', fc, '-map', '[out]', '-ar', '48000', out], check=True)
print('Listo:', out)
print('Une con el video:  ffmpeg -y -i Relie_Resultados_2026_vertical.mp4 -i frames/track_con_voz.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart Relie_Resultados_2026_vertical_voz.mp4')
