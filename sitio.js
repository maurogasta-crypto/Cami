// ─────────────────────────────────────────────────────────────────────────────
// sitio.js — Lo que se mueve en el sitio público. Sello: sitio-2 (24-dic-2026)
//
// Las páginas ya vienen armadas (gerar.mjs) y se leen sin esto. Acá: la foto en
// grande, el formulario, y dibujar en el momento lo que todavía no se armó:
// con `?fresco` (el botón «Ver o site» del panel) o en una dirección nueva (404).
// ─────────────────────────────────────────────────────────────────────────────
import * as O from "./obra.js";
import * as V from "./vista.js";
import { traerTodo, traerFoto, enviarConsulta } from "./publico.js";

export const VERSION = "sitio-2";
const B = document.body, $ = (id) => document.getElementById(id);
let idioma = B.dataset.idioma || "pt", raiz = B.dataset.raiz || "";

/* ── Una foto que todavía no tiene archivo se trae de la base ── */
const traidas = new Map();
const deLaBase = (id, tam) => { const k = id + tam; if (!traidas.has(k)) traidas.set(k, traerFoto(id, tam).then((b) => (b ? "data:image/jpeg;base64," + b : ""))); return traidas.get(k); };
async function rescatar(img) {
  if (!img.dataset.foto || img.dataset.rescate) return; img.dataset.rescate = "1";
  const u = await deLaBase(img.dataset.foto, img.dataset.tam || "m").catch(() => ""); if (u) { img.removeAttribute("srcset"); img.src = u; }
}
document.addEventListener("error", (e) => { if (e.target.tagName === "IMG") rescatar(e.target); }, true);
const revisar = () => document.querySelectorAll("img[data-foto]").forEach((i) => { if (i.complete && !i.naturalWidth && i.currentSrc) rescatar(i); });

/* ── La foto en grande ── */
let visor = null;
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-ver]"); if (!b) return;
  const t = V.T[idioma], l = [...document.querySelectorAll("[data-ver]")].filter((x) => x.closest("article, main.ficha") === b.closest("article, main.ficha")).map((x) => [x.dataset.ver, x.querySelector("img").alt]);
  let i = l.findIndex((x) => x[0] === b.dataset.ver);
  visor = document.createElement("dialog"); visor.className = "visor"; visor.setAttribute("aria-label", l[i][1]);
  const pintar = () => {
    visor.innerHTML = `<img src="${raiz}fotos/${l[i][0]}_g.jpg" data-foto="${l[i][0]}" data-tam="g" alt="${V.esc(l[i][1])}"><button class="cerrar" aria-label="${t.cerrar}">×</button>${l.length > 1 ? `<button class="ant" aria-label="${t.ant}">‹</button><button class="sig" aria-label="${t.sig}">›</button>` : ""}`;
    visor.querySelector(".cerrar").onclick = visor.querySelector("img").onclick = () => history.back();
    const pasar = (k) => () => { i = (i + k + l.length) % l.length; pintar(); };
    if (l.length > 1) { visor.querySelector(".ant").onclick = pasar(-1); visor.querySelector(".sig").onclick = pasar(1); }
  };
  pintar(); B.append(visor); visor.showModal(); visor.oncancel = (ev) => { ev.preventDefault(); history.back(); };
  history.pushState({ visor: 1 }, "");   // el Atrás del teléfono cierra la foto, no la página
});
addEventListener("popstate", () => { if (visor) { visor.close(); visor.remove(); visor = null; } });

/* ── El formulario ── */
function formulario() {
  const form = $("form"), t = V.T[idioma], m = document.querySelector("main.ficha"); if (!form) return;
  let obra = m ? { id: m.dataset.obra, titulo: m.dataset.titulo } : { id: "", titulo: "" };
  if ($("porObra")) $("porObra").querySelector("button").onclick = () => { obra = { id: "", titulo: "" }; $("porObra").remove(); };
  form.onsubmit = async (e) => {
    e.preventDefault();
    const c = { nombre: $("cNombre").value, contacto: $("cContacto").value, mensaje: $("cMensaje").value, obraId: obra.id, obraTitulo: obra.titulo }, falta = O.faltaEnConsulta(c);
    $("cDicho").textContent = falta ? t.falta[falta] : ""; if (falta) return;
    const gracias = () => { form.innerHTML = `<h3>${t.llego}</h3><p>${t.respuesta} ${V.esc(c.contacto.trim())}.</p>`; };
    if ($("cWeb").value) return gracias();   // lo llenó un robot: no se guarda nada
    $("cEnviar").disabled = true; $("cDicho").textContent = t.enviando;
    try { await enviarConsulta(c); gracias(); }
    catch (err) { $("cEnviar").disabled = false; $("cDicho").textContent = err.estado === 403 ? t.cerrado : t.fallo; }
  };
}

/* ── Dibujar en el momento ── */
async function dibujar() {
  if (B.dataset.vacia != null) {   // la página 404: la dirección dice qué se pidió
    const p = location.pathname.split("/"); raiz = location.hostname.endsWith("github.io") ? `/${p[1]}/` : "/";
    const r = location.pathname.startsWith(raiz) ? location.pathname.slice(raiz.length) : ""; if (/^en(\/|$)/.test(r)) idioma = "en";
    B.dataset.pedida = r.replace(/^en\/?/, "");
  }
  const t = V.T[idioma], nota = (h, p, b = "") => { B.innerHTML = `<main class="hoja aviso"><h1>${h}</h1><p>${p}</p>${b}</main>`; };
  let D; try { D = await traerTodo(); }
  catch (e) { return e.estado === 403 ? nota(t.vacio, t.preparando) : nota(t.sinSenal, "", `<button class="boton" onclick="location.reload()">${t.reintentar}</button>`); }
  const x = { D, idioma, raiz, base: "", selos: [] }, pedida = B.dataset.pedida || "", en = document.querySelector("main.ficha");
  const id = en ? en.dataset.obra : O.idDeFicha((pedida.match(/^obra\/([^/]+)/) || [])[1]), o = id ? D.obras.find((w) => w.id === id) : null;
  if (id ? !o : pedida && pedida !== "index.html") return nota(t.noesta, `<a href="${raiz}${idioma === "en" ? "en/" : ""}">${t.todas}</a>`);
  document.documentElement.lang = t.html; document.title = V.tituloDe(x, o); B.innerHTML = V.cuerpo(x, o);
  /* Lo recién publicado se sigue viendo al pasar de una página a otra. */
  if (new URLSearchParams(location.search).has("fresco")) document.querySelectorAll("a[href]").forEach((a) => { const h = a.getAttribute("href"); if (!/^(https?:|mailto:|#)/.test(h) && !h.includes("panel.html")) a.setAttribute("href", h.replace(/(#.*)?$/, (f) => "?fresco" + f)); });
}
if (B.dataset.vacia != null || new URLSearchParams(location.search).has("fresco")) await dibujar();
formulario(); revisar(); addEventListener("load", revisar);
if (location.hash && $(location.hash.slice(1)) && B.dataset.vacia != null) $(location.hash.slice(1)).scrollIntoView();
