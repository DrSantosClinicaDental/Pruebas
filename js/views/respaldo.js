import { exportarTodo, importarTodo, getConfig, setConfig } from '../db.js';
import { fmtFechaHora, toast, hoyISO } from '../ui.js';

export async function render(el) {
  const ultimo = await getConfig('ultimoRespaldo');
  const est = await navigator.storage?.estimate?.();
  const persist = await navigator.storage?.persisted?.();
  const mb = b => (b / 1048576).toFixed(1) + ' MB';

  el.innerHTML = `
    <h1>Respaldo</h1>
    <div class="alert warn">Los expedientes viven <strong>solo en este teléfono</strong>. Si se borran los datos de Chrome, se desinstala la app o se pierde el teléfono, se pierden también. Haga un respaldo al menos una vez por semana y guárdelo fuera del teléfono (correo, Drive o su computadora).</div>
    <section class="card">
      <h2>Estado</h2>
      <ul class="mini">
        <li>Último respaldo: <strong>${ultimo ? fmtFechaHora(ultimo) : 'nunca'}</strong></li>
        <li>Almacenamiento protegido contra borrado automático: <strong>${persist ? 'Sí' : 'No confirmado'}</strong></li>
        ${est ? `<li>Espacio usado: ${mb(est.usage)} de ${mb(est.quota)} disponibles</li>` : ''}
      </ul>
    </section>
    <section class="card">
      <h2>Crear respaldo</h2>
      <p class="sub">Genera un archivo con todos los pacientes, historias, notas y configuración.</p>
      <div class="btn-row"><button class="btn primary" id="compartir">Compartir respaldo</button><button class="btn" id="descargar">Descargar archivo</button></div>
    </section>
    <section class="card">
      <h2>Restaurar</h2>
      <p class="sub">Sirve para pasar los datos a otro dispositivo o recuperarlos. <strong>Reemplaza</strong> todo lo que hay en este dispositivo.</p>
      <input type="file" id="archivo" accept="application/json,.json">
    </section>`;

  const generar = async () => {
    const json = await exportarTodo();
    const nombre = `respaldo-expediente-${hoyISO()}.json`;
    return new File([JSON.stringify(json)], nombre, { type: 'application/json' });
  };
  const marcar = async () => { await setConfig('ultimoRespaldo', new Date().toISOString()); render(el); };

  el.querySelector('#descargar').addEventListener('click', async () => {
    const f = await generar();
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(f), download: f.name });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast('Respaldo descargado'); marcar();
  });
  el.querySelector('#compartir').addEventListener('click', async () => {
    const f = await generar();
    if (navigator.canShare?.({ files: [f] })) {
      try { await navigator.share({ files: [f], title: f.name }); toast('Respaldo compartido'); marcar(); }
      catch (e) { if (e.name !== 'AbortError') toast('No se pudo compartir', 'err'); }
    } else toast('Este navegador no permite compartir archivos; use Descargar', 'err');
  });
  el.querySelector('#archivo').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    if (!confirm('Esto reemplazará TODOS los datos de este dispositivo con el respaldo seleccionado. ¿Continuar?')) return;
    try { await importarTodo(JSON.parse(await f.text())); toast('Respaldo restaurado'); location.hash = '#/'; }
    catch (err) { toast(err.message, 'err'); }
  });
}
