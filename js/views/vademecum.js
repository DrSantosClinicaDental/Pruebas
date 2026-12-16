import { getConfig, setConfig, uid } from '../db.js';
import { esc, fmtFecha, toast } from '../ui.js';
import { PERFIL_DEFAULT } from '../schemas.js';
import { catalogo } from './receta.js';
import { montarSelector } from './situacion-ui.js';
import { etiquetaControl } from '../farmaco-info.js';

export async function render(el) {
  const { meds, validado } = await catalogo();
  const perfil = { ...PERFIL_DEFAULT, ...(await getConfig('perfil', {})) };
  const pend = meds.filter(m => !validado[m.id]).length;

  const tab = sessionStorage.getItem('vadTab') || 'sit';
  el.innerHTML = `
    <h1>Vademécum</h1>
    <div class="tabs"><button data-tab="sit" class="${tab === 'sit' ? 'on' : ''}">Por situación clínica</button><button data-tab="med" class="${tab === 'med' ? 'on' : ''}">Medicamentos</button></div>
    <div id="vSit" class="${tab === 'sit' ? '' : 'hidden'}"></div>
    <div id="vMed" class="${tab === 'med' ? '' : 'hidden'}">
    <p class="sub">${meds.length} medicamentos · ${pend ? `<strong>${pend} pendientes de validar</strong>` : 'todos validados'}</p>
    <div class="alert warn">Las dosis son de referencia y vienen de la fuente indicada en cada medicamento. Revíselas y toque <strong>Validar</strong>; quedará registrado con su nombre, cédula y fecha.</div>
    <input type="search" id="q" class="search" placeholder="Buscar medicamento">
    <div id="lst"></div>
    <details class="card"><summary><strong>+ Agregar medicamento propio</strong></summary>
      <form id="nf" class="grid1">
        <input name="nombre" placeholder="Nombre genérico" required>
        <input name="grupo" placeholder="Grupo (p. ej. Antiinflamatorio)">
        <input name="pres" placeholder="Presentaciones separadas por ; (p. ej. Tabletas 50 mg; Gel 1 %)" required>
        <textarea name="adulto" rows="2" placeholder="Indicación habitual en adulto"></textarea>
        <input name="claves" placeholder="Palabras de alergia a vigilar, separadas por coma">
        <button class="btn primary">Agregar</button>
      </form></details></div>`;
  montarSelector(el.querySelector('#vSit'), { meds });
  el.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { sessionStorage.setItem('vadTab', b.dataset.tab); render(el); }));

  const pinta = q => {
    const t = q.toLowerCase();
    el.querySelector('#lst').innerHTML = meds.filter(m => !t || (m.nombre + m.grupo + (m.pres || []).map(p => p.marca).join(' ')).toLowerCase().includes(t)).map(m => {
      const v = validado[m.id];
      return `<section class="card vad">
        <div class="page-head"><div><h2>${esc(m.nombre)}</h2><p class="sub">${esc(m.grupo || '')}${m.propio ? ' · propio' : ''}</p></div>
          ${v ? `<span class="estado realizado">Validado ${fmtFecha(v.fecha)}</span>` : `<button class="btn sm primary" data-val="${m.id}">Validar</button>`}</div>
        <p><b>Presentaciones:</b> ${(m.pres || []).map(p => esc(p.txt) + (p.marca ? ` <span class="marca">(p. ej. ${esc(p.marca)})</span>` : '')).join(' · ')}</p>
        ${etiquetaControl(m) || m.noUS ? `<div class="reg-tags">${etiquetaControl(m) ? `<span>${esc(etiquetaControl(m))}</span>` : ''}${m.noUS ? '<span>No se vende en EE. UU.</span>' : ''}</div>` : ''}
        ${m.adulto ? `<p><b>Adulto:</b> ${esc(m.adulto)}</p>` : ''}
        ${m.ped ? `<p><b>Pediátrico:</b> ${m.ped.min === m.ped.max ? m.ped.min : `${m.ped.min}–${m.ped.max}`} ${m.ped.modo === 'dia' ? 'mg/kg/día' : 'mg/kg por toma'} cada ${m.ped.cadaH} h${m.ped.maxToma ? ` · máx. ${m.ped.maxToma} mg por toma` : ''}. ${esc(m.ped.nota || '')}</p>` : ''}
        ${m.contra ? `<p class="contra"><b>Contraindicaciones y cuidados:</b> ${esc(m.contra)}</p>` : ''}
        ${m.nota ? `<p class="hint">${esc(m.nota)}</p>` : ''}
        <p class="hint">Fuente: ${esc(m.fuente || 'Captura propia')}${v ? ` · Validó ${esc(v.por)} (céd. ${esc(v.cedula)})` : ''}</p>
        ${v ? `<button class="btn sm" data-desval="${m.id}">Quitar validación</button>` : ''}
      </section>`;
    }).join('');
    el.querySelectorAll('[data-val]').forEach(b => b.addEventListener('click', async () => {
      validado[b.dataset.val] = { fecha: new Date().toISOString(), por: perfil.odontologo, cedula: perfil.cedula };
      await setConfig('vadValidado', validado); toast('Validado'); pinta(el.querySelector('#q').value);
    }));
    el.querySelectorAll('[data-desval]').forEach(b => b.addEventListener('click', async () => {
      delete validado[b.dataset.desval]; await setConfig('vadValidado', validado); pinta(el.querySelector('#q').value);
    }));
  };
  el.querySelector('#q').addEventListener('input', e => pinta(e.target.value));
  pinta('');

  el.querySelector('#nf').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target, propios = await getConfig('vadPropio', []);
    propios.push({
      id: 'p-' + uid().slice(0, 8), nombre: f.nombre.value.trim(), grupo: f.grupo.value.trim(),
      pres: f.pres.value.split(';').map(s => s.trim()).filter(Boolean).map((txt, i) => ({ id: 'x' + i, txt })),
      adulto: f.adulto.value.trim(), claves: f.claves.value.split(',').map(s => s.trim().toLowerCase()).filter(Boolean), fuente: 'Captura propia',
    });
    await setConfig('vadPropio', propios); toast('Medicamento agregado'); render(el);
  });
}
