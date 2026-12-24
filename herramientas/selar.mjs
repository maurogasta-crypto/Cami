// ─────────────────────────────────────────────────────────────────────────────
// herramientas/selar.mjs — EL SELLO DE TIEMPO de las imágenes. selar-1 (24-dic-2026)
//
// El mismo de la Escuela (`roli`, herramientas/sellar.mjs): se hace una lista con
// la huella SHA-256 de cada imagen y la LISTA se sella con dos métodos que no
// dependen uno del otro: una autoridad RFC 3161 (Sectigo; si no, DigiCert) y
// OpenTimestamps (se ancla en Bitcoin unas horas después). Afuera salen sólo 32
// bytes: ni la imagen, ni el título, ni un nombre. Prueba que ESE archivo existía
// en esa fecha; por sí solo no prueba quién lo hizo.
//
//   node herramientas/selar.mjs [--aplicar]             sella lo nuevo de la base (selos/)
//   node herramientas/selar.mjs completar [--aplicar]   baja el anclaje en Bitcoin
//   node herramientas/selar.mjs archivos <carpeta> <salida>   sella archivos sueltos
//   node herramientas/selar.mjs completar-carpeta <salida>    su anclaje en Bitcoin
//   node herramientas/selar.mjs verificar <salida> [<carpeta>]
//
// Para la base hace falta la cuenta del agente en el entorno (FB_CAMI_* o
// FB_AGENTE_* o FB_PANEL_*), nunca en un archivo.
// ─────────────────────────────────────────────────────────────────────────────
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { firebaseConfig as C } from "../firebase-init.js";
import * as O from "../obra.js";
import * as R from "./sello-red.mjs";

const TSA = ["http://timestamp.sectigo.com", "http://timestamp.digicert.com"], CAL = ["https://alice.btc.calendar.opentimestamps.org", "https://bob.btc.calendar.opentimestamps.org"];
const args = process.argv.slice(2), aplicar = args.includes("--aplicar"), [orden = "sellar", ...resto] = args.filter((a) => !a.startsWith("--"));
const sha = (b) => crypto.createHash("sha256").update(b).digest();
const armar = (l) => [...new Map(l.map((e) => [e.nombre, e])).values()].sort((a, b) => (a.nombre < b.nombre ? -1 : 1)).map((e) => `${e.huella}  ${e.nombre}\n`).join("");
async function sellar(manifiesto, n) {
  const d = sha(manifiesto), fallas = [], tsa = await R.sellarTSA(d, TSA, fallas), ots = await R.sellarOTS(d, CAL, fallas), ahora = Date.now(); fallas.forEach((f) => console.log("  ⚠ " + f));
  if (!tsa && !ots.length) throw new Error("Ningún método de sellado respondió: no se guarda nada.");
  return { formato: "sello-1", manifiesto, huella: d.toString("hex"), n, tsa: tsa ? tsa.url : "", tsaHora: tsa ? tsa.hora : "", tsr: tsa ? tsa.tsr : "", ots, otsEstado: ots.length ? "pendiente" : "sin", creado: ahora, actualizado: ahora };
}
const contar = (s) => `${s.n} huellas · ${s.tsaHora ? "RFC 3161 a las " + s.tsaHora : "SIN RFC 3161"} · OpenTimestamps ${s.ots.length}/${CAL.length} (${s.otsEstado})`;
async function completar(s) { const f = [], r = await R.completarOTS(Buffer.from(s.huella, "hex"), s.ots, f); f.forEach((x) => console.log("  ⚠ " + x)); return r.nuevos ? { ots: r.ots, otsEstado: "bitcoin", actualizado: Date.now() } : null; }
const guardar = (d, s) => { fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, "sello.json"), JSON.stringify(s, null, 1)); fs.writeFileSync(path.join(d, "lista.sha256"), s.manifiesto); if (s.tsr) fs.writeFileSync(path.join(d, "lista.sha256.tsr"), Buffer.from(s.tsr, "base64")); if (s.ots.length) fs.writeFileSync(path.join(d, "lista.sha256.ots"), R.archivoOTS(Buffer.from(s.huella, "hex"), s.ots)); };
const leer = (d) => JSON.parse(fs.readFileSync(path.join(d, "sello.json"), "utf8"));

if (orden === "archivos") {
  const [de, a] = resto, l = fs.readdirSync(de, { recursive: true }).map(String).filter((f) => fs.statSync(path.join(de, f)).isFile()).map((f) => ({ nombre: f, huella: sha(fs.readFileSync(path.join(de, f))).toString("hex") }));
  const s = await sellar(armar(l), l.length); guardar(a, s); console.log("✓ " + contar(s) + " → " + a);
} else if (orden === "completar-carpeta") {
  const s = leer(resto[0]), n = await completar(s); if (n) guardar(resto[0], { ...s, ...n }); console.log(n ? "✓ anclado en Bitcoin" : "todavía pendiente");
} else if (orden === "verificar") {
  const [d, de] = resto, s = leer(d); let mal = 0; const ok = (c, t) => { console.log((c ? "  ✓ " : "  ✗ ") + t); if (!c) mal++; };
  ok(sha(fs.readFileSync(path.join(d, "lista.sha256"))).toString("hex") === s.huella, "la lista es la que se selló");
  if (de) for (const [, h, f] of s.manifiesto.matchAll(/^([0-9a-f]{64}) {2}(.+)$/gm)) ok(fs.existsSync(path.join(de, f)) && sha(fs.readFileSync(path.join(de, f))).toString("hex") === h, f);
  if (s.tsr) { let r = ""; try { r = execFileSync("openssl", ["ts", "-verify", "-data", path.join(d, "lista.sha256"), "-in", path.join(d, "lista.sha256.tsr"), "-CAfile", "/etc/ssl/certs/ca-certificates.crt"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }); } catch (e) { r = String(e.stderr || e.message); } ok(/Verification: OK/.test(r), `firma de la autoridad, ${s.tsaHora}`); }
  console.log("  · OpenTimestamps: " + s.otsEstado); process.exit(mal ? 1 : 0);
} else {
  const e = process.env, mail = e.FB_CAMI_MAIL || e.FB_AGENTE_MAIL || e.FB_PANEL_MAIL, clave = e.FB_CAMI_CLAVE || e.FB_AGENTE_CLAVE || e.FB_PANEL_CLAVE;
  if (!mail || !clave) { console.error("Falta la cuenta del agente en el entorno."); process.exit(2); }
  const j = await (await fetch("https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=" + C.apiKey, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: mail, password: clave, returnSecureToken: true }) })).json();
  if (!j.idToken) { console.error("El agente no pudo entrar: " + (j.error && j.error.message)); process.exit(1); }
  const RAIZ = `https://firestore.googleapis.com/v1/projects/${C.projectId}/databases/(default)/documents`, H = { authorization: "Bearer " + j.idToken, "content-type": "application/json" };
  const val = (v) => (typeof v === "boolean" ? { booleanValue: v } : typeof v === "number" ? { integerValue: String(v) } : typeof v === "string" ? { stringValue: v } : Array.isArray(v) ? { arrayValue: { values: v.map(val) } } : { mapValue: { fields: enCampos(v) } });
  const enCampos = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, val(v)]));
  const listar = async (c) => { const r = await fetch(RAIZ + ":runQuery", { method: "POST", headers: H, body: JSON.stringify({ structuredQuery: { from: [{ collectionId: c }] } }) }), t = await r.json(); if (!r.ok) throw new Error(`${c}: ${r.status} (¿reglas sin publicar, o publicadas sin el código del agente?)`); return t.filter((x) => x.document).map((x) => ({ id: x.document.name.split("/").pop(), ...O.campos(x.document) })); };
  const escribir = async (id, d, crear) => { const r = await fetch(`${RAIZ}/selos/${id}?` + (crear ? "currentDocument.exists=false" : Object.keys(d).map((k) => "updateMask.fieldPaths=" + k).join("&")), { method: "PATCH", headers: H, body: JSON.stringify({ fields: enCampos(d) }) }); if (!r.ok) throw new Error(`selos/${id}: ${r.status} ${await r.text()}`); };
  const selos = await listar("selos");
  if (orden === "completar") {
    for (const s of selos.filter((x) => x.otsEstado === "pendiente")) { const n = await completar(s); console.log(`${s.id}: ${n ? "anclado en Bitcoin" : "todavía pendiente"}`); if (n && aplicar) await escribir(s.id, n, false); }
  } else {
    /* La huella de la grande se rehace desde el archivo guardado: no se le cree a lo anotado. */
    const ya = selos.map((s) => s.manifiesto).join(""), l = [], fotos = [...await listar("obras"), ...await listar("publicaciones")].flatMap((o) => O.fotos(o.fotos));
    for (const f of fotos.filter((x) => !ya.includes(`foto_${x.id}_g.jpg`))) {
      const r = await fetch(`${RAIZ}/fotos/${f.id}_g`, { headers: H }); if (!r.ok) { console.log(`  ⚠ falta el archivo de ${f.id}`); continue; }
      const h = sha(Buffer.from((await r.json()).fields.datos.bytesValue, "base64")).toString("hex"); if (f.sha && h !== f.sha) console.log(`  ⚠ ${f.id}: el archivo no coincide con lo anotado; se sella el archivo`);
      l.push({ huella: h, nombre: `foto_${f.id}_g.jpg` }); if (f.original) l.push({ huella: f.original, nombre: `original_${f.id}` });
    }
    if (!l.length) console.log("Nada nuevo para sellar.");
    else if (!aplicar) console.log(`${l.length} huellas nuevas (sin --aplicar: no se selló nada).`);
    else { const s = await sellar(armar(l), l.length), id = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z"); await escribir(id, s, true); console.log(`✓ selos/${id}: ${contar(s)}`); }
  }
}
