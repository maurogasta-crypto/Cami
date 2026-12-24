// ─────────────────────────────────────────────────────────────────────────────
// vista.js — Cómo se ve cada página del sitio público. Sello: vista-3 (24-dic-2026)
//
// Devuelve texto HTML y nada más: lo usa gerar.mjs para armar las páginas planas
// que leen los buscadores, y sitio.js para lo que todavía no se armó. Así las dos
// son siempre iguales. En portugués y en inglés; los TÍTULOS no se traducen.
//
// x = { D: datos, idioma: "pt"|"en", raiz: "" | "../" | …, base: "https://…/", selos }
// ─────────────────────────────────────────────────────────────────────────────
import * as O from "./obra.js";

export const VERSION = "vista-3";
export const T = {
  pt: { html: "pt-BR", galeria: "Galeria de xilogravuras", oficio: "Xilogravura", obra: "Obra", sobre: "Sobre", novidades: "Novidades", contato: "Contato", otro: "English", panel: "Painel", saltar: "Ir para a obra",
    vacio: "Em breve, a obra", vacioTexto: "Ainda não há trabalhos publicados.", todas: "Toda a obra", tecnica: "Técnica", anio: "Ano", medidas: "Medidas", tirada: "Tiragem", papel: "Papel", serie: "Série", estado: "Situação", precio: "Preço",
    estados: { disponible: "Disponível", reservada: "Reservada", vendida: "Vendida" }, consultarWa: "Perguntar pelo WhatsApp", consultar: "Perguntar por esta obra", mensaje: "Deixar uma mensagem", grande: "Ver em tamanho grande", foto: "Foto",
    escribile: "Escreva", nombre: "Seu nome", tuContacto: "Seu e-mail ou WhatsApp", texto: "Mensagem", enviar: "Enviar", datos: "Seus dados são usados só para responder a você.", quitar: "Tirar", por: "Sobre", mas: "Ver as anteriores",
    hola: "Olá, vi seu trabalho no site.", holaObra: (t) => `Olá, tenho interesse na obra “${t}”.`, enviando: "Enviando…", llego: "Sua mensagem chegou", respuesta: "A resposta vai para", cerrado: "O formulário está fechado agora. Tente por outro dos contatos.",
    fallo: "Não foi possível enviar. Confira o sinal e toque em Enviar de novo: o que você escreveu continua aqui.", falta: { nombre: "Falta seu nome.", contacto: "Deixe um e-mail ou um número de WhatsApp para receber a resposta.", mensaje: "Falta a mensagem." },
    cerrar: "Fechar", ant: "Anterior", sig: "Seguinte", noesta: "Esta página não existe", preparando: "O site está sendo preparado.", reintentar: "Tentar de novo", sinSenal: "Não foi possível abrir", registro: "Data registrada", registroTexto: "A imagem publicada já existia nesta data, atestada por uma autoridade de carimbo do tempo.", comprobantes: "Comprovantes",
    descripcion: (n) => `Galeria virtual de ${n}: xilogravuras, gravuras impressas a partir de madeira entalhada à mão. Veja a obra completa e fale com a artista.` },
  en: { html: "en", galeria: "Online gallery of woodcut prints", oficio: "Woodcut prints", obra: "Work", sobre: "About", novidades: "News", contato: "Contact", otro: "Português", panel: "Studio login", saltar: "Skip to the work",
    vacio: "The work, soon", vacioTexto: "Nothing has been published yet.", todas: "All work", tecnica: "Technique", anio: "Year", medidas: "Size", tirada: "Edition", papel: "Paper", serie: "Series", estado: "Status", precio: "Price",
    estados: { disponible: "Available", reservada: "Reserved", vendida: "Sold" }, consultarWa: "Ask on WhatsApp", consultar: "Ask about this print", mensaje: "Leave a message", grande: "View large", foto: "Photo",
    escribile: "Get in touch", nombre: "Your name", tuContacto: "Your email or WhatsApp", texto: "Message", enviar: "Send", datos: "Your details are only used to reply to you.", quitar: "Remove", por: "About", mas: "See earlier news",
    hola: "Hello, I saw your work on your website.", holaObra: (t) => `Hello, I'm interested in “${t}”.`, enviando: "Sending…", llego: "Your message arrived", respuesta: "The reply will go to", cerrado: "The form is closed right now. Please use one of the other contacts.",
    fallo: "It could not be sent. Check your signal and press Send again: what you wrote is still here.", falta: { nombre: "Your name is missing.", contacto: "Leave an email or a WhatsApp number so you can get a reply.", mensaje: "The message is missing." },
    cerrar: "Close", ant: "Previous", sig: "Next", noesta: "This page doesn't exist", preparando: "The site is being prepared.", reintentar: "Try again", sinSenal: "The page could not be opened", registro: "Date on record", registroTexto: "The published image already existed on this date, as attested by a time-stamping authority.", comprobantes: "Proofs",
    descripcion: (n) => `Online gallery of ${n}: original woodcut prints pulled from hand-carved wood. See the full body of work and contact the artist.` }
};
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const camino = (idioma, o) => (idioma === "en" ? "en/" : "") + (o ? `obra/${O.ficha(o)}/` : "");
const ir = (x, o) => (x.raiz + camino(x.idioma, o)) || "./";
const archivo = (id, t) => `fotos/${id}_${t}.jpg`;
const razon = (f) => (f.w / f.h).toFixed(4);
export const anchoDe = (f, t) => Math.round(f.w * Math.min(1, O.TAMANOS[t] / Math.max(f.w, f.h)));
/* data-foto: si el archivo todavía no se armó, sitio.js lo trae de la base. */
export function imagen(x, f, alt, sizes, primera) {
  return `<img src="${x.raiz}${archivo(f.id, "m")}" srcset="${["p", "m", "g"].map((t) => `${x.raiz}${archivo(f.id, t)} ${anchoDe(f, t)}w`).join(", ")}" sizes="${sizes}" width="${f.w}" height="${f.h}" alt="${esc(alt)}" data-foto="${f.id}"${primera ? ` fetchpriority="high"` : ` loading="lazy"`}>`;
}
const tono = (f) => `style="--tinta:${f.tinta};--letra:var(--${O.esOscura(f.tinta) ? "papel" : "negro"});--r:${razon(f)}"`;
const alt = (x, o) => [o.titulo, O.en(o, "tecnica", x.idioma) || T[x.idioma].oficio.toLowerCase(), o.anio, x.D.sitio.nombre].filter(Boolean).join(", ");

/* Las marcas de gubia que quedan en el borde del taco. Con semilla fija. */
export function gubia(semilla) {
  let s = semilla, p = ""; const az = () => (s = (s * 16807) % 2147483647) / 2147483647, W = 1440, H = 64, n = 120;
  for (let i = 0; i < n; i++) {
    const x = (i + az() * .9) * (W / n), alto = 12 + az() * az() * 52, a = 2 + az() * 4, cae = (az() - .5) * 18 + Math.sin(i / 9) * 12;
    p += `M${x.toFixed(0)} ${H + 2}Q${(x - a + cae / 2).toFixed(1)} ${(H - alto / 2).toFixed(1)} ${(x + cae).toFixed(1)} ${(H - alto).toFixed(1)}Q${(x + a + cae / 2).toFixed(1)} ${(H - alto / 2).toFixed(1)} ${(x + a).toFixed(1)} ${H + 2}Z`;
  }
  return `<svg class="gubia" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path d="${p}"/></svg>`;
}

const contactos = (s) => ({ wa: O.whatsapp(s.whatsapp), ma: O.mail(s.mail), ig: O.instagram(s.instagram) });
const hayContacto = (s) => { const c = contactos(s); return !!(c.wa || c.ma || c.ig || s.formulario); };

function cabeza(x, o) {
  const t = T[x.idioma], s = x.D.sitio, casa = ir(x), otro = { ...x, idioma: x.idioma === "en" ? "pt" : "en" }, N = o ? "p" : "h1";
  const menu = [["#obra", t.obra, x.D.obras.length], ["#sobre", t.sobre, s.sobre || s.fotoSobre], ["#novidades", t.novidades, x.D.publicaciones.length], ["#contato", t.contato, hayContacto(s)]].filter((m) => m[2]);
  return `<a class="saltar" href="#obra">${t.saltar}</a><${N} class="nombre"><a href="${casa}">${esc(s.nombre)}</a></${N}><p class="oficio">${t.oficio}</p>
<nav>${menu.map(([a, n]) => `<a href="${o && a !== "#contato" ? casa : ""}${a}">${n}</a>`).join("")}<a href="${ir(otro, o)}" lang="${T[otro.idioma].html}" hreflang="${T[otro.idioma].html}">${t.otro}</a></nav>`;
}
const leyenda = (x, o) => `<span class="leyenda"><b>${esc(o.titulo)}</b><span>${esc([o.tirada, o.anio].filter(Boolean).join(" · "))}</span></span>`;

function portada(x) {
  const { sitio: s, obras, publicaciones } = x.D, t = T[x.idioma], [una, ...resto] = obras, frase = O.en(s, "frase", x.idioma), sobre = O.en(s, "sobre", x.idioma);
  let h = una
    ? `<header class="taco primera" ${tono(una.fotos[0])}><div class="cabeza">${cabeza(x)}</div><a class="estampa" id="obra" href="${ir(x, una)}">${imagen(x, una.fotos[0], alt(x, una), "(max-width:800px) 88vw, 50vw", true)}${leyenda(x, una)}</a>${gubia(4711)}</header>`
    : `<header class="taco primera sola"><div class="cabeza">${cabeza(x)}</div>${gubia(4711)}</header>`;
  h += "<main>";
  if (!una) h += `<section class="hoja" id="obra"><h2>${t.vacio}</h2><p>${t.vacioTexto}</p></section>`;
  if (frase) h += `<p class="hoja frase">${esc(frase)}</p>`;
  if (resto.length) h += `<section class="mural" aria-label="${t.obra}">${resto.map((o) => `<a class="taco estampa" ${tono(o.fotos[0])} href="${ir(x, o)}">${imagen(x, o.fotos[0], alt(x, o), "(max-width:640px) 80vw, 32vw")}${leyenda(x, o)}</a>`).join("")}</section>`;
  if (sobre || s.fotoSobre) h += `<section class="hoja sobre" id="sobre"><h2>${esc(s.nombre)}</h2><div class="dos${sobre && s.fotoSobre ? "" : " solo"}">${s.fotoSobre ? imagen(x, s.fotoSobre, s.nombre, "(max-width:800px) 90vw, 36vw") : ""}${sobre ? `<p class="parrafo">${esc(sobre)}</p>` : ""}</div></section>`;
  if (publicaciones.length) h += `<section class="hoja" id="novidades"><h2>${t.novidades}</h2>${publicaciones.map((p, i) => { const tit = O.en(p, "titulo", x.idioma), tx = O.en(p, "texto", x.idioma);
    const a = `<article class="nota"><time datetime="${esc(p.fecha)}">${O.fecha(p.fecha, x.idioma)}</time><div><h3>${esc(tit)}</h3>${tx ? `<p class="parrafo">${esc(tx)}</p>` : ""}${p.fotos.length ? `<div class="fotos">${p.fotos.map((f) => `<button type="button" style="--r:${razon(f)}" data-ver="${f.id}" aria-label="${t.grande}">${imagen(x, f, tit, "(max-width:800px) 90vw, 30vw")}</button>`).join("")}</div>` : ""}</div></article>`;
    return i === 3 ? `<details><summary>${t.mas}</summary>${a}` : a; }).join("")}${publicaciones.length > 3 ? "</details>" : ""}</section>`;
  return h + "</main>";
}

/* El certificado que corresponde a una foto: el primero que la nombra. */
export const seloDe = (selos, f) => (f.sha && [...(selos || [])].sort((a, b) => (a.id < b.id ? -1 : 1)).find((s) => s.tsaHora && s.manifiesto.includes(f.sha))) || null;
function ficha(x, o) {
  const t = T[x.idioma], s = x.D.sitio, i = x.D.obras.indexOf(o), ant = x.D.obras[i - 1], sig = x.D.obras[i + 1], { wa } = contactos(s), f = o.fotos[0], selo = seloDe(x.selos, f), des = O.en(o, "descripcion", x.idioma);
  const datos = [[t.tecnica, O.en(o, "tecnica", x.idioma)], [t.anio, o.anio], [t.medidas, O.medidas(o, x.idioma)], [t.tirada, o.tirada], [t.papel, o.papel], [t.serie, o.serie], [t.estado, t.estados[o.estado]], [t.precio, ["reservada", "vendida"].includes(o.estado) ? "" : o.precio]].filter((d) => d[1]);
  return `<header class="taco chica" ${tono(f)}><div class="cabeza">${cabeza(x, o)}</div></header>
<main class="ficha" id="obra" data-obra="${esc(o.id)}" data-titulo="${esc(o.titulo)}"><div class="taco colgada" ${tono(f)}><button type="button" data-ver="${f.id}" aria-label="${t.grande}">${imagen(x, f, alt(x, o), "(max-width:800px) 90vw, 60vw", true)}</button>${gubia(977)}</div>
<div class="hoja datos"><div><h1>${esc(o.titulo)}</h1>${des ? `<p class="parrafo">${esc(des)}</p>` : ""}<div class="botones">${wa ? `<a class="boton" target="_blank" rel="noopener" href="${esc(O.enlaceWa(wa, t.holaObra(o.titulo)))}">${t.consultarWa}</a>` : ""}${s.formulario ? `<a class="boton${wa ? " linea" : ""}" href="#contato">${wa ? t.mensaje : t.consultar}</a>` : ""}</div></div>
<div>${datos.length ? `<dl>${datos.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>` : ""}${selo ? `<details class="registro"><summary>${t.registro}: ${O.fecha(selo.tsaHora, x.idioma)}</summary><p>${t.registroTexto}</p><p class="huella">SHA-256 ${f.sha}</p><p><a href="${x.raiz}selos/${esc(selo.id)}/">${t.comprobantes}</a></p></details>` : ""}</div>
${o.fotos.length > 1 ? `<div class="fotos">${o.fotos.slice(1).map((g, j) => `<button type="button" style="--r:${razon(g)}" data-ver="${g.id}" aria-label="${t.foto} ${j + 2}">${imagen(x, g, `${o.titulo}, ${t.foto.toLowerCase()} ${j + 2}`, "(max-width:800px) 90vw, 30vw")}</button>`).join("")}</div>` : ""}</div>
<nav class="hoja vecinas">${ant ? `<a rel="prev" href="${ir(x, ant)}">← ${esc(ant.titulo)}</a>` : ""}<a href="${ir(x)}#obra">${t.todas}</a>${sig ? `<a rel="next" href="${ir(x, sig)}">${esc(sig.titulo)} →</a>` : ""}</nav></main>`;
}

function contacto(x, o) {
  const s = x.D.sitio, t = T[x.idioma], { wa, ma, ig } = contactos(s), pie = `<footer class="taco pie"><span>© ${esc(s.nombre)}</span><a href="${x.raiz}panel.html" rel="nofollow">${t.panel}</a></footer>`;
  if (!hayContacto(s)) return pie;
  return `<section class="taco contato" id="contato">${gubia(31)}<div class="dentro"><div><h2>${t.escribile}</h2><ul>${wa ? `<li><a target="_blank" rel="noopener" href="${esc(O.enlaceWa(wa, o ? t.holaObra(o.titulo) : t.hola))}">WhatsApp</a></li>` : ""}${ma ? `<li><a href="mailto:${esc(ma)}">${esc(ma)}</a></li>` : ""}${ig ? `<li><a target="_blank" rel="noopener me" href="https://www.instagram.com/${esc(ig)}/">Instagram @${esc(ig)}</a></li>` : ""}${s.lugar ? `<li>${esc(s.lugar)}</li>` : ""}</ul></div>
${s.formulario ? `<form id="form" novalidate>${o ? `<p id="porObra">${t.por} “${esc(o.titulo)}” <button type="button">${t.quitar}</button></p>` : ""}<label>${t.nombre}<input id="cNombre" maxlength="80" autocomplete="name"></label><label>${t.tuContacto}<input id="cContacto" maxlength="120" autocomplete="email"></label><label>${t.texto}<textarea id="cMensaje" maxlength="2000"></textarea></label><label class="trampa" aria-hidden="true">Website<input id="cWeb" tabindex="-1" autocomplete="off"></label><button class="boton" id="cEnviar">${t.enviar}</button><p id="cDicho" role="status"></p><p class="chico">${t.datos}</p></form>` : ""}</div></section>${pie}`;
}
export const cuerpo = (x, o) => (o ? ficha(x, o) : portada(x)) + contacto(x, o);

export function tituloDe(x, o) { return (o ? o.titulo + " · " : "") + `${x.D.sitio.nombre} · ${o ? T[x.idioma].oficio : T[x.idioma].galeria}`; }
function estructurados(x, o) {
  const s = x.D.sitio, t = T[x.idioma], ig = O.instagram(s.instagram), u = (r) => x.base + r;
  const persona = { "@type": "Person", "@id": u("#artista"), name: s.nombre, jobTitle: t.oficio, url: u(""), ...(s.sobre ? { description: O.en(s, "sobre", x.idioma).slice(0, 500) } : {}), ...(ig ? { sameAs: [`https://www.instagram.com/${ig}/`] } : {}) };
  const obra = (w) => ({ "@type": "VisualArtwork", "@id": u(camino("pt", w)) + "#obra", name: w.titulo, url: u(camino(x.idioma, w)), artform: x.idioma === "en" ? "Woodcut print" : "Xilogravura", image: { "@type": "ImageObject", contentUrl: u(archivo(w.fotos[0].id, "g")), creditText: s.nombre, copyrightNotice: "© " + s.nombre, creator: { "@id": u("#artista") } }, creator: { "@id": u("#artista") },
    ...(w.tecnica ? { artMedium: O.en(w, "tecnica", x.idioma) } : {}), ...(w.papel ? { artworkSurface: w.papel } : {}), ...(w.anio ? { dateCreated: w.anio } : {}), ...(w.tirada ? { artEdition: w.tirada } : {}), ...(w.alto && w.ancho ? { height: { "@type": "Distance", name: w.alto + " cm" }, width: { "@type": "Distance", name: w.ancho + " cm" } } : {}), ...(w.descripcion ? { description: O.en(w, "descripcion", x.idioma) } : {}), ...(w.serie ? { isPartOf: { "@type": "VisualArtwork", name: w.serie } } : {}), ...oferta(w) });
  /* A la venta se dice sólo si ella lo dijo: estado «disponible» y un precio que se entiende. */
  function oferta(w) { const p = w.estado === "disponible" && O.precio(w.precio); return p ? { offers: { "@type": "Offer", price: p.valor, priceCurrency: p.moneda, availability: "https://schema.org/InStock", url: u(camino(x.idioma, w)) } } : {}; }
  return { "@context": "https://schema.org", "@graph": o ? [obra(o), persona, { "@type": "BreadcrumbList", itemListElement: [[s.nombre, camino(x.idioma)], [o.titulo, camino(x.idioma, o)]].map(([name, r], i) => ({ "@type": "ListItem", position: i + 1, name, item: u(r) })) }] : [{ "@type": "WebSite", url: u(""), name: s.nombre, inLanguage: [T.pt.html, T.en.html] }, persona, { "@type": ["CollectionPage", "ImageGallery"], url: u(camino(x.idioma)), name: tituloDe(x), about: { "@id": u("#artista") }, inLanguage: t.html, mainEntity: { "@type": "ItemList", numberOfItems: x.D.obras.length, itemListElement: x.D.obras.map((w, i) => ({ "@type": "ListItem", position: i + 1, item: { "@id": u(camino("pt", w)) + "#obra" } })) } }, ...x.D.obras.map(obra)] };
}
/* La página entera, lista para guardar en un archivo. */
export function pagina(x, o) {
  const t = T[x.idioma], s = x.D.sitio, f = (o || x.D.obras[0] || { fotos: [] }).fotos[0], url = (i) => x.base + camino(i, o);
  const des = o ? [O.en(o, "descripcion", x.idioma), [`${o.titulo}, ${t.oficio.toLowerCase()}`, O.en(o, "tecnica", x.idioma), O.medidas(o, x.idioma), o.anio, s.nombre].filter(Boolean).join(" · "), O.en(o, "descripcion", x.idioma) ? "" : t.descripcion(s.nombre)].filter(Boolean).join(" — ").slice(0, 280) : (O.en(s, "frase", x.idioma) ? O.en(s, "frase", x.idioma) + " " : "") + t.descripcion(s.nombre);
  return `<!DOCTYPE html>
<html lang="${t.html}"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(tituloDe(x, o))}</title><meta name="description" content="${esc(des)}">
<meta name="robots" content="index,follow,max-image-preview:large"><link rel="canonical" href="${esc(url(x.idioma))}">
<link rel="alternate" hreflang="${T.pt.html}" href="${esc(url("pt"))}"><link rel="alternate" hreflang="en" href="${esc(url("en"))}"><link rel="alternate" hreflang="x-default" href="${esc(url("pt"))}">
<meta property="og:type" content="${o ? "article" : "website"}"><meta property="og:title" content="${esc(tituloDe(x, o))}"><meta property="og:description" content="${esc(des)}"><meta property="og:url" content="${esc(url(x.idioma))}"><meta property="og:locale" content="${x.idioma === "en" ? "en_US" : "pt_BR"}">
${f ? `<meta property="og:image" content="${x.base}${archivo(f.id, "m")}"><meta property="og:image:width" content="${anchoDe(f, "m")}"><meta property="og:image:height" content="${Math.round(anchoDe(f, "m") * f.h / f.w)}"><meta property="og:image:alt" content="${esc(o ? alt(x, o) : s.nombre)}"><meta name="twitter:card" content="summary_large_image">` : ""}
<meta name="theme-color" content="${f ? f.tinta : "#16181b"}"><link rel="icon" href="${x.raiz}favicon.svg" type="image/svg+xml"><link rel="preload" href="${x.raiz}letras/grenze-latin-700-normal.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="${x.raiz}sitio.css">
<script type="application/ld+json">${JSON.stringify(estructurados(x, o)).replace(/</g, "\\u003c")}</script></head>
<body data-idioma="${x.idioma}" data-raiz="${x.raiz}"${x.armado ? ` data-armado="${x.armado}" data-huella="${O.huellaDe(x.D)}"` : ""}>
${cuerpo(x, o)}
<script type="module" src="${x.raiz}sitio.js"></script></body></html>
`;
}
/* Todas las páginas: [ruta del archivo, idioma, obra]. */
export const paginas = (D) => ["pt", "en"].flatMap((i) => [null, ...D.obras].map((o) => [camino(i, o) + "index.html", i, o]));
export function mapa(D, base) {
  const cuando = (o) => { const f = (o ? [o] : [D.sitio, ...D.obras, ...D.publicaciones]).map((x) => x.actualizadoEn || "").sort().pop(); return /^\d{4}-\d{2}-\d{2}T/.test(f) ? `<lastmod>${esc(f)}</lastmod>` : ""; };
  const u = (o) => ["pt", "en"].map((i) => `<url><loc>${esc(base + camino(i, o))}</loc>${cuando(o)}<xhtml:link rel="alternate" hreflang="pt-BR" href="${esc(base + camino("pt", o))}"/><xhtml:link rel="alternate" hreflang="en" href="${esc(base + camino("en", o))}"/>${(o ? o.fotos : D.obras.map((w) => w.fotos[0])).map((f) => `<image:image><image:loc>${esc(base + archivo(f.id, "g"))}</image:loc></image:image>`).join("")}</url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${[null, ...D.obras].map(u).join("\n")}\n</urlset>\n`;
}
