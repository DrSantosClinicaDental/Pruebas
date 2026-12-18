import { all, get, put, uid, byIndex, siguienteFolio } from '../db.js';
import { esc, edad, nombreCompleto, fmtFecha, fmtFechaHora, toast, volver } from '../ui.js';
import { renderSecciones, leerSecciones } from '../forms.js';
import { PACIENTE_SCHEMA } from '../schemas.js';
import { ultimaHistoria, alertasClinicas } from './historia.js';

export async function lista(el) {
  const pacientes = (await all('pacientes')).sort((a, b) => nombreCompleto(a).localeCompare(nombreCompleto(b), 'es'));
  el.innerHTML = `
    <div class="page-head"><h1>Pacientes</h1><a class="btn primary" href="#/paciente/nuevo">+ Nuevo</a></div>
    <input type="search" id="q" class="search" placeholder="Buscar por nombre, folio, CURP o celular" autocomplete="off">
    <ul class="list" id="lst"></ul>`;
  const lst = el.querySelector('#lst');
  const norm = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const pinta = q => {
    const t = norm(q);
    const f = pacientes.filter(p => !t || norm([nombreCompleto(p), p.folio, p.curp, p.celular].join(' ')).includes(t));
    lst.innerHTML = f.length ? f.map(p => `
      <li><a href="#/paciente/${p.id}"><strong>${esc(nombreCompleto(p))}</strong>
        <small>${esc(p.folio)} · ${esc(edad(p.fechaNac))}${p.celular ? ' · ' + esc(p.celular) : ''}</small></a></li>`).join('')
      : `<li class="empty">${pacientes.length ? 'Sin coincidencias.' : 'Aún no hay pacientes registrados.'}</li>`;
  };
  el.querySelector('#q').addEventListener('input', e => pinta(e.target.value));
  pinta('');
}

export async function form(el, id) {
  const p = id ? await get('pacientes', id) : null;
  if (id && !p) { el.innerHTML = '<p class="card">Paciente no encontrado.</p>'; return; }
  el.innerHTML = `
    ${volver(p ? `#/paciente/${id}` : '#/pacientes')}
    <h1>${p ? 'Editar paciente' : 'Nuevo paciente'}</h1>
    <form id="f">${renderSecciones(PACIENTE_SCHEMA, p || {})}
      <div class="actions sticky"><button class="btn primary" type="submit">Guardar</button></div>
    </form>`;
  el.querySelector('#f').addEventListener('submit', async e => {
    e.preventDefault();
    const datos = leerSecciones(e.target, PACIENTE_SCHEMA);
    const ahora = new Date().toISOString();
    const reg = p ? { ...p, ...datos, actualizado: ahora } : { id: uid(), folio: await siguienteFolio(), creado: ahora, actualizado: ahora, ...datos };
    await put('pacientes', reg);
    toast('Paciente guardado');
    location.hash = `#/paciente/${reg.id}`;
  });
}

export async function detalle(el, id) {
  const p = await get('pacientes', id);
  if (!p) { el.innerHTML = '<p class="card">Paciente no encontrado.</p>'; return; }
  const hc = await ultimaHistoria(id);
  const versiones = (await byIndex('historias', 'pacienteId', id)).sort((a, b) => b.version - a.version);
  const notas = await byIndex('notas', 'pacienteId', id);
  const cons = await byIndex('consentimientos', 'pacienteId', id);
  const estudios = (await byIndex('estudios', 'pacienteId', id)).filter(e => !e.anulado).length;
  const al = alertasClinicas(hc);

  el.innerHTML = `
    ${volver('#/pacientes', 'Pacientes')}
    <div class="page-head"><div><h1>${esc(nombreCompleto(p))}</h1>
      <p class="sub">${esc(p.folio)} · ${esc(edad(p.fechaNac))} · Nac. ${fmtFecha(p.fechaNac)}${p.celular ? ` · <a href="tel:${esc(p.celular)}">${esc(p.celular)}</a>` : ''}</p></div>
      <a class="btn" href="#/paciente/${id}/editar">Editar</a></div>
    ${al.map(a => `<div class="alert ${a.nivel}">${esc(a.texto)}</div>`).join('')}

    <section class="card">
      <h2>Historia clínica</h2>
      <div class="btn-row">
        <a class="btn primary" href="#/historia/${id}">${hc ? 'Actualizar historia' : 'Elaborar historia'}</a>
        ${hc ? `<a class="btn" href="#/historia/${id}/imprimir">Imprimir / PDF</a>` : ''}
        <a class="btn" href="#/registro/${id}">Que el paciente actualice sus datos</a>
      </div>
      ${hc?.porPaciente ? `<div class="alert info">Datos personales, motivo, higiene y hábitos llenados por ${hc.data.informante === 'El propio paciente' ? 'el paciente' : esc(hc.data.informanteNombre || 'el informante')} el ${fmtFechaHora(hc.fecha)} Falta completar el interrogatorio clínico: toque <b>Actualizar historia</b>.${p.registro?.idioma === 'en' ? ' <b>Contestó en inglés</b>: las opciones ya están en español; lo que escribió a mano quedó en inglés.' : ''}</div>` : ''}
      ${p.registro ? `<p class="hint">Aviso de privacidad aceptado y firmado el ${fmtFechaHora(p.registro.fecha)}${p.registro.finalidadesAdicionales ? '' : ' · no acepta finalidades adicionales (no enviar recordatorios)'}</p>` : ''}
      ${versiones.length ? `<ul class="mini">${versiones.map(v => `<li>Versión ${v.version} · ${fmtFechaHora(v.fecha)}${v.porPaciente ? ' (paciente)' : ''}
        <a href="#/historia/${id}/imprimir/${v.id}">ver</a></li>`).join('')}</ul>` : ''}
    </section>


    <section class="card">
      <h2>Expediente</h2>
      <div class="mods">
        <a class="mod" href="#/odontograma/${id}"><b>🦷</b>Odontograma</a>
        <a class="mod" href="#/estudios/${id}"><b>🩻</b>Estudios <small>${estudios}</small></a>
        <a class="mod" href="#/receta/${id}"><b>℞</b>Receta</a>
        <a class="mod" href="#/notas/${id}"><b>📝</b>Notas <small>${notas.length}</small></a>
        <a class="mod" href="#/presupuestos/${id}"><b>$</b>Presupuestos</a>
        <a class="mod" href="#/documentos" id="docsPac"><b>✍</b>Consentimientos <small>${cons.length}</small></a>
      </div>
      ${cons.length ? `<p class="hint">Consentimientos impresos: ${cons.sort((a, b) => b.fecha.localeCompare(a.fecha)).map(c => `${esc(c.titulo)} (${fmtFecha(c.fecha)})`).join(' · ')}</p>` : ''}
    </section>`;
  el.querySelector('#docsPac').addEventListener('click', () => sessionStorage.setItem('docPaciente', id));
}
