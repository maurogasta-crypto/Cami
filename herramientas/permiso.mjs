// ─────────────────────────────────────────────────────────────────────────────
// herramientas/permiso.mjs — Claude da el permiso a quien lo pidió. permiso-2 (24-dic-2026)
//
//   node herramientas/permiso.mjs                    quiénes pidieron entrar
//   node herramientas/permiso.mjs dar <mail>         le da el permiso y borra el pedido
//
// SÓLO a un mail que Mauro haya dicho en el chat: el permiso deja cambiar todo el
// sitio y leer las consultas. Las reglas (v3) no dejan más que esto: ni a quien
// no lo pidió, ni con otro mail, ni apagar o borrar a nadie.
// ─────────────────────────────────────────────────────────────────────────────
import { D, entrar, enCampos, correr } from "./agente.mjs";
correr(async () => {
  const [orden, quien] = process.argv.slice(2), A = await entrar(), pedidos = await A.listar("solicitudes");
  if (orden !== "dar") return console.log(pedidos.length ? pedidos.map((p) => `${p.nombre} · ${p.mail} · ${p.creadoEn}`).join("\n") : "Nadie pidió entrar.");
  const p = pedidos.find((x) => x.mail.toLowerCase() === String(quien || "").toLowerCase()); if (!p) throw new Error(`Ese mail no pidió entrar todavía: ${quien}`);
  await A.escribir([{ update: { name: `${D}/usuarios/${p.id}`, fields: enCampos({ nombre: p.nombre, email: p.mail, rol: "admin", activo: true, creadoEn: new Date().toISOString() }) }, currentDocument: { exists: false } }, { delete: `${D}/solicitudes/${p.id}` }]);
  console.log(`✓ ${p.nombre} (${p.mail}) ya puede entrar.`);
});
