// ─────────────────────────────────────────────────────────────────────────────
// panel.js — El panel de Camila. Sello: panel-5 (24-dic-2026)
//
// Cinco partes (Obras, Novidades, Consultas, Conversa, Meus dados), en PORTUGUÉS, y un formulario que se
// abre encima. Quién puede qué lo deciden las reglas de Firestore: acá sólo se
// elige qué pantalla mostrar. Las cuentas las aprueba cualquiera que administre, en «Minha conta»
// (reglas v2: Camila y Mauro, iguales). La app de Android es esta misma página: `CasaNativa`.
// ─────────────────────────────────────────────────────────────────────────────
import * as O from "./obra.js";
import * as F from "./firebase-init.js";
import * as M from "./mensajes.js";
import * as Q from "./preguntas.js";
import { explicar, esc, cuadroDeFotos, miniatura, DATOS, VERSION as V_NUCLEO } from "./nucleo.js";

export const VERSION = "panel-5";
const $ = (id) => document.getElementById(id);
const P = $("pantalla");
let usuario = null, yo = null, charla = null, parte = "obras", cortes = [], abierta = "", tocadoSitio = false, armada = false;
const B = { obras: null, publicaciones: null, consultas: null, sitio: null, mensajes: null, preguntas: null, hasta: 0, solicitudes: [], usuarios: [] };

/* ── Avisos ── */
let reloj = 0;
function aviso(t) { $("aviso").textContent = t; $("aviso").hidden = false; clearTimeout(reloj); reloj = setTimeout(() => { $("aviso").hidden = true; }, 3500); }
function fallo(e, donde = P) {
  donde.querySelector(":scope .aviso.mal")?.remove();
  const p = document.createElement("p"); p.className = "aviso mal"; p.setAttribute("role", "alert"); p.textContent = typeof e === "string" ? e : explicar(e);
  const pie = donde.querySelector(".pegado"); if (pie) pie.prepend(p); else { donde.prepend(p); p.scrollIntoView({ block: "center" }); }
}
const intentar = async (f, donde) => { try { await f(); return true; } catch (e) { fallo(e, donde); return false; } };

/* ── Capas: el Atrás del teléfono cierra el formulario, no el panel. Un solo listener. ── */
const capas = [];
function abrirCapa(titulo, { alCerrar } = {}) {
  const c = document.createElement("div"); c.className = "capa"; c.setAttribute("role", "dialog"); c.setAttribute("aria-modal", "true"); c.setAttribute("aria-label", titulo);
  c.innerHTML = `<div class="cont"><div class="titulo"><button class="b2" data-cerrar>← Voltar</button><h1>${esc(titulo)}</h1></div><div class="adentro"></div></div>`;
  const yo = { c, sucio: false, alCerrar, adentro: c.querySelector(".adentro"), cerrar() { yo.sucio = false; history.back(); } };
  c.querySelector("[data-cerrar]").onclick = () => history.back();
  c.addEventListener("input", () => { yo.sucio = true; });
  capas.push(yo); document.body.append(c); document.body.style.overflow = "hidden"; history.pushState({ capa: capas.length }, "");
  c.querySelector("[data-cerrar]").focus();
  return yo;
}
addEventListener("popstate", () => {
  const y = capas.at(-1); if (!y) return;
  if (y.ocupada || (y.sucio && !confirm("Há mudanças sem salvar. Se você sair agora, elas se perdem. Sair mesmo assim?"))) { history.pushState({ capa: capas.length }, ""); return; }
  capas.pop(); y.c.remove(); if (!capas.length) document.body.style.overflow = "";
  y.alCerrar && y.alCerrar();
});
addEventListener("beforeunload", (e) => { if (capas.some((c) => c.sucio || c.ocupada) || tocadoSitio) e.preventDefault(); });

/* ── La puerta ── */
function puerta(modo = "entrar") {
  $("barra").hidden = $("bCuenta").hidden = $("bPerguntas").hidden = true;
  const crear = modo === "crear";
  P.innerHTML = `<h2>${crear ? "Criar minha conta" : "Entrar"}</h2><form id="fPuerta" novalidate>
    ${crear ? `<label class="campo">Seu nome<input id="pNombre" autocomplete="name" maxlength="60"></label>` : ""}
    <label class="campo">Seu e-mail<input id="pMail" type="email" autocomplete="username"></label>
    <label class="campo">Senha${crear ? "<small>6 letras ou números, ou mais. Você escolhe.</small>" : ""}<input id="pClave" type="password" autocomplete="${crear ? "new" : "current"}-password"></label>
    <p><button class="b ancho" id="pBoton">${crear ? "Criar minha conta" : "Entrar"}</button></p></form>
    <div class="fila"><button class="enlace" id="pOtro">${crear ? "Já tenho conta" : "Criar minha conta"}</button><button class="enlace" id="pOlvide">Esqueci a senha</button></div>`;
  $("pOtro").onclick = () => puerta(crear ? "entrar" : "crear");
  $("pOlvide").onclick = async () => {
    const m = $("pMail").value.trim(); if (!m) return fallo("Escreva seu e-mail e toque de novo em “Esqueci a senha”.");
    if (await intentar(() => F.sendPasswordResetEmail(F.auth, m))) aviso("Enviamos um e-mail para você escolher outra. Olhe também no spam.");
  };
  $("fPuerta").onsubmit = async (e) => {
    e.preventDefault(); const mail = $("pMail").value.trim(), clave = $("pClave").value, b = $("pBoton");
    P.querySelector(".aviso.mal")?.remove();
    if (!crear && (!mail || !clave)) return fallo("Falta o e-mail ou a senha.");
    b.disabled = true;
    if (!crear) await intentar(() => F.signInWithEmailAndPassword(F.auth, mail, clave));
    else await intentar(async () => {
      const A = await import(DATOS + "alta.js"), datos = { nombre: $("pNombre").value, mail, clave }, falta = A.falta(datos);
      if (falta) return fallo(/nombre/.test(falta) ? "Falta seu nome." : /mail/.test(falta) ? "Falta seu e-mail, ou está escrito errado." : "A senha precisa de pelo menos 6 letras ou números.");
      altaEnCurso = true;
      try { const r = await A.registrar(F, datos); if (r.estado === "otra-clave") fallo("Esse e-mail já tem conta aqui, com outra senha. Toque em “Esqueci a senha” e escolha uma nova."); }
      finally { altaEnCurso = false; }
      if (F.auth.currentUser) await entrar(F.auth.currentUser);
    });
    b.disabled = false;
  };
}
let altaEnCurso = false;
const ESTADO = { "": "Sem dizer", disponible: "Disponível", reservada: "Reservada", vendida: "Vendida" };

/* Quien puede leer los pedidos, administra. Sin ficha sólo entra Mauro (por su
   UID, en las reglas): la primera vez se le crea, para que figure como los demás. */
async function entrar(u) {
  usuario = u; P.innerHTML = "<p>Abrindo…</p>";
  let puede = false, sinReglas = false, f = null;
  try { await leerUna("solicitudes"); puede = true; }
  catch (e) {
    if (e.code !== "permission-denied") { P.innerHTML = `<button class="b" id="otra">Tentar de novo</button>`; $("otra").onclick = () => entrar(u); return fallo(e); }
    try { await F.getDoc(F.doc(F.db, "usuarios", u.uid)); }
    catch { sinReglas = true; }
  }
  if (usuario !== u) return;
  if (!puede) return esperando(u, sinReglas);
  try { f = await F.getDoc(F.doc(F.db, "usuarios", u.uid)); if (!f.exists()) await F.setDoc(f.ref, { nombre: "Mauro", email: u.email, rol: "admin", activo: true, creadoEn: ahora() }); } catch { /* se entra igual */ }
  if (usuario !== u) return;
  yo = { uid: u.uid, nombre: (f && f.exists() && f.data().nombre) || "Mauro" };
  try { window.CasaNativa?.vigilar?.(JSON.stringify(M.vigilancia(F.firebaseConfig, u.uid, u.refreshToken))); } catch { /* una app vieja */ }
  escuchar(); $("barra").hidden = $("bCuenta").hidden = false; ir(location.hash.slice(1) || "obras");
}
const leerUna = (col) => new Promise((ok, mal) => { const c = F.onSnapshot(F.query(F.collection(F.db, col), F.limit(1)), (s) => { if (!s.metadata.fromCache) { c(); ok(s); } }, mal); });

function esperando(u, sinReglas) {
  P.innerHTML = `<h2>Sua conta está criada</h2><p>Falta o Mauro dar a permissão. Avise-o e, quando ele disser que está pronto, toque no botão.</p>
    <p><button class="b ancho" id="eDeNuevo">Já tenho permissão</button></p>
    <details class="mas"><summary>Meu código</summary><p class="gris">Caso o Mauro peça.</p><p><code id="eCodigo">${esc(u.uid)}</code></p><button class="b2" id="eCopiar">Copiar</button></details>
    <button class="enlace" id="eSalir">Sair de ${esc(u.email)}</button>`;
  if (sinReglas) fallo("O painel ainda não está habilitado: falta publicar as regras da base. Isso é com o Mauro.");
  else import(DATOS + "alta.js").then((A) => A.pedir(F, u, u.email)).catch(() => {});
  $("eDeNuevo").onclick = () => entrar(u); $("eSalir").onclick = salir;
  $("eCopiar").onclick = async () => { try { await navigator.clipboard.writeText(u.uid); aviso("Copiado"); } catch { aviso("Segure o dedo sobre o código para copiar."); } };
}
const salir = () => { try { window.CasaNativa?.vigilar?.(""); } catch { /* una app vieja */ } M.olvidar(); return F.signOut(F.auth); };

/* ── En vivo ── */
function escuchar() {
  soltar();
  const col = (nombre, armar, q) => cortes.push(F.onSnapshot(q || F.collection(F.db, nombre), (s) => { B[nombre] = s.docs.map((d) => armar(d.id, d.data())); pintar(nombre); }, fallo));
  col("obras", (id, d) => O.obra(id, d)); col("publicaciones", (id, d) => O.publicacion(id, d));
  col("consultas", (id, d) => ({ id, ...d }), F.query(F.collection(F.db, "consultas"), F.orderBy("creadoEn", "desc"), F.limit(100)));
  cortes.push(F.onSnapshot(F.doc(F.db, "sitio", "textos"), (d) => { B.sitio = O.sitio(d.data()); B.sitioExiste = d.exists(); pintar("sitio"); }, fallo));
  col("solicitudes", (id, d) => ({ id, ...d })); col("usuarios", (id, d) => ({ id, ...d }));
  /* Si las reglas publicadas todavía son las de antes, sólo la conversación queda sin andar. */
  B.sinConversa = null; const sin = (e) => { B.sinConversa = e; if (parte === "conversa") verConversa(); };
  cortes.push(F.onSnapshot(F.query(F.collection(F.db, "mensajes"), F.orderBy("creadoEn", "desc"), F.limit(M.ULTIMOS)), (s) => {
    const antes = B.mensajes; B.mensajes = s.docs.map((d) => M.mensaje(d.id, d.data({ serverTimestamps: "estimate" })));
    const nuevo = antes && parte !== "conversa" && B.mensajes.find((m) => m.de !== yo.uid && m.en > B.hasta && !antes.some((a) => a.id === m.id)); if (nuevo) aviso(`Mensagem de ${nuevo.nombre}`);
    pintar("mensajes"); }, sin));
  cortes.push(F.onSnapshot(F.doc(F.db, "lecturas", yo.uid), (d) => { B.hasta = d.exists() ? d.data().hasta.toMillis() : 0; pintar("mensajes"); }, sin));
  /* Con unas reglas de antes, las preguntas no aparecen y lo demás anda igual. */
  cortes.push(F.onSnapshot(F.collection(F.db, "preguntas"), (s) => { B.preguntas = s.docs.map((d) => Q.pregunta(d.id, d.data())); pintar("preguntas"); }, () => { B.preguntas = []; pintar("preguntas"); }));
}
function soltar() { cortes.forEach((c) => c()); cortes = []; }

let huella = "";
const PARTES = { obras: verObras, novedades: verNovedades, consultas: verConsultas, conversa: verConversa, sitio: verSitio, perguntas: verPreguntas };
const COL = { obras: "obras", publicaciones: "novedades", consultas: "consultas", mensajes: "conversa", sitio: "sitio", preguntas: "perguntas" };
function ir(p) {
  if (!PARTES[p]) p = "obras";
  if (tocadoSitio && p !== "sitio") { if (!confirm("Há mudanças sem salvar em “Meus dados”. Sair mesmo assim?")) return; tocadoSitio = false; }
  parte = p; armada = false; huella = ""; charla = null; history.replaceState(history.state, "", "#" + p);
  document.querySelectorAll("[data-ir]").forEach((b) => { if (b.dataset.ir === p) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  scrollTo(0, 0); cartel(); PARTES[p]();
}
document.querySelectorAll("[data-ir]").forEach((b) => { b.onclick = () => ir(b.dataset.ir); });
/* Tocar un aviso de la app con el panel abierto sólo cambia el #. */
addEventListener("hashchange", () => { if (usuario && !$("barra").hidden && location.hash.slice(1) !== parte) ir(location.hash.slice(1)); });
document.addEventListener("visibilitychange", () => { if (parte === "conversa") leido(); });
function pintar(col) {
  const n = (B.consultas || []).filter((c) => c.estado === "nueva").length; $("globo").textContent = n; $("globo").hidden = !n;
  const m = yo && B.mensajes ? M.sinLeer(B.mensajes, yo.uid, B.hasta) : 0; $("globoM").textContent = m; $("globoM").hidden = !m || parte === "conversa";
  cartel();
  $("bCuenta").textContent = B.solicitudes.length ? `Minha conta (${B.solicitudes.length})` : "Minha conta";
  /* Guardar una nota no redibuja: si no, el toque siguiente cae en un botón que ya no está. */
  if (col === "consultas") { const h = JSON.stringify(B.consultas.map((c) => ({ ...c, nota: "" }))); if (parte === "consultas" && h === huella) return; huella = h; }
  if (COL[col] === parte && !(parte === "sitio" && armada)) PARTES[parte]();
}
/* El cartel de arriba: hay decisiones que esperan. Se ve desde cualquier parte. */
function cartel() { const n = Q.faltan(B.preguntas); $("bPerguntas").hidden = !n || !yo || parte === "perguntas"; $("bPerguntas").textContent = Q.cartel(n); }
const cargando = (t) => { P.innerHTML = `<h2>${t}</h2><p>Carregando…</p>`; };
const mini = (f) => (f ? `<img ${miniatura(f)} alt="" loading="lazy">` : `<span class="nada"></span>`);
const ahora = () => new Date().toISOString();
const idNuevo = () => F.doc(F.collection(F.db, "obras")).id;

/* ── Obras ── */
function verObras() {
  if (!B.obras) return cargando("Obras");
  const l = O.ordenar(B.obras);
  P.innerHTML = `<button class="b ancho" id="nueva">＋ Adicionar uma obra</button>
    ${l.length ? `<p class="gris">A primeira é a que abre o site. O que você muda aqui aparece no site em até uma hora.</p><ul class="lista">${l.map((o, i) => `<li data-id="${esc(o.id)}"><button class="renglon" data-abrir>${mini(o.fotos[0])}<span><b>${esc(o.titulo)}</b><small>${esc([o.anio, o.estado && ESTADO[o.estado]].filter(Boolean).join(" · "))}</small></span><span aria-hidden="true">✎</span></button>
      <div class="pie"><label class="llave"><input type="checkbox" data-ver${o.publicada ? " checked" : ""}><span>${o.publicada ? "Aparece no site" : "Escondida"}</span></label>
      <button class="b2" data-mover="-1" aria-label="Subir “${esc(o.titulo)}”"${i ? "" : " disabled"}>▲</button><button class="b2" data-mover="1" aria-label="Descer “${esc(o.titulo)}”"${i < l.length - 1 ? "" : " disabled"}>▼</button></div></li>`).join("")}</ul>`
    : `<p>Você ainda não adicionou nenhuma obra. Comece por uma foto e o título; o resto você completa quando quiser.</p>`}`;
  $("nueva").onclick = () => editarObra(null);
  P.querySelectorAll(".lista > li").forEach((li) => {
    const o = l.find((x) => x.id === li.dataset.id);
    li.querySelector("[data-abrir]").onclick = () => editarObra(o);
    li.querySelector("[data-ver]").onchange = async (e) => {
      const si = e.target.checked;
      if (si && !o.fotos.length) { e.target.checked = false; return fallo(`“${o.titulo}” ainda não tem foto. Adicione uma e depois mostre.`); }
      if (await intentar(() => F.updateDoc(F.doc(F.db, "obras", o.id), { publicada: si, actualizadoEn: ahora() }))) aviso(si ? "Vai aparecer no site em até uma hora" : "Vai sair do site em até uma hora"); else e.target.checked = !si;
    };
    li.querySelectorAll("[data-mover]").forEach((b) => { b.onclick = () => intentar(async () => {
      const c = O.mover(B.obras, o.id, Number(b.dataset.mover)); if (!c) return;
      const t = F.writeBatch(F.db); for (const [id, orden] of Object.entries(c)) t.update(F.doc(F.db, "obras", id), { orden }); await t.commit();
    }); });
  });
}
const campo = (id, rotulo, valor, { ayuda, area, max = 150, tipo, extra = "" } = {}) => `<label class="campo">${rotulo}${ayuda ? `<small>${ayuda}</small>` : ""}${area ? `<textarea id="${id}" maxlength="${max}">${esc(valor)}</textarea>` : `<input id="${id}" value="${esc(valor)}" maxlength="${max}"${tipo ? ` type="${tipo}"` : ""} ${extra}>`}</label>`;
const llave = (id, si, texto, chico) => `<label class="llave"><input type="checkbox" id="${id}"${si ? " checked" : ""}><span>${texto}${chico ? `<small>${chico}</small>` : ""}</span></label>`;
const coma = (n) => (n == null ? "" : String(n).replace(".", ","));

/* Guarda un formulario con fotos: primero las sube, después escribe. Si algo
   falla, el formulario queda abierto con todo lo escrito. */
async function guardarForm(capa, fotos, armar, col, id, listo) {
  const b = capa.c.querySelector("#fGuardar"); b.disabled = true; b.textContent = "Salvando…"; capa.ocupada = true;
  capa.c.querySelector(".aviso.mal")?.remove();
  const bien = await intentar(async () => { const f = await fotos.guardar(); await F.setDoc(F.doc(F.db, col, id), armar(f)); }, capa.adentro);
  capa.ocupada = false; b.disabled = false; b.textContent = "Salvar";
  if (bien) { capa.cerrar(); aviso(listo); }
}
const botonera = (hay, que) => `<div class="pegado"><button class="b ancho" id="fGuardar">Salvar</button></div>${hay ? `<p><button class="b2 peligro" id="fBorrar">Apagar ${que}</button></p>` : ""}`;

function editarObra(o) {
  const d = o || O.obra("", {}), capa = abrirCapa(o ? "Editar a obra" : "Uma obra nova"), id = o ? o.id : idNuevo();
  capa.adentro.innerHTML = `<h2>Fotos</h2><p class="ayuda">Até ${O.FOTOS_MAX}. A primeira é a principal. Ela aparece inteira, sem cortes.</p><div id="fFotos"></div>
    ${campo("oTitulo", "Título", o ? d.titulo : "", { ayuda: "Não se traduz. Se não tiver, escreva “Sem título”." })}
    ${campo("oAnio", "Ano", d.anio, { max: 20, extra: `inputmode="numeric"` })}
    ${campo("oTecnica", "Técnica", d.tecnica, { ayuda: "Por exemplo: xilogravura em duas cores." })}
    <div class="dos">${campo("oAlto", "Altura (cm)", coma(d.alto), { max: 8, extra: `inputmode="decimal"` })}${campo("oAncho", "Largura (cm)", coma(d.ancho), { max: 8, extra: `inputmode="decimal"` })}</div>
    ${campo("oTirada", "Tiragem", d.tirada, { max: 60, ayuda: "Como você anota na estampa: 3/20, P.A. II…" })}
    <label class="campo">Está à venda?<select id="oEstado">${Object.entries(ESTADO).map(([k, v]) => `<option value="${k}"${k === d.estado ? " selected" : ""}>${v}</option>`).join("")}</select></label>
    ${campo("oPrecio", "Preço", d.precio, { max: 60, ayuda: "O que você escrever aqui todo mundo vê. Se preferir que perguntem, deixe vazio." })}
    <details class="mas"${d.descripcion || d.papel || d.serie || d.tecnicaEn ? " open" : ""}><summary>Mais detalhes</summary>${campo("oDesc", "Sobre esta obra", d.descripcion, { area: true, max: 4000 })}${campo("oDescEn", "Sobre esta obra, em inglês", d.descripcionEn, { area: true, max: 4000, ayuda: "Se quiser. Vazio, o site em inglês mostra o texto em português." })}${campo("oTecnicaEn", "Técnica, em inglês", d.tecnicaEn)}${campo("oPapel", "Papel", d.papel)}${campo("oSerie", "Série", d.serie, { ayuda: "Se fizer parte de uma." })}</details>
    ${llave("oVer", o ? d.publicada : true, "Mostrar no site", "Desligada, só você vê.")}${botonera(o, "esta obra")}`;
  const fotos = cuadroDeFotos(capa.c.querySelector("#fFotos"), d.fotos, { max: O.FOTOS_MAX, alCambiar: () => { capa.sucio = true; } });
  $("fGuardar").onclick = () => {
    const v = (x) => $(x).value.trim(), alto = O.numero(v("oAlto")), ancho = O.numero(v("oAncho")), ver = $("oVer").checked;
    if (!v("oTitulo")) return fallo("Falta o título. Se a obra não tiver, escreva “Sem título”.", capa.adentro);
    if (Number.isNaN(alto) || Number.isNaN(ancho)) return fallo("A altura e a largura vão só com números, por exemplo 32,5.", capa.adentro);
    if (ver && !fotos.cuantas()) return fallo("Para mostrar no site falta uma foto. Adicione uma, ou desligue “Mostrar no site” e salve assim.", capa.adentro);
    const actual = B.obras.find((x) => x.id === id);
    guardarForm(capa, fotos, (f) => ({ titulo: v("oTitulo"), tecnica: v("oTecnica"), tecnicaEn: v("oTecnicaEn"), anio: v("oAnio"), alto, ancho, tirada: v("oTirada"), papel: v("oPapel"), serie: v("oSerie"), estado: $("oEstado").value,
      precio: v("oPrecio"), descripcion: v("oDesc"), descripcionEn: v("oDescEn"), fotos: f, publicada: ver, orden: actual ? actual.orden : O.ordenPrimero(B.obras), creadoEn: d.creadoEn || ahora(), actualizadoEn: ahora() }),
    "obras", id, ver ? "Salva: aparece no site em até uma hora" : "Salva, sem mostrar");
  };
  if (o) $("fBorrar").onclick = () => borrar(capa, "obras", id, `Apagar “${o.titulo}”? Os dados e as fotos desta obra se perdem e não dá para recuperar.\n\nSe você só quer que ela não apareça, desligue “Mostrar no site”.`, d.fotos);
}
/* Los archivos de una obra borrada no quedan ocupando lugar. */
async function borrar(capa, col, id, pregunta, fotos) { if (confirm(pregunta) && await intentar(async () => {
  const t = F.writeBatch(F.db); t.delete(F.doc(F.db, col, id)); fotos.forEach((f) => Object.keys(O.TAMANOS).forEach((k) => t.delete(F.doc(F.db, "fotos", `${f.id}_${k}`)))); await t.commit(); }, capa.adentro)) { capa.cerrar(); aviso("Apagada"); } }

/* ── Novedades ── */
function verNovedades() {
  if (!B.publicaciones) return cargando("Novidades");
  const l = O.porFecha(B.publicaciones);
  P.innerHTML = `<button class="b ancho" id="nueva">＋ Publicar uma novidade</button>${l.length ? `<ul class="lista">${l.map((p) => `<li><button class="renglon" data-id="${esc(p.id)}">${mini(p.fotos[0])}<span><b>${esc(p.titulo)}</b><small>${esc(O.fecha(p.fecha))}${p.publicada ? "" : " · Escondida"}</small></span><span aria-hidden="true">✎</span></button></li>`).join("")}</ul>` : `<p>Aqui você conta o que está acontecendo: uma exposição, uma feira, uma oficina, uma estampa recém-impressa.</p>`}`;
  $("nueva").onclick = () => editarNovedad(null);
  P.querySelectorAll("[data-id]").forEach((b) => { b.onclick = () => editarNovedad(l.find((p) => p.id === b.dataset.id)); });
}
function editarNovedad(p) {
  const d = p || { titulo: "", tituloEn: "", texto: "", textoEn: "", fecha: O.hoy(), fotos: [] }, capa = abrirCapa(p ? "Editar a novidade" : "Uma novidade"), id = p ? p.id : idNuevo();
  capa.adentro.innerHTML = `${campo("nTitulo", "Título", d.titulo)}${campo("nFecha", "Data", d.fecha, { tipo: "date", max: 10 })}${campo("nTexto", "Texto", d.texto, { area: true, max: 8000 })}<details class="mas"${d.tituloEn || d.textoEn ? " open" : ""}><summary>Em inglês</summary>${campo("nTituloEn", "Título, em inglês", d.tituloEn)}${campo("nTextoEn", "Texto, em inglês", d.textoEn, { area: true, max: 8000 })}</details>
    <h2 style="margin-top:22px">Fotos</h2><p class="ayuda">Se quiser.</p><div id="fFotos"></div>${llave("nVer", p ? p.publicada : true, "Mostrar no site", "Desligada, só você vê.")}${botonera(p, "esta novidade")}`;
  const fotos = cuadroDeFotos(capa.c.querySelector("#fFotos"), d.fotos, { max: O.FOTOS_MAX, alCambiar: () => { capa.sucio = true; } });
  $("fGuardar").onclick = () => {
    const titulo = $("nTitulo").value.trim(), fecha = $("nFecha").value, texto = $("nTexto").value.trim(), ver = $("nVer").checked;
    if (!titulo) return fallo("Falta o título.", capa.adentro); if (!O.fecha(fecha)) return fallo("Falta a data.", capa.adentro);
    guardarForm(capa, fotos, (f) => ({ titulo, tituloEn: $("nTituloEn").value.trim(), texto, textoEn: $("nTextoEn").value.trim(), fecha, fotos: f, publicada: ver, creadoEn: d.creadoEn || ahora(), actualizadoEn: ahora() }), "publicaciones", id, ver ? "Publicada: aparece no site em até uma hora" : "Salva, sem mostrar");
  };
  if (p) $("fBorrar").onclick = () => borrar(capa, "publicaciones", id, `Apagar “${p.titulo}”? O texto e as fotos se perdem e não dá para recuperar.`, d.fotos);
}

/* ── Consultas ── */
const cuando = (t) => { try { return t.toDate().toLocaleString("pt-BR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }); } catch { return ""; } };
function verConsultas() {
  if (!B.consultas) return cargando("Consultas");
  const escrito = document.activeElement?.id === "cNota" ? $("cNota").value : null;
  P.innerHTML = `<h2>Consultas</h2>${B.consultas.length ? `<ul class="lista">${B.consultas.map((c) => {
    const ab = c.id === abierta, wa = O.whatsapp(c.contacto), ma = O.mail(c.contacto), nueva = c.estado === "nueva";
    const saludo = `Olá ${c.nombre}, obrigada por escrever${c.obraTitulo ? ` sobre “${c.obraTitulo}”` : ""}. `;
    return `<li class="${nueva ? "nueva" : ""}"><button class="renglon sin" data-id="${esc(c.id)}" aria-expanded="${ab}"><span><b>${esc(c.nombre)}</b><small>${esc([cuando(c.creadoEn), nueva ? "" : "respondida"].filter(Boolean).join(" · "))}</small></span><span class="flecha" aria-hidden="true">›</span></button>
      ${ab ? `<div class="detalle">${c.obraTitulo ? `<p class="gris">Sobre a obra “${esc(c.obraTitulo)}”</p>` : ""}<blockquote>${esc(c.mensaje)}</blockquote><p>${esc(c.contacto)}</p>
        <div class="fila">${wa ? `<a class="b2" target="_blank" rel="noopener" href="${esc(O.enlaceWa(wa, saludo))}">Responder pelo WhatsApp</a>` : ""}${ma ? `<a class="b2" href="${esc(O.enlaceMail(ma, c.obraTitulo ? `Sua mensagem sobre “${c.obraTitulo}”` : "Sua mensagem", saludo))}">Responder por e-mail</a>` : ""}
        <button class="b2" data-hacer="copiar">Copiar o contato</button></div>
        ${campo("cNota", "Minha nota", c.nota || "", { area: true, max: 1000, ayuda: "Só quem administra vê. Salva sozinha." })}
        <div class="fila" style="margin-top:14px"><button class="b" data-hacer="estado">${nueva ? "Já respondi" : "Marcar de novo como nova"}</button><button class="b2 peligro" data-hacer="borrar">Apagar</button></div></div>` : ""}</li>`; }).join("")}</ul>${B.consultas.length === 100 ? `<p class="gris">Aparecem as últimas 100.</p>` : ""}`
    : `<p>Quando alguém escrever pelo site, a mensagem aparece aqui.</p>${B.sitio && !B.sitio.formulario ? `<p class="aviso">O formulário do site está desligado. Ele se liga em “Meus dados”.</p>` : ""}`}`;
  P.querySelectorAll("[data-id]").forEach((b) => { b.onclick = () => { abierta = abierta === b.dataset.id ? "" : b.dataset.id; verConsultas(); }; });
  const c = B.consultas.find((x) => x.id === abierta); if (!c) return;
  const ref = F.doc(F.db, "consultas", c.id), nota = $("cNota");
  if (escrito !== null) { nota.value = escrito; nota.focus(); }
  nota.onchange = () => { const v = nota.value.trim(); if (v !== (c.nota || "")) { c.nota = v; intentar(() => F.updateDoc(ref, { nota: v })).then((si) => si && aviso("Nota salva")); } };
  const hacer = { copiar: async () => { try { await navigator.clipboard.writeText(c.contacto); aviso("Copiado"); } catch { aviso("Não foi possível copiar"); } },
    estado: () => intentar(() => F.updateDoc(ref, { estado: c.estado === "nueva" ? "contestada" : "nueva" })),
    borrar: () => { if (confirm(`Apagar a mensagem de ${c.nombre}? A mensagem e o contato se perdem.`)) intentar(() => F.deleteDoc(ref)); } };
  P.querySelectorAll("[data-hacer]").forEach((b) => { b.onclick = hacer[b.dataset.hacer]; });
}

/* ── La conversación ── */
function verConversa() {
  if (B.sinConversa) { charla = null; P.innerHTML = "<h2>Conversa</h2>"; return fallo(B.sinConversa.code === "permission-denied" ? "A conversa ainda não está habilitada: falta publicar as regras novas da base. Isso é com o Mauro." : B.sinConversa); }
  if (charla) charla.refrescar();
  else charla = M.abrir(P, { F, yo, traer: () => B.mensajes, fallo, aviso, verFoto: (src) => { const c = abrirCapa("Foto"); c.adentro.innerHTML = `<img class="fotoGrande" src="${src}" alt="">`; } });
  leido();
}
/* ── Las preguntas (preguntas.js) ── */
let cambiando = "";
function verPreguntas() {
  if (!B.preguntas) return cargando("Perguntas para você");
  const escrito = [...P.querySelectorAll(".pregunta textarea")].map((t) => [t.id, t.value, t === document.activeElement]);
  P.innerHTML = `<h2>Perguntas para você</h2><p class="gris">São decisões sobre o seu site. O que você responder, o Claude lê e faz na próxima vez que trabalhar nele.</p>${Q.lista(B.preguntas, B.obras, miniatura, cambiando)}`;
  escrito.forEach(([id, v, foco]) => { const t = $(id); if (t) { t.value = v; if (foco) t.focus(); } });
  P.querySelectorAll("[data-p]").forEach((c) => {
    const p = B.preguntas.find((x) => x.id === c.dataset.p);
    const mandar = async (r) => { r = r.trim(); if (!r) return aviso("Escreva a sua resposta."); cambiando = "";
      if (await intentar(() => F.updateDoc(F.doc(F.db, "preguntas", p.id), { respuesta: r, respondidaPor: yo.uid, respondidaEn: F.serverTimestamp() }))) aviso("Resposta salva. Obrigada!"); };
    c.querySelectorAll("[data-op]").forEach((b) => { b.onclick = () => mandar(p.opciones[Number(b.dataset.op)]); });
    const m = c.querySelector("[data-mandar]"), k = c.querySelector("[data-cambiar]");
    if (m) m.onclick = () => mandar(c.querySelector("textarea").value); if (k) k.onclick = () => { cambiando = p.id; verPreguntas(); };
  });
  try { window.CasaNativa?.visto?.("preguntas", Date.now()); } catch { /* una app vieja */ }
}
/* Hasta dónde leí: apaga el globo acá, en los otros teléfonos y en la app. */
function leido() {
  if (document.hidden || !yo || !B.mensajes?.length) return;
  const u = Math.max(...B.mensajes.map((m) => m.en)); try { window.CasaNativa?.visto?.("mensajes", u); } catch { /* una app vieja */ }
  $("globoM").hidden = true; if (u > B.hasta && B.mensajes.some((m) => m.de !== yo.uid && m.en > B.hasta)) { B.hasta = u; F.setDoc(F.doc(F.db, "lecturas", yo.uid), { hasta: new Date(u) }).catch(() => {}); }
}

/* ── Mis datos ── */
function verSitio() {
  if (!B.sitio) return cargando("Meus dados");
  const s = B.sitio, ex = B.sitioExiste; armada = true; tocadoSitio = false;
  P.innerHTML = `<h2>Meus dados</h2><p class="gris">Tudo isto aparece no site, em até uma hora. O que ficar vazio não aparece.</p>
    ${campo("sNombre", "Seu nome, como você assina", ex ? s.nombre : "", { max: 60 })}
    ${campo("sFrase", "Uma frase para a entrada", s.frase, { max: 240 })}${campo("sSobre", "Quem é você", s.sobre, { area: true, max: 5000 })}<details class="mas"${s.fraseEn || s.sobreEn ? " open" : ""}><summary>Em inglês</summary>${campo("sFraseEn", "A frase, em inglês", s.fraseEn, { max: 240 })}${campo("sSobreEn", "Quem é você, em inglês", s.sobreEn, { area: true, max: 5000 })}</details>
    <h2 style="margin-top:22px">Uma foto sua</h2><p class="ayuda">Ou do ateliê.</p><div id="fFotos"></div>
    <h2 style="margin-top:30px">Como falam com você</h2>
    ${campo("sWa", "WhatsApp", s.whatsapp, { max: 30, extra: `inputmode="tel"`, ayuda: "Fica à vista de todos. Com o DDD: 11 91234-5678. Se for de outro país, comece com +." })}${campo("sMail", "E-mail", s.mail, { max: 120, tipo: "email", ayuda: "Também fica à vista." })}
    ${campo("sIg", "Instagram", s.instagram, { max: 80 })}${campo("sLugar", "Onde você está", s.lugar, { max: 120, ayuda: "A cidade basta. Não ponha o endereço da sua casa." })}
    ${llave("sForm", ex ? s.formulario : true, "Receber mensagens pelo site", "Elas chegam aqui, em Consultas.")}
    <div class="pegado" style="bottom:62px"><button class="b ancho" id="sGuardar">Salvar</button></div>`;
  P.oninput = () => { if (parte === "sitio") tocadoSitio = true; };
  const fotos = cuadroDeFotos($("fFotos"), s.fotoSobre ? [s.fotoSobre] : [], { max: 1, alCambiar: () => { tocadoSitio = true; } });
  $("sGuardar").onclick = async () => {
    const v = (x) => $(x).value.trim(), b = $("sGuardar"); P.querySelector(".aviso.mal")?.remove();
    if (!v("sNombre")) return fallo("Falta seu nome.");
    if (v("sWa") && !O.whatsapp(v("sWa"))) return fallo("Esse WhatsApp não dá para entender. Escreva com o DDD, por exemplo 11 91234-5678; se for de outro país, comece com +.");
    if (v("sMail") && O.mail(v("sMail")) !== v("sMail")) return fallo("Esse e-mail está escrito errado.");
    if (v("sIg") && !O.instagram(v("sIg"))) return fallo("Esse Instagram não dá para entender. Ponha só o seu usuário, sem espaços.");
    b.disabled = true; b.textContent = "Salvando…";
    const bien = await intentar(async () => { const [f] = await fotos.guardar();
      await F.setDoc(F.doc(F.db, "sitio", "textos"), { nombre: v("sNombre"), frase: v("sFrase"), fraseEn: v("sFraseEn"), sobre: v("sSobre"), sobreEn: v("sSobreEn"), fotoSobre: f || null, whatsapp: v("sWa"), mail: v("sMail"), instagram: O.instagram(v("sIg")), lugar: v("sLugar"), formulario: $("sForm").checked, actualizadoEn: ahora() }); });
    b.disabled = false; b.textContent = "Salvar"; if (bien) { tocadoSitio = false; aviso("Salvo: aparece no site em até uma hora"); }
  };
}

/* ── Mi cuenta, las personas y la app ── */
const APK = "maurogasta-crypto/cami-apk", BAJAR = `https://github.com/${APK}/releases/download/ultimo/Kamilly.apk`;
$("bCuenta").onclick = () => {
  const capa = abrirCapa("Minha conta");
  const dibujar = () => {
    capa.adentro.innerHTML = `<p>${esc(usuario.email)}</p><div class="fila"><a class="b2" href="./?fresco" target="_blank" rel="noopener">Ver o site</a><button class="b2" id="kClave">Mudar a senha</button><button class="b2" id="kSalir">Sair</button></div>
      <div id="kApp"></div>
      <h2 style="margin-top:28px">Pedem para entrar</h2>${B.solicitudes.length ? `<ul class="lista">${B.solicitudes.map((s) => `<li class="detalle" data-id="${esc(s.id)}"><b>${esc(s.nombre)}</b><br>${esc(s.mail)}<div class="fila" style="margin-top:10px"><button class="b" data-si>Dar permissão</button><button class="b2" data-no>Recusar</button></div></li>`).join("")}</ul>` : `<p class="gris">Ninguém por enquanto.</p>`}
        <h2 style="margin-top:22px">Podem administrar</h2>${B.usuarios.length ? `<ul class="lista">${B.usuarios.map((u) => `<li class="detalle"><label class="llave"><input type="checkbox" data-activo="${esc(u.id)}"${u.activo ? " checked" : ""}><span>${esc(u.nombre)}${u.id === yo.uid ? " (você)" : ""}<small>${esc(u.email)}</small></span></label></li>`).join("")}</ul>` : `<p class="gris">Só você.</p>`}
      <p class="gris chico" style="margin-top:30px">${[VERSION, M.VERSION, Q.VERSION, V_NUCLEO, O.VERSION, F.VERSION].join(" · ")} · <a href="diagnostico.html">diagnóstico</a></p>`;
    laApp(capa.adentro.querySelector("#kApp"));
    $("kSalir").onclick = () => { capa.cerrar(); salir(); };
    $("kClave").onclick = async () => { if (await intentar(() => F.sendPasswordResetEmail(F.auth, usuario.email), capa.adentro)) aviso("Enviamos um e-mail para você escolher outra."); };
    capa.adentro.querySelectorAll("li[data-id]").forEach((li) => {
      const s = B.solicitudes.find((x) => x.id === li.dataset.id), pedido = F.doc(F.db, "solicitudes", s.id);
      li.querySelector("[data-si]").onclick = () => { if (confirm(`Dar permissão a ${s.nombre} (${s.mail})? Vai poder mudar todo o site e ler as consultas.\n\nFaça isso só se essa pessoa avisou você de que criou a conta.`)) intentar(async () => {
        await F.setDoc(F.doc(F.db, "usuarios", s.id), { nombre: s.nombre, email: s.mail, rol: "admin", activo: true, creadoEn: ahora() }); await F.deleteDoc(pedido); aviso("Pronto: já pode entrar"); }, capa.adentro); };
      li.querySelector("[data-no]").onclick = () => { if (confirm(`Recusar o pedido de ${s.nombre}?`)) intentar(() => F.deleteDoc(pedido), capa.adentro); };
    });
    capa.adentro.querySelectorAll("[data-activo]").forEach((x) => { x.onchange = async () => {
      const mia = x.dataset.activo === yo.uid;
      if (mia && !B.usuarios.some((u) => u.id !== yo.uid && u.activo)) { x.checked = true; return fallo("Você é a única pessoa que administra. Dê permissão a outra antes de sair.", capa.adentro); }
      if (mia && !confirm("Tirar a sua própria permissão? Você deixa de entrar, e só outra pessoa que administra pode devolver.")) { x.checked = true; return; }
      if (await intentar(() => F.updateDoc(F.doc(F.db, "usuarios", x.dataset.activo), { activo: x.checked }), capa.adentro)) mia ? (capa.cerrar(), location.reload()) : aviso(x.checked ? "Pode entrar" : "Não pode mais entrar"); else x.checked = !x.checked; }; });
    capa.sucio = false;
  };
  dibujar();
  { const c = ["solicitudes", "usuarios"].map((n) => F.onSnapshot(F.collection(F.db, n), (s) => { B[n] = s.docs.map((d) => ({ id: d.id, ...d.data() })); dibujar(); }, (e) => fallo(e, capa.adentro))); capa.alCerrar = () => c.forEach((f) => f()); }
  capa.c.addEventListener("input", () => { capa.sucio = false; });
};

/* La app de Android: adentro, sus dos cosas; afuera, el botón para bajarla (si ya se publicó). */
async function laApp(caja) {
  const N = window.CasaNativa;
  if (N) {
    caja.innerHTML = `<h2 style="margin-top:28px">Aplicativo</h2>${N.permiso() ? `<p class="gris">Os avisos estão ligados. Com o aplicativo fechado, eles podem demorar uns 15 minutos.</p>` : `<p class="aviso">Os avisos estão desligados neste telefone.</p><button class="b2" id="aPermiso">Ligar os avisos</button> `}<button class="b2" id="aBuscar">Buscar atualização</button>`;
    caja.querySelector("#aBuscar").onclick = () => N.buscarActualizacion(); const p = caja.querySelector("#aPermiso"); if (p) p.onclick = () => N.pedirPermiso(); return;
  }
  try { const r = await fetch(`https://api.github.com/repos/${APK}/releases/tags/ultimo`); if (!r.ok || !(await r.json()).assets.some((a) => a.name === "Kamilly.apk")) return; } catch { return; }
  caja.innerHTML = `<h2 style="margin-top:28px">Aplicativo para Android</h2><p class="gris">É este mesmo painel, com avisos no telefone quando chega uma mensagem ou uma consulta.</p><a class="b2" href="${BAJAR}">Baixar o aplicativo</a>`;
}

/* ── Arranque ── */
(async () => {
  try { await F.cargarFirebase(); }
  catch (e) { P.innerHTML = `<button class="b" onclick="location.reload()">Tentar de novo</button>`; return fallo(e); }
  F.onAuthStateChanged(F.auth, (u) => {
    if (altaEnCurso) return;
    soltar(); B.obras = B.publicaciones = B.consultas = B.sitio = B.mensajes = B.preguntas = null; cambiando = ""; B.hasta = 0; charla = null; yo = null; B.solicitudes = []; B.usuarios = []; abierta = ""; tocadoSitio = false;
    if (u) entrar(u); else { usuario = null; puerta(); }
  });
})();
