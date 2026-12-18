import { get, put, uid, byIndex, getConfig } from '../db.js';
import { esc, edad, nombreCompleto, fmtFecha, fmtFechaHora, toast, volver, encabezado, barraImpresion, activarImpresion } from '../ui.js';
import { renderSecciones, leerSecciones, renderLectura } from '../forms.js';
import { HC_GENERAL, ESPECIALIDADES, PACIENTE_SCHEMA, PERFIL_DEFAULT } from '../schemas.js';

export async function ultimaHistoria(pid) {
  const vs = await byIndex('historias', 'pacienteId', pid);
  return vs.sort((a, b) => b.version - a.version)[0] || null;
}

// Alertas visibles en el expediente (se reutilizarán en el recetario).
export function alertasClinicas(hc) {
  if (!hc) return [{ nivel: 'warn', texto: 'Sin historia clínica registrada: alergias y padecimientos sin confirmar.' }];
  const d = hc.data || {}, out = [];
  const alergias = [d.alergiaMed, ...(d.alergiaOtras || [])].filter(Boolean);
  if (alergias.length) out.push({ nivel: 'danger', texto: 'ALERGIAS: ' + alergias.join(', ') });
  else if (!d.alergiaNiega) out.push({ nivel: 'warn', texto: 'Alergias no interrogadas.' });
  if (d.medRiesgo?.length) out.push({ nivel: 'warn', texto: 'Medicamentos a considerar: ' + d.medRiesgo.join(', ') });
  const pos = Object.entries(d.app || {}).filter(([, x]) => x.r === 'Sí').map(([k]) => k);
  if (pos.length) out.push({ nivel: 'info', texto: 'Antecedentes: ' + pos.join(', ') });
  if (d.embarazo === 'Sí' || d.embarazo === 'Posible / no sabe') out.push({ nivel: 'warn', texto: `Embarazo: ${d.embarazo}${d.semanas ? ` (${d.semanas} sem.)` : ''}` });
  return out;
}

const seccionesDe = esp => [...HC_GENERAL, ...esp.flatMap(k => ESPECIALIDADES[k]?.secciones || [])];

export async function editar(el, pid) {
  const p = await get('pacientes', pid);
  if (!p) { el.innerHTML = '<p class="card">Paciente no encontrado.</p>'; return; }
  const prev = await ultimaHistoria(pid);
  let data = prev ? structuredClone(prev.data) : {};
  let esp = prev ? [...prev.especialidades] : [];

  const dibujar = () => {
    el.innerHTML = `
      ${volver(`#/paciente/${pid}`)}
      <h1>Historia clínica</h1>
      <p class="sub">${esc(nombreCompleto(p))} · ${esc(edad(p.fechaNac))} · ${esc(p.folio)}</p>
      ${prev ? `<p class="hint">Basada en la versión ${prev.version} (${fmtFechaHora(prev.fecha)}). Al guardar se crea una versión nueva; las anteriores no se modifican.</p>` : ''}
      <section class="card">
        <h2>Módulos por especialidad</h2>
        <div class="chips">${Object.entries(ESPECIALIDADES).map(([k, e]) =>
          `<label class="chip"><input type="checkbox" data-esp="${k}"${esp.includes(k) ? ' checked' : ''}><span>${esc(e.nombre)}</span></label>`).join('')}</div>
      </section>
      <form id="hc">${renderSecciones(seccionesDe(esp), data)}
        <div class="actions sticky"><button class="btn primary" type="submit">Guardar versión</button></div>
      </form>`;

    const f = el.querySelector('#hc');
    el.querySelectorAll('[data-esp]').forEach(ch => ch.addEventListener('change', () => {
      data = { ...data, ...leerSecciones(f, seccionesDe(esp)) };
      esp = [...el.querySelectorAll('[data-esp]:checked')].map(x => x.dataset.esp);
      const y = scrollY; dibujar(); scrollTo(0, y);
    }));

    const imc = () => {
      const peso = parseFloat(f.peso?.value), talla = parseFloat(f.talla?.value) / 100;
      if (f.imc) f.imc.value = peso > 0 && talla > 0 ? (peso / (talla * talla)).toFixed(1) : '';
    };
    f.peso?.addEventListener('input', imc); f.talla?.addEventListener('input', imc);

    f.addEventListener('submit', async e => {
      e.preventDefault();
      data = { ...data, ...leerSecciones(f, seccionesDe(esp)) };
      const perfil = { ...PERFIL_DEFAULT, ...(await getConfig('perfil', {})) };
      await put('historias', {
        id: uid(), pacienteId: pid, version: (prev?.version || 0) + 1, fecha: new Date().toISOString(),
        especialidades: esp, data, elaboro: perfil.odontologo, cedula: perfil.cedula,
      });
      toast('Historia clínica guardada');
      location.hash = `#/paciente/${pid}`;
    });
  };
  dibujar();
}

export async function imprimir(el, pid, hid) {
  const p = await get('pacientes', pid);
  const hc = hid ? await get('historias', hid) : await ultimaHistoria(pid);
  if (!p || !hc) { el.innerHTML = '<p class="card">No hay historia para imprimir.</p>'; return; }
  const fichaPaciente = { ...p, _folio: p.folio };
  el.innerHTML = `
    ${volver(`#/paciente/${pid}`)}
    ${barraImpresion()}
    <article class="doc">
      ${await encabezado('Historia clínica odontológica')}
      <p class="doc-meta">Expediente ${esc(p.folio)} · Versión ${hc.version} · ${hc.porPaciente ? 'Datos proporcionados por el paciente el' : 'Elaborada'} ${fmtFechaHora(hc.fecha)}</p>
      ${alertasClinicas(hc).filter(a => a.nivel === 'danger').map(a => `<p class="doc-alerta">${esc(a.texto)}</p>`).join('')}
      ${renderLectura(PACIENTE_SCHEMA, { ...fichaPaciente, fechaNac: `${fmtFecha(p.fechaNac)} (${edad(p.fechaNac)})` })}
      ${renderLectura(seccionesDe(hc.especialidades || []), hc.data, { agruparVacias: true })}
      <div class="firmas">
        <div><span></span>Nombre y firma del paciente, padre, madre o tutor</div>
        <div><span></span>${hc.porPaciente ? 'Nombre, firma y cédula del odontólogo' : `${esc(hc.elaboro || '')}<br>Cédula profesional ${esc(hc.cedula || '')}`}</div>
      </div>
    </article>`;
  activarImpresion(el, { nombre: `Historia clinica ${nombreCompleto(p)} v${hc.version}` });
}
