# Reliê · Resultados 2026 · Chapultepec 427

Experiencia web 3D (Three.js) y video vertical para presentar a los clientes de **Reliê** (agencia de marketing inmobiliario, relie.mx) los resultados de su año. Este primer caso es el desarrollo **Chapultepec 427**. Este archivo resume la conversación anterior para continuar el trabajo.

## Qué hay en esta carpeta
- `web/`: el sitio listo para servir (es estático: `index.html` + `lib/` + `fonts/` + logos). Probar en local con `python -m http.server 8000 -d web` y abrir http://localhost:8000.
- `src/`: fuente editable. `template.html` + `_intro.js` (intro, sonido, gate) + `_loop.js` (recorrido, eventos sonoros, modo video) + `_tex.js` (texturas de fachada) + `_tower.js` (torre por niveles). **Edita aquí y ensambla con** `python tools/build.py` (regenera `web/index.html`).
- `tools/render.py`: render del video vertical 1080×1920 cuadro por cuadro con Playwright (`index.html?video=1`) + pista de audio offline.
- `tools/voz_gemini.py`: locución con Gemini TTS (Google AI Studio) y mezcla con la pista. Guion incluido.
- `tools/mkfont.mjs`: genera la tipografía 3D (typeface JSON) a partir de un .woff con opentype.js.
- `tools/track_sin_voz.wav`: pista actual del video (efectos y ambiente, sin voz).
- El video ya renderizado (`Relie_Resultados_2026_Chapultepec427_vertical.mp4`, 66 s) se entregó aparte en la conversación.

## Decisiones de diseño (aprobadas por el usuario)
- **Marca Reliê:** logo sello "Rê · Real estate marketing" (logo-ink.png / logo-white.png, de Drive `00.Relie/00.Marca/Logo`). Énfasis **#AD2455**, negro #1E1E1E, blanco. Tipografías **Playfair Display** (el logo coincide con Playfair Display **Bold 700**) y **Poppins**. Interfaz limpia y minimalista: **sin bordes negros**, sombras suaves.
- **Intro (≈18 s, determinista):** botón "Comenzar" (activa el sonido) → sello aparece, se sostiene y sale → "Rêlie" entra letra a letra → "lie" sale → "Rêsultados" → subrayado + "Chapultepec 427 · 2026" → cortina a la escena. "Re" siempre en rojo y con la **flecha del logo** (hat.png) sobre la "e". Cada paso empieza cuando termina el anterior (el usuario pidió que nada se solape).
- **Escena:** torre modelada a partir de los renders del proyecto (podio de celosía, lobby con cilindros azul/azul/verde, bloque de concreto con ventanas escalonadas y balcones, fuste con franjas de vidrio, volúmenes de vidrio en voladizo con jardines, cuarto de máquinas). Se construye nivel por nivel (36) con el scroll.
- **Dron:** espiral ascendente suave, **sin temblor ni alabeo** (el usuario lo rechazó).
- **Datos:** cifras **planas** (no 3D) en Playfair Bold #AD2455 + tarjeta; anclados a la escena y cruzando el cuadro (los de delante izq→der, los de detrás der→izq, por encima de la obra).
- **Identidad del proyecto en la calle:** valla de obra y tótem con el brandbook de Chapultepec 427 (Drive del proyecto): verde #1D3C34, naranja #BA5826, amarillo #EBBC4E, azul #A6BBC8, gris cálido #D7D2CB; patrón del isotipo; logo SVG oficial. Sus fuentes (Silk Serif, Avenir) no están disponibles para web, por eso ahí solo va el logo.
- **Grúa** de celosía detallada en amarillo del proyecto, con placa Reliê. **Avioneta** con banderola "¡Gracias por construir *resultados* con nosotros!" + logo; en vertical vuela más lejos y frena al centro para que se lea completa.
- **Cierre:** tarjeta "Gracias por construir resultados con nosotros" + "Ver de nuevo" (se quitó "Agendar planeación 2027").
- **Control:** scroll; botón "Automático" arriba a la derecha; botón de sonido junto a él.
- **Sonido:** sintetizado con Web Audio (campanas de vidrio, colchones armónicos, soplos, ambiente de ciudad, zumbido de avioneta). Elegante, nada de videojuego.

## Datos
Las cifras son **de ejemplo** (cliente ficticio en `web/lib/relie.js`: 4,812 leads, 612 citas, 388 visitas, 74 ventas, ROI 6.8x, 1.9M alcance). Hay que reemplazarlas por las reales de Chapultepec 427 antes de enviar.

## Pendiente (donde se quedó la conversación)
1. ~~**GitHub**~~ **Hecho (2026-12-04):** repo público `FelipeVesgaRelie/relie-resultados-2026` (cuenta FelipeVesgaRelie, **nunca** felipevesga2003-blip). Pages se publica solo con `.github/workflows/pages.yml` (sube `web/`) en cada push a `main`: https://felipevesgarelie.github.io/relie-resultados-2026/ . El repo tiene identidad y credenciales locales de esa cuenta; antes de hacer push, confirmar con `gh auth status` que la cuenta activa sea FelipeVesgaRelie (`gh auth switch` si no).
2. **Voz (prueba hecha 2026-12-04, con cifras de ejemplo):** voz **Charon** (elegida por el usuario), modelo `gemini-3.8-flash-tts`; "Chapultepec **cuatro veintisiete**" (no "cuatrocientos"). Clave en `.env` (ignorado por git). El plan gratuito da 10 peticiones/día y 3/min: usar siempre `python tools/voz_gemini.py --toma-unica` (todo el guion en 1 petición, se corta por silencios). Para rehacer: borrar `voz/toma_unica_Charon.wav`. Unir al video: `ffmpeg -i <video>.mp4 -i frames/track_con_voz.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -movflags +faststart <salida>.mp4` (sin `-shortest`). Entregado: `Downloads\Relie_Resultados_2026_Chapultepec427_vertical_voz.mp4`. Con las cifras reales: cambiar textos del GUION y regenerar. Si cambian los tiempos, ajustar los segundos del guion: la línea de tiempo está en `src/_loop.js` (`TOUR0`, `TOUR`, `pAt`) y las cifras aparecen en p = .2, .3, .4, .5, .6, .7.
3. **WhatsApp:** el MP4 pesa ~39 MB; si se necesita enviar directo, comprimir (por ejemplo `-crf 26`).

## Modo video
`index.html?video=1` activa el layout vertical y expone `window.__vframe(T)` (dibuja el instante T en segundos), `window.__video.total` y `window.__vaudio()` (WAV en base64). `tools/render.py` usa eso; luego ffmpeg (comando dentro del script).
