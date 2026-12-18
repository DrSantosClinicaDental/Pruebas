import { openDB, getConfig, setConfig } from './db.js';
import { esc, hashPin } from './ui.js';
import { USUARIOS, usuarioActivo, entrarComo, cambiarUsuario } from './usuarios.js';
import * as inicio from './views/inicio.js';
import * as pacientes from './views/pacientes.js';
import * as historia from './views/historia.js';
import * as notas from './views/notas.js';
import * as perfil from './views/perfil.js';
import * as respaldo from './views/respaldo.js';
import * as odontograma from './views/odontograma.js';
import * as estudios from './views/estudios.js';
import * as receta from './views/receta.js';
import * as vademecum from './views/vademecum.js';
import * as documentos from './views/documentos.js';
import * as presupuestos from './views/presupuestos.js';
import * as registro from './views/registro.js';
import * as ilustraciones from './views/ilustraciones.js';

// Rutas (#/...). Los módulos de las siguientes sesiones se agregan aquí.
const ID = '([\\w-]+)';
const rutas = [
  [/^#?\/?$/, inicio.render],
  [/^#\/pacientes$/, pacientes.lista],
  [/^#\/paciente\/nuevo$/, el => pacientes.form(el)],
  [new RegExp(`^#/paciente/${ID}/editar$`), pacientes.form],
  [new RegExp(`^#/paciente/${ID}$`), pacientes.detalle],
  [new RegExp(`^#/historia/${ID}/imprimir(?:/${ID})?$`), historia.imprimir],
  [new RegExp(`^#/historia/${ID}$`), historia.editar],
  [new RegExp(`^#/notas/${ID}$`), notas.render],
  [new RegExp(`^#/odontograma/${ID}$`), odontograma.render],
  [new RegExp(`^#/estudios/${ID}(?:/(\\d+))?$`), estudios.render],
  [/^#\/recetas$/, receta.lista],
  [/^#\/receta\/nueva(?:\/(mx|us))?$/, (el, modo) => receta.render(el, 'nueva', modo)],
  [new RegExp(`^#/receta/ver/${ID}$`), (el, id) => receta.ver(el, id)],
  [new RegExp(`^#/receta/${ID}/ver/${ID}$`), receta.ver],
  [new RegExp(`^#/receta/${ID}$`), (el, pid) => receta.render(el, pid)],
  [/^#\/vademecum$/, vademecum.render],
  [/^#\/documentos$/, documentos.catalogo],
  [/^#\/doc\/(\w+)(?:\/([\w-]+))?(?:\/([\w-]+))?$/, documentos.ver],
  [/^#\/presupuestos$/, presupuestos.general],
  [/^#\/presupuestos\/nuevo$/, presupuestos.nuevo],
  [/^#\/precios$/, presupuestos.precios],
  [new RegExp(`^#/presupuestos/${ID}$`), presupuestos.lista],
  [new RegExp(`^#/presupuesto/${ID}/${ID}/recibo/${ID}$`), presupuestos.recibo],
  [new RegExp(`^#/presupuesto/${ID}/${ID}/imprimir$`), presupuestos.imprimirPresupuesto],
  [new RegExp(`^#/presupuesto/${ID}/${ID}/estudios$`), presupuestos.solicitudEstudios],
  [new RegExp(`^#/presupuesto/${ID}/${ID}$`), presupuestos.editar],
  [/^#\/ilustraciones$/, ilustraciones.render],
  [/^#\/registro$/, el => registro.inicio(el)],
  [/^#\/registro\/llenar$/, registro.llenar],
  [new RegExp(`^#/registro/${ID}$`), registro.inicio],
  [/^#\/perfil$/, perfil.render],
  [/^#\/respaldo$/, respaldo.render],
];

const app = document.getElementById('app');

async function navegar() {
  if (!usuarioActivo()) return selector();
  if (await bloqueado()) return;
  const h = location.hash || '#/';
  for (const [re, fn] of rutas) {
    const m = h.match(re);
    if (!m) continue;
    document.body.classList.toggle('kiosco', h === '#/registro/llenar');
    try { await fn(app, ...m.slice(1)); }
    catch (e) { console.error(e); app.innerHTML = `<div class="alert danger">Ocurrió un error: ${esc(e.message)}</div>`; }
    scrollTo(0, 0);
    document.querySelectorAll('.bottomnav a').forEach(a => a.classList.toggle('on', h.startsWith(a.getAttribute('href')) && (a.getAttribute('href') !== '#/' || h === '#/' || h === '')));
    return;
  }
  app.innerHTML = '<p class="card">Página no encontrada. <a href="#/">Ir al inicio</a></p>';
}

// ---------- Elegir usuario ----------
function selector() {
  document.body.classList.add('locked');
  app.innerHTML = `<div class="lock selector"><h1>¿Quién entra?</h1>
    <div class="usuarios">${USUARIOS.map(u => `<button class="usuario" data-u="${u.id}">
      ${u.logo ? `<img src="${u.logo}" alt="">` : `<span class="iniciales">${esc(u.nombre.replace(/^(Dra?\.|C\.D\.)\s*/, '').split(' ').slice(0, 2).map(x => x[0]).join(''))}</span>`}
      <b>${esc(u.nombre)}</b></button>`).join('')}</div>
    <label class="chk"><input type="checkbox" id="recordar"> Entrar siempre con este usuario en este dispositivo</label>
    <p class="hint">Cada usuario tiene sus propios expedientes y su propio PIN.</p></div>`;
  app.querySelectorAll('[data-u]').forEach(b => b.addEventListener('click', () => entrarComo(b.dataset.u, app.querySelector('#recordar').checked)));
}

// ---------- Bloqueo con PIN (obligatorio: se crea la primera vez) ----------
const MINUTOS_BLOQUEO = 5;
async function bloqueado() {
  if (sessionStorage.getItem('desbloqueado') === '1') return false;
  const pinHash = await getConfig('pinHash'), u = usuarioActivo();
  document.body.classList.add('locked');
  const entrar = () => { sessionStorage.setItem('desbloqueado', '1'); document.body.classList.remove('locked'); navegar(); };
  app.innerHTML = `<form class="lock" id="lock"><h1>${esc(u.nombre)}</h1>
    ${pinHash ? '<p class="sub">Escriba su PIN</p>' : '<p class="sub">Cree un PIN de 4 a 6 dígitos para proteger sus expedientes. Se pedirá cada vez que abra la app.</p>'}
    <input type="password" inputmode="numeric" maxlength="6" id="pinIn" placeholder="PIN" autofocus autocomplete="off">
    ${pinHash ? '' : '<input type="password" inputmode="numeric" maxlength="6" id="pinIn2" placeholder="Repita el PIN" autocomplete="off">'}
    <button class="btn primary">${pinHash ? 'Entrar' : 'Guardar PIN y entrar'}</button><p class="err" id="pinErr"></p>
    ${pinHash ? '<button type="button" class="linkbtn" id="olvide">¿Olvidó su PIN?</button>' : ''}
    ${USUARIOS.length > 1 ? '<button type="button" class="linkbtn" id="otroUsuario">Cambiar de usuario</button>' : ''}</form>`;
  app.querySelector('#otroUsuario')?.addEventListener('click', cambiarUsuario);
  app.querySelector('#olvide')?.addEventListener('click', () => olvidePin(u));
  app.querySelector('#lock').addEventListener('submit', async e => {
    e.preventDefault();
    const v = app.querySelector('#pinIn').value, err = app.querySelector('#pinErr');
    const espera = +sessionStorage.getItem('pinEspera') || 0;
    if (pinHash && Date.now() < espera) return (err.textContent = `Demasiados intentos. Espere ${Math.ceil((espera - Date.now()) / 1000)} segundos.`);
    if (pinHash) {
      if ((await hashPin(v)) === pinHash) { sessionStorage.removeItem('pinFallos'); return entrar(); }
      const f = (+sessionStorage.getItem('pinFallos') || 0) + 1; sessionStorage.setItem('pinFallos', f);
      if (f % 5 === 0) sessionStorage.setItem('pinEspera', Date.now() + 30000);
      return (err.textContent = f % 5 === 0 ? 'PIN incorrecto. Espere 30 segundos para intentar de nuevo.' : 'PIN incorrecto');
    }
    if (!/^\d{4,6}$/.test(v)) return (err.textContent = 'El PIN debe tener de 4 a 6 dígitos');
    if (v !== app.querySelector('#pinIn2').value) return (err.textContent = 'Los PIN no coinciden');
    await setConfig('pinHash', await hashPin(v)); entrar();
  });
  return true;
}
// Recuperación: con la clave para compartir (iPhone ↔ iPad) se crea un PIN nuevo sin perder datos;
// si no hay clave, solo queda borrar los datos de ese usuario en este equipo y volver a recibirlos del otro.
async function olvidePin(u) {
  const clave = await getConfig('claveSync', '');
  app.innerHTML = `<div class="lock olvido"><h1>¿Olvidó su PIN?</h1>
    <p class="sub">Primero intente con el PIN que usa en su otro dispositivo: si pasó un respaldo completo a este equipo, el PIN viajó con él.</p>
    ${clave ? `<form id="porClave" class="card"><h2>Crear un PIN nuevo con su clave para compartir</h2>
      <p class="hint">Es la clave que escribió en Respaldo → "Compartir entre iPhone e iPad". Sus datos se conservan.</p>
      <input type="password" id="clv" placeholder="Clave para compartir" autocomplete="off">
      <button class="btn primary">Verificar</button><p class="err" id="clvErr"></p></form>` : ''}
    <form id="porBorrado" class="card"><h2>Empezar de cero en este equipo</h2>
      <p class="hint">Borra <b>todos los datos de ${esc(u.nombre)} en este equipo</b> (pacientes, recetas, presupuestos, perfil y PIN). Úselo solo si esos datos también están en su otro dispositivo: después los vuelve a recibir por AirDrop. No afecta a otros usuarios.</p>
      <input id="conf" placeholder='Escriba BORRAR para confirmar' autocomplete="off" autocapitalize="characters">
      <button class="btn danger">Borrar y crear PIN nuevo</button><p class="err" id="borErr"></p></form>
    <button type="button" class="linkbtn" id="volver">‹ Volver</button></div>`;
  app.querySelector('#volver').addEventListener('click', navegar);
  app.querySelector('#porClave')?.addEventListener('submit', async e => {
    e.preventDefault();
    if (app.querySelector('#clv').value !== clave) return (app.querySelector('#clvErr').textContent = 'La clave no coincide');
    sessionStorage.removeItem('pinFallos'); sessionStorage.removeItem('pinEspera');
    await setConfig('pinHash', null); navegar(); // pide crear un PIN nuevo
  });
  app.querySelector('#porBorrado').addEventListener('submit', async e => {
    e.preventDefault();
    if (app.querySelector('#conf').value.trim().toUpperCase() !== 'BORRAR') return (app.querySelector('#borErr').textContent = 'Escriba BORRAR para confirmar');
    (await openDB()).close();
    const r = indexedDB.deleteDatabase(u.db);
    r.onsuccess = r.onerror = r.onblocked = () => { ['desbloqueado', 'pinFallos', 'pinEspera'].forEach(k => sessionStorage.removeItem(k)); location.reload(); };
  });
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) sessionStorage.setItem('ocultoEn', Date.now());
  else if (Date.now() - (+sessionStorage.getItem('ocultoEn') || Date.now()) > MINUTOS_BLOQUEO * 60000) {
    sessionStorage.removeItem('desbloqueado'); navegar();
  }
});

// ---------- PWA ----------
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); window.__installPrompt = e; });
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js');
  // Recarga una vez cuando se publica una versión nueva (no en la primera instalación).
  const habiaControl = !!navigator.serviceWorker.controller;
  let recargado = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (habiaControl && !recargado) { recargado = true; location.reload(); } });
}
navigator.storage?.persist?.(); // pide que el navegador no borre los datos por falta de espacio

window.addEventListener('hashchange', navegar);
if (usuarioActivo()) openDB().then(navegar); else selector();
