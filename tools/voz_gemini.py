# Genera la locución con la API de Google AI Studio (Gemini TTS) y la mezcla con la pista del video.
# Requisitos: pip install requests  ·  ffmpeg en el PATH  ·  variable de entorno GEMINI_API_KEY
#   PowerShell:  $env:GEMINI_API_KEY = "tu_clave"
# Uso:  python tools/voz_gemini.py            -> genera voz/*.wav y frames/track_con_voz.wav
# Verificar en https://ai.google.dev/gemini-api/docs/speech-generation el nombre vigente del modelo TTS y las voces.
import os, json, base64, wave, subprocess, requests

MODEL = os.environ.get('GEMINI_TTS_MODEL', 'gemini-2.5-flash-preview-tts')
VOICE = os.environ.get('GEMINI_VOICE', 'Kore')          # probar también: Charon, Aoede, Puck…
STYLE = 'Lee en español de México, con voz cálida, serena y profesional, ritmo pausado, como un anuncio inmobiliario elegante: '
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOZ = os.path.join(ROOT, 'voz'); os.makedirs(VOZ, exist_ok=True)

# (segundo de inicio en el video, texto) — sincronizado con la línea de tiempo del video de 66 s
GUION = [
    (0.8,  'Reliê. Real estate marketing.'),
    (6.2,  'Este año construimos algo más que campañas.'),
    (11.4, 'Construimos resultados.'),
    (18.6, 'Bienvenido a tu dos mil veintiséis, Chapultepec cuatrocientos veintisiete.'),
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

def tts(text, out):
    url = f'https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent'
    body = {'contents': [{'parts': [{'text': STYLE + text}]}],
            'generationConfig': {'responseModalities': ['AUDIO'],
                                 'speechConfig': {'voiceConfig': {'prebuiltVoiceConfig': {'voiceName': VOICE}}}}}
    r = requests.post(url, params={'key': os.environ['GEMINI_API_KEY']}, json=body, timeout=120); r.raise_for_status()
    pcm = base64.b64decode(r.json()['candidates'][0]['content']['parts'][0]['inlineData']['data'])
    with wave.open(out, 'wb') as w:   # la API entrega PCM 16 bits, 24 kHz, mono
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes(pcm)

files = []
for i, (t, text) in enumerate(GUION):
    f = os.path.join(VOZ, f'v{i:02d}.wav')
    if not os.path.exists(f): print('voz', i, text); tts(text, f)
    files.append((t, f))

# Mezcla: música/efectos existentes + voz en sus tiempos; la pista de fondo baja cuando habla la voz (ducking)
music = os.path.join(ROOT, 'frames', 'track.wav')
if not os.path.exists(music): music = os.path.join(ROOT, 'tools', 'track_sin_voz.wav')
inputs = ['-i', music]; chains = []
for k, (t, f) in enumerate(files):
    inputs += ['-i', f]; ms = int(t * 1000)
    chains.append(f'[{k+1}:a]aresample=48000,pan=stereo|c0=c0|c1=c0,adelay={ms}|{ms},volume=1.6[v{k}]')
mix = ''.join(f'[v{k}]' for k in range(len(files)))
fc = ';'.join(chains) + f';{mix}amix=inputs={len(files)}:normalize=0[voice];[voice]asplit[vk][vo];' \
     f'[0:a][vk]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=400[bed];[bed][vo]amix=inputs=2:normalize=0,loudnorm=I=-16:TP=-1.5[out]'
out = os.path.join(ROOT, 'frames', 'track_con_voz.wav')
subprocess.run(['ffmpeg', '-y', *inputs, '-filter_complex', fc, '-map', '[out]', '-ar', '48000', out], check=True)
print('Listo:', out)
print('Une con el video:  ffmpeg -y -i Relie_Resultados_2026_vertical.mp4 -i frames/track_con_voz.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart Relie_Resultados_2026_vertical_voz.mp4')
