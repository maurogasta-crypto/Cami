// ─────────────────────────────────────────────────────────────────────────────
// obra.js — La forma de los datos y todo lo que se calcula de ella.
// Sello: obra-4 (24-dic-2026)
//
// No toca el navegador ni Firebase: lo importan el sitio, el panel y el banco.
// Si cambia un campo, cambia acá Y en firestore.rules.
//
//   obras/{id}          titulo (no se traduce), tecnica, anio, alto, ancho (cm, de la imagen),
//                       tirada, papel, serie, estado, precio, descripcion, fotos, publicada,
//                       orden (menor = primero), creadoEn, actualizadoEn
//   publicaciones/{id}  titulo, texto, fecha (AAAA-MM-DD), fotos, publicada, …
//   sitio/textos        nombre, frase, sobre, fotoSobre, whatsapp, mail, instagram, lugar,
//                       formulario (¿recibe consultas por la página?)
//   consultas/{id}      nombre, contacto, mensaje, obraId, obraTitulo, estado, nota, creadoEn
//   fotos/{id}_{p|m|g}  el archivo mismo (chica, mediana, grande)
//   selos/{id}          certificados de fecha (herramientas/selar.mjs)
//
// El sitio está en PORTUGUÉS y se puede ver en INGLÉS. Lo que lleva traducción
// tiene un campo hermano terminado en `En` (descripcionEn); si está vacío, en
// inglés se muestra el portugués.
//
// `fotos` es una lista de { id, w, h, tinta, sha, original }; la primera es la
// principal. `tinta` es el color dominante de la estampa: el sitio la cuelga
// sobre ese color. `sha` es la huella SHA-256 de la foto grande publicada y
// `original` la del archivo que se eligió: es lo que se sella con la fecha.
// Nunca se recorta: en un grabado el margen y la firma son parte de la obra.
//
// El PRECIO que se escribe se ve en el sitio; vacío, dice «consultar». No hay
// «precio oculto»: todo lo que está en una obra publicada lo puede leer cualquiera.
// ─────────────────────────────────────────────────────────────────────────────
export const VERSION = "obra-4";

/* Los tres tamaños de cada foto. Un documento de Firestore no pasa de 1 MB. */
export const TAMANOS = { p: 480, m: 1000, g: 1800 };
export const FOTO_PESO = 900000;
export const FOTOS_MAX = 12;

export const ESTADOS = ["", "disponible", "reservada", "vendida"];

const txt = (v) => (typeof v === "string" ? v.trim() : "");
const num = (v) => (typeof v === "number" && isFinite(v) && v > 0 ? v : null);

const huella = (v) => (/^[0-9a-f]{64}$/.test(v) ? v : "");
export const fotos = (l) => (Array.isArray(l) ? l : []).filter((f) => f && /^[A-Za-z0-9]{10,40}$/.test(f.id)).slice(0, FOTOS_MAX)
  .map((f) => ({ id: f.id, w: num(f.w) || 4, h: num(f.h) || 5, tinta: /^#[0-9a-f]{6}$/.test(f.tinta) ? f.tinta : "#16181b", sha: huella(f.sha), original: huella(f.original) }));

export function obra(id, d = {}) {
  return {
    id, titulo: txt(d.titulo) || "Sem título", tecnica: txt(d.tecnica), tecnicaEn: txt(d.tecnicaEn), anio: txt(d.anio), alto: num(d.alto), ancho: num(d.ancho),
    tirada: txt(d.tirada), papel: txt(d.papel), serie: txt(d.serie), estado: ESTADOS.includes(d.estado) ? d.estado : "", precio: txt(d.precio),
    descripcion: txt(d.descripcion), descripcionEn: txt(d.descripcionEn), fotos: fotos(d.fotos), publicada: d.publicada === true,
    orden: typeof d.orden === "number" ? d.orden : 0, creadoEn: txt(d.creadoEn), actualizadoEn: txt(d.actualizadoEn)
  };
}
export function publicacion(id, d = {}) {
  return { id, titulo: txt(d.titulo), tituloEn: txt(d.tituloEn), texto: txt(d.texto), textoEn: txt(d.textoEn), fecha: txt(d.fecha), fotos: fotos(d.fotos), publicada: d.publicada === true, creadoEn: txt(d.creadoEn), actualizadoEn: txt(d.actualizadoEn) };
}
export function sitio(d) {
  d = d || {};
  return {
    nombre: txt(d.nombre) || "Kamilly", frase: txt(d.frase), fraseEn: txt(d.fraseEn), sobre: txt(d.sobre), sobreEn: txt(d.sobreEn),
    fotoSobre: fotos([d.fotoSobre])[0] || null, whatsapp: txt(d.whatsapp), mail: txt(d.mail), instagram: txt(d.instagram), lugar: txt(d.lugar), formulario: d.formulario === true, actualizadoEn: txt(d.actualizadoEn)
  };
}
/* Un campo en el idioma pedido; sin traducción, el portugués. */
export const en = (o, campo, idioma) => (idioma === "en" && o[campo + "En"]) || o[campo] || "";

/* La dirección de una obra: título legible y el id al final, que es lo que
   manda. Si ella cambia el título, la dirección vieja sigue encontrando la obra. */
export const ficha = (o) => (o.titulo.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "obra") + "-" + o.id;
export const idDeFicha = (s) => String(s || "").split("-").pop();

/* La tinta dominante: junta los puntos oscuros o saturados por color parecido
   (el papel no cuenta) y prefiere el color al negro cuando hay de los dos. */
export function tinta(rgba) {
  const c = new Map();
  for (let i = 0; i < rgba.length; i += 4) {
    const [r, g, b] = [rgba[i], rgba[i + 1], rgba[i + 2]], max = Math.max(r, g, b), min = Math.min(r, g, b);
    if (min > 130 || (max > 150 && max - min < 45)) continue;
    const k = (r >> 5) << 6 | (g >> 5) << 3 | b >> 5, x = c.get(k) || [0, 0, 0, 0];
    x[0]++; x[1] += r; x[2] += g; x[3] += b; c.set(k, x);
  }
  let mejor = null, puntos = 0;
  for (const [n, r, g, b] of c.values()) { const max = Math.max(r, g, b) / n, min = Math.min(r, g, b) / n, p = n * (.35 + Math.min(1, (max - min) / 110)); if (p > puntos) { puntos = p; mejor = [r / n, g / n, b / n]; } }
  /* Una tinta casi sin color es negro de taco: el promedio la lava, se la devuelve a negra. */
  if (mejor && Math.max(...mejor) - Math.min(...mejor) < 8) mejor = [28, 27, 26];
  return mejor ? "#" + mejor.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("") : "#16181b";
}
/* ¿Sobre esta tinta se lee mejor el papel que el negro? */
export function esOscura(hex) {
  const l = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)), y = .2126 * l[0] + .7152 * l[1] + .0722 * l[2];
  return 1.0 / (y + .05) > (y + .05) / .058;
}

export const ordenar = (l) => [...l].sort((a, b) => a.orden - b.orden || (a.id < b.id ? -1 : 1));
export const porFecha = (l) => [...l].sort((a, b) => (b.fecha + b.creadoEn).localeCompare(a.fecha + a.creadoEn));
/* Una obra nueva entra primera: es lo último que hizo y lo que quiere mostrar. */
export const ordenPrimero = (l) => (l.length ? Math.min(...l.map((o) => o.orden)) - 10 : 0);
/* Los órdenes que cambian al mover una obra un lugar; null si no se puede. */
export function mover(lista, id, paso) {
  const l = ordenar(lista), i = l.findIndex((o) => o.id === id), j = i + paso;
  if (i < 0 || j < 0 || j >= l.length) return null;
  if (l[i].orden !== l[j].orden) return { [l[i].id]: l[j].orden, [l[j].id]: l[i].orden };
  [l[i], l[j]] = [l[j], l[i]];
  return Object.fromEntries(l.map((o, k) => [o.id, k * 10]));
}

export const medidas = (o, idioma) => (o.alto && o.ancho ? `${[o.alto, o.ancho].map((n) => (idioma === "en" ? String(n) : String(n).replace(".", ","))).join(" × ")} cm` : "");
/* «R$ 350,00» → { valor: 350, moneda: "BRL" }, para decírselo a los buscadores.
   Si no se entiende sin adivinar, null: en la página se ve igual lo que ella escribió. */
export function precio(s) {
  const m = String(s || "").trim().match(/^(R\$|US\$|USD|EUR|€)\s?(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{2}))?$/);
  return m ? { valor: Number(m[2].replace(/\./g, "") + (m[3] ? "." + m[3] : "")), moneda: { "R$": "BRL", "US$": "USD", USD: "USD", EUR: "EUR", "€": "EUR" }[m[1]] } : null;
}
/* «12,5» → 12.5; vacío → null; otra cosa → NaN (el panel avisa). */
export function numero(s) {
  s = String(s ?? "").trim().replace(",", ".");
  if (!s) return null;
  return /^\d+(\.\d+)?$/.test(s) && Number(s) > 0 ? Number(s) : NaN;
}

/* El número para wa.me, o "" si no se puede saber de qué país es: mejor sin
   botón que abriendo el chat de otra persona. Sin código de país se entienden
   dos: un celular de Uruguay (09x) y uno de Brasil con su DDD (11 9xxxx-xxxx). */
export function whatsapp(s) {
  const t = String(s || "").trim(); if (/[a-z@]/i.test(t)) return "";
  let d = t.replace(/\D/g, "");
  if (/^\+/.test(t)) return d.length >= 10 && d.length <= 15 ? d : "";
  if (/^09\d{7}$/.test(d)) return "598" + d.slice(1);
  if (/^5989\d{7}$/.test(d)) return d;
  if (/^55\d{2}9\d{8}$/.test(d)) return d;
  if (/^0?[1-9][1-9]9\d{8}$/.test(d)) return "55" + d.replace(/^0/, "");
  if (/^00/.test(d)) { d = d.slice(2); return d.length >= 10 && d.length <= 15 ? d : ""; }
  return "";
}
export function mail(s) { const m = String(s || "").match(/[^\s@<>"',;:?&]+@[^\s@<>"',;:?&]+\.[a-z]{2,}/i); return m ? m[0] : ""; }
export function instagram(s) {
  const m = String(s || "").trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/^@/, "").replace(/[/?].*$/, "");
  return /^[\w.]{1,30}$/.test(m) ? m : "";
}
export const enlaceWa = (n, texto) => `https://wa.me/${n}?text=${encodeURIComponent(texto || "")}`;
export const enlaceMail = (m, asunto, texto) => `mailto:${m}?subject=${encodeURIComponent(asunto || "")}&body=${encodeURIComponent(texto || "")}`;

const MESES = { pt: ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"],
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"] };
export function fecha(s, idioma = "pt") {
  const m = String(s || "").match(/^(\d{4})-(\d{2})-(\d{2})/), mes = m && MESES[idioma][m[2] - 1];
  return !mes ? "" : idioma === "en" ? `${mes} ${Number(m[3])}, ${m[1]}` : `${Number(m[3])} de ${mes} de ${m[1]}`;
}
export const hoy = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/* Qué falta en una consulta: "nombre", "contacto", "mensaje" o "" si está bien. */
export function faltaEnConsulta(c) {
  if (!txt(c.nombre)) return "nombre";
  if (!mail(c.contacto) && String(c.contacto || "").replace(/\D/g, "").length < 8) return "contacto";
  return txt(c.mensaje) ? "" : "mensaje";
}

/* Una huella corta de todo lo publicado: dice si una página armada quedó vieja. */
export function huellaDe(D) { const s = JSON.stringify(D); let a = 0x811c9dc5, b = 5381; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619) >>> 0; b = (Math.imul(b, 33) + c) >>> 0; } return a.toString(36) + b.toString(36); }
/* ¿Hace falta mirar la base? Sólo si la página tiene más de hora y media: con el
   armado de cada hora andando, nadie que visite gasta cupo. */
export const quedoVieja = (armado, ahora = Date.now()) => { const t = Date.parse(armado || ""); return !t || ahora - t > 90 * 60000; };

/* ── De la API REST de Firestore a un objeto común ── */
function valor(v) {
  if (!v) return null;
  if ("mapValue" in v) return campos(v.mapValue);
  if ("arrayValue" in v) return (v.arrayValue.values || []).map(valor);
  if ("integerValue" in v) return Number(v.integerValue);
  if ("nullValue" in v) return null;
  return Object.values(v)[0];
}
export const campos = (d) => Object.fromEntries(Object.entries((d && d.fields) || {}).map(([k, v]) => [k, valor(v)]));
