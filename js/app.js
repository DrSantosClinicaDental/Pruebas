import { openDB, getConfig } from './db.js';
import { esc, hashPin } from './ui.js';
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

// ---------- Bloqueo con PIN ----------
const MINUTOS_BLOQUEO = 5;
async function bloqueado() {
  const pinHash = await getConfig('pinHash');
  if (!pinHash || sessionStorage.getItem('desbloqueado') === '1') return false;
  document.body.classList.add('locked');
  app.innerHTML = `<form class="lock" id="lock"><h1>Expediente protegido</h1>
    <input type="password" inputmode="numeric" maxlength="6" id="pinIn" placeholder="PIN" autofocus>
    <button class="btn primary">Entrar</button><p class="err" id="pinErr"></p></form>`;
  app.querySelector('#lock').addEventListener('submit', async e => {
    e.preventDefault();
    if (await hashPin(app.querySelector('#pinIn').value) === pinHash) {
      sessionStorage.setItem('desbloqueado', '1'); document.body.classList.remove('locked'); navegar();
    } else app.querySelector('#pinErr').textContent = 'PIN incorrecto';
  });
  return true;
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
openDB().then(navegar);
