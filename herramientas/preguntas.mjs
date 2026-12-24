// ─────────────────────────────────────────────────────────────────────────────
// herramientas/preguntas.mjs — Las preguntas para Kamilly, en su panel. preguntar-1 (24-dic-2026)
//
//   node herramientas/preguntas.mjs                     las que hay y qué contestó
//   node herramientas/preguntas.mjs poner <archivo.json>   { id, texto, porQue?, opciones?, obras?, orden? } o una lista
//   node herramientas/preguntas.mjs cerrar <id>         cuando lo contestado YA está hecho (queda guardada)
//
// CADA VEZ QUE CORRE EL CHAT: mirar, hacer lo contestado, cerrar, y poner las que
// sigan. En portugués, una decisión por pregunta, sin palabras técnicas, y nunca
// más de tres abiertas. Una respuesta es de ella: sobre su obra y sus textos vale
// como pedido; lo que toque reglas, plata o cuentas se habla antes con Mauro.
// ─────────────────────────────────────────────────────────────────────────────
import fs from "node:fs";
import crypto from "node:crypto";
import { D, entrar, enCampos, correr } from "./agente.mjs";
export const TOPE = 3;
export function problema(p) {
  if (!/^[a-z0-9-]{3,40}$/.test(p.id || "")) return "falta un id corto (letras, números y guiones)";
  if (!p.texto || p.texto.length > 300) return "la pregunta va en 1 a 300 letras";
  if ((p.porQue || "").length > 400) return "el porqué va en hasta 400 letras";
  if ((p.opciones || []).length > 4 || (p.opciones || []).some((o) => !o || o.length > 120)) return "hasta 4 opciones de hasta 120 letras";
  return (p.obras || []).length > 6 ? "hasta 6 obras" : "";
}
if (process.argv[1] && import.meta.url.endsWith("/" + process.argv[1].split("/").pop())) correr(async () => {
  const [orden, que] = process.argv.slice(2), A = await entrar(), l = (await A.listar("preguntas")).sort((a, b) => a.orden - b.orden), vivas = l.filter((p) => p.estado === "abierta");
  if (orden === "poner") {
    const nuevas = [].concat(JSON.parse(fs.readFileSync(que, "utf8"))); for (const p of nuevas) { const x = problema(p); if (x) throw new Error(`${p.id}: ${x}`); if (l.some((y) => y.id === p.id)) throw new Error(`${p.id}: ya existe`); }
    if (vivas.length + nuevas.length > TOPE) throw new Error(`quedarían ${vivas.length + nuevas.length} abiertas; el tope es ${TOPE}`);
    await A.escribir(nuevas.map((p, i) => ({ update: { name: `${D}/preguntas/${p.id}`, fields: enCampos({ de: A.uid, texto: p.texto, porQue: p.porQue || "", opciones: p.opciones || [], obras: p.obras || [], orden: p.orden ?? l.length + i, estado: "abierta", respuesta: "", respondidaPor: "", respondidaEn: null }) },
      updateTransforms: [{ fieldPath: "creadoEn", setToServerValue: "REQUEST_TIME" }], currentDocument: { exists: false } })));
    console.log(`✓ ${nuevas.length} pregunta(s) en su panel.`);
  } else if (orden === "cerrar") {
    if (!vivas.some((p) => p.id === que)) throw new Error("no hay una abierta con ese id");
    await A.escribir([{ update: { name: `${D}/preguntas/${que}`, fields: enCampos({ estado: "cerrada" }) }, updateMask: { fieldPaths: ["estado"] }, currentDocument: { exists: true } }]); console.log("✓ cerrada " + que);
  } else console.log(l.length ? l.map((p) => `${p.estado === "abierta" ? (p.respuesta ? "● CONTESTADA" : "○ esperando") : "  cerrada"} · ${p.id} · ${p.texto}${p.respuesta ? `\n      → ${p.respuesta}` : ""}`).join("\n") : "No hay preguntas.");
});
