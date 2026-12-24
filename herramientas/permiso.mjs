// ─────────────────────────────────────────────────────────────────────────────
// herramientas/permiso.mjs — Claude da el permiso a quien lo pidió. permiso-1 (24-dic-2026)
//
//   node herramientas/permiso.mjs                    quiénes pidieron entrar
//   node herramientas/permiso.mjs dar <mail>         le da el permiso y borra el pedido
//
// SÓLO a un mail que Mauro haya dicho en el chat: el permiso deja cambiar todo el
// sitio y leer las consultas. Las reglas (v3) no dejan más que esto: ni a quien
// no lo pidió, ni con otro mail, ni apagar o borrar a nadie.
// Usa la cuenta del agente del entorno (FB_CAMI_* / FB_AGENTE_* / FB_PANEL_*).
// ─────────────────────────────────────────────────────────────────────────────
import { firebaseConfig as C } from "../firebase-init.js";
import { campos } from "../obra.js";

const e = process.env, mail = e.FB_CAMI_MAIL || e.FB_AGENTE_MAIL || e.FB_PANEL_MAIL, clave = e.FB_CAMI_CLAVE || e.FB_AGENTE_CLAVE || e.FB_PANEL_CLAVE, [orden, quien] = process.argv.slice(2);
if (!mail || !clave) { console.error("Falta la cuenta del agente en el entorno."); process.exit(2); }
const j = await (await fetch("https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=" + C.apiKey, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: mail, password: clave, returnSecureToken: true }) })).json();
if (!j.idToken) { console.error("El agente no pudo entrar: " + (j.error && j.error.message)); process.exit(1); }
const D = `projects/${C.projectId}/databases/(default)/documents`, U = "https://firestore.googleapis.com/v1/" + D, H = { authorization: "Bearer " + j.idToken };
const r = await fetch(U + ":runQuery", { method: "POST", headers: H, body: JSON.stringify({ structuredQuery: { from: [{ collectionId: "solicitudes" }] } }) }), l = await r.json();
if (!r.ok) { console.error(r.status === 403 ? "La base dice que no: faltan publicar las reglas v3." : JSON.stringify(l)); process.exit(1); }
const pedidos = l.filter((x) => x.document).map((x) => ({ uid: x.document.name.split("/").pop(), ...campos(x.document) }));
if (orden !== "dar") { console.log(pedidos.length ? pedidos.map((p) => `${p.nombre} · ${p.mail} · ${p.creadoEn}`).join("\n") : "Nadie pidió entrar."); process.exit(0); }
const p = pedidos.find((x) => x.mail.toLowerCase() === String(quien || "").toLowerCase());
if (!p) { console.error(`Ese mail no pidió entrar todavía: ${quien}`); process.exit(1); }
const s = (v) => ({ stringValue: v }), w = await fetch(U + ":commit", { method: "POST", headers: H, body: JSON.stringify({ writes: [
  { update: { name: `${D}/usuarios/${p.uid}`, fields: { nombre: s(p.nombre), email: s(p.mail), rol: s("admin"), activo: { booleanValue: true }, creadoEn: s(new Date().toISOString()) } }, currentDocument: { exists: false } },
  { delete: `${D}/solicitudes/${p.uid}` }] }) });
if (!w.ok) { console.error("No se pudo: " + (await w.text())); process.exit(1); }
console.log(`✓ ${p.nombre} (${p.mail}) ya puede entrar.`);
