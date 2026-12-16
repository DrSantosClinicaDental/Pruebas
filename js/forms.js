// Motor de formularios: dibuja y lee las plantillas de schemas.js.
import { esc } from './ui.js';

const ANCHO_COMPLETO = ['textarea', 'matrix', 'yesnolist', 'checks'];

export function renderSecciones(secciones, d = {}) {
  return secciones.map(s => `
    <fieldset class="sec${s.alerta ? ' sec-alerta' : ''}" data-sec="${s.id}">
      <legend>${esc(s.titulo)}</legend>
      ${s.nota ? `<p class="hint">${esc(s.nota)}</p>` : ''}
      <div class="grid">${s.campos.map(c => campo(c, d[c.id])).join('')}</div>
    </fieldset>`).join('');
}

function envolver(c, control) {
  const full = c.ancho === 'full' || ANCHO_COMPLETO.includes(c.tipo) ? ' full' : '';
  return `<label class="field${full}"><span>${esc(c.label)}${c.unidad ? ` <small>(${esc(c.unidad)})</small>` : ''}</span>${control}</label>`;
}

function campo(c, v) {
  const n = esc(c.id);
  switch (c.tipo) {
    case 'textarea':
      return envolver(c, `<textarea name="${n}" rows="${c.filas || 2}" placeholder="${esc(c.ph || '')}">${esc(v)}</textarea>`);
    case 'select':
      return envolver(c, `<select name="${n}"><option value=""></option>${c.opciones.map(o => `<option${o === v ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`);
    case 'check':
      return `<label class="chk full"><input type="checkbox" name="${n}"${v ? ' checked' : ''}><span>${esc(c.label)}</span></label>`;
    case 'checks':
      return `<div class="field full"><span>${esc(c.label)}</span><div class="chips">${c.opciones.map(o =>
        `<label class="chip"><input type="checkbox" name="${n}" value="${esc(o)}"${(v || []).includes(o) ? ' checked' : ''}><span>${esc(o)}</span></label>`).join('')}</div></div>`;
    case 'matrix':
      return `<div class="field full"><span>${esc(c.label)}</span><div class="tbl-wrap"><table class="matrix"><thead><tr><th></th>${c.cols.map(k => `<th>${esc(k)}</th>`).join('')}</tr></thead><tbody>
        ${c.filas.map(r => `<tr><th>${esc(r)}</th>${c.cols.map(k => `<td><input type="checkbox" name="${n}" data-r="${esc(r)}" data-c="${esc(k)}"${(v?.[r] || []).includes(k) ? ' checked' : ''}></td>`).join('')}</tr>`).join('')}
      </tbody></table></div></div>`;
    case 'yesnolist':
      return `<div class="field full"><span>${esc(c.label)}</span><div class="yn">${c.items.map(it => {
        const x = v?.[it] || {};
        return `<div class="yn-row"><span>${esc(it)}</span>
          <select name="${n}" data-item="${esc(it)}"><option value=""></option><option${x.r === 'No' ? ' selected' : ''}>No</option><option${x.r === 'Sí' ? ' selected' : ''}>Sí</option></select>
          <input name="${n}__d" data-item="${esc(it)}" value="${esc(x.d)}" placeholder="${esc(c.ph || 'Detalle')}"></div>`;
      }).join('')}</div></div>`;
    case 'calc':
      return envolver(c, `<input name="${n}" value="${esc(v)}" readonly tabindex="-1" class="calc">`);
    default: {
      const tipo = ['number', 'date', 'tel', 'email'].includes(c.tipo) ? c.tipo : 'text';
      const extra = tipo === 'number' ? ` inputmode="decimal" step="${c.step || 'any'}"` : '';
      return envolver(c, `<input type="${tipo}" name="${n}" value="${esc(v)}" placeholder="${esc(c.ph || '')}"${c.req ? ' required' : ''}${c.mayus ? ' style="text-transform:uppercase"' : ''}${extra}>`);
    }
  }
}

export function leerSecciones(form, secciones) {
  const d = {};
  for (const s of secciones) for (const c of s.campos) {
    const els = [...form.querySelectorAll(`[name="${CSS.escape(c.id)}"]`)];
    switch (c.tipo) {
      case 'check': d[c.id] = !!els[0]?.checked; break;
      case 'checks': d[c.id] = els.filter(e => e.checked).map(e => e.value); break;
      case 'matrix': {
        const o = {};
        els.filter(e => e.checked).forEach(e => (o[e.dataset.r] ||= []).push(e.dataset.c));
        d[c.id] = o; break;
      }
      case 'yesnolist': {
        const o = {};
        els.forEach(e => { if (e.value) (o[e.dataset.item] ||= {}).r = e.value; });
        form.querySelectorAll(`[name="${CSS.escape(c.id + '__d')}"]`).forEach(e => { if (e.value.trim()) (o[e.dataset.item] ||= {}).d = e.value.trim(); });
        d[c.id] = o; break;
      }
      default: {
        let v = (els[0]?.value ?? '').trim();
        if (c.mayus) v = v.toUpperCase();
        d[c.id] = v;
      }
    }
  }
  return d;
}

// Versión de solo lectura (para impresión). Omite campos vacíos.
export function renderLectura(secciones, d = {}, { agruparVacias = false } = {}) {
  const vacias = [];
  const html = secciones.map(s => {
    const filas = s.campos.map(c => [c, legible(c, d[c.id])]).filter(([, v]) => v);
    if (!filas.length && agruparVacias) { vacias.push(s.titulo); return ''; }
    return `<section class="p-sec"><h3>${esc(s.titulo)}</h3>${filas.length
      ? `<dl>${filas.map(([c, v]) => `<div class="${v.length > 60 ? 'wide' : ''}"><dt>${esc(c.label.replace(' *', ''))}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`
      : '<p class="vacio">Sin datos registrados.</p>'}</section>`;
  }).join('');
  return html + (vacias.length ? `<p class="vacio p-vacias"><b>Sin datos registrados en:</b> ${vacias.map(esc).join(' · ')}.</p>` : '');
}

function legible(c, v) {
  if (v == null || v === '') return '';
  switch (c.tipo) {
    case 'check': return v ? 'Sí' : '';
    case 'checks': return (v || []).join(', ');
    case 'matrix': return Object.entries(v || {}).filter(([, cs]) => cs.length).map(([r, cs]) => `${r}: ${cs.join(', ')}`).join(' · ');
    case 'yesnolist': return Object.entries(v || {}).filter(([, x]) => x.r || x.d).map(([k, x]) => `${k}: ${x.r || '—'}${x.d ? ` (${x.d})` : ''}`).join(' · ');
    default: return c.unidad ? `${v} ${c.unidad}` : String(v);
  }
}
