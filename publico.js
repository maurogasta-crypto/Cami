// ─────────────────────────────────────────────────────────────────────────────
// publico.js — Lo que el sitio le pide a la base, sin SDK ni sesión (API REST).
// Sello: publico-1 (24-dic-2026)
//
// Lo usan gerar.mjs (que arma las páginas, en Node) y sitio.js (cuando hay que
// mostrar algo que todavía no se armó). Quien visita el sitio NO gasta cupo de
// la base: lee páginas y fotos ya hechas.
// ─────────────────────────────────────────────────────────────────────────────
import { firebaseConfig as C } from "./firebase-init.js";
import * as O from "./obra.js";

export const VERSION = "publico-1";
const RAIZ = `projects/${C.projectId}/databases/(default)/documents`;
const URL_ = `https://firestore.googleapis.com/v1/${RAIZ}`;

async function pedir(ruta, cuerpo) {
  const r = await fetch(`${URL_}${ruta}?key=${C.apiKey}`, cuerpo ? { method: "POST", body: JSON.stringify(cuerpo) } : {});
  if (r.status === 404) return null;
  if (!r.ok) throw Object.assign(new Error("La base contestó " + r.status), { estado: r.status });
  return r.json();
}
/* Sólo lo publicado: sin el filtro, las reglas niegan la lista entera. */
async function publicadas(coleccion, limite) {
  const j = await pedir(":runQuery", { structuredQuery: { from: [{ collectionId: coleccion }], limit: limite,
    where: { fieldFilter: { field: { fieldPath: "publicada" }, op: "EQUAL", value: { booleanValue: true } } } } });
  return (j || []).filter((x) => x.document).map((x) => [x.document.name.split("/").pop(), O.campos(x.document)]);
}

export async function traerTodo() {
  const [textos, obras, publicaciones] = await Promise.all([pedir("/sitio/textos"), publicadas("obras", 300), publicadas("publicaciones", 60)]);
  return {
    sitio: O.sitio(textos ? O.campos(textos) : null),
    obras: O.ordenar(obras.map(([id, d]) => O.obra(id, d)).filter((o) => o.fotos.length)),
    publicaciones: O.porFecha(publicaciones.map(([id, d]) => O.publicacion(id, d)))
  };
}
/* Una foto (p, m o g) en base64, o null. */
export async function traerFoto(id, tam) { const d = await pedir(`/fotos/${id}_${tam}`); return d ? d.fields.datos.bytesValue : null; }
/* Los certificados de fecha, para publicarlos junto a cada obra. */
export async function traerSelos() {
  const j = await pedir(":runQuery", { structuredQuery: { from: [{ collectionId: "selos" }], limit: 1000 } });
  return (j || []).filter((x) => x.document).map((x) => ({ id: x.document.name.split("/").pop(), ...O.campos(x.document) }));
}

/* La hora la pone la base (REQUEST_TIME): las reglas no aceptan otra. */
export async function enviarConsulta(c) {
  const s = (v, max) => ({ stringValue: String(v || "").trim().slice(0, max) });
  const id = Array.from(crypto.getRandomValues(new Uint8Array(15)), (b) => (b % 36).toString(36)).join("");
  await pedir(":commit", { writes: [{
    update: { name: `${RAIZ}/consultas/${id}`, fields: { nombre: s(c.nombre, 80), contacto: s(c.contacto, 120), mensaje: s(c.mensaje, 2000),
      obraId: s(c.obraId, 40), obraTitulo: s(c.obraTitulo, 150), estado: { stringValue: "nueva" } } },
    updateTransforms: [{ fieldPath: "creadoEn", setToServerValue: "REQUEST_TIME" }],
    currentDocument: { exists: false }
  }] });
}
