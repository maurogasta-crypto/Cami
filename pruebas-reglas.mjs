// pruebas-reglas.mjs — Las reglas, probadas de verdad contra el emulador de
// Firestore. Sin npm acá: hace falta el emulador andando aparte, y Java.
//   firebase emulators:exec --only firestore --project cami-ab0dc "node pruebas-reglas.mjs"
// Usa FIRESTORE_EMULATOR_HOST (lo pone el emulador). Nunca toca la base real.
import fs from "node:fs";
const HOST = process.env.FIRESTORE_EMULATOR_HOST;
if (!HOST) { console.error("Falta el emulador (FIRESTORE_EMULATOR_HOST)."); process.exit(2); }
const P = "cami-reglas", D = `projects/${P}/databases/(default)/documents`, U = `http://${HOST}/v1/${D}`;
const reglas = fs.readFileSync(new URL("./firestore.rules", import.meta.url), "utf8").replaceAll("TU-UID-ACA", "mauro").replaceAll("UID-DEL-AGENTE", "agente");
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const token = (uid) => `${b64({ alg: "none" })}.${b64({ sub: uid, user_id: uid, email: uid + "@ejemplo.com", iat: 1, exp: 9999999999, aud: P, iss: "https://securetoken.google.com/" + P, firebase: { sign_in_provider: "password", identities: {} } })}.`;
const cab = (q) => (q === "dueño" ? { authorization: "Bearer owner" } : q ? { authorization: "Bearer " + token(q) } : {});
const v = (x) => x instanceof Date ? { timestampValue: x.toISOString() } : x instanceof Uint8Array ? { bytesValue: Buffer.from(x).toString("base64") } : x === null ? { nullValue: null } : typeof x === "string" ? { stringValue: x } : typeof x === "boolean" ? { booleanValue: x } : typeof x === "number" ? { doubleValue: x }
  : Array.isArray(x) ? { arrayValue: { values: x.map(v) } } : { mapValue: { fields: f(x) } };
const f = (o) => Object.fromEntries(Object.entries(o).map(([k, x]) => [k, v(x)]));
const leer = async (q, r) => (await fetch(`${U}/${r}`, { headers: cab(q) })).status;
const borrar = async (q, r) => (await fetch(`${U}/${r}`, { method: "DELETE", headers: cab(q) })).status;
const escribir = async (q, r, d, { hora, mascara } = {}) => (await fetch(`${U}:commit`, { method: "POST", headers: cab(q), body: JSON.stringify({ writes: [{ update: { name: `${D}/${r}`, fields: f(d) },
  ...(mascara ? { updateMask: { fieldPaths: Object.keys(d) } } : {}), ...(hora ? { updateTransforms: [{ fieldPath: "creadoEn", setToServerValue: "REQUEST_TIME" }] } : {}) }] }) })).status;
const listar = async (q, c, filtro) => (await fetch(`${U}:runQuery`, { method: "POST", headers: cab(q), body: JSON.stringify({ structuredQuery: { from: [{ collectionId: c }],
  ...(filtro ? { where: { fieldFilter: { field: { fieldPath: "publicada" }, op: "EQUAL", value: { booleanValue: true } } } } : {}) } }) })).status;

let bien = 0, mal = 0;
const es = async (n, p, esperado) => { const r = await p, ok = r === esperado; ok ? bien++ : mal++; console.log(`  ${ok ? "✓" : "✗"} ${n}${ok ? "" : ` (dio ${r}, tenía que dar ${esperado})`}`); };
const SI = 200, NO = 403;

const c = await fetch(`http://${HOST}/emulator/v1/projects/${P}:securityRules`, { method: "PUT", body: JSON.stringify({ rules: { files: [{ name: "firestore.rules", content: reglas }] } }) });
if (!c.ok) { console.error("Las reglas no compilan:\n" + await c.text()); process.exit(1); }

const FOTO = [{ id: "abcdefghij0123456789", w: 3, h: 4, tinta: "#111111", sha: "", original: "" }];
const OBRA = { titulo: "ejemplo", tecnica: "", tecnicaEn: "", anio: "", alto: null, ancho: null, tirada: "", papel: "", serie: "", estado: "", precio: "", descripcion: "", descripcionEn: "", fotos: FOTO, publicada: true, orden: 0, creadoEn: "x", actualizadoEn: "x" };
const PUB = { titulo: "ejemplo", tituloEn: "", texto: "", textoEn: "", fecha: "2026-12-24", fotos: [], publicada: true, creadoEn: "x", actualizadoEn: "x" };
const CONS = { nombre: "ejemplo", contacto: "a@ejemplo.com", mensaje: "hola", obraId: "", obraTitulo: "", estado: "nueva" };
const FICHA = { nombre: "c", email: "c@ejemplo.com", rol: "admin", activo: true };
await escribir("dueño", "usuarios/cami", FICHA); await escribir("dueño", "usuarios/apagada", { ...FICHA, activo: false }); await escribir("dueño", "usuarios/otra", { ...FICHA, rol: "visita" });
await escribir("dueño", "obras/ver", OBRA); await escribir("dueño", "obras/borrador", { ...OBRA, publicada: false });
await escribir("dueño", "publicaciones/ver", PUB); await escribir("dueño", "publicaciones/borrador", { ...PUB, publicada: false });

for (const col of ["obras", "publicaciones"]) {
  await es(`${col}: el público lee lo publicado`, leer(null, col + "/ver"), SI);
  await es(`${col}: el público NO lee un borrador`, leer(null, col + "/borrador"), NO);
  await es(`${col}: el público lista con el filtro`, listar(null, col, true), SI);
  await es(`${col}: el público NO lista todo`, listar(null, col), NO);
  await es(`${col}: una cuenta sin ficha NO lista todo`, listar("nadie", col), NO);
  await es(`${col}: Camila lista todo`, listar("cami", col), SI);
  for (const q of [null, "nadie", "apagada", "otra"]) await es(`${col}: ${q || "el público"} NO escribe`, escribir(q, col + "/x", col === "obras" ? OBRA : PUB), NO);
  for (const q of ["cami", "mauro", "agente"]) await es(`${col}: ${q} escribe`, escribir(q, col + "/x", col === "obras" ? OBRA : PUB), SI);
  await es(`${col}: el público NO borra`, borrar(null, col + "/x"), NO);
  await es(`${col}: Camila borra`, borrar("cami", col + "/x"), SI);
}
await es("una obra sin foto se guarda oculta", escribir("cami", "obras/s", { ...OBRA, fotos: [], publicada: false }), SI);
await es("una obra sin foto NO se publica", escribir("cami", "obras/s", { ...OBRA, fotos: [] }), NO);
await es("una obra NO lleva campos de más", escribir("cami", "obras/s", { ...OBRA, secreto: "x" }), NO);
await es("cambiar sólo el orden", escribir("cami", "obras/ver", { orden: 5 }, { mascara: true }), SI);

const TEXTOS = { nombre: "ejemplo", formulario: false };
await es("consultas: NO entran si todavía no hay textos del sitio", escribir(null, "consultas/a", CONS, { hora: true }), NO);
await es("textos: el público NO escribe", escribir(null, "sitio/textos", TEXTOS), NO);
await es("textos: una cuenta sin ficha NO escribe", escribir("nadie", "sitio/textos", TEXTOS), NO);
await es("textos: Camila escribe", escribir("cami", "sitio/textos", TEXTOS), SI);
await es("textos: el público lee", leer(null, "sitio/textos"), SI);
await es("consultas: con el formulario apagado NO entran", escribir(null, "consultas/a", CONS, { hora: true }), NO);
await escribir("cami", "sitio/textos", { ...TEXTOS, formulario: true });
await es("consultas: con el formulario encendido, cualquiera deja una", escribir(null, "consultas/a", CONS, { hora: true }), SI);
await es("consultas: NO se pisa una ajena", escribir(null, "consultas/a", CONS, { hora: true }), NO);
await es("consultas: NO con una hora inventada", escribir(null, "consultas/b", { ...CONS, creadoEn: "ayer" }), NO);
await es("consultas: NO con campos de más", escribir(null, "consultas/b", { ...CONS, nota: "x" }, { hora: true }), NO);
await es("consultas: NO con un mensaje enorme", escribir(null, "consultas/b", { ...CONS, mensaje: "x".repeat(2001) }, { hora: true }), NO);
await es("consultas: NO nace contestada", escribir(null, "consultas/b", { ...CONS, estado: "contestada" }, { hora: true }), NO);
for (const q of [null, "nadie", "apagada", "otra", "agente"]) { await es(`consultas: ${q || "el público"} NO lee una`, leer(q, "consultas/a"), NO); await es(`consultas: ${q || "el público"} NO lista`, listar(q, "consultas"), NO); }
await es("consultas: Camila lista", listar("cami", "consultas"), SI);
await es("consultas: Camila la marca contestada", escribir("cami", "consultas/a", { estado: "contestada", nota: "x" }, { mascara: true }), SI);
await es("consultas: ni Camila cambia lo que escribió el cliente", escribir("cami", "consultas/a", { mensaje: "otro" }, { mascara: true }), NO);
await es("consultas: el público NO borra", borrar(null, "consultas/a"), NO);
await es("consultas: Camila borra", borrar("cami", "consultas/a"), SI);

const FT = { datos: new Uint8Array(900) };
await es("fotos: el público NO sube", escribir(null, "fotos/a_g", FT, { hora: true }), NO);
await es("fotos: una cuenta sin ficha NO sube", escribir("nadie", "fotos/a_g", FT, { hora: true }), NO);
await es("fotos: Camila sube", escribir("cami", "fotos/a_g", FT, { hora: true }), SI);
await es("fotos: NO se reemplaza una que ya está", escribir("cami", "fotos/a_g", FT, { hora: true }), NO);
await es("fotos: NO una enorme", escribir("cami", "fotos/b_g", { datos: new Uint8Array(950001) }, { hora: true }), NO);
await es("fotos: cualquiera ve una por su id", leer(null, "fotos/a_g"), SI);
await es("fotos: el público NO las lista", listar(null, "fotos"), NO);
const SEL = { formato: "sello-1", manifiesto: "x", huella: "a".repeat(64), n: 1, tsa: "", tsaHora: "", tsr: "", ots: [{ cal: "x" }], otsEstado: "pendiente", creado: 1, actualizado: 1 };
for (const q of [null, "cami", "mauro"]) await es(`selos: ${q || "el público"} NO pone uno`, escribir(q, "selos/a", SEL), NO);
await es("selos: el agente lo pone", escribir("agente", "selos/a", SEL), SI);
await es("selos: el agente anota el anclaje", escribir("agente", "selos/a", { ots: [{ cal: "y" }], otsEstado: "bitcoin", actualizado: 2 }, { mascara: true }), SI);
await es("selos: NI el agente cambia la lista sellada", escribir("agente", "selos/a", { manifiesto: "otro" }, { mascara: true }), NO);
await es("selos: NI Mauro lo borra", borrar("mauro", "selos/a"), NO);
await es("selos: cualquiera los lee", listar(null, "selos"), SI);

const PED = { nombre: "n", mail: "nadie@ejemplo.com" };
await es("cuentas: cada uno deja SU pedido", escribir("nadie", "solicitudes/nadie", PED, { hora: true }), SI);
await es("cuentas: NO el de otro", escribir("nadie", "solicitudes/cami", PED, { hora: true }), NO);
await es("cuentas: NO con el mail de otro", escribir("otro", "solicitudes/otro", PED, { hora: true }), NO);
await es("cuentas: Camila ve los pedidos", listar("cami", "solicitudes"), SI);
for (const q of [null, "nadie", "apagada"]) await es(`cuentas: ${q || "el público"} NO ve los pedidos`, listar(q, "solicitudes"), NO);
await es("cuentas: el agente ve los pedidos", listar("agente", "solicitudes"), SI);
await es("cuentas: Mauro ve los pedidos", listar("mauro", "solicitudes"), SI);
await es("cuentas: nadie se da permiso solo", escribir("nadie", "usuarios/nadie", FICHA), NO);
await es("cuentas: Camila da el permiso", escribir("cami", "usuarios/nueva", FICHA), SI);
await es("cuentas: Camila borra el pedido ya contestado", borrar("cami", "solicitudes/nadie"), SI);
await es("cuentas: nadie da un rol que no existe", escribir("cami", "usuarios/nueva", { ...FICHA, rol: "jefe" }), NO);
await escribir("dueño", "solicitudes/pide", { nombre: "p", mail: "pide@ejemplo.com" }); await escribir("dueño", "solicitudes/agente", { nombre: "a", mail: "agente@ejemplo.com" });
const FP = { ...FICHA, email: "pide@ejemplo.com" };
await es("cuentas: el agente NO da permiso a quien no lo pidió", escribir("agente", "usuarios/inventada", FICHA), NO);
await es("cuentas: el agente NO da permiso con otro mail que el del pedido", escribir("agente", "usuarios/pide", FICHA), NO);
await es("cuentas: el agente NO se da permiso a sí mismo", escribir("agente", "usuarios/agente", { ...FICHA, email: "agente@ejemplo.com" }), NO);
await es("cuentas: el agente NO borra un pedido sin contestar", borrar("agente", "solicitudes/pide"), NO);
await es("cuentas: el agente da permiso a quien lo pidió", escribir("agente", "usuarios/pide", FP), SI);
await es("cuentas: y borra ese pedido", borrar("agente", "solicitudes/pide"), SI);
await es("cuentas: el agente NO apaga a nadie", escribir("agente", "usuarios/cami", { activo: false }, { mascara: true }), NO);
await es("cuentas: el agente NO prende a quien está apagado", escribir("agente", "usuarios/apagada", FICHA), NO);
await es("cuentas: el agente NO borra una ficha", borrar("agente", "usuarios/pide"), NO);
await es("cuentas: con el permiso, esa persona entra", listar("pide", "consultas"), SI);
await es("cuentas: una apagada NO se prende sola", escribir("apagada", "usuarios/apagada", FICHA), NO);
await es("cuentas: cada uno lee su ficha", leer("cami", "usuarios/cami"), SI);
await es("cuentas: quien no administra NO lee la de otro", leer("nadie", "usuarios/cami"), NO);
await es("cuentas: quien administra ve quiénes entran", listar("cami", "usuarios"), SI);
await es("cuentas: Mauro da el permiso", escribir("mauro", "usuarios/nadie", FICHA), SI);
await es("cuentas: nadie se cambia a sí mismo el nombre ni el rol", escribir("cami", "usuarios/cami", { nombre: "otra" }, { mascara: true }), NO);
await es("cuentas: nadie borra una ficha", borrar("cami", "usuarios/nueva"), NO);
await es("cuentas: Mauro crea su ficha la primera vez", escribir("mauro", "usuarios/mauro", FICHA), SI);
await es("cuentas: Camila apaga a Mauro", escribir("cami", "usuarios/mauro", { activo: false }, { mascara: true }), SI);
await es("cuentas: apagado, Mauro NO entra", listar("mauro", "solicitudes"), NO);
await es("cuentas: apagado, Mauro NO se prende solo", escribir("mauro", "usuarios/mauro", { activo: true }, { mascara: true }), NO);
await es("cuentas: Camila lo vuelve a prender", escribir("cami", "usuarios/mauro", { activo: true }, { mascara: true }), SI);
await es("cuentas: Mauro se saca solo", escribir("mauro", "usuarios/mauro", { activo: false }, { mascara: true }), SI);
await escribir("cami", "usuarios/mauro", { activo: true }, { mascara: true });
await es("y entonces sí entra", listar("nadie", "consultas"), SI);

const MSJ = (de, deNombre = "Alguien") => ({ de, deNombre, texto: "hola", fotos: [] }), H = { hora: true };
for (const q of [null, "extraño", "apagada", "otra"]) {
  await es(`mensajes: ${q || "el público"} NO lista`, listar(q, "mensajes"), NO);
  await es(`mensajes: ${q || "el público"} NO escribe`, escribir(q, "mensajes/x", MSJ(q || "x"), H), NO);
  await es(`mensajes: ${q || "el público"} NO ve una foto`, leer(q, "mensajesFotos/x"), NO);
}
await es("mensajes: Camila escribe", escribir("cami", "mensajes/a", MSJ("cami"), H), SI);
await es("mensajes: Mauro escribe con fotos", escribir("mauro", "mensajes/b", { ...MSJ("mauro"), texto: "", fotos: [{ id: "x", w: 1, h: 1, mini: "" }] }, H), SI);
await es("mensajes: el agente escribe firmado Claude", escribir("agente", "mensajes/c", MSJ("agente", "Claude"), H), SI);
await es("mensajes: el agente NO firma como otra persona", escribir("agente", "mensajes/d", MSJ("agente", "Mauro"), H), NO);
await es("mensajes: una persona NO firma como Claude", escribir("cami", "mensajes/d", MSJ("cami", "Claude"), H), NO);
await es("mensajes: NO en nombre de otra cuenta", escribir("cami", "mensajes/d", MSJ("mauro"), H), NO);
await es("mensajes: NO vacío", escribir("cami", "mensajes/d", { ...MSJ("cami"), texto: "" }, H), NO);
await es("mensajes: NO con cinco fotos", escribir("cami", "mensajes/d", { ...MSJ("cami"), fotos: [1, 2, 3, 4, 5] }, H), NO);
await es("mensajes: NO con una hora inventada", escribir("cami", "mensajes/d", { ...MSJ("cami"), creadoEn: "ayer" }), NO);
await es("mensajes: NO se edita uno, ni el propio", escribir("cami", "mensajes/a", { texto: "otro" }, { mascara: true }), NO);
for (const q of ["cami", "mauro", "agente"]) await es(`mensajes: ${q} lista`, listar(q, "mensajes"), SI);
await es("mensajes: NO se borra el de otro", borrar("cami", "mensajes/b"), NO);
await es("mensajes: cada uno borra el suyo", borrar("cami", "mensajes/a"), SI);
await es("fotos de mensajes: Camila sube", escribir("cami", "mensajesFotos/f", { de: "cami", ...FT }, H), SI);
await es("fotos de mensajes: NO a nombre de otro", escribir("cami", "mensajesFotos/g", { de: "mauro", ...FT }, H), NO);
await es("fotos de mensajes: NO una enorme", escribir("cami", "mensajesFotos/g", { de: "cami", datos: new Uint8Array(700001) }, H), NO);
for (const q of ["mauro", "agente"]) await es(`fotos de mensajes: ${q} la ve`, leer(q, "mensajesFotos/f"), SI);
await es("fotos de mensajes: NO se listan", listar("cami", "mensajesFotos"), NO);
const LEI = { hasta: new Date() };
await es("lecturas: cada uno marca hasta dónde leyó", escribir("cami", "lecturas/cami", LEI), SI);
await es("lecturas: NO la de otro", escribir("cami", "lecturas/mauro", LEI), NO);
await es("lecturas: el agente marca la suya", escribir("agente", "lecturas/agente", LEI), SI);
await es("consultas: el agente sigue sin leerlas", listar("agente", "consultas"), NO);

const PG = { de: "agente", texto: "¿?", porQue: "", opciones: ["a", "b"], obras: [], orden: 0, estado: "abierta", respuesta: "", respondidaPor: "", respondidaEn: null };
for (const q of [null, "nadie2", "cami"]) await es(`preguntas: ${q || "el público"} NO pone una`, escribir(q, "preguntas/p", PG, { hora: true }), NO);
await es("preguntas: el agente la pone", escribir("agente", "preguntas/p", PG, { hora: true }), SI);
await es("preguntas: el agente NO la pone ya contestada", escribir("agente", "preguntas/q", { ...PG, respuesta: "x" }, { hora: true }), NO);
for (const q of [null, "nadie2"]) await es(`preguntas: ${q || "el público"} NO las lee`, listar(q, "preguntas"), NO);
await es("preguntas: Camila las lee", listar("cami", "preguntas"), SI);
const contestar = async (q, d) => (await fetch(`${U}:commit`, { method: "POST", headers: cab(q), body: JSON.stringify({ writes: [{ update: { name: `${D}/preguntas/p`, fields: f(d) }, updateMask: { fieldPaths: Object.keys(d) }, updateTransforms: [{ fieldPath: "respondidaEn", setToServerValue: "REQUEST_TIME" }] }] }) })).status;
await es("preguntas: Camila contesta", contestar("cami", { respuesta: "a", respondidaPor: "cami" }), SI);
await es("preguntas: Camila cambia su respuesta", contestar("cami", { respuesta: "b", respondidaPor: "cami" }), SI);
await es("preguntas: NO cambia lo que se preguntó", contestar("cami", { respuesta: "b", respondidaPor: "cami", texto: "otra" }), NO);
await es("preguntas: el agente NO contesta por ella", contestar("agente", { respuesta: "c", respondidaPor: "agente" }), NO);
await es("preguntas: Camila NO la cierra", escribir("cami", "preguntas/p", { estado: "cerrada" }, { mascara: true }), NO);
await es("preguntas: el agente la cierra", escribir("agente", "preguntas/p", { estado: "cerrada" }, { mascara: true }), SI);
await es("preguntas: cerrada, ya NO se contesta", contestar("cami", { respuesta: "d", respondidaPor: "cami" }), NO);

const sello = reglas.match(/v == "(v[^"]+)"/)[1];
await es("sonda: el sello contesta «no existe»", leer(null, "_reglas/" + sello), 404);
await es("sonda: otro sello, no", leer(null, "_reglas/v0-00000000"), NO);
await es("lo que no tiene regla está cerrado, hasta para Mauro", leer("mauro", "cualquiera/x"), NO);
console.log(`\n  ${bien} pasaron, ${mal} fallaron`);
process.exit(mal ? 1 : 0);
