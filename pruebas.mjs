// pruebas.mjs — El banco. Sin npm, sin red, sin navegador:  node pruebas.mjs
// (Las reglas se prueban de verdad aparte: pruebas-reglas.mjs, con el emulador.)
import assert from "node:assert/strict";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import * as O from "./obra.js";
import * as V from "./vista.js";
import * as M from "./mensajes.js";
import * as Q from "./preguntas.js";
import { problema } from "./herramientas/preguntas.mjs";

const leer = (f) => fs.readFileSync(new URL("./" + f, import.meta.url), "utf8");
const todos = fs.readdirSync(new URL(".", import.meta.url));
const JS = todos.filter((f) => /\.m?js$/.test(f)), HTML = todos.filter((f) => f.endsWith(".html") && !f.startsWith("google"));
let bien = 0, mal = 0;
const prueba = (n, f) => { try { f(); bien++; console.log("  ✓ " + n); } catch (e) { mal++; console.log("  ✗ " + n + "\n      " + e.message); } };

prueba("todo el JavaScript abre como módulo, también el de los .html", () => {
  const ver = (t, n) => { try { execFileSync(process.execPath, ["--input-type=module", "--check"], { input: t, stdio: ["pipe", "pipe", "pipe"] }); } catch (e) { throw new Error(n + ": " + e.stderr); } };
  JS.forEach((f) => ver(leer(f), f));
  HTML.forEach((f) => [...leer(f).matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g)].forEach((m) => ver(m[1], f)));
});
const F1 = { id: "abcdefghij0123456789", w: 900, h: 1300, tinta: "#aa1100", sha: "a".repeat(64), original: "" };
const D = { sitio: O.sitio({ nombre: "Ejemplo", formulario: true, whatsapp: "11 91234-5678", sobre: "Texto", sobreEn: "Text" }), publicaciones: [O.publicacion("n1", { titulo: "Nota <b>", fecha: "2026-12-24" })],
  obras: [O.obra("ID1", { titulo: "Lá no \"sertão\"", fotos: [F1], publicada: true, tirada: "P.A. II", alto: 30.5, ancho: 20, descripcion: "Uma </script> obra" }), O.obra("ID2", { titulo: "Outra", fotos: [{ ...F1, tinta: "#f0d040" }], publicada: true })] };
const X = (idioma, raiz = "") => ({ D, idioma, raiz, base: "https://ejemplo.com/x/", selos: [{ id: "S1", tsaHora: "2026-12-24T17:00:00Z", manifiesto: "a".repeat(64) + "  x\n" }] });

prueba("una obra vacía o rota se lee sin romperse", () => {
  const o = O.obra("a", { fotos: "no", alto: "x", estado: "regalada", titulo: 3 });
  assert.deepEqual([o.titulo, o.alto, o.estado, o.publicada], ["Sem título", null, "", false]); assert.deepEqual(o.fotos, []); assert.equal(O.sitio(null).formulario, false);
  assert.equal(O.fotos([{ id: "../../x" }, { id: 'a" onerror="x' }]).length, 0); assert.equal(O.fotos([{ id: F1.id, tinta: "red;x" }])[0].tinta, "#16181b");
});
prueba("la dirección de una obra es legible y encuentra la obra aunque cambie el título", () => {
  assert.equal(O.ficha(D.obras[0]), "la-no-sertao-ID1"); assert.equal(O.idDeFicha("cualquier-cosa-ID1"), "ID1"); assert.equal(O.ficha({ titulo: "???", id: "Z" }), "obra-Z");
});
prueba("la tinta: el papel no cuenta y el color le gana al negro", () => {
  const px = (n, c) => Array(n).fill([...c, 255]).flat();
  assert.equal(O.tinta([...px(80, [240, 238, 230]), ...px(10, [20, 20, 20]), ...px(8, [200, 20, 10])]), "#c8140a"); assert.equal(O.tinta([...px(9, [240, 240, 240]), ...px(5, [30, 30, 30])]), "#1c1b1a"); assert.equal(O.tinta([]), "#16181b");
  assert.ok(O.esOscura("#aa1100")); assert.ok(!O.esOscura("#f0d040"));
});
prueba("buscadores: cada página trae su título, descripción, canónica, los dos idiomas y la obra en el HTML", () => {
  const l = V.paginas(D); assert.equal(l.length, 6); assert.deepEqual(l.map((x) => x[0]).slice(0, 2), ["index.html", "obra/la-no-sertao-ID1/index.html"]);
  const titulos = new Set();
  for (const [ruta, idioma, o] of l) {
    const h = V.pagina(X(idioma, "../"), o), url = "https://ejemplo.com/x/" + ruta.replace("index.html", "");
    assert.ok(h.includes(`<link rel="canonical" href="${url}">`), ruta); for (const g of ["pt-BR", "en", "x-default"]) assert.ok(h.includes(`hreflang="${g}" href="https://`), g);
    assert.match(h, /<meta name="description" content="[^"]{40,}"/); assert.equal((h.match(/<h1/g) || []).length, 1, ruta); assert.match(h, /max-image-preview:large/); titulos.add(idioma + h.match(/<title>(.*?)<\/title>/)[1]);
    assert.match(h, /<img src="\.\.\/fotos\/[^"]+" [^>]*alt="[^"]{5,}"/); assert.ok(h.startsWith("<!DOCTYPE html>") && h.includes(`<html lang="${idioma === "en" ? "en" : "pt-BR"}"`));
    const ld = JSON.parse(h.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]); assert.ok(ld["@graph"].some((n) => n["@type"] === "VisualArtwork")); assert.ok(!h.includes("Nota <b>"), "se escapa lo que ella escribe");
  }
  assert.equal(titulos.size, 6); const s = V.mapa(D, "https://ejemplo.com/x/"); assert.equal((s.match(/<loc>/g) || []).length, 6); assert.match(s, /<image:loc>https:\/\/ejemplo/);
});
prueba("inglés: usa la traducción si está y si no el portugués; los títulos no se traducen", () => {
  const h = V.pagina(X("en"), null); assert.ok(h.includes(">Text</p>")); assert.ok(h.includes("Lá no")); assert.equal(O.en({ a: "x", aEn: "" }, "a", "en"), "x");
  const claves = (o) => Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" ? claves(v).map((c) => k + "." + c) : [k])); assert.deepEqual(claves(V.T.pt), claves(V.T.en), "a un idioma le falta un texto");
});
prueba("la ficha muestra la fecha registrada sólo si el certificado nombra ESA foto", () => {
  assert.match(V.cuerpo(X("pt"), D.obras[0]), /Data registrada: 24 de dezembro de 2026/); assert.doesNotMatch(V.cuerpo({ ...X("pt"), selos: [] }, D.obras[0]), /Data registrada/);
});
prueba("ordenar y mover", () => {
  const l = [{ id: "a", orden: 0 }, { id: "b", orden: 10 }, { id: "c", orden: 10 }];
  assert.deepEqual(O.mover(l, "b", -1), { b: 0, a: 10 }); assert.equal(O.mover(l, "a", -1), null); assert.equal(O.mover(l, "c", 1), null);
  assert.deepEqual(O.mover(l, "c", -1), { a: 0, c: 10, b: 20 }); assert.equal(O.ordenPrimero(l), -10); assert.equal(O.ordenPrimero([]), 0);
});
prueba("medidas, números y fechas como los escribe una persona", () => {
  const o = { alto: 32.5, ancho: 20 }; assert.equal(O.medidas(o), "32,5 × 20 cm"); assert.equal(O.medidas(o, "en"), "32.5 × 20 cm"); assert.equal(O.medidas({ alto: 3 }), "");
  assert.equal(O.numero("32,5"), 32.5); assert.equal(O.numero(""), null); assert.ok(Number.isNaN(O.numero("30 cm"))); assert.ok(Number.isNaN(O.numero("0")));
  assert.equal(O.fecha("2026-12-24"), "24 de dezembro de 2026"); assert.equal(O.fecha("2026-12-24", "en"), "December 24, 2026"); assert.equal(O.fecha("mañana"), "");
});
prueba("contactos: nunca se arma un WhatsApp dudoso", () => {
  assert.equal(O.whatsapp("099 000 000"), "59899000000"); assert.equal(O.whatsapp("+54 9 11 0000 0000"), "5491100000000"); assert.equal(O.whatsapp("0054 9 11 0000 0000"), "5491100000000");
  assert.equal(O.whatsapp("(11) 91234-5678"), "5511912345678"); assert.equal(O.whatsapp("+55 11 91234-5678"), "5511912345678"); assert.equal(O.whatsapp("+1 213 912 3456"), "12139123456");
  for (const x of ["11 0000 0000", "a099000000@ejemplo.com", "", "2900 0000"]) assert.equal(O.whatsapp(x), "", x);
  assert.equal(O.mail("mi mail es a@ejemplo.com."), "a@ejemplo.com"); assert.equal(O.mail("a@b"), "");
  assert.equal(O.instagram("https://www.instagram.com/ejemplo/?x=1"), "ejemplo"); assert.equal(O.instagram("@ejemplo"), "ejemplo"); assert.equal(O.instagram("con espacios"), "");
});
prueba("una consulta incompleta dice qué falta", () => {
  const c = { nombre: "a", contacto: "099000000", mensaje: "hola" };
  assert.equal(O.faltaEnConsulta(c), ""); assert.equal(O.faltaEnConsulta({ ...c, contacto: "hola" }), "contacto"); assert.equal(O.faltaEnConsulta({ ...c, nombre: " " }), "nombre");
});
prueba("lo que contesta la base se desenvuelve entero", () => {
  assert.deepEqual(O.campos({ fields: { a: { stringValue: "x" }, n: { integerValue: "3" }, z: { nullValue: null }, l: { arrayValue: { values: [{ mapValue: { fields: { w: { doubleValue: 1.5 } } } }] } }, e: { arrayValue: {} } } }), { a: "x", n: 3, z: null, l: [{ w: 1.5 }], e: [] });
});
prueba("Firebase se toca sólo en firebase-init.js, y diferido; el sitio público no lo baja", () => {
  [...JS, ...HTML].filter((f) => !["firebase-init.js", "pruebas.mjs"].includes(f)).forEach((f) => assert.doesNotMatch(leer(f), /gstatic\.com\/firebasejs/, f));
  assert.doesNotMatch(leer("firebase-init.js"), /^import .*from/m); ["sitio.js", "publico.js"].forEach((f) => assert.doesNotMatch(leer(f), /cargarFirebase/, f));
});
prueba("las reglas: sin comodín, con sonda, y los campos de cada documento son los mismos que escribe el panel", () => {
  const r = leer("firestore.rules"), p = leer("panel.js");
  assert.doesNotMatch(r, /match \/\{document=\*\*\}/); assert.equal((r.match(/if true/g) || []).length, 3);
  assert.match(r, /if v == "v[\w.]+-[0-9a-f]{8}"/); assert.match(r, /"TU-UID-ACA"/); assert.doesNotMatch(r, /"[A-Za-z0-9]{28}"/);
  assert.match(r, /match \/fotos\/\{id\} \{\s+allow get: if true;/, "las fotos no se listan");
  for (const c of r.match(/function obraBien[\s\S]*?hasOnly\(\[([^\]]+)/)[1].match(/\w+/g)) assert.match(p, new RegExp(`\\b${c}[:,]`), "obra: " + c);
  assert.ok(r.includes(O.ESTADOS.map((e) => `"${e}"`).join(", ")), "los estados"); assert.ok(r.includes(`d.fotos.size() <= ${O.FOTOS_MAX}`));
});
prueba("buscadores: se presenta como galería, y a la venta sólo si ella puso «disponible» y un precio claro", () => {
  assert.deepEqual(O.precio("R$ 1.350,50"), { valor: 1350.5, moneda: "BRL" }); assert.deepEqual(O.precio("US$ 80"), { valor: 80, moneda: "USD" }); for (const p of ["", "consultar", "350", "R$ 3.5", "R$ 100 a 200"]) assert.equal(O.precio(p), null, p);
  const ld = (d, o) => JSON.parse(V.pagina({ ...X("pt"), D: d }, o).match(/ld\+json">(.*?)<\/script>/s)[1])["@graph"], con = (e, p) => { const o = { ...D.obras[0], estado: e, precio: p }; return ld({ ...D, obras: [o] }, o)[0].offers; };
  assert.equal(con("disponible", "R$ 350").priceCurrency, "BRL"); assert.equal(con("vendida", "R$ 350"), undefined); assert.equal(con("", "R$ 350"), undefined); assert.equal(con("disponible", "a combinar"), undefined);
  assert.ok(ld(D).some((n) => [].concat(n["@type"]).includes("ImageGallery") && n.mainEntity.numberOfItems === 2)); assert.match(V.pagina(X("pt")), /<title>Ejemplo · Galeria de xilogravuras<\/title>/);
  const o = O.obra("ID9", { titulo: "x", fotos: [F1], actualizadoEn: "2026-12-24T10:00:00Z" }); assert.match(V.mapa({ ...D, obras: [o] }, "https://e.com/"), /<lastmod>2026-12-24T10:00:00Z/);
});
prueba("una página armada sabe si quedó vieja, y no pregunta de más", () => {
  const h = V.pagina({ ...X("pt"), armado: "2026-12-24T10:00:00Z" }), t = Date.parse("2026-12-24T10:00:00Z"); assert.ok(h.includes(`data-huella="${O.huellaDe(D)}"`)); assert.ok(!O.quedoVieja("2026-12-24T10:00:00Z", t + 80 * 60000)); assert.ok(O.quedoVieja("2026-12-24T10:00:00Z", t + 91 * 60000));
  assert.equal(O.huellaDe(JSON.parse(JSON.stringify(D))), O.huellaDe(D)); assert.notEqual(O.huellaDe({ ...D, obras: [] }), O.huellaDe(D)); assert.match(h, /<body data-idioma="pt" data-raiz="" data-armado/);
});
prueba("la verificación de Google Search Console sigue publicada: si se saca, Mauro pierde el acceso", () => {
  const f = "google047245ae90cd3e2d.html"; assert.equal(leer(f), "google-site-verification: " + f); assert.ok(leer("gerar.mjs").includes(f));
});
prueba("las preguntas: se escapan, se cuentan las que esperan y nunca hay más de tres", () => {
  const l = [{ texto: "<b>¿A?", opciones: ["Sim"], estado: "abierta", orden: 2 }, { texto: "¿B?", estado: "abierta", respuesta: "x", orden: 1 }, { texto: "¿C?", estado: "cerrada" }].map((d, i) => Q.pregunta("p" + i, d));
  assert.deepEqual(Q.abiertas(l).map((p) => p.id), ["p1", "p0"]); assert.equal(Q.faltan(l), 1); assert.equal(Q.faltan(null), 0);
  const h = Q.lista(l, [], () => ""); assert.ok(!h.includes("<b>¿A") && h.includes("data-cambiar") && h.includes('data-op="0"') && !h.includes("¿C?")); assert.match(Q.lista(l, [], () => "", "p1"), /id="r-p1"/);
  assert.equal(problema({ id: "abc", texto: "¿?" }), ""); assert.ok(problema({ id: "a b", texto: "x" })); assert.ok(problema({ id: "abc", texto: "x", opciones: ["1", "2", "3", "4", "5"] }));
  assert.match(leer("mensajes.js"), /col: "preguntas"/); assert.match(leer("gerar.mjs"), /"preguntas\.js"/);
});
prueba("la guía para el chat de Camila: las partes existen y no ofrecen lo que se cuida aparte", () => {
  const g = leer("GUIA-PARA-TU-CHAT.md"), m = JSON.parse(leer("areas.json")); assert.equal(m.guia, "GUIA-PARA-TU-CHAT.md"); assert.ok(todos.includes(m.archivo)); assert.equal(new Set(m.areas.map((a) => a.id)).size, m.areas.length);
  const cuidados = ["firestore.rules", "firebase-init.js", "nucleo.js", "mensajes.js", "preguntas.js", "publico.js", "gerar.mjs"]; cuidados.forEach((f) => assert.ok(g.includes("`" + f + "`"), f));
  for (const a of m.areas) { assert.ok(a.titulo && a.que && a.probar, a.id); for (const f of a.archivos) { assert.ok(todos.includes(f), f); assert.ok(!cuidados.includes(f), f); } }
});
prueba("nada con forma de secreto ni datos personales", () => {
  for (const f of [...JS, ...HTML, "README.md", "CLAUDE.md", "GUIA-PARA-TU-CHAT.md", "areas.json"].filter((x) => x !== "pruebas.mjs")) {
    const t = leer(f); assert.doesNotMatch(t, /api_secret\s*[:=]|PRIVATE KEY/, f); assert.doesNotMatch(t, /[\w.]+@(gmail|hotmail|outlook|yahoo)\./i, f);
  }
});
prueba("la conversación: se escapa, los enlaces son sólo https y lo ajeno no se borra", () => {
  const l = [M.mensaje("b", { de: "x", deNombre: "Claude", texto: "<i>oi</i> javascript:x https://a.com/b.", creadoEn: 2000 }), M.mensaje("a", { de: "yo", deNombre: "Eu", texto: "", creadoEn: 1000, fotos: [{ id: "f1", w: 3, h: 2, mini: 'x" onerror="y' }, { id: "../x" }] })];
  assert.deepEqual(l[1].fotos, [{ id: "f1", w: 3, h: 2, mini: "" }]); const h = M.lista(l, "yo");
  assert.ok(h.indexOf('data-m="a"') < h.indexOf('data-m="b"')); assert.ok(h.includes("&lt;i&gt;oi") && h.includes('href="https://a.com/b"') && !h.includes('href="javascript')); assert.equal((h.match(/data-borrar/g) || []).length, 1);
  assert.equal(M.sinLeer(l, "yo", 0), 1); assert.equal(M.sinLeer(l, "yo", 2000), 0); assert.equal(M.limpiar(" a\r\n\n\n\nb  "), "a\n\nb"); assert.equal(M.limpiar("x".repeat(9000)).length, M.TEXTO_MAX);
  const hoy = new Date(2026, 11, 24, 9).getTime(); assert.deepEqual([hoy, hoy - 864e5, hoy - 5 * 864e5].map((x) => M.dia(x, hoy)), ["Hoje", "Ontem", "19 de dezembro"]);
});
prueba("la conversación: los campos y los topes son los de las reglas, y dice a la vista que Claude la lee", () => {
  const r = leer("firestore.rules"), m = leer("mensajes.js"), bloque = r.slice(r.indexOf("match /mensajes/"), r.indexOf("match /lecturas/"));
  for (const c of bloque.match(/hasOnly\(\[([^\]]+)/)[1].match(/\w+/g)) assert.match(m, new RegExp(`\\b${c}:`), c);
  assert.ok(bloque.includes(`texto(request.resource.data.texto, ${M.TEXTO_MAX})`) && bloque.includes(`fotos.size() <= ${M.FOTOS_MAX}`) && bloque.includes(`datos.size() <= ${M.FOTO_PESO}`)); assert.match(m, /O Claude, a inteligência artificial[^<]*também lê esta conversa/);
  assert.match(m, /capture="environment"/); for (const x of M.vigilancia({}, "u", "s").mirar) assert.match(r, new RegExp(`match /${x.col}/`));
});
prueba("se publica todo lo que el panel necesita", () => {
  const g = leer("gerar.mjs").match(/for \(const f of \[([^\]]+)\]/)[1]; const ver = (f, visto = new Set()) => { if (visto.has(f)) return visto; visto.add(f); [...leer(f).matchAll(/from "\.\/([\w.-]+)"/g)].forEach((m) => ver(m[1], visto)); return visto; };
  for (const f of ["panel.html", ...ver("panel.js"), ...ver("sitio.js")]) assert.ok(g.includes(`"${f}"`), f);
});
prueba("el archivo que publica el sitio no tiene un renglón que YAML no entienda", () => {
  let bloque = -1;   // adentro de «run: |» va cualquier cosa
  leer(".github/workflows/pages.yml").split("\n").forEach((r, i) => {
    const sangria = r.search(/\S/); if (sangria < 0) return; if (bloque >= 0 && sangria > bloque) return; bloque = -1;
    if (/:\s*\|\s*$/.test(r)) { bloque = sangria; return; } if (/^\s*#/.test(r)) return;
    const v = r.match(/^\s*(?:- )?[\w-]+:\s+(.*)$/); if (v && !/^["'\[{]/.test(v[1])) assert.doesNotMatch(v[1], /:\s/, `renglón ${i + 1}: «: » suelto en un valor`);
  });
});
prueba("elegir una foto son dos botones: cámara y archivos", () => { const n = leer("nucleo.js"); assert.match(n, /capture="environment"/); assert.match(n, /Escolher do telefone/); });
prueba("el panel y el diagnóstico no van a los buscadores", () => ["panel.html", "diagnostico.html", "404.html"].forEach((f) => assert.match(leer(f), /noindex/, f)));
prueba("cada archivo lleva su sello, y el de adentro coincide", () => {
  for (const f of [...JS.filter((x) => !x.startsWith("pruebas")), ...HTML, "sitio.css", "panel.css"]) assert.match(leer(f), /Sello:\s*[a-z]+-\d+/, f);
  for (const f of JS.filter((x) => !x.startsWith("pruebas"))) { const t = leer(f); assert.equal(t.match(/VERSION = "([^"]+)"/)[1], t.match(/Sello:\s*([a-z]+-\d+)/)[1], f); }
});
console.log(`\n  ${bien} pasaron, ${mal} fallaron`);
process.exit(mal ? 1 : 0);
