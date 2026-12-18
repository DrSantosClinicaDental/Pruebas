// Almacenamiento local en el teléfono (IndexedDB). Todos los almacenes se crean
// desde ahora para no tener que migrar la base en sesiones futuras.
import { usuarioActivo } from './usuarios.js';
const DB_NAME = usuarioActivo()?.db || 'expediente-dental'; // una base por usuario
const DB_VERSION = 2;
export const STORES = {
  config: { keyPath: 'key' },
  pacientes: { keyPath: 'id' },
  historias: { keyPath: 'id', idx: ['pacienteId'] },
  notas: { keyPath: 'id', idx: ['pacienteId'] },
  odontograma: { keyPath: 'id', idx: ['pacienteId'] },
  estudios: { keyPath: 'id', idx: ['pacienteId'] },
  recetas: { keyPath: 'id', idx: ['pacienteId'] },
  consentimientos: { keyPath: 'id', idx: ['pacienteId'] },
  bitacoras: { keyPath: 'id', idx: ['tipo'] },
  presupuestos: { keyPath: 'id', idx: ['pacienteId'] },
  auditoria: { keyPath: 'id' },
};

let dbPromise;
export function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const r = indexedDB.open(DB_NAME, DB_VERSION);
    r.onupgradeneeded = () => {
      const db = r.result;
      for (const [name, o] of Object.entries(STORES)) {
        if (!db.objectStoreNames.contains(name)) {
          const s = db.createObjectStore(name, { keyPath: o.keyPath });
          (o.idx || []).forEach(i => s.createIndex(i, i));
        }
      }
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
  return dbPromise;
}

const asPromise = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
async function store(name, mode = 'readonly') { return (await openDB()).transaction(name, mode).objectStore(name); }

export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

export async function get(name, key) { return asPromise((await store(name)).get(key)); }
export async function all(name) { return asPromise((await store(name)).getAll()); }
export async function byIndex(name, index, value) { return asPromise((await store(name)).index(index).getAll(value)); }

export async function put(name, obj) {
  if (name !== 'auditoria') obj._mod = new Date().toISOString(); // fecha de última modificación (para unir datos entre dispositivos)
  await asPromise((await store(name, 'readwrite')).put(obj));
  if (name !== 'auditoria' && name !== 'config') await audit('guardar', name, obj.id);
  return obj;
}

// Bitácora interna de cambios (quién/cuándo), útil ante una revisión.
export async function audit(accion, coleccion, ref) {
  const e = { id: uid(), fecha: new Date().toISOString(), accion, coleccion, ref };
  await asPromise((await store('auditoria', 'readwrite')).put(e));
}

export async function getConfig(key, def = null) { const r = await get('config', key); return r ? r.value : def; }
export async function setConfig(key, value) { await put('config', { key, value }); }

export async function siguienteFolio() {
  const n = (await getConfig('folioSeq', 0)) + 1;
  await setConfig('folioSeq', n);
  return (usuarioActivo()?.folio || 'DS') + '-' + String(n).padStart(4, '0');
}

// Guarda tal cual, sin cambiar la fecha de modificación (lo usa la sincronización).
export async function putRaw(name, obj) { return asPromise((await store(name, 'readwrite')).put(obj)); }

// ---------- Respaldo / restauración ----------
const blobToB64 = b => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(b); });
async function serializar(v) {
  if (v instanceof Blob) return { __blob: true, data: await blobToB64(v) };
  if (Array.isArray(v)) return Promise.all(v.map(serializar));
  if (v && typeof v === 'object') { const o = {}; for (const k in v) o[k] = await serializar(v[k]); return o; }
  return v;
}
export async function deserializar(v) {
  if (v && v.__blob) return (await fetch(v.data)).blob();
  if (Array.isArray(v)) return Promise.all(v.map(deserializar));
  if (v && typeof v === 'object') { const o = {}; for (const k in v) o[k] = await deserializar(v[k]); return o; }
  return v;
}

export async function exportarTodo() {
  const data = {};
  for (const name of Object.keys(STORES)) data[name] = await serializar(await all(name));
  return { app: 'expediente-dental', formato: 1, usuario: usuarioActivo()?.id || 'santos', exportado: new Date().toISOString(), data };
}

export async function importarTodo(json) {
  if (json?.app !== 'expediente-dental') throw new Error('El archivo no es un respaldo de esta app.');
  if ((json.usuario || 'santos') !== (usuarioActivo()?.id || 'santos')) throw new Error('Este respaldo es de otro usuario. Entre con ese usuario para restaurarlo.');
  const db = await openDB();
  for (const name of Object.keys(STORES)) {
    const filas = await deserializar(json.data[name] || []);
    const tx = db.transaction(name, 'readwrite');
    const s = tx.objectStore(name);
    s.clear();
    filas.forEach(f => s.put(f));
    await new Promise((res, rej) => { tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
  }
  await audit('restaurar', 'todo', json.exportado);
}
