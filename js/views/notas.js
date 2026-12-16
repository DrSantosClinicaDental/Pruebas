import { get, put, uid, byIndex, getConfig } from '../db.js';
import { esc, nombreCompleto, edad, fmtFecha, fmtFechaHora, hoyISO, toast, volver, encabezado, barraImpresion, activarImpresion } from '../ui.js';
import { renderSecciones, leerSecciones, renderLectura } from '../forms.js';
import { NOTA_SCHEMA, PERFIL_DEFAULT } from '../schemas.js';

// Las notas no se editan ni se borran: una corrección se registra como nota nueva.
export async function render(el, pid) {
  const p = await get('pacientes', pid);
  if (!p) { el.innerHTML = '<p class="card">Paciente no encontrado.</p>'; return; }
  const notas = (await byIndex('notas', 'pacienteId', pid)).sort((a, b) => (b.data.fecha + b.creado).localeCompare(a.data.fecha + a.creado));

  el.innerHTML = `
    ${volver(`#/paciente/${pid}`)}
    <div class="no-print">
      <h1>Notas de evolución</h1>
      <p class="sub">${esc(nombreCompleto(p))} · ${esc(p.folio)}</p>
      <details class="card" ${notas.length ? '' : 'open'}><summary><strong>+ Nueva nota</strong></summary>
        <form id="nf">${renderSecciones(NOTA_SCHEMA, { fecha: hoyISO() })}
          <p class="hint">Una vez guardada, la nota no se puede modificar. Para corregirla, agregue una nota nueva que lo indique.</p>
          <div class="actions"><button class="btn primary" type="submit">Guardar nota</button></div></form>
      </details>
      ${notas.length ? barraImpresion({ previa: true }) : ''}
    </div>
    <article class="doc doc-notas">
      <div class="print-only">${await encabezado('Notas de evolución')}
        <p class="doc-meta">${esc(nombreCompleto(p))} · ${esc(edad(p.fechaNac))} · Expediente ${esc(p.folio)}</p></div>
      ${notas.map(n => `<div class="nota card">
        <div class="nota-head"><strong>${fmtFecha(n.data.fecha)}</strong><small>Registrada ${fmtFechaHora(n.creado)} · ${esc(n.elaboro)} · Céd. ${esc(n.cedula)}</small></div>
        ${renderLectura(NOTA_SCHEMA, { ...n.data, fecha: '' })}
        <div class="firma-linea print-only">Firma</div>
      </div>`).join('') || '<p class="empty no-print">Sin notas registradas.</p>'}
    </article>`;

  activarImpresion(el, { inline: false, nombre: `Notas ${nombreCompleto(p)}` });
  el.querySelector('#nf').addEventListener('submit', async e => {
    e.preventDefault();
    const data = leerSecciones(e.target, NOTA_SCHEMA);
    const perfil = { ...PERFIL_DEFAULT, ...(await getConfig('perfil', {})) };
    await put('notas', { id: uid(), pacienteId: pid, creado: new Date().toISOString(), data, elaboro: perfil.odontologo, cedula: perfil.cedula });
    toast('Nota guardada');
    render(el, pid);
  });
}
