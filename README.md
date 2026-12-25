# Cami

Sitio de una artista de xilograbura, en portugués y en inglés, con un panel para que ella publique todo desde el teléfono y reciba consultas. Las reglas de trabajo están en `CLAUDE.md`.

## Cómo anda

```
panel.html (ella) ──► Firestore cami-ab0dc ──► gerar.mjs, cada hora en GitHub ──► páginas planas en Pages ──► público y buscadores
                          ▲ consultas del formulario ◄──────────────────────────────────┘
```

Quien visita no toca la base (salvo al mandar una consulta, o si la página tiene más de hora y media: ahí se fija si hay algo nuevo y lo dibuja, porque GitHub no asegura la corrida de cada hora). «Ver o site» del panel agrega `?fresco` y muestra lo recién guardado sin esperar.

| Archivo | Qué es |
|---|---|
| `obra.js` | la forma de los datos y lo que se calcula de ella (idiomas, tinta, contactos). Si cambia un campo: acá y en `firestore.rules` |
| `vista.js` · `sitio.css` | cómo se ve cada página; textos en los dos idiomas |
| `gerar.mjs` | arma el sitio: una página por obra e idioma, fotos, `sitemap.xml`, `robots.txt`, certificados |
| `sitio.js` · `publico.js` | lo que se mueve en el sitio · lo que se le pide a la base, sin SDK |
| `panel.html/.js/.css` · `nucleo.js` | el panel · fotos y errores |
| `mensajes.js` | la conversación entre Camila, Mauro y Claude, con fotos privadas; y qué tiene que vigilar la app |
| `firebase-init.js` | el único contacto con el SDK |
| `firestore.rules` | plantilla de las reglas (UID como marcadores); se copia lista desde `diagnostico.html` |
| `diagnostico.html` | qué anda y qué no |
| `preguntas.js` · `herramientas/preguntas.mjs` | las decisiones que le tocan a Kamilly: las contesta en su panel o en la app |
| `herramientas/permiso.mjs` | Claude da el permiso a quien lo pidió |
| `herramientas/selar.mjs` · `sello-red.mjs` | el sello de tiempo |
| `GUIA-PARA-TU-CHAT.md` · `areas.json` | para que Camila trabaje el sitio con su propio chat: cómo se hace, y qué partes puede bajar |
| `pruebas-de-fecha/` | sellos hechos antes de que hubiera base: sólo huellas |
| `index.html` · `404.html` | cáscaras: la portada publicada la arma `gerar.mjs`; la 404 busca en la base una obra recién cargada |
| `google047245ae90cd3e2d.html` | prueba ante Google Search Console que el sitio es de Mauro; **no se saca** ni es un secreto |
| `letras/` | Grenze y Alegreya Sans (licencia OFL) |

## Probar

```
node pruebas.mjs
firebase emulators:exec --only firestore --project cami-ab0dc "node pruebas-reglas.mjs"     # firebase-tools 13, Java 21
node gerar.mjs _site https://ejemplo.com/
```

## Cupos (para 10 personas)

- **Firestore** (50.000 lecturas y 20.000 escrituras por día, 1 GB guardado, 10 GB de salida por mes): cada armado lee un documento por obra, novedad y sello: con 100 obras, unas 5.000 lecturas por día. Las fotos se bajan una sola vez (se guardan en la caché de GitHub). Una foto ocupa hasta 1,2 MB en sus tres tamaños: entran unas 800.
- **La conversación**: con 40 mensajes por persona y por día, unas 9.000 lecturas y 1.000 escrituras. Una foto de un mensaje ocupa hasta 700 KB del mismo 1 GB. La app cerrada mira cada 15 minutos: unas 400 lecturas por teléfono y por día.
- **GitHub Pages y Actions**: gratis por ser repositorio público; el sitio publicado no puede pasar de 1 GB.
- Ningún servicio pide tarjeta.
