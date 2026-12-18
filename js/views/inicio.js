import { cambiarUsuario } from '../usuarios.js';
import { all, getConfig } from '../db.js';
import { esc } from '../ui.js';
import { PERFIL_DEFAULT } from '../schemas.js';

export async function render(el) {
  const perfil = { ...PERFIL_DEFAULT, ...(await getConfig('perfil', {})) };
  const n = (await all('pacientes')).length;
  const ultimo = await getConfig('ultimoRespaldo');
  const dias = ultimo ? Math.floor((Date.now() - new Date(ultimo)) / 864e5) : null;
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1); // el iPad se presenta como Mac

  setTimeout(() => el.querySelector('#cambiarUsuario')?.addEventListener('click', cambiarUsuario));
  el.innerHTML = `
    <h1>${esc(perfil.clinica || perfil.odontologo)}</h1>
    <p class="sub">${perfil.clinica ? esc(perfil.odontologo) + ' · ' : ''}Céd. ${esc(perfil.cedula)} · <button class="linkbtn" id="cambiarUsuario">Cambiar de usuario</button></p>
    ${n && (dias === null || dias >= 7) ? `<a class="alert warn" href="#/respaldo">${dias === null ? 'Aún no ha hecho ningún respaldo.' : `Último respaldo hace ${dias} días.`} Toque aquí para respaldar.</a>` : ''}
    ${!standalone ? `<section class="card install">
      <h2>Instalar en este dispositivo</h2>
      ${ios ? '<p>En Safari: toque <strong>Compartir</strong> → <strong>Agregar a pantalla de inicio</strong> → verifique que esté activo <em>Abrir como app web</em> → <strong>Agregar</strong>.</p>'
            : '<p>En Chrome: menú <strong>⋮</strong> → <strong>Instalar aplicación</strong> (o "Agregar a pantalla principal").</p><button class="btn primary hidden" id="instalar">Instalar ahora</button>'}
    </section>` : ''}
    <div class="tiles">
      <a class="tile" href="#/paciente/nuevo"><b>+</b>Nuevo paciente</a>
      <a class="tile" href="#/pacientes"><b>${n}</b>Pacientes</a>
      <a class="tile" href="#/registro"><b>📋</b>Registro por el paciente</a>
      <a class="tile" href="#/recetas"><b>℞</b>Recetas</a>
      <a class="tile" href="#/presupuestos"><b>$</b>Presupuestos</a>
      <a class="tile" href="#/ilustraciones"><b>🎬</b>Ilustraciones</a>
      <a class="tile" href="#/documentos"><b>🖨</b>Documentos</a>
      <a class="tile" href="#/vademecum"><b>💊</b>Vademécum</a>
      <a class="tile" href="#/respaldo"><b>⤓</b>Respaldo</a>
      <a class="tile" href="#/perfil"><b>⚙</b>Perfil y PIN</a>
    </div>`;

  const btn = el.querySelector('#instalar');
  if (btn && window.__installPrompt) {
    btn.classList.remove('hidden');
    btn.addEventListener('click', async () => { window.__installPrompt.prompt(); window.__installPrompt = null; btn.remove(); });
  }
}
