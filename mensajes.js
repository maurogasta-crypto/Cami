// ─────────────────────────────────────────────────────────────────────────────
// mensajes.js — La conversación entre quienes administran el sitio y Claude.
// Sello: mensajes-2 (24-dic-2026)
//
// Mauro, 24-dic-2026: «que pueda recibir mensajes como en BandoMaps conmigo y
// mis chats tengan acceso a esas conversaciones con la posibilidad de cargar
// imágenes». Una sola conversación: Camila, Mauro y el agente, que firma
// «Claude» y la lee con `herramientas/conversa.mjs`. La pantalla lo dice a la
// vista, y eso no se saca. Las consultas de los clientes van aparte.
//
// Las fotos de un mensaje son PRIVADAS (mensajesFotos), no van a `fotos`, que
// la lee cualquiera. El mensaje lleva una miniatura y la grande se baja al tocarla.
//
// CUPO (10 personas, 40 mensajes por día cada una): unas 1.000 escrituras y
// 9.000 lecturas por día. Una foto pesa hasta 700 KB: entran unas 1.400 en el GB.
// Las cuentas de acá no tocan la pantalla ni la base: las prueba pruebas.mjs.
// ─────────────────────────────────────────────────────────────────────────────
export const VERSION = "mensajes-2";
export const TEXTO_MAX = 4000, FOTOS_MAX = 4, FOTO_PESO = 700000, LADO = 2000, MINI = 260, ULTIMOS = 60;

export const limpiar = (t) => String(t ?? "").replace(/\r\n?/g, "\n").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, TEXTO_MAX);
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
/* Primero se escapa y después se arman los enlaces, sólo https. */
export const conEnlaces = (t) => esc(t).replace(/https:\/\/[^\s<]+[^\s<.,;:!?)]/g, (u) => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`);
const ms = (t) => (t && t.toMillis ? t.toMillis() : Number(t) || 0);

/* Un documento de la base, leído con desconfianza. */
export function mensaje(id, d) {
  const l = Array.isArray(d.fotos) ? d.fotos : [];
  return { id, de: String(d.de || ""), nombre: String(d.deNombre || "—"), texto: String(d.texto || ""), en: ms(d.creadoEn),
    fotos: l.filter((f) => f && /^[A-Za-z0-9]{1,40}$/.test(f.id)).slice(0, FOTOS_MAX).map((f) => ({ id: f.id, w: Number(f.w) || 1, h: Number(f.h) || 1, mini: /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(f.mini) ? f.mini : "" })) };
}
export const ordenar = (l) => [...l].sort((a, b) => a.en - b.en);
export const sinLeer = (l, yo, hasta) => l.filter((m) => m.de !== yo && m.en > hasta).length;
export function dia(en, ahora = Date.now()) {
  const c = (x) => { const d = new Date(x); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); }, n = Math.round((c(ahora) - c(en)) / 864e5);
  return n === 0 ? "Hoje" : n === 1 ? "Ontem" : new Date(en).toLocaleDateString("pt-BR", { day: "numeric", month: "long", ...(n > 300 ? { year: "numeric" } : {}) });
}
const hora = (en) => new Date(en).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

export function lista(mensajes, yo, ahora = Date.now()) {
  let antes = "";
  return ordenar(mensajes).map((m) => {
    const d = dia(m.en, ahora), corte = d !== antes ? `<li class="dia">${esc(d)}</li>` : ""; antes = d;
    const mio = m.de === yo;
    return `${corte}<li class="msj${mio ? " mio" : ""}" data-m="${esc(m.id)}">${mio ? "" : `<b>${esc(m.nombre)}</b>`}
      ${m.fotos.length ? `<div class="msjFotos">${m.fotos.map((f) => `<button data-ver="${esc(f.id)}" aria-label="Abrir a foto">${f.mini ? `<img src="${esc(f.mini)}" width="${f.w}" height="${f.h}" alt="">` : "📷 Foto"}</button>`).join("")}</div>` : ""}
      ${m.texto ? `<p>${conEnlaces(m.texto)}</p>` : ""}<small>${hora(m.en)}${mio ? ` <button class="msjX" data-borrar="${esc(m.id)}" aria-label="Apagar esta mensagem">Apagar</button>` : ""}</small></li>`;
  }).join("");
}

/* Lo que la app de Android tiene que mirar con el panel cerrado (Vigia.java de
   cami-apk). La página pone los textos: así cambian sin rehacer la app. */
export const vigilancia = (C, uid, sesion) => ({ proyecto: C.projectId, clave: C.apiKey, yo: uid, sesion, mirar: [
  { col: "mensajes", hora: "creadoEn", titulo: "{deNombre}", texto: "{texto}", vacio: "📷 Foto", ruta: "panel.html#conversa" },
  { col: "consultas", hora: "creadoEn", titulo: "Consulta nova no site", texto: "{nombre} escreveu para você.", vacio: "", ruta: "panel.html#consultas" },
  { col: "preguntas", hora: "creadoEn", titulo: "Uma pergunta para você", texto: "{texto}", vacio: "", ruta: "panel.html#perguntas" }
] });

/* ── Lo que sigue usa la pantalla ── */
async function preparar(file) {
  let img; try { img = await createImageBitmap(file); } catch { throw new Error(`Não foi possível abrir “${file.name}”. Tente com uma foto JPG ou PNG.`); }
  const lienzo = (lado) => { const k = Math.min(1, lado / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k)); const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = "high"; x.drawImage(img, 0, 0, c.width, c.height); return c; };
  const c = lienzo(LADO); let b = null;
  for (const q of [.88, .8, .7, .55, .4]) { b = await new Promise((ok) => c.toBlob(ok, "image/jpeg", q)); if (b && b.size <= FOTO_PESO) break; }
  if (!b || b.size > FOTO_PESO) throw new Error(`Não foi possível preparar “${file.name}”.`);
  const mini = lienzo(MINI).toDataURL("image/jpeg", .72); img.close();
  return { bytes: new Uint8Array(await b.arrayBuffer()), w: c.width, h: c.height, mini };
}

/* El borrador sobrevive a cambiar de pestaña; se pierde al salir de la cuenta. */
let texto = "", fotos = [], mandando = false;
export function olvidar() { texto = ""; fotos = []; mandando = false; }
export const pendiente = () => mandando || !!texto.trim() || !!fotos.length;

/* Dibuja la conversación en `caja`. Devuelve { refrescar }: con un mensaje nuevo
   se rehace sólo la lista, y lo que se está escribiendo no se toca. */
export function abrir(caja, { F, yo, traer, fallo, aviso, verFoto }) {
  caja.innerHTML = `<h2>Conversa</h2><p class="gris">Aqui falam as pessoas que cuidam do site. O Claude, a inteligência artificial que ajuda a fazer o site, também lê esta conversa e às vezes responde. Os clientes não veem nada disto.</p>
    <ul class="conversa" id="mLista" aria-live="polite"></ul>
    <form class="redactar" id="mForm"><div id="mFotos" class="msjFotos"></div><textarea id="mTexto" rows="2" maxlength="${TEXTO_MAX}" aria-label="Sua mensagem" placeholder="Escreva uma mensagem"></textarea>
      <div class="fila"><label class="b2">📷 Foto<input type="file" accept="image/*" capture="environment" id="mCamara"></label><label class="b2">🖼 Galeria<input type="file" accept="image/*" multiple id="mGaleria"></label><button class="b" id="mMandar">Enviar</button></div></form>`;
  const $ = (id) => caja.querySelector("#" + id), t = $("mTexto"); t.value = texto; let vistos = -1;
  const pintarFotos = () => { $("mFotos").innerHTML = fotos.map((f, i) => `<button type="button" data-i="${i}" aria-label="Tirar esta foto"><img src="${f.mini}" alt=""><span aria-hidden="true">✕</span></button>`).join(""); };
  const estado = () => { $("mMandar").disabled = mandando; $("mMandar").textContent = mandando ? "Enviando…" : "Enviar"; };
  t.oninput = () => { texto = t.value; };
  $("mFotos").onclick = (e) => { const b = e.target.closest("[data-i]"); if (b && !mandando) { fotos.splice(Number(b.dataset.i), 1); pintarFotos(); } };
  for (const id of ["mCamara", "mGaleria"]) $(id).onchange = async (e) => {
    const l = [...e.target.files]; e.target.value = "";
    if (fotos.length + l.length > FOTOS_MAX) aviso(`Até ${FOTOS_MAX} fotos por mensagem`);
    try { for (const f of l.slice(0, FOTOS_MAX - fotos.length)) { fotos.push(await preparar(f)); if (caja.contains(t)) pintarFotos(); } } catch (x) { fallo(x); }
  };
  $("mForm").onsubmit = async (e) => {
    e.preventDefault(); const cuerpo = limpiar(texto); if (mandando || (!cuerpo && !fotos.length)) return;
    mandando = true; estado(); caja.querySelector(".aviso.mal")?.remove();
    try {
      const lote = F.writeBatch(F.db), refs = fotos.map((f) => { const r = F.doc(F.collection(F.db, "mensajesFotos")); lote.set(r, { de: yo.uid, datos: F.Bytes.fromUint8Array(f.bytes), creadoEn: F.serverTimestamp() }); return { id: r.id, w: f.w, h: f.h, mini: f.mini }; });
      lote.set(F.doc(F.collection(F.db, "mensajes")), { de: yo.uid, deNombre: yo.nombre, texto: cuerpo, fotos: refs, creadoEn: F.serverTimestamp() });
      await lote.commit(); texto = ""; fotos = []; t.value = ""; pintarFotos();
    } catch (x) { fallo(x); }
    mandando = false; estado();
  };
  caja.querySelector("#mLista").onclick = async (e) => {
    const v = e.target.closest("[data-ver]"), b = e.target.closest("[data-borrar]");
    if (v) { try { const d = await F.getDoc(F.doc(F.db, "mensajesFotos", v.dataset.ver)); if (!d.exists()) return aviso("Essa foto já não está"); verFoto(`data:image/jpeg;base64,${d.data().datos.toBase64()}`); } catch (x) { fallo(x); } }
    if (b && confirm("Apagar esta mensagem? Some para todos.")) try {
      const m = traer().find((x) => x.id === b.dataset.borrar), lote = F.writeBatch(F.db); lote.delete(F.doc(F.db, "mensajes", m.id)); m.fotos.forEach((f) => lote.delete(F.doc(F.db, "mensajesFotos", f.id))); await lote.commit();
    } catch (x) { fallo(x); }
  };
  const refrescar = () => {
    const l = traer(); if (!l) { $("mLista").innerHTML = `<li class="dia">Carregando…</li>`; return; }
    const alFinal = vistos < 0 || innerHeight + scrollY > document.documentElement.scrollHeight - 160;
    $("mLista").innerHTML = l.length ? lista(l, yo.uid) : `<li class="dia">Ainda não há mensagens.</li>`;
    if (alFinal && l.length !== vistos) scrollTo(0, document.documentElement.scrollHeight); vistos = l.length;
  };
  pintarFotos(); estado(); refrescar(); return { refrescar };
}
