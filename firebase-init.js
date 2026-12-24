/* ═══════════════════════════════════════════════════════════
   firebase-init.js — EL ÚNICO CONTACTO CON EL SDK DE FIREBASE.
   Sello: init-2 (24-dic-2026)

   Ninguna otra página importa nada de gstatic.com. Si cambia la versión del
   SDK o el proyecto, se toca acá. Es la regla de los otros sitios
   (PROTOCOLO-DESARROLLO § 2, repo `maurogasta-crypto/datos`).

   LA CONFIGURACIÓN NO ES UN SECRETO: identifica el proyecto cami-ab0dc ante
   la API web y no da un solo permiso. Lo que da o niega acceso son las
   reglas de Firestore.

   EL SDK SE CARGA DIFERIDO, con `import()` dentro de un try. Un import
   estático deja la página entera en blanco si gstatic no contesta; así la
   pantalla abre igual y dice qué falta. Lo que se exporta son `let`
   (enlaces vivos): valen `undefined` hasta que `cargarFirebase()` resuelve,
   así que nada que use Firebase puede correr antes de esa espera.
   ═══════════════════════════════════════════════════════════ */

export const VERSION = "init-2";
const SDK = "https://www.gstatic.com/firebasejs/12.16.0/";

export const firebaseConfig = {
  apiKey: "AIzaSyBj8OZFyInP_GuC42RGBHhZvzqxkzxJQk8",
  authDomain: "cami-ab0dc.firebaseapp.com",
  projectId: "cami-ab0dc",
  storageBucket: "cami-ab0dc.firebasestorage.app",
  messagingSenderId: "641906939053",
  appId: "1:641906939053:web:72428962927b6bbe71e224"
};

export let app, auth, db;
export let onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, sendPasswordResetEmail;
export let doc, collection, query, orderBy, limit, getDoc, setDoc, updateDoc, deleteDoc, writeBatch, onSnapshot, serverTimestamp, Bytes;
export let cargado = null;

let _promesa = null;
export function cargarFirebase() {
  if (_promesa) return _promesa;
  _promesa = (async () => {
    let mA, mU, mF;
    try {
      [mA, mU, mF] = await Promise.all([
        import(SDK + "firebase-app.js"),
        import(SDK + "firebase-auth.js"),
        import(SDK + "firebase-firestore.js")
      ]);
    } catch (e) {
      const err = new Error("No se pudo cargar Firebase desde gstatic.com. Suele ser falta de señal o una red que bloquea ese dominio.");
      err.code = "sdk-no-baja"; err.causa = e;
      _promesa = null; cargado = false;
      throw err;
    }
    app = mA.getApps().length ? mA.getApp() : mA.initializeApp(firebaseConfig);
    auth = mU.getAuth(app);
    ({ onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, sendPasswordResetEmail } = mU);
    db = mF.getFirestore(app);
    ({ doc, collection, query, orderBy, limit, getDoc, setDoc, updateDoc, deleteDoc, writeBatch, onSnapshot, serverTimestamp, Bytes } = mF);
    cargado = true;
  })();
  return _promesa;
}
