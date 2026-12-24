// ─────────────────────────────────────────────────────────────────────────────
// preguntas.js — Las decisiones del sitio que le tocan a Kamilly, en su panel y
// en su app. Sello: preguntas-1 (24-dic-2026)
//
// Mauro, 24-dic-2026: ella va definiendo cómo evoluciona el sitio y «tendrá en su
// interfaz de la APK de administración las preguntas que correspondan a estas
// decisiones actualizadas cada vez que corra el chat, y que ella pueda responder
// desde ahí en vez de desde el panel».
//
// Las pone y las cierra el agente (herramientas/preguntas.mjs); las contesta quien
// administra, y puede cambiar la respuesta mientras siga abierta. Hasta TRES
// abiertas a la vez, en una oración y con sus palabras.
//
//   preguntas/{id}  texto, porQue, opciones [hasta 4], obras [ids, para mostrarlas],
//                   orden, estado (abierta | cerrada), creadoEn,
//                   respuesta, respondidaPor, respondidaEn
// ─────────────────────────────────────────────────────────────────────────────
import { esc } from "./mensajes.js";
export const VERSION = "preguntas-1";
export const RESPUESTA_MAX = 2000;

const txt = (v) => (typeof v === "string" ? v.trim() : ""), textos = (l) => (Array.isArray(l) ? l.map(txt).filter(Boolean) : []);
export const pregunta = (id, d = {}) => ({ id, texto: txt(d.texto), porQue: txt(d.porQue), opciones: textos(d.opciones).slice(0, 4), obras: textos(d.obras).slice(0, 6), orden: Number(d.orden) || 0, abierta: d.estado === "abierta", respuesta: txt(d.respuesta) });
export const abiertas = (l) => (l || []).filter((p) => p.abierta && p.texto).sort((a, b) => a.orden - b.orden || (a.id < b.id ? -1 : 1));
export const faltan = (l) => abiertas(l).filter((p) => !p.respuesta).length;
export const cartel = (n) => (n === 1 ? "Uma pergunta espera por você" : `${n} perguntas esperam por você`);

/* `cambiando`: el id de la que se está volviendo a contestar. */
export function lista(l, obras, miniatura, cambiando = "") {
  const a = abiertas(l); if (!a.length) return `<p>Nenhuma pergunta por agora. Quando houver uma decisão que seja sua, ela aparece aqui.</p>`;
  return a.map((p) => {
    const fotos = p.obras.map((id) => (obras || []).find((o) => o.id === id)).filter((o) => o && o.fotos[0]), hecha = p.respuesta && cambiando !== p.id;
    return `<section class="pregunta" data-p="${esc(p.id)}"><h3>${esc(p.texto)}</h3>${p.porQue ? `<p class="gris">${esc(p.porQue)}</p>` : ""}
      ${fotos.length ? `<div class="pFotos">${fotos.map((o) => `<img ${miniatura(o.fotos[0])} alt="${esc(o.titulo)}">`).join("")}</div>` : ""}
      ${hecha ? `<p class="pHecha"><b>Sua resposta:</b> ${esc(p.respuesta)}</p><button class="enlace" data-cambiar>Mudar a resposta</button>`
        : `${p.opciones.length ? `<div class="pOpciones">${p.opciones.map((o, i) => `<button class="b2" data-op="${i}">${esc(o)}</button>`).join("")}</div>` : ""}
      <label class="campo">${p.opciones.length ? "Ou responda com suas palavras" : "Sua resposta"}<textarea id="r-${esc(p.id)}" maxlength="${RESPUESTA_MAX}" rows="3">${esc(p.respuesta)}</textarea></label><button class="b" data-mandar>Responder</button>`}</section>`;
  }).join("");
}
