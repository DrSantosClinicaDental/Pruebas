// Selector interactivo "por situación clínica": se usa en Vademécum y en Receta.
import { esc } from '../ui.js';
import { SITUACIONES, CATEGORIAS } from '../situaciones.js';
import { conflictoAlergia } from '../vademecum.js';
import { etiquetaControl } from '../farmaco-info.js';

const ICONO = { hta: '♥', ctrl: '⛔', intenso: '⬆', aine: '⚠', penicilina: '⚠', anafilaxia: '⛔', embarazo: '🤰', nino: '🧒', falla: '↻', otro: '•' };

// ctx: { hc, edad (años), meds (catálogo), agregar(reg), calc(medId) }
export function montarSelector(cont, ctx = {}) {
  const meds = Object.fromEntries((ctx.meds || []).map(m => [m.id, m]));
  let cat = sessionStorage.getItem('sitCat') || CATEGORIAS[0];
  let sel = sessionStorage.getItem('sitSel') || '';
  let q = '';
  const embarazo = ['Sí', 'Posible / no sabe'].includes(ctx.hc?.data?.embarazo);
  const nino = ctx.edad != null && ctx.edad < 12;
  const hta = ctx.hc?.data?.app?.['Hipertensión arterial']?.r === 'Sí';
  const alergia = reg => (ctx.hc && reg.medId && meds[reg.medId]) ? conflictoAlergia(meds[reg.medId], ctx.hc) : null;
  const choca = id => !!(ctx.hc && meds[id] && conflictoAlergia(meds[id], ctx.hc));
  const aplica = a => (a.tipo === 'aine' && choca('ibuprofeno')) || ((a.tipo === 'penicilina' || a.tipo === 'anafilaxia') && choca('amoxicilina'))
    || (a.tipo === 'embarazo' && embarazo) || (a.tipo === 'nino' && nino) || (a.tipo === 'hta' && hta);

  const draw = () => {
    const regs = [];
    const lista = SITUACIONES.filter(s => q ? (s.titulo + s.cat).toLowerCase().includes(q) : s.cat === cat);
    const s = SITUACIONES.find(x => x.id === sel);
    const pintaRegs = arr => arr.map(r => {
      const i = regs.push(r) - 1, al = alergia(r), m = meds[r.medId];
      const marca = m?.pres?.find(p => p.txt === r.pres)?.marca, ctl = etiquetaControl(m);
      return `<div class="reg-med${al ? ' choca' : ''}"><div><b>${esc(r.med)}</b> <span class="reg-pres">${esc(r.pres)}${marca ? ` · p. ej. ${esc(marca)}` : ''}</span><div class="reg-ind">${esc(r.ind)}</div>
        ${ctl || m?.noUS ? `<div class="reg-tags">${ctl ? `<span>${esc(ctl)}</span>` : ''}${m?.noUS ? '<span>No se vende en EE. UU.</span>' : ''}</div>` : ''}
        ${al ? `<div class="al-badge">⚠ ${esc(al)}</div>` : ''}</div>${ctx.agregar ? `<button class="btn sm" data-add="${i}">+ Agregar</button>` : ''}</div>`;
    }).join('');
    const fuentes = fs => fs?.length ? `<div class="sit-fuentes">Fuente: ${fs.map(f => `<a href="${f.u}" target="_blank" rel="noopener">${esc(f.t)}</a>`).join(' · ')}</div>` : '';

    cont.innerHTML = `
      <input type="search" class="search" id="sitQ" placeholder="Buscar: pulpitis, absceso, implante…" value="${esc(q)}">
      ${q ? '' : `<div class="chips sit-cats">${CATEGORIAS.map(c => `<label class="chip"><input type="radio" name="sitcat" value="${esc(c)}"${c === cat ? ' checked' : ''}><span>${esc(c)}</span></label>`).join('')}</div>`}
      <div class="sit-lista">${lista.map(x => `<button class="sit-item${x.id === sel ? ' on' : ''}" data-sit="${x.id}">${esc(x.titulo)}</button>`).join('') || '<p class="empty">Sin resultados.</p>'}</div>
      ${s ? `<article class="sit" id="sitCard">
        <div class="sit-cat">${esc(s.cat)}</div><h2>${esc(s.titulo)}</h2>
        <div class="sit-primero"><b>Primero:</b> ${esc(s.primero)}</div>
        ${s.rec.length ? `<div class="sit-lbl rec">✔ Recomendado</div>${pintaRegs(s.rec)}` : ''}
        ${s.alt.length ? `<div class="sit-lbl">${s.rec.length ? 'Alternativas según el paciente' : 'Indicación'}</div>
          ${s.alt.map(a => { const ap = aplica(a); return `<details class="sit-alt${ap ? ' aplica' : ''}"${ap || !s.rec.length ? ' open' : ''}>
            <summary><span class="sit-ic">${ICONO[a.tipo] || '•'}</span>${esc(a.cuando)}${ap ? '<span class="sit-badge">Aplica a este paciente</span>' : ''}</summary>
            <div class="sit-alt-body">${a.regs ? pintaRegs(a.regs) : ''}${a.nota ? `<p class="sit-nota">${esc(a.nota)}</p>` : ''}
            ${a.regsExtra ? `<div class="sit-otra">Otra opción</div>${pintaRegs(a.regsExtra)}` : ''}
            ${a.calc ? (ctx.calc ? `<button class="btn sm" data-calc="${a.calc}">Abrir calculadora por peso</button>` : '<p class="hint">La calculadora por peso está en la receta de cada paciente.</p>') : ''}
            ${fuentes(a.fuentes)}</div></details>`; }).join('')}` : ''}
        ${s.nota ? `<p class="sit-nota">${esc(s.nota)}</p>` : ''}
        ${s.evitar ? `<div class="sit-evitar"><b>Evitar:</b> ${esc(s.evitar)}</div>` : ''}
        ${fuentes(s.fuentes)}
        <p class="hint">Indicación de referencia: confirme dosis, interacciones y estado del paciente antes de prescribir.</p>
      </article>` : '<p class="hint">Elija una situación para ver la indicación recomendada y sus alternativas.</p>'}`;

    cont.querySelector('#sitQ').addEventListener('input', e => { q = e.target.value.trim().toLowerCase(); const pos = e.target.selectionStart; draw(); const i = cont.querySelector('#sitQ'); i.focus(); i.setSelectionRange(pos, pos); });
    cont.querySelectorAll('[name=sitcat]').forEach(r => r.addEventListener('change', () => { cat = r.value; sessionStorage.setItem('sitCat', cat); draw(); }));
    cont.querySelectorAll('[data-sit]').forEach(b => b.addEventListener('click', () => {
      sel = b.dataset.sit; sessionStorage.setItem('sitSel', sel); draw();
      cont.querySelector('#sitCard')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }));
    cont.querySelectorAll('[data-add]').forEach(b => b.addEventListener('click', () => ctx.agregar(regs[+b.dataset.add], alergia(regs[+b.dataset.add]))));
    cont.querySelectorAll('[data-calc]').forEach(b => b.addEventListener('click', () => ctx.calc(b.dataset.calc)));
  };
  draw();
}
