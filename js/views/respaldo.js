import { exportarTodo, importarTodo, getConfig, setConfig } from '../db.js';
import { fmtFechaHora, toast, hoyISO, esc } from '../ui.js';
import { crearArchivo, abrirArchivo, unir } from '../sync.js';

export async function render(el) {
  const ultimo = await getConfig('ultimoRespaldo');
  const est = await navigator.storage?.estimate?.();
  const persist = await navigator.storage?.persisted?.();
  const mb = b => (b / 1048576).toFixed(1) + ' MB';
  const ipad = /iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const disp = await getConfig('dispositivo', ipad ? 'iPad' : 'iPhone');
  const clave = await getConfig('claveSync', '');
  const ultimaSync = await getConfig('ultimaSync');

  el.innerHTML = `
    <h1>Respaldo</h1>
    <div class="alert warn">Los expedientes viven <strong>solo en este dispositivo</strong>. Si se borran los datos del navegador, se desinstala la app o se pierde el equipo, se pierden también. Haga un respaldo al menos una vez por semana y guárdelo fuera del teléfono (correo, Drive o su computadora).</div>
    <section class="card">
      <h2>Estado</h2>
      <ul class="mini">
        <li>Último respaldo: <strong>${ultimo ? fmtFechaHora(ultimo) : 'nunca'}</strong></li>
        <li>Almacenamiento protegido contra borrado automático: <strong>${persist ? 'Sí' : 'No confirmado'}</strong></li>
        ${est ? `<li>Espacio usado: ${mb(est.usage)} de ${mb(est.quota)} disponibles</li>` : ''}
      </ul>
    </section>
    <section class="card" id="sync">
      <h2>Compartir entre iPhone e iPad</h2>
      <p class="sub">Pasa los datos de un dispositivo al otro por AirDrop. <strong>No borra nada</strong>: agrega lo nuevo (por ejemplo, los pacientes que se registraron en el iPad) y, si algo se modificó en los dos, conserva el cambio más reciente.</p>
      <div class="grid">
        <label class="field"><span>Este dispositivo</span><select id="disp">${['iPhone', 'iPad'].map(x => `<option${x === disp ? ' selected' : ''}>${x}</option>`).join('')}</select></label>
        <label class="field"><span>Clave para compartir (la misma en ambos)</span><input type="password" id="clave" value="${esc(clave)}" autocomplete="off" placeholder="Mínimo 8 caracteres"></label>
      </div>
      <p class="hint">El archivo va cifrado con esta clave: sin ella nadie puede leerlo. Si la olvida, solo escriba una nueva en ambos dispositivos.</p>
      <ol class="mini">
        <li>En el dispositivo que tiene los datos nuevos toque <strong>Enviar a mi otro dispositivo</strong> → AirDrop → elija el otro equipo.</li>
        <li>En el otro equipo, si pregunta, guarde el archivo en <strong>Archivos</strong>.</li>
        <li>Abra esta app en ese equipo → Respaldo → <strong>Recibir datos</strong> y elija el archivo.</li>
      </ol>
      <p class="hint">Para que los dos queden iguales, envíe en ambos sentidos. ${ultimaSync ? `Última vez que recibió datos aquí: ${fmtFechaHora(ultimaSync)}.` : ''}</p>
      <div class="btn-row"><button class="btn primary" id="enviar">Enviar a mi otro dispositivo</button>
        <label class="btn" for="recibir">Recibir datos</label><input type="file" id="recibir" accept="application/json,.json" class="hidden"></div>
      <div id="syncRes"></div>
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
  const $ = q => el.querySelector(q);
  $('#disp').addEventListener('change', e => setConfig('dispositivo', e.target.value));
  $('#clave').addEventListener('change', e => setConfig('claveSync', e.target.value));
  const claveOk = () => { const c = $('#clave').value; if (c.length < 8) { toast('Escriba una clave de al menos 8 caracteres (la misma en ambos dispositivos)', 'err'); $('#clave').focus(); return null; } setConfig('claveSync', c); return c; };
  $('#enviar').addEventListener('click', async () => {
    const c = claveOk(); if (!c) return;
    const b = $('#enviar'); b.disabled = true; b.textContent = 'Preparando…';
    try {
      const f = await crearArchivo(c, $('#disp').value);
      if (navigator.canShare?.({ files: [f] })) {
        try { await navigator.share({ files: [f], title: 'Datos del consultorio' }); toast('Archivo enviado'); }
        catch (e) { if (e.name !== 'AbortError') toast('No se pudo compartir', 'err'); }
      } else {
        const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(f), download: f.name });
        a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('Archivo descargado');
      }
    } finally { b.disabled = false; b.textContent = 'Enviar a mi otro dispositivo'; }
  });
  $('#recibir').addEventListener('change', async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    const c = claveOk(); if (!c) return;
    $('#syncRes').innerHTML = '<p class="hint">Uniendo datos…</p>';
    try {
      const s = await abrirArchivo(await f.text(), c);
      const r = await unir(s.json);
      const N = { pacientes: ['paciente', 'pacientes'], historias: ['historia clínica', 'historias clínicas'], notas: ['nota', 'notas'], odontograma: ['marca de odontograma', 'marcas de odontograma'], estudios: ['estudio', 'estudios'], recetas: ['receta', 'recetas'], consentimientos: ['consentimiento', 'consentimientos'], bitacoras: ['bitácora', 'bitácoras'], presupuestos: ['presupuesto', 'presupuestos'] };
      const nuevos = Object.entries(r.nuevos).map(([k, n]) => `${n} ${(N[k] || [k, k])[n === 1 ? 0 : 1]}`);
      $('#syncRes').innerHTML = `<div class="alert info">Datos recibidos${s.de ? ` del ${esc(s.de)}` : ''} (archivo del ${fmtFechaHora(s.creado)}).<br>
        Nuevos: ${nuevos.length ? esc(nuevos.join(', ')) : 'ninguno'} · Actualizados: ${r.actualizados}</div>
        ${r.renumerados.length ? `<div class="alert warn">Folio repetido en los dos dispositivos; se asignó uno nuevo: ${esc(r.renumerados.join('; '))}.</div>` : ''}
        ${r.repetidos.length ? `<div class="alert warn">Folios repetidos (revíselos): ${esc(r.repetidos.join(', '))}.</div>` : ''}`;
      toast('Datos unidos');
    } catch (err) { $('#syncRes').innerHTML = `<div class="alert danger">${esc(err.message)}</div>`; }
  });
  el.querySelector('#archivo').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    if (!confirm('Esto reemplazará TODOS los datos de este dispositivo con el respaldo seleccionado. ¿Continuar?')) return;
    try { await importarTodo(JSON.parse(await f.text())); toast('Respaldo restaurado'); location.hash = '#/'; }
    catch (err) { toast(err.message, 'err'); }
  });
}
