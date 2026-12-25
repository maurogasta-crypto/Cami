// ─────────────────────────────────────────────────────────────────────────────
// gerar.mjs — Arma el sitio plano que leen las personas y los buscadores.
// Sello: gerar-5 (24-dic-2026)
//
//   node gerar.mjs <carpeta> <dirección del sitio>
//
// Lo corre GitHub cada hora (.github/workflows/pages.yml). Lee la base como
// cualquier visitante —sin contraseña ni secreto: sólo lo publicado— y escribe
// una página por obra y por idioma, las fotos como archivos, el mapa para los
// buscadores y los certificados de fecha. Sin npm. Lo que arma no entra al
// repositorio: ni las obras ni los datos de ella quedan en git.
//
// Si la base no contesta, TERMINA CON ERROR y queda publicado lo de antes: un
// corte no puede vaciar el sitio. Sin reglas publicadas (403) arma el sitio vacío.
// ─────────────────────────────────────────────────────────────────────────────
import fs from "node:fs";
import path from "node:path";
import * as O from "./obra.js";
import * as V from "./vista.js";
import { traerTodo, traerFoto, traerSelos } from "./publico.js";
import { archivoOTS } from "./herramientas/sello-red.mjs";

export const VERSION = "gerar-5";
const [, , salida, direccion] = process.argv;
if (!salida || !/^https?:\/\//.test(direccion || "")) { console.error("Uso: node gerar.mjs <carpeta> <https://dirección/>"); process.exit(2); }
const base = direccion.replace(/\/*$/, "/"), aqui = path.dirname(new URL(import.meta.url).pathname);
const poner = (r, t) => { const f = path.join(salida, r); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, t); };

let D, selos = [];
try { D = await traerTodo(); selos = await traerSelos(); }
catch (e) { if (e.estado !== 403) throw e; console.log("La base dice que no (¿reglas sin publicar?): se arma el sitio vacío."); D = { sitio: O.sitio(null), obras: [], publicaciones: [] }; }

for (const f of ["obra.js", "vista.js", "publico.js", "sitio.js", "firebase-init.js", "nucleo.js", "panel.js", "mensajes.js", "preguntas.js", "sitio.css", "panel.css", "panel.html", "diagnostico.html", "firestore.rules", "favicon.svg", "google047245ae90cd3e2d.html"]) fs.cpSync(path.join(aqui, f), path.join(salida, f));
fs.cpSync(path.join(aqui, "letras"), path.join(salida, "letras"), { recursive: true });
const camino = new URL(base).pathname;
poner("404.html", fs.readFileSync(path.join(aqui, "404.html"), "utf8").replace(/(href|src)="(?=favicon|sitio)/g, `$1="${camino}`));

const fotos = [...new Map([...D.obras, ...D.publicaciones].flatMap((x) => x.fotos).concat(D.sitio.fotoSobre || []).map((f) => [f.id, f])).keys()];
/* Una foto no cambia nunca, así que se baja UNA vez y se guarda (FOTOS_GUARDADAS):
   bajarlas todas cada hora se comería los 10 GB de salida por mes de la base. */
const guardadas = process.env.FOTOS_GUARDADAS || ""; let faltan = 0, nuevas = 0;
async function unaFoto(nombre, id, t) {
  const g = guardadas && path.join(guardadas, nombre); if (g && fs.existsSync(g)) return fs.readFileSync(g);
  const b = await traerFoto(id, t); if (!b) return null; const d = Buffer.from(b, "base64"); nuevas++;
  if (g) { fs.mkdirSync(guardadas, { recursive: true }); fs.writeFileSync(g, d); } return d;
}
for (let i = 0; i < fotos.length; i += 6) await Promise.all(fotos.slice(i, i + 6).flatMap((id) => Object.keys(O.TAMANOS).map(async (t) => { const n = `${id}_${t}.jpg`, b = await unaFoto(n, id, t); if (b) poner("fotos/" + n, b); else faltan++; })));

for (const [ruta, idioma, o] of V.paginas(D)) poner(ruta, V.pagina({ D, armado: new Date().toISOString(), idioma, selos, base, raiz: "../".repeat(ruta.split("/").length - 1) }, o));
const mapa = V.mapa(D, base); poner("sitemap.xml", mapa);
/* IndexNow: avisar a Bing, Yandex, Seznam y otros lo que cambió. La llave no es
   un secreto: sólo prueba que quien avisa puede escribir en esta dirección. Google no
   lo usa: ése lee el mapa. */
const LLAVE = "c4d1e7a90b3f4862a5177e0d9c26b8f3"; poner(LLAVE + ".txt", LLAVE);
const urls = [...mapa.matchAll(/<loc>([^<]+)<\/loc>/g)].map((x) => x[1]), antes = await fetch(base + "sitemap.xml?d=" + Date.now(), { signal: AbortSignal.timeout(10000) }).then((r) => (r.ok ? r.text() : "")).catch(() => "");
fs.writeFileSync(salida.replace(/\/+$/, "") + "-avisar.json", JSON.stringify({ host: new URL(base).host, key: LLAVE, keyLocation: `${base}${LLAVE}.txt`, urlList: urls }));
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `cambio=${antes === mapa ? "no" : "si"}\n`);
 poner("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${base}sitemap.xml\n`);

/* Cada certificado, para comprobarlo sin depender de este sitio. */
for (const s of selos) {
  const d = `selos/${s.id}/`; poner(d + "lista.sha256", s.manifiesto);
  if (s.tsr) poner(d + "lista.sha256.tsr", Buffer.from(s.tsr, "base64"));
  if ((s.ots || []).length) poner(d + "lista.sha256.ots", archivoOTS(Buffer.from(s.huella, "hex"), s.ots));
  poner(d + "index.html", `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Registro de data ${s.id}</title><link rel="stylesheet" href="../../sitio.css"></head><body><main class="hoja aviso"><h1>Registro de data</h1>
<p>${s.tsaHora ? `Carimbo do tempo RFC 3161: ${V.esc(s.tsaHora)} (${V.esc(s.tsa.replace(/^https?:\/\//, ""))}).` : ""} OpenTimestamps: ${s.otsEstado === "bitcoin" ? "ancorado no Bitcoin" : "à espera do bloco"}.</p>
<p>A lista contém a impressão digital (SHA-256) de cada imagem. Ela prova que o arquivo existia nesta data; não prova, sozinha, a autoria.</p>
<ul><li><a href="lista.sha256" download>lista.sha256</a></li>${s.tsr ? `<li><a href="lista.sha256.tsr" download>lista.sha256.tsr</a></li>` : ""}${(s.ots || []).length ? `<li><a href="lista.sha256.ots" download>lista.sha256.ots</a></li>` : ""}</ul>
<p>Para conferir: <code>openssl ts -verify -data lista.sha256 -in lista.sha256.tsr -CAfile /etc/ssl/certs/ca-certificates.crt</code>, ou <a href="https://opentimestamps.org">opentimestamps.org</a>.</p></main></body></html>`);
}
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `nuevas=${nuevas}\n`);
console.log(`✓ ${D.obras.length} obras, ${D.publicaciones.length} novedades, ${fotos.length} fotos (${nuevas} archivos bajados)${faltan ? ` (faltan ${faltan} archivos)` : ""}, ${selos.length} certificados → ${salida}`);
