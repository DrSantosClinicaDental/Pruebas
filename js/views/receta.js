import { get, put, uid, byIndex, getConfig, setConfig } from '../db.js';
import { esc, nombreCompleto, edad, fmtFecha, fmtFechaHora, hoyISO, toast, volver, encabezado, barraImpresion, activarImpresion } from '../ui.js';
import { VADEMECUM, calcular, conflictoAlergia } from '../vademecum.js';
import { MEDS_EXTRA } from '../situaciones.js';
import { montarSelector } from './situacion-ui.js';
import { ultimaHistoria, alertasClinicas } from './historia.js';
import { PERFIL_DEFAULT } from '../schemas.js';

export async function catalogo() {
  const propios = await getConfig('vadPropio', []);
  const validado = await getConfig('vadValidado', {});
  return { meds: [...VADEMECUM, ...MEDS_EXTRA, ...propios.map(m => ({ ...m, propio: true }))], validado };
}

const edadMeses = fn => { if (!fn) return null; const n = new Date(fn + 'T12:00:00'), h = new Date(); return (h.getFullYear() - n.getFullYear()) * 12 + h.getMonth() - n.getMonth() - (h.getDate() < n.getDate() ? 1 : 0); };

async function siguienteFolioReceta() {
  const n = (await getConfig('recetaSeq', 0)) + 1;
  await setConfig('recetaSeq', n);
  return 'R-' + String(n).padStart(5, '0');
}

export async function render(el, pid) {
  const p = await get('pacientes', pid);
  if (!p) { el.innerHTML = '<p class="card">Paciente no encontrado.</p>'; return; }
  const hc = await ultimaHistoria(pid);
  const { meds, validado } = await catalogo();
  const pesoHC = parseFloat(hc?.data?.pedPeso || hc?.data?.peso) || '';
  const meses = edadMeses(p.fechaNac);
  const pasadas = (await byIndex('recetas', 'pacienteId', pid)).sort((a, b) => b.creado.localeCompare(a.creado));
  const borrador = JSON.parse(sessionStorage.getItem('rx-' + pid) || 'null') || { items: [], dx: '', indicaciones: '', peso: pesoHC };
  const guardaBorrador = () => sessionStorage.setItem('rx-' + pid, JSON.stringify(borrador));
  const opcion = (m, pr) => `${m.nombre} — ${pr.txt}`;
  const buscar = v => { for (const m of meds) for (const pr of m.pres || []) if (opcion(m, pr) === v) return { m, pr }; return null; };
  const pedMeds = meds.filter(m => m.ped);

  const draw = () => {
    el.innerHTML = `
      ${volver(`#/paciente/${pid}`)}
      <h1>Receta</h1>
      <p class="sub">${esc(nombreCompleto(p))} · ${esc(edad(p.fechaNac))} · ${esc(p.folio)}</p>
      ${alertasClinicas(hc).filter(a => a.nivel !== 'info').map(a => `<div class="alert ${a.nivel}">${esc(a.texto)}</div>`).join('')}

      <details class="card" id="sitBox" ${borrador.items.length ? '' : 'open'}><summary><strong>Indicar por situación clínica</strong></summary><div id="sitCont"></div></details>

      <details class="card" id="calcBox" ${meses != null && meses < 144 ? 'open' : ''}><summary><strong>Calculadora pediátrica por peso</strong></summary>
        <div class="alert warn">Cálculo orientativo. Verifique la dosis antes de prescribir; la decisión final es del odontólogo.</div>
        <div class="grid">
          <label class="field"><span>Peso (kg)</span><input type="number" id="cpeso" inputmode="decimal" step="0.1" value="${esc(borrador.peso)}"></label>
          <label class="field"><span>Medicamento</span><select id="cmed">${pedMeds.map(m => `<option value="${m.id}">${esc(m.nombre)}</option>`).join('')}</select></label>
          <label class="field"><span>Presentación</span><select id="cpres"></select></label>
          <label class="field"><span>Días</span><input type="number" id="cdias" inputmode="numeric" min="1"></label>
          <label class="field full"><span id="cdosisLbl">Dosis</span><input type="range" id="cdosis"></label>
        </div>
        <div id="cres" class="calc-res"></div>
      </details>

      <section class="card">
        <h2>Medicamentos</h2>
        <ul class="rx-items">${borrador.items.map((it, i) => `<li><div><strong>${esc(it.med)}</strong>${it.pres ? ` · ${esc(it.pres)}` : ''}<br>${esc(it.indicacion)}${it.cantidad ? `<br><small>Cantidad: ${esc(it.cantidad)}</small>` : ''}</div>
          <button class="btn sm" data-quitar="${i}">Quitar</button></li>`).join('') || '<li class="empty">Aún no hay medicamentos.</li>'}</ul>
        <details ${borrador.items.length ? '' : 'open'}><summary><strong>+ Agregar medicamento</strong></summary>
          <div class="grid1">
            <label class="field"><span>Medicamento y presentación</span><input id="imed" list="dl-meds" placeholder="Escriba para buscar…" autocomplete="off"></label>
            <datalist id="dl-meds">${meds.flatMap(m => (m.pres || []).map(pr => `<option value="${esc(opcion(m, pr))}">`)).join('')}</datalist>
            <label class="field"><span>Indicación (dosis, vía, frecuencia y duración)</span><textarea id="iind" rows="2"></textarea></label>
            <label class="field"><span>Cantidad a surtir</span><input id="icant" placeholder="p. ej. 1 frasco / 1 caja con 21 cápsulas"></label>
            <div id="ialerta"></div>
            <button class="btn" id="iagregar" type="button">Agregar a la receta</button>
          </div>
        </details>
      </section>

      <section class="card">
        <label class="field"><span>Diagnóstico (opcional)</span><input id="rdx" value="${esc(borrador.dx)}"></label>
        <label class="field"><span>Indicaciones generales</span><textarea id="rind" rows="2">${esc(borrador.indicaciones)}</textarea></label>
        <div class="actions"><button class="btn primary" id="rguardar">Guardar receta</button></div>
      </section>

      ${pasadas.length ? `<section class="card"><h2>Recetas anteriores</h2><ul class="mini">${pasadas.map(r => `<li><a href="#/receta/${pid}/ver/${r.id}">${esc(r.folio)}</a> · ${fmtFechaHora(r.creado)} · ${r.items.map(i => esc(i.med)).join(', ')}</li>`).join('')}</ul></section>` : ''}`;
    wire();
  };

  function wire() {
    const $ = s => el.querySelector(s);
    // Por situación clínica
    montarSelector($('#sitCont'), {
      hc, meds, edad: meses != null ? Math.floor(meses / 12) : null,
      agregar: (r, al) => {
        if (al && !confirm(al + '\n\n¿Agregar de todos modos?')) return;
        borrador.items.push({ med: r.med, pres: r.pres, indicacion: r.ind, cantidad: '', medId: r.medId || null });
        guardaBorrador(); toast(r.med + ' agregado a la receta'); draw();
      },
      calc: medId => {
        const box = $('#calcBox'); box.open = true;
        if ($('#cmed') && [...$('#cmed').options].some(o => o.value === medId)) { $('#cmed').value = medId; $('#cmed').dispatchEvent(new Event('change')); }
        box.scrollIntoView({ behavior: 'smooth', block: 'start' });
      },
    });
    // Calculadora
    const pintarCalc = (desdeMed = false) => {
      const m = meds.find(x => x.id === $('#cmed').value); if (!m) return;
      if (desdeMed) {
        const liquidas = m.pres.filter(x => x.mgMl);
        $('#cpres').innerHTML = [...liquidas, ...m.pres.filter(x => !x.mgMl)].map(x => `<option value="${x.id}">${esc(x.txt)}</option>`).join('');
        Object.assign($('#cdosis'), { min: m.ped.min, max: m.ped.max, step: 0.5, value: m.ped.def, disabled: m.ped.min === m.ped.max });
        $('#cdias').value = m.ped.dias;
      }
      const pr = m.pres.find(x => x.id === $('#cpres').value);
      const kg = parseFloat($('#cpeso').value), mgkg = parseFloat($('#cdosis').value), dias = parseInt($('#cdias').value) || m.ped.dias;
      const unidadDosis = m.ped.modo === 'dia' ? 'mg/kg/día' : m.ped.modo === 'carga' ? 'mg/kg el día 1' : 'mg/kg por toma';
      $('#cdosisLbl').textContent = `Dosis: ${mgkg} ${unidadDosis} (rango de referencia ${m.ped.min}–${m.ped.max})`;
      const r = calcular(m, pr, kg, mgkg, dias, meses);
      const conflicto = conflictoAlergia(m, hc);
      const noVal = !validado[m.id];
      $('#cres').innerHTML = !r ? '<p class="hint">Capture el peso para calcular.</p>' : `
        ${conflicto ? `<div class="alert danger">⚠ ${esc(conflicto)}</div>` : ''}
        ${noVal ? '<div class="alert warn">Este medicamento aún no está validado por usted en el Vademécum.</div>' : ''}
        <p class="calc-txt">${esc(r.texto)}</p>
        <p class="hint">${r.mgkgDia ? `Equivale a ${r.mgkgDia.toFixed(1)} mg/kg/día · ` : ''}${esc(m.ped.nota || '')}<br>Fuente: ${esc(m.fuente)}</p>
        ${r.avisos.map(a => `<div class="alert warn">${esc(a)}</div>`).join('')}
        <button class="btn" id="cusar" type="button">Agregar a la receta</button>`;
      $('#cusar')?.addEventListener('click', () => {
        if (conflicto && !confirm(conflicto + '\n\n¿Agregar de todos modos?')) return;
        borrador.items.push({ med: m.nombre, pres: pr.txt, indicacion: r.texto, cantidad: '', medId: m.id });
        borrador.peso = $('#cpeso').value; guardaBorrador(); toast('Agregado a la receta'); draw();
      });
    };
    if (pedMeds.length) {
      $('#cmed').addEventListener('change', () => pintarCalc(true));
      ['#cpres', '#cpeso', '#cdosis', '#cdias'].forEach(s => $(s).addEventListener('input', () => pintarCalc()));
      pintarCalc(true);
    }

    // Agregar manual
    $('#imed').addEventListener('change', () => {
      const f = buscar($('#imed').value);
      const conflicto = f && conflictoAlergia(f.m, hc);
      $('#ialerta').innerHTML = conflicto ? `<div class="alert danger">⚠ ${esc(conflicto)}</div>` : (f && !validado[f.m.id] ? '<div class="alert warn">Medicamento aún no validado en el Vademécum.</div>' : '');
      if (f && !$('#iind').value) $('#iind').value = f.m.adulto || '';
    });
    $('#iagregar').addEventListener('click', () => {
      const v = $('#imed').value.trim(), ind = $('#iind').value.trim();
      if (!v || !ind) return toast('Escriba el medicamento y la indicación', 'err');
      const f = buscar(v);
      const conflicto = f && conflictoAlergia(f.m, hc);
      if (conflicto && !confirm(conflicto + '\n\n¿Agregar de todos modos?')) return;
      borrador.items.push({ med: f ? f.m.nombre : v, pres: f ? f.pr.txt : '', indicacion: ind, cantidad: $('#icant').value.trim(), medId: f?.m.id || null });
      guardaBorrador(); draw();
    });
    el.querySelectorAll('[data-quitar]').forEach(b => b.addEventListener('click', () => { borrador.items.splice(+b.dataset.quitar, 1); guardaBorrador(); draw(); }));
    $('#rdx').addEventListener('input', e => { borrador.dx = e.target.value; guardaBorrador(); });
    $('#rind').addEventListener('input', e => { borrador.indicaciones = e.target.value; guardaBorrador(); });

    $('#rguardar').addEventListener('click', async () => {
      if (!borrador.items.length) return toast('Agregue al menos un medicamento', 'err');
      const perfil = { ...PERFIL_DEFAULT, ...(await getConfig('perfil', {})) };
      const d = hc?.data || {};
      const r = {
        id: uid(), pacienteId: pid, folio: await siguienteFolioReceta(), fecha: hoyISO(), creado: new Date().toISOString(),
        items: borrador.items, dx: borrador.dx, indicaciones: borrador.indicaciones,
        peso: $('#cpeso')?.value || borrador.peso || '', alergias: d.alergiaNiega ? 'Niega' : [d.alergiaMed, ...(d.alergiaOtras || [])].filter(Boolean).join(', '),
        elaboro: perfil.odontologo, cedula: perfil.cedula,
      };
      await put('recetas', r);
      sessionStorage.removeItem('rx-' + pid);
      toast('Receta ' + r.folio + ' guardada');
      location.hash = `#/receta/${pid}/ver/${r.id}`;
    });
  }

  draw();
}

export async function ver(el, pid, rid) {
  const p = await get('pacientes', pid), r = await get('recetas', rid);
  if (!p || !r) { el.innerHTML = '<p class="card">Receta no encontrada.</p>'; return; }
  const tam = await getConfig('tamReceta', 'media');
  el.innerHTML = `
    ${volver(`#/receta/${pid}`, 'Recetas')}
    ${barraImpresion({ conTamano: true, tamano: tam })}
    <article class="doc receta">
      ${await encabezado('Receta médica')}
      <div class="rx-meta"><span>Folio ${esc(r.folio)}</span><span>Fecha: ${fmtFecha(r.fecha)}</span></div>
      <div class="rx-pac">
        <div><b>Paciente:</b> ${esc(nombreCompleto(p))}</div>
        <div><b>Edad:</b> ${esc(edad(p.fechaNac))}${r.peso ? ` · <b>Peso:</b> ${esc(r.peso)} kg` : ''}</div>
        <div><b>Alergias:</b> ${esc(r.alergias || 'No registradas')}</div>
        ${r.dx ? `<div><b>Diagnóstico:</b> ${esc(r.dx)}</div>` : ''}
      </div>
      <div class="rx-simbolo">Rx</div>
      <ol class="rx-lista">${r.items.map(i => `<li><strong>${esc(i.med)}</strong>${i.pres ? ` · ${esc(i.pres)}` : ''}${i.cantidad ? ` · <em>${esc(i.cantidad)}</em>` : ''}<br>${esc(i.indicacion)}</li>`).join('')}</ol>
      ${r.indicaciones ? `<p class="rx-ind"><b>Indicaciones:</b> ${esc(r.indicaciones)}</p>` : ''}
      <div class="rx-firma"><span></span>${esc(r.elaboro)}<br>Cédula profesional ${esc(r.cedula)}<br><small>Firma autógrafa</small></div>
    </article>`;
  el.querySelector('[data-tamano]').addEventListener('change', e => setConfig('tamReceta', e.target.value));
  activarImpresion(el, { nombre: `Receta ${r.folio} ${nombreCompleto(p)}` });
}
