// herramientas/agente.mjs — La entrada de la cuenta del agente a la base, para las herramientas de esta carpeta. agente-1 (24-dic-2026)
// La cuenta sale del entorno (FB_CAMI_* / FB_AGENTE_* / FB_PANEL_*), nunca de un archivo. Qué puede hacer lo deciden las reglas.
import { firebaseConfig as C } from "../firebase-init.js";
import { campos } from "../obra.js";
export const D = `projects/${C.projectId}/databases/(default)/documents`, U = "https://firestore.googleapis.com/v1/" + D;
const val = (v) => (v === null ? { nullValue: null } : typeof v === "boolean" ? { booleanValue: v } : typeof v === "number" ? { integerValue: String(v) } : Array.isArray(v) ? { arrayValue: { values: v.map(val) } } : { stringValue: String(v) });
export const enCampos = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, val(v)]));
export async function entrar() {
  const e = process.env, mail = e.FB_CAMI_MAIL || e.FB_AGENTE_MAIL || e.FB_PANEL_MAIL, clave = e.FB_CAMI_CLAVE || e.FB_AGENTE_CLAVE || e.FB_PANEL_CLAVE;
  if (!mail || !clave) throw new Error("Falta la cuenta del agente en el entorno.");
  const j = await (await fetch("https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=" + C.apiKey, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: mail, password: clave, returnSecureToken: true }) })).json();
  if (!j.idToken) throw new Error("El agente no pudo entrar: " + (j.error && j.error.message));
  const pedir = async (orden, cuerpo) => { const r = await fetch(U + ":" + orden, { method: "POST", headers: { authorization: "Bearer " + j.idToken }, body: JSON.stringify(cuerpo) }), t = await r.json(); if (!r.ok) throw new Error(r.status === 403 ? "La base dice que no: ¿faltan publicar las reglas?" : JSON.stringify(t)); return t; };
  return { uid: j.localId, escribir: (writes) => pedir("commit", { writes }),
    listar: async (c) => (await pedir("runQuery", { structuredQuery: { from: [{ collectionId: c }] } })).filter((x) => x.document).map((x) => ({ id: x.document.name.split("/").pop(), ...campos(x.document) })) };
}
export const correr = (f) => f().catch((e) => { console.error("✗ " + e.message); process.exit(1); });
