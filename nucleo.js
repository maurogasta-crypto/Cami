// ─────────────────────────────────────────────────────────────────────────────
// nucleo.js — Lo que comparten las pantallas de adentro: errores y fotos.
// Sello: nucleo-2 (24-dic-2026)
//
// El panel habla PORTUGUÉS (Camila), así que las causas de los errores están acá
// y no en `errores.js` del ecosistema. El ojo 👁 de las contraseñas sí es el
// común (repo `datos`), diferido y con catch.
//
// LAS FOTOS VIVEN EN LA BASE, en tres tamaños (fotos/{id}_p, _m, _g), y gerar.mjs
// las saca como archivos. Así lo publicado es, byte por byte, lo que se sella con
// la fecha; un servicio de imágenes las reescribiría y la huella no coincidiría.
// ─────────────────────────────────────────────────────────────────────────────
import * as F from "./firebase-init.js";
import { TAMANOS, FOTO_PESO, tinta } from "./obra.js";
import { traerFoto } from "./publico.js";

export const VERSION = "nucleo-2";
export const DATOS = "https://maurogasta-crypto.github.io/datos/";
import(DATOS + "ojos.js").catch(() => {});

const CAUSAS = {
  "permission-denied": "A base não deixou fazer isso. Pode ser que sua conta não tenha permissão. Avise o Mauro.",
  "sdk-no-baja": "Não foi possível abrir a conexão. Costuma ser falta de sinal: tente de novo daqui a pouco.",
  "unavailable": "Sem conexão. Tente de novo com sinal melhor.",
  "resource-exhausted": "O limite gratuito de hoje acabou. Volta a funcionar amanhã.",
  "auth/invalid-credential": "O e-mail ou a senha não conferem.",
  "auth/invalid-email": "Esse e-mail está escrito errado.",
  "auth/weak-password": "A senha precisa de pelo menos 6 letras ou números.",
  "auth/too-many-requests": "Muitas tentativas seguidas. Espere um pouco e tente de novo.",
  "auth/network-request-failed": "Sem conexão. Tente de novo com sinal melhor.",
  "auth/user-disabled": "Essa conta está desativada."
};
export function explicar(e) { const c = e && e.code; return CAUSAS[c] ? CAUSAS[c] + " · " + c : (e && (e.message || e.code)) || String(e || "Erro desconhecido"); }
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* Una foto recién subida todavía no tiene archivo en el sitio: se trae de la base. */
document.addEventListener("error", async (e) => {
  const i = e.target; if (i.tagName !== "IMG" || !i.dataset.foto || i.dataset.rescate) return; i.dataset.rescate = "1";
  const b = await traerFoto(i.dataset.foto, "p").catch(() => null); if (b) i.src = "data:image/jpeg;base64," + b;
}, true);
export const miniatura = (f) => `src="fotos/${esc(f.id)}_p.jpg" data-foto="${esc(f.id)}"`;

const huella = async (bytes) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), (b) => b.toString(16).padStart(2, "0")).join("");
const tieneExif = (b) => { const s = b.subarray(0, 65536); for (let i = 0; i < s.length - 4; i++) if (s[i] === 0x45 && s[i + 1] === 0x78 && s[i + 2] === 0x69 && s[i + 3] === 0x66) return true; return false; };

/* Prepara y sube UNA foto. No se toca el color ni se recorta: sólo se achica. */
export async function subir(file, avance = () => {}) {
  const crudo = new Uint8Array(await file.arrayBuffer()); let img;
  try { img = await createImageBitmap(file); } catch { throw new Error(`Não foi possível abrir “${file.name}”. Tente com uma foto JPG ou PNG, ou tire outra com a câmera.`); }
  const lienzo = (lado) => {
    const k = Math.min(1, lado / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = "high"; x.drawImage(img, 0, 0, c.width, c.height); return c;
  };
  const jpg = async (c, q) => { const b = await new Promise((ok) => c.toBlob(ok, "image/jpeg", q)); if (!b) throw new Error(`Não foi possível preparar “${file.name}”.`); return new Uint8Array(await b.arrayBuffer()); };
  const listas = {}, w = img.width, h = img.height, k = Math.min(1, TAMANOS.g / Math.max(w, h));
  /* Si ya viene en JPG, chica y sin datos ocultos (la ubicación viaja ahí), se
     publica el archivo tal cual. Si no, se rehace con la mejor calidad que entre. */
  if (file.type === "image/jpeg" && k === 1 && crudo.length <= FOTO_PESO && !tieneExif(crudo)) listas.g = crudo;
  else { const c = lienzo(TAMANOS.g); for (const q of [.93, .88, .82, .75, .65, .5]) { listas.g = await jpg(c, q); if (listas.g.length <= FOTO_PESO) break; } }
  listas.m = await jpg(lienzo(TAMANOS.m), .84); listas.p = await jpg(lienzo(TAMANOS.p), .8);
  const chico = lienzo(160), color = tinta(chico.getContext("2d").getImageData(0, 0, chico.width, chico.height).data); img.close();
  const id = F.doc(F.collection(F.db, "fotos")).id; let n = 0;
  for (const t of ["g", "m", "p"]) { await F.setDoc(F.doc(F.db, "fotos", `${id}_${t}`), { datos: F.Bytes.fromUint8Array(listas[t]), creadoEn: F.serverTimestamp() }); avance(++n / 3); }
  return { id, w: Math.round(w * k), h: Math.round(h * k), tinta: color, sha: await huella(listas.g), original: await huella(crudo) };
}

/* El cuadro de fotos de un formulario. Se suben recién al GUARDAR (si se
   arrepiente no queda nada suelto), y la que ya subió no se vuelve a subir. */
export function cuadroDeFotos(caja, iniciales, { max, alCambiar = () => {} }) {
  let l = iniciales.map((f) => ({ ...f }));
  const pintar = () => {
    caja.innerHTML = `${l.length ? `<div class="fotos">${l.map((f, i) => `<figure>
        <img ${f.local ? `src="${f.local}"` : miniatura(f)} alt="Foto ${i + 1}">${!i && max > 1 ? `<figcaption>Principal</figcaption>` : ""}${f.avance != null ? `<progress max="1" value="${f.avance}"></progress>` : ""}
        <div class="acc">${max > 1 ? `<button type="button" data-f="ant" data-i="${i}" aria-label="Mover para antes"${i ? "" : " disabled"}>◀</button><button type="button" data-f="sig" data-i="${i}" aria-label="Mover para depois"${i < l.length - 1 ? "" : " disabled"}>▶</button>` : ""}<button type="button" data-f="no" data-i="${i}" aria-label="Tirar a foto">✕</button></div></figure>`).join("")}</div>` : ""}
      ${l.length < max ? `<div class="elegir"><label class="b2">📷 Tirar uma foto<input type="file" accept="image/*" capture="environment"></label>
          <label class="b2">🖼 Escolher do telefone<input type="file" accept="image/*"${max > 1 ? " multiple" : ""}></label></div>` : ""}`;
    caja.querySelectorAll("input").forEach((x) => { x.onchange = () => {
      for (const file of [...x.files].slice(0, max - l.length)) l.push({ file, local: URL.createObjectURL(file) });
      alCambiar(); pintar();
    }; });
  };
  caja.onclick = (e) => {
    const b = e.target.closest("[data-f]"); if (!b) return;
    const i = Number(b.dataset.i), k = { ant: i - 1, sig: i + 1 }[b.dataset.f];
    if (k == null) { if (l[i].local) URL.revokeObjectURL(l[i].local); l.splice(i, 1); } else [l[i], l[k]] = [l[k], l[i]];
    alCambiar(); pintar();
  };
  pintar();
  return {
    cuantas: () => l.length,
    async guardar() {
      for (const f of l.filter((x) => !x.id)) {
        f.avance = 0; pintar();
        try { Object.assign(f, await subir(f.file, (p) => { f.avance = p; const b = caja.querySelector("progress"); if (b) b.value = p; })); }
        finally { f.avance = null; pintar(); }
      }
      return l.map(({ id, w, h, tinta: t, sha, original }) => ({ id, w, h, tinta: t, sha, original }));
    }
  };
}
