// Compartir datos entre el iPhone y el iPad del consultorio sin servidor:
// un archivo cifrado (AES-GCM, clave derivada con PBKDF2) que se envía por AirDrop
// y se UNE a los datos del otro dispositivo. No borra nada: agrega lo nuevo y,
// si un registro existe en ambos, conserva la versión modificada más recientemente.
import { exportarTodo, deserializar, putRaw, get, all, getConfig, setConfig, audit, STORES } from './db.js';
import { usuarioActivo, USUARIOS } from './usuarios.js';
const PREF = usuarioActivo()?.folio || 'DS';

const ITER = 600000;
const CONFIG_COMPARTIDA = ['perfil', 'precios', 'vadPropio', 'vadValidado'];
const SECUENCIAS = [['folioSeq', 'pacientes', new RegExp('^' + PREF + '-(\\d+)$')], ['presupuestoSeq', 'presupuestos', /^P-(\d+)$/], ['recetaSeq', 'recetas', /^R-(\d+)$/]];

const toB64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const fromB64 = str => { const b = atob(str), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };

async function llave(clave, salt) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(clave), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export async function crearArchivo(clave, dispositivo) {
  const datos = new TextEncoder().encode(JSON.stringify(await exportarTodo()));
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const cif = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await llave(clave, salt), datos));
  const sobre = { app: 'expediente-dental-sync', v: 1, usuario: usuarioActivo()?.id || 'santos', de: dispositivo || '', creado: new Date().toISOString(), iter: ITER, salt: toB64(salt), iv: toB64(iv), datos: toB64(cif) };
  const fecha = sobre.creado.slice(0, 16).replace(/[-:T]/g, '');
  return new File([JSON.stringify(sobre)], `datos-consultorio-${(dispositivo || 'equipo').replace(/[^\w]+/g, '-')}-${fecha}.json`, { type: 'application/json' });
}

export async function abrirArchivo(texto, clave) {
  let sobre; try { sobre = JSON.parse(texto); } catch { throw new Error('El archivo no es válido.'); }
  if (sobre.app === 'expediente-dental') throw new Error('Este archivo es un respaldo completo. Para reemplazar todo use "Restaurar"; para unir datos use un archivo creado con "Enviar a mi otro dispositivo".');
  if (sobre.app !== 'expediente-dental-sync') throw new Error('El archivo no es de esta app.');
  if ((sobre.usuario || 'santos') !== (usuarioActivo()?.id || 'santos')) throw new Error(`Este archivo es de ${USUARIOS.find(u => u.id === (sobre.usuario || 'santos'))?.nombre.replace(/\.$/, '') || 'otro usuario'}; entre con ese usuario para recibirlo.`);
  try {
    const plano = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(sobre.iv) }, await llave(clave, fromB64(sobre.salt)), fromB64(sobre.datos));
    return { ...sobre, json: JSON.parse(new TextDecoder().decode(plano)) };
  } catch { throw new Error('La clave no coincide con la del otro dispositivo.'); }
}

export async function unir(json) {
  const r = { nuevos: {}, actualizados: 0, renumerados: [], repetidos: [] };
  const nuevosIds = new Set();
  for (const name of Object.keys(STORES)) {
    if (name === 'config' || !json.data[name]) continue;
    for (const f of await deserializar(json.data[name])) {
      const loc = await get(name, f.id);
      if (!loc) { await putRaw(name, f); nuevosIds.add(f.id); if (name !== 'auditoria') r.nuevos[name] = (r.nuevos[name] || 0) + 1; }
      else if (name !== 'auditoria' && (f._mod || '') > (loc._mod || '')) { await putRaw(name, f); r.actualizados++; }
    }
  }
  // Ajustes compartidos: se queda el más reciente.
  for (const c of json.data.config || []) {
    if (!CONFIG_COMPARTIDA.includes(c.key)) continue;
    const loc = await get('config', c.key);
    if (!loc || (c._mod || '') > (loc._mod || '')) await putRaw('config', c);
  }
  // Folios: los contadores toman el número más alto de ambos dispositivos.
  const remota = Object.fromEntries((json.data.config || []).map(c => [c.key, c.value]));
  for (const [key, store, re] of SECUENCIAS) {
    const filas = await all(store);
    let seq = Math.max(await getConfig(key, 0), +remota[key] || 0, ...filas.map(x => +(re.exec(x.folio || '')?.[1] || 0)));
    const porFolio = {};
    filas.forEach(x => { if (x.folio) (porFolio[x.folio] ||= []).push(x); });
    for (const [folio, grupo] of Object.entries(porFolio)) {
      if (grupo.length < 2) continue;
      if (store === 'pacientes') { // el paciente recién recibido toma un folio nuevo
        for (const x of grupo.filter(g => nuevosIds.has(g.id)).slice(grupo.every(g => nuevosIds.has(g.id)) ? 1 : 0)) {
          const nuevo = PREF + '-' + String(++seq).padStart(4, '0');
          await putRaw(store, { ...x, folio: nuevo, _mod: new Date().toISOString() });
          r.renumerados.push(`${[x.nombre, x.apellido1].filter(Boolean).join(' ')}: ${folio} → ${nuevo}`);
        }
      } else r.repetidos.push(folio);
    }
    await setConfig(key, seq);
  }
  await setConfig('ultimaSync', new Date().toISOString());
  await audit('unir datos', 'todo', json.exportado);
  return r;
}
