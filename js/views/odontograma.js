import { get, put, uid, byIndex, getConfig, setConfig } from '../db.js';
import { esc, nombreCompleto, edad, edadAnios, fmtFecha, hoyISO, diaLocal, toast, volver, encabezado, barraImpresion, activarImpresion } from '../ui.js';
import { HALLAZGOS, TRATAMIENTOS, COLORES, ARCADAS, carasPos, NOMBRE_CARA } from '../odonto-catalogo.js';
import { ultimaHistoria, alertasClinicas } from './historia.js';

const CAT = Object.fromEntries([
  ...HALLAZGOS.map(c => [c.id, { ...c, modo: 'hallazgo' }]),
  ...TRATAMIENTOS.map(c => [c.id, { ...c, modo: 'tratamiento' }]),
]);
const POL = { top: '0,0 30,0 21,9 9,9', right: '30,0 30,30 21,21 21,9', bottom: '0,30 30,30 21,21 9,21', left: '0,0 9,9 9,21 0,30' };
export const dinero = n => '$' + (Number(n) || 0).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const colorDe = e => e.modo === 'tratamiento' ? (e.estado === 'realizado' ? COLORES.azul : COLORES.rojo) : (COLORES[CAT[e.codigo]?.color] || COLORES.rojo);
const POS_KEYS = ['top', 'right', 'bottom', 'left', 'center'];

function dienteSVG(od, x, y, marcas = [], sel = false) {
  const pos = carasPos(od), fills = {}, simbolos = [];
  for (const e of marcas) {
    const c = CAT[e.codigo]; if (!c) continue;
    const col = colorDe(e);
    if (c.tipo === 'cara') (e.caras || []).forEach(cara => { const k = POS_KEYS.find(k => pos[k] === cara); if (k) fills[k] = col; });
    else simbolos.push({ ...c, col });
  }
  const numY = pos.superior ? -5 : 43, txtY = pos.superior ? 43 : -5;
  let s = `<g class="diente${sel ? ' sel' : ''}" data-od="${od}" transform="translate(${x},${y})">
    <rect x="-4" y="-16" width="38" height="64" rx="4" class="hit"/>
    <text x="15" y="${numY}" class="num">${od}</text>`;
  for (const k of ['top', 'right', 'bottom', 'left']) s += `<polygon points="${POL[k]}" fill="${fills[k] || '#fff'}" class="cara"/>`;
  s += `<rect x="9" y="9" width="12" height="12" fill="${fills.center || '#fff'}" class="cara"/>`;
  const textos = [];
  for (const m of simbolos) {
    if (m.simbolo === 'x') s += `<path d="M-2,-2 L32,32 M32,-2 L-2,32" stroke="${m.col}" stroke-width="3"/>`;
    else if (m.simbolo === 'circulo') s += `<circle cx="15" cy="15" r="18" fill="none" stroke="${m.col}" stroke-width="2.5"/>`;
    else if (m.simbolo === 'linea') s += `<line x1="15" y1="-3" x2="15" y2="33" stroke="${m.col}" stroke-width="3"/>`;
    else if (m.simbolo === 'zigzag') s += `<polyline points="1,5 13,12 6,18 19,25 29,29" fill="none" stroke="${m.col}" stroke-width="2.5"/>`;
    else textos.push(`<tspan fill="${m.col}">${esc(m.texto)}</tspan>`);
  }
  if (textos.length) s += `<text x="15" y="${txtY}" class="sym">${textos.join(' ')}</text>`;
  return s + '</g>';
}

export function odontogramaSVG(den, porDiente, selOd) {
  const filas = [];
  if (den !== 'temporal') filas.push(ARCADAS.sup);
  if (den !== 'permanente') filas.push(ARCADAS.supT);
  if (den !== 'permanente') filas.push(ARCADAS.infT);
  if (den !== 'temporal') filas.push(ARCADAS.inf);
  const W = 650; let y = 20, out = '';
  filas.forEach((arr, i) => {
    if (i === filas.length / 2) { out += `<line x1="0" y1="${y - 12}" x2="${W}" y2="${y - 12}" class="plano"/>`; y += 6; }
    const off = arr.length === 10 ? 120 : 0;
    arr.forEach((od, j) => out += dienteSVG(od, 5 + off + j * 40 + (j >= arr.length / 2 ? 10 : 0), y, porDiente[od], String(selOd) === String(od)));
    y += 66;
  });
  const H = y - 14;
  return `<svg viewBox="0 -2 ${W} ${H}" class="odonto" role="img" aria-label="Odontograma">
    <line x1="325" y1="0" x2="325" y2="${H}" class="plano"/>${out}</svg>`;
}

export async function render(el, pid) {
  const p = await get('pacientes', pid);
  if (!p) { el.innerHTML = '<p class="card">Paciente no encontrado.</p>'; return; }
  const hc = await ultimaHistoria(pid);
  let todas = await byIndex('odontograma', 'pacienteId', pid);
  let precios = await getConfig('precios', {});
  const a = edadAnios(p.fechaNac) ?? 30;
  const st = {
    modo: sessionStorage.getItem('odoModo') || 'hallazgo',
    den: a < 6 ? 'temporal' : a < 13 ? 'mixta' : 'permanente',
    fecha: hoyISO(), sel: null, caras: [],
  };

  const vigentes = () => todas
    .filter(e => !e.anulado && e.modo === st.modo && diaLocal(e.fecha) <= st.fecha)
    .map(e => ({ ...e, estado: e.estado === 'realizado' && e.fechaRealizado && diaLocal(e.fechaRealizado) <= st.fecha ? 'realizado' : (e.modo === 'tratamiento' ? 'pendiente' : '') }))
    .sort((x, y) => x.fecha.localeCompare(y.fecha));

  const opciones = tipo => (st.modo === 'hallazgo' ? HALLAZGOS : TRATAMIENTOS).filter(c => tipo === 'general' ? c.tipo === 'general' : c.tipo !== 'general');

  function tabla(lista) {
    if (!lista.length) return '<p class="empty">Sin registros.</p>';
    const tx = st.modo === 'tratamiento';
    const orden = [...lista].sort((x, y) => (x.od === 'GEN' ? 999 : +x.od) - (y.od === 'GEN' ? 999 : +y.od));
    const tot = lista.reduce((s, e) => s + (+e.costo || 0), 0);
    const real = lista.filter(e => e.estado === 'realizado').reduce((s, e) => s + (+e.costo || 0), 0);
    return `<div class="tbl-wrap"><table class="tabla">
      <thead><tr><th>O.D.</th><th>${tx ? 'Tratamiento' : 'Hallazgo'}</th><th>Caras</th><th class="c-fecha">Fecha</th>${tx ? '<th>Estado</th><th class="r">Costo</th>' : ''}</tr></thead>
      <tbody>${orden.map(e => `<tr><td>${e.od === 'GEN' ? 'Gral.' : e.od}</td>
        <td>${esc(CAT[e.codigo]?.nombre || e.codigo)}${e.nota ? `<br><small>${esc(e.nota)}</small>` : ''}</td>
        <td>${(e.caras || []).join('') || '—'}</td><td class="c-fecha">${fmtFecha(e.fecha)}</td>
        ${tx ? `<td><span class="estado ${e.estado}">${e.estado === 'realizado' ? 'Realizado' : 'Pendiente'}</span></td><td class="r">${dinero(e.costo)}</td>` : ''}</tr>`).join('')}</tbody>
    </table></div>
    ${tx ? `<div class="totales"><div><span>Presupuesto total</span><span>${dinero(tot)}</span></div><div><span>Realizado</span><span>${dinero(real)}</span></div><div class="saldo"><span>Saldo de tratamiento pendiente</span><span>${dinero(tot - real)}</span></div></div>` : ''}`;
  }

  function panel(lista) {
    if (!st.sel) return '';
    const od = st.sel, pos = carasPos(+od);
    const delDiente = todas.filter(e => e.od === od && e.modo === st.modo).sort((x, y) => y.fecha.localeCompare(x.fecha));
    const big = POS_KEYS.map(k => {
      const cara = pos[k], on = st.caras.includes(cara) ? ' on' : '';
      const shape = k === 'center' ? `<rect x="9" y="9" width="12" height="12" class="bigcara${on}" data-cara="${cara}"/>` : `<polygon points="${POL[k]}" class="bigcara${on}" data-cara="${cara}"/>`;
      const t = { top: [15, 5.5], bottom: [15, 27.5], left: [4.5, 16.5], right: [25.5, 16.5], center: [15, 16.5] }[k];
      return shape + `<text x="${t[0]}" y="${t[1]}" class="bigtxt">${cara}</text>`;
    }).join('');
    return `<section class="card panel no-print" id="panel">
      <div class="page-head"><h2>Órgano dentario ${od}</h2><button class="btn" id="cerrar">Cerrar</button></div>
      <div class="panel-grid">
        <div><svg viewBox="-1 -1 32 32" class="bigtooth">${big}</svg>
          <p class="hint">Toque las caras afectadas: ${Object.values(pos).filter(v => typeof v === 'string').map(c => `${c} = ${NOMBRE_CARA[c]}`).join(', ')}</p></div>
        <div class="grid1">
          <label class="field"><span>${st.modo === 'hallazgo' ? 'Hallazgo' : 'Tratamiento'}</span>
            <select id="codigo">${opciones('diente').map(c => `<option value="${c.id}">${esc(c.nombre)}${c.tipo === 'cara' ? ' (por cara)' : ''}</option>`).join('')}</select></label>
          <label class="field"><span>Nota</span><input id="nota" placeholder="Opcional"></label>
          ${st.modo === 'tratamiento' ? '<label class="field"><span>Costo (MXN)</span><input id="costo" type="number" inputmode="decimal" min="0" step="any"></label>' : ''}
          <button class="btn primary" id="agregar">Agregar</button>
          <a class="btn" href="#/estudios/${pid}/${od}">Estudios de este diente</a>
        </div>
      </div>
      <h3>Registros de este diente</h3>
      ${delDiente.length ? `<ul class="reg">${delDiente.map(e => `<li class="${e.anulado ? 'anulado' : ''}">
        <span><strong>${esc(CAT[e.codigo]?.nombre)}</strong> ${(e.caras || []).join('')} · ${fmtFecha(e.fecha)}${e.costo ? ' · ' + dinero(e.costo) : ''}
        ${e.nota ? `<br><small>${esc(e.nota)}</small>` : ''}${e.anulado ? `<br><small>Anulado: ${esc(e.anulado.motivo)}</small>` : ''}</span>
        ${e.anulado ? '' : `<span class="acts">${e.modo === 'tratamiento' && e.estado !== 'realizado' ? `<button class="btn sm" data-realizar="${e.id}">Realizado</button>` : ''}<button class="btn sm" data-anular="${e.id}">Anular</button></span>`}
      </li>`).join('')}</ul>` : '<p class="empty">Sin registros.</p>'}
    </section>`;
  }

  async function draw(scrollPanel = false) {
    const lista = vigentes();
    const porDiente = {};
    lista.filter(e => e.od !== 'GEN').forEach(e => (porDiente[e.od] ||= []).push(e));
    const tx = st.modo === 'tratamiento';
    el.innerHTML = `
      ${volver(`#/paciente/${pid}`)}
      <div class="no-print">
        <h1>Odontograma</h1>
        <p class="sub">${esc(nombreCompleto(p))} · ${esc(edad(p.fechaNac))} · ${esc(p.folio)}</p>
        ${alertasClinicas(hc).filter(x => x.nivel === 'danger').map(x => `<div class="alert danger">${esc(x.texto)}</div>`).join('')}
        <div class="tabs"><button data-modo="hallazgo" class="${!tx ? 'on' : ''}">Hallazgos</button><button data-modo="tratamiento" class="${tx ? 'on' : ''}">Plan de tratamiento</button></div>
        <div class="toolbar">
          <select id="den"><option value="permanente">Permanente</option><option value="mixta">Mixta</option><option value="temporal">Temporal</option></select>
          <label class="inline">Ver al <input type="date" id="fecha" value="${st.fecha}"></label>
        </div>
        <p class="hint">Toque un diente para registrar. ${tx ? 'Rojo = pendiente · Azul = realizado.' : 'Rojo = patología · Azul = existente.'}</p>
      </div>
      <article class="doc doc-odonto">
        <div class="print-only">${await encabezado(tx ? 'Plan de tratamiento y presupuesto' : 'Odontograma de hallazgos')}
          <p class="doc-meta">${esc(nombreCompleto(p))} · ${esc(edad(p.fechaNac))} · Expediente ${esc(p.folio)} · Al ${fmtFecha(st.fecha)}</p></div>
        <div class="odonto-wrap">${odontogramaSVG(st.den, porDiente, st.sel)}</div>
        ${panel(lista)}
        ${tx ? `<details class="card no-print"><summary><strong>+ Tratamiento general</strong> (profilaxis, blanqueamiento…)</summary>
          <div class="grid1"><select id="gcodigo">${opciones('general').map(c => `<option value="${c.id}">${esc(c.nombre)}</option>`).join('')}</select>
          <input id="gnota" placeholder="Nota (opcional)"><input id="gcosto" type="number" inputmode="decimal" placeholder="Costo (MXN)">
          <button class="btn primary" id="gagregar">Agregar</button></div></details>` : ''}
        <h2 class="tabla-tit">${tx ? 'Plan de tratamiento' : 'Hallazgos registrados'}</h2>
        ${tabla(lista)}
        ${tx ? '<div class="firmas print-only-grid"><div><span></span>Acepto el plan y presupuesto · Nombre y firma del paciente o tutor</div><div><span></span>Nombre, firma y cédula del odontólogo</div></div>' : ''}
      </article>
      ${barraImpresion({ previa: true })}`;

    el.querySelector('#den').value = st.den;
    el.querySelector('#den').addEventListener('change', e => { st.den = e.target.value; draw(); });
    el.querySelector('#fecha').addEventListener('change', e => { st.fecha = e.target.value || hoyISO(); draw(); });
    el.querySelectorAll('[data-modo]').forEach(b => b.addEventListener('click', () => { st.modo = b.dataset.modo; sessionStorage.setItem('odoModo', st.modo); st.sel = null; draw(); }));
    el.querySelectorAll('svg.odonto .diente').forEach(g => g.addEventListener('click', () => { st.sel = g.dataset.od; st.caras = []; draw(true); }));
    activarImpresion(el, { inline: false, nombre: `${tx ? 'Plan' : 'Odontograma'} ${nombreCompleto(p)}` });

    const pn = el.querySelector('#panel');
    if (pn) {
      if (scrollPanel) pn.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const codigo = pn.querySelector('#codigo'), costo = pn.querySelector('#costo');
      const syncCosto = () => { if (costo && !costo.value && precios[codigo.value]) costo.value = precios[codigo.value]; };
      codigo.addEventListener('change', () => { if (costo) costo.value = ''; syncCosto(); }); syncCosto();
      pn.querySelector('#cerrar').addEventListener('click', () => { st.sel = null; draw(); });
      pn.querySelectorAll('.bigcara').forEach(c => c.addEventListener('click', () => {
        const k = c.dataset.cara;
        st.caras = st.caras.includes(k) ? st.caras.filter(x => x !== k) : [...st.caras, k];
        c.classList.toggle('on');
      }));
      pn.querySelector('#agregar').addEventListener('click', async () => {
        const c = CAT[codigo.value];
        if (c.tipo === 'cara' && !st.caras.length) return toast('Seleccione al menos una cara', 'err');
        await guardar({ od: st.sel, codigo: c.id, caras: c.tipo === 'cara' ? [...st.caras] : [], nota: pn.querySelector('#nota').value.trim(), costo: costo ? +costo.value || 0 : 0 });
        st.caras = []; draw();
      });
      pn.querySelectorAll('[data-realizar]').forEach(b => b.addEventListener('click', async () => {
        const e = todas.find(x => x.id === b.dataset.realizar);
        Object.assign(e, { estado: 'realizado', fechaRealizado: new Date().toISOString() });
        await put('odontograma', e); toast('Marcado como realizado'); draw();
      }));
      pn.querySelectorAll('[data-anular]').forEach(b => b.addEventListener('click', async () => {
        const motivo = prompt('Motivo de la anulación (queda registrado):');
        if (!motivo) return;
        const e = todas.find(x => x.id === b.dataset.anular);
        e.anulado = { fecha: new Date().toISOString(), motivo };
        await put('odontograma', e); toast('Registro anulado'); draw();
      }));
    }
    el.querySelector('#gagregar')?.addEventListener('click', async () => {
      await guardar({ od: 'GEN', codigo: el.querySelector('#gcodigo').value, caras: [], nota: el.querySelector('#gnota').value.trim(), costo: +el.querySelector('#gcosto').value || 0 });
      draw();
    });
  }

  async function guardar(d) {
    const e = { id: uid(), pacienteId: pid, modo: st.modo, fecha: new Date().toISOString(), estado: st.modo === 'tratamiento' ? 'pendiente' : '', anulado: null, ...d };
    await put('odontograma', e); todas.push(e);
    if (st.modo === 'tratamiento' && d.costo) { precios = { ...precios, [d.codigo]: d.costo }; await setConfig('precios', precios); }
    toast('Registrado');
  }

  draw();
}
