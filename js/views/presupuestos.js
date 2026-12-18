import { get, put, all, uid, byIndex, getConfig, setConfig } from '../db.js';
import { esc, nombreCompleto, edad, fmtFecha, fmtFechaHora, hoyISO, toast, volver, encabezado, barraImpresion, activarImpresion } from '../ui.js';
import { PERFIL_DEFAULT } from '../schemas.js';
import { HALLAZGOS, TRATAMIENTOS } from '../odonto-catalogo.js';
import { dinero } from './odontograma.js';
import { ESTUDIOS, sugerencias, nombreEstudio } from '../estudios-catalogo.js';

const NOMBRES = Object.fromEntries([...HALLAZGOS, ...TRATAMIENTOS].map(c => [c.id, c.nombre]));
const FORMAS = ['Efectivo', 'Tarjeta', 'Transferencia', 'Otro'];

export function calcular(pr) {
  const subtotal = pr.items.reduce((s, i) => s + (+i.cantidad || 0) * (+i.precio || 0), 0);
  const desc = pr.descTipo === '%' ? subtotal * (+pr.descuento || 0) / 100 : (+pr.descuento || 0);
  const total = Math.max(0, subtotal - desc);
  const pagado = (pr.pagos || []).filter(x => !x.anulado).reduce((s, x) => s + (+x.monto || 0), 0);
  return { subtotal, desc, total, pagado, saldo: total - pagado };
}

async function folio() { const n = (await getConfig('presupuestoSeq', 0)) + 1; await setConfig('presupuestoSeq', n); return 'P-' + String(n).padStart(4, '0'); }

export async function lista(el, pid) {
  const p = await get('pacientes', pid);
  if (!p) { el.innerHTML = '<p class="card">Paciente no encontrado.</p>'; return; }
  const prs = (await byIndex('presupuestos', 'pacienteId', pid)).sort((a, b) => b.creado.localeCompare(a.creado));
  el.innerHTML = `${volver(`#/paciente/${pid}`)}
    <div class="page-head"><div><h1>Presupuestos</h1><p class="sub">${esc(nombreCompleto(p))} · ${esc(p.folio)}</p></div>
      <button class="btn primary" id="nuevo">+ Nuevo</button></div>
    <ul class="list">${prs.map(x => { const c = calcular(x); return `<li><a href="#/presupuesto/${pid}/${x.id}"><strong>${esc(x.folio)} · ${dinero(c.total)}</strong>
      <small>${fmtFecha(x.fecha)} · ${esc(x.estado)} · Pagado ${dinero(c.pagado)} · Saldo ${dinero(c.saldo)}</small></a></li>`; }).join('') || '<li class="empty">Sin presupuestos.</li>'}</ul>`;
  el.querySelector('#nuevo').addEventListener('click', () => crear(pid));
}

async function crear(pid) {
  const pr = { id: uid(), pacienteId: pid, folio: await folio(), fecha: hoyISO(), creado: new Date().toISOString(), vigencia: 30,
    items: [], descuento: 0, descTipo: '$', notas: '', formaPago: '', estado: 'Vigente', pagos: [] };
  await put('presupuestos', pr);
  location.hash = `#/presupuesto/${pid}/${pr.id}`;
}

// ---------- Lista de precios (se guarda en el teléfono, config 'precios') ----------
async function listaPrecios() {
  let l = await getConfig('precios', null);
  if (!l) { // primera vez: los tratamientos del odontograma, sin precio, para que el doctor los llene
    l = TRATAMIENTOS.filter(t => !t.id.startsWith('otro')).map(t => ({ id: uid(), nombre: t.nombre, precio: '' }));
    await setConfig('precios', l);
  }
  return l;
}
const norm = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const vencido = pr => { const v = new Date(pr.fecha + 'T12:00:00'); v.setDate(v.getDate() + (+pr.vigencia || 30)); return pr.estado === 'Vigente' && v < new Date(); };

// ---------- Apartado general (#/presupuestos) ----------
export async function general(el) {
  const [prs, pacs] = await Promise.all([all('presupuestos'), all('pacientes')]);
  const pm = Object.fromEntries(pacs.map(p => [p.id, p]));
  prs.sort((a, b) => b.creado.localeCompare(a.creado));
  const mes = hoyISO().slice(0, 7);
  let porCobrar = 0, nCobrar = 0, cobradoMes = 0;
  prs.forEach(x => {
    const c = calcular(x);
    if (['Aceptado', 'Terminado'].includes(x.estado) && c.saldo > 0) { porCobrar += c.saldo; nCobrar++; }
    (x.pagos || []).forEach(y => { if (!y.anulado && (y.fecha || '').startsWith(mes)) cobradoMes += +y.monto || 0; });
  });
  const FILTROS = [['todos', 'Todos'], ['saldo', 'Con saldo'], ['Vigente', 'Vigentes'], ['Aceptado', 'Aceptados'], ['Terminado', 'Terminados'], ['Cancelado', 'Cancelados']];
  let filtro = 'todos', q = '';
  el.innerHTML = `<h1>Presupuestos</h1>
    <div class="totales card"><div><span>Por cobrar (${nCobrar} presupuesto${nCobrar === 1 ? '' : 's'})</span><span>${dinero(porCobrar)}</span></div>
      <div><span>Cobrado este mes</span><span>${dinero(cobradoMes)}</span></div>
      <div><span>Vigentes sin aceptar</span><span>${prs.filter(x => x.estado === 'Vigente').length}</span></div></div>
    <div class="pais-sel"><a class="pais" href="#/presupuestos/nuevo"><b>+</b>Nuevo presupuesto</a><a class="pais" href="#/precios"><b>$</b>Lista de precios</a></div>
    <div class="chips" id="fil">${FILTROS.map(([k, t]) => `<label class="chip"><input type="radio" name="fil" value="${k}"${k === filtro ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div>
    <input type="search" id="q" class="search" placeholder="Buscar por paciente o folio" autocomplete="off">
    <ul class="list" id="lst"></ul>`;
  const lst = el.querySelector('#lst');
  const pinta = () => {
    const t = norm(q);
    const f = prs.filter(x => {
      const c = calcular(x);
      if (filtro === 'saldo' ? !(['Aceptado', 'Terminado'].includes(x.estado) && c.saldo > 0) : filtro !== 'todos' && x.estado !== filtro) return false;
      return !t || norm([nombreCompleto(pm[x.pacienteId]), x.folio, pm[x.pacienteId]?.folio].join(' ')).includes(t);
    });
    lst.innerHTML = f.map(x => { const c = calcular(x); return `<li><a href="#/presupuesto/${x.pacienteId}/${x.id}"><strong>${esc(nombreCompleto(pm[x.pacienteId]) || 'Paciente eliminado')} · ${dinero(c.total)}</strong>
      <small>${esc(x.folio)} · ${fmtFecha(x.fecha)} · ${esc(x.estado)}${vencido(x) ? ' (vencido)' : ''} · Pagado ${dinero(c.pagado)} · Saldo ${dinero(c.saldo)}</small></a></li>`; }).join('')
      || `<li class="empty">${prs.length ? 'Sin coincidencias.' : 'Aún no hay presupuestos.'}</li>`;
  };
  el.querySelector('#fil').addEventListener('change', e => { filtro = e.target.value; pinta(); });
  el.querySelector('#q').addEventListener('input', e => { q = e.target.value; pinta(); });
  pinta();
}

// ---------- Nuevo: elegir paciente ----------
export async function nuevo(el) {
  const pacs = (await all('pacientes')).sort((a, b) => nombreCompleto(a).localeCompare(nombreCompleto(b), 'es'));
  el.innerHTML = `${volver('#/presupuestos', 'Presupuestos')}<h1>Nuevo presupuesto</h1>
    <p class="sub">Elija al paciente. Si aún no está registrado, regístrelo primero.</p>
    <a class="btn" href="#/paciente/nuevo">+ Registrar paciente nuevo</a>
    <input type="search" id="q" class="search" placeholder="Buscar por nombre, folio o celular" autocomplete="off">
    <ul class="list" id="lst"></ul>`;
  const lst = el.querySelector('#lst');
  const pinta = q => {
    const t = norm(q);
    const f = pacs.filter(p => !t || norm([nombreCompleto(p), p.folio, p.celular].join(' ')).includes(t));
    lst.innerHTML = f.map(p => `<li><a href="#" data-p="${p.id}"><strong>${esc(nombreCompleto(p))}</strong><small>${esc(p.folio)} · ${esc(edad(p.fechaNac))}</small></a></li>`).join('')
      || `<li class="empty">${pacs.length ? 'Sin coincidencias.' : 'Aún no hay pacientes registrados.'}</li>`;
  };
  el.querySelector('#q').addEventListener('input', e => pinta(e.target.value));
  lst.addEventListener('click', e => { const a = e.target.closest('[data-p]'); if (a) { e.preventDefault(); crear(a.dataset.p); } });
  pinta('');
}

// ---------- Lista de precios (#/precios) ----------
export async function precios(el) {
  const l = await listaPrecios();
  const guardar = async () => { await setConfig('precios', l); };
  const draw = () => {
    el.innerHTML = `${volver('#/presupuestos', 'Presupuestos')}<h1>Lista de precios</h1>
      <p class="sub">Sus precios de cada tratamiento. Al hacer un presupuesto puede agregarlos con un toque y ajustar el precio si hace falta. Deje en blanco los que no use.</p>
      <section class="card"><div class="tbl-wrap"><table class="tabla pr-items"><thead><tr><th>Tratamiento</th><th>Precio</th><th></th></tr></thead><tbody>
      ${l.map((x, n) => `<tr><td><input data-n="${n}" data-k="nombre" value="${esc(x.nombre)}"></td>
        <td><input data-n="${n}" data-k="precio" type="number" inputmode="decimal" min="0" step="any" value="${esc(x.precio)}" class="w-num" placeholder="$"></td>
        <td><button class="btn sm" data-del="${n}">✕</button></td></tr>`).join('') || '<tr><td colspan="3" class="empty">Lista vacía.</td></tr>'}
      </tbody></table></div>
      <div class="btn-row"><button class="btn" id="add">+ Tratamiento</button></div></section>`;
    el.querySelectorAll('[data-n]').forEach(inp => inp.addEventListener('change', async () => {
      const x = l[+inp.dataset.n]; x[inp.dataset.k] = inp.dataset.k === 'precio' ? (inp.value === '' ? '' : +inp.value) : inp.value.trim();
      await guardar(); toast('Guardado');
    }));
    el.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', async () => {
      if (!confirm(`¿Quitar "${l[+b.dataset.del].nombre}" de la lista?`)) return;
      l.splice(+b.dataset.del, 1); await guardar(); draw();
    }));
    el.querySelector('#add').addEventListener('click', async () => {
      l.push({ id: uid(), nombre: '', precio: '' }); await guardar(); draw();
      el.querySelector(`[data-n="${l.length - 1}"][data-k="nombre"]`)?.focus();
    });
  };
  draw();
}

export async function editar(el, pid, prid) {
  const p = await get('pacientes', pid), pr = await get('presupuestos', prid);
  if (!p || !pr) { el.innerHTML = '<p class="card">Presupuesto no encontrado.</p>'; return; }
  const guardar = async (msg) => { await put('presupuestos', pr); if (msg) toast(msg); };
  const lp = await listaPrecios();
  const precioDe = nombre => +(lp.find(x => norm(x.nombre) === norm(nombre))?.precio) || 0;

  const es = pr.estudios ||= { sel: [], otros: '', motivo: '', indicaciones: '', incluidos: false };
  const cardEstudios = () => {
    const sug = sugerencias(pr.items);
    const tiene = id => es.sel.find(x => x.id === id);
    return `<section class="card" id="estudios">
      <h2>Estudios diagnósticos</h2>
      ${sug.map((r, n) => { const faltan = r.estudios.filter(id => !tiene(id)); return `<div class="alert info">
        <b>${esc(r.tratamiento)}:</b> se sugiere ${r.estudios.map(nombreEstudio).map(x => x[0].toLowerCase() + x.slice(1)).join(' y ')}.
        ${faltan.length ? `<button class="btn sm" data-sug="${n}">Agregar</button>` : ' ✓ Agregado'}
        <details><summary>Por qué y fuentes</summary><p>${esc(r.nota)}</p><div class="sit-fuentes">${r.fuentes.map(esc).join('<br>')}</div></details></div>`; }).join('')}
      <p class="sit-fuentes">Las sugerencias dependen de los conceptos del presupuesto. Cada estudio debe justificarse después de la exploración clínica (NOM-229-SSA1-2002, 7.3.3).</p>
      ${ESTUDIOS.map(e => { const x = tiene(e.id); return `<label class="chk"><input type="checkbox" data-est="${e.id}"${x ? ' checked' : ''}> ${esc(e.nombre)}</label>
        ${x && e.zona ? `<label class="field"><span>Zona o dientes</span><input data-zona="${e.id}" value="${esc(x.zona)}" placeholder="p. ej. 36 o zona de 46"></label>` : ''}`; }).join('')}
      <div class="grid">
        <label class="field full"><span>Otro estudio</span><input id="eotros" value="${esc(es.otros)}"></label>
        <label class="field full"><span>Información clínica para el radiólogo</span><textarea id="emotivo" rows="2" placeholder="Motivo del estudio o diagnóstico presuntivo">${esc(es.motivo)}</textarea></label>
        <label class="field full"><span>Indicaciones para el gabinete (opcional)</span><input id="eind" value="${esc(es.indicaciones)}" placeholder="p. ej. entregar las imágenes en formato digital"></label>
      </div>
      <label class="chk"><input type="checkbox" id="eincl"${es.incluidos ? ' checked' : ''}> El costo de los estudios está incluido en este presupuesto</label>
      ${es.sel.length || es.otros ? `<div class="actions"><a class="btn" href="#/presupuesto/${pid}/${prid}/estudios">🖨 Solicitud de estudios</a></div>` : ''}
    </section>`;
  };

  const draw = () => {
    const c = calcular(pr);
    el.innerHTML = `${volver(`#/presupuestos/${pid}`, 'Presupuestos')}
      <h1>Presupuesto ${esc(pr.folio)}</h1>
      <p class="sub">${esc(nombreCompleto(p))} · ${fmtFecha(pr.fecha)}</p>
      <section class="card">
        <h2>Conceptos</h2>
        <div class="tbl-wrap"><table class="tabla pr-items"><thead><tr><th>Concepto</th><th>O.D.</th><th>Cant.</th><th>Precio unit.</th><th class="r">Importe</th><th></th></tr></thead><tbody>
        ${pr.items.map((i, n) => `<tr>
          <td><input data-i="${n}" data-k="concepto" value="${esc(i.concepto)}"></td>
          <td><input data-i="${n}" data-k="od" value="${esc(i.od)}" class="w-od"></td>
          <td><input data-i="${n}" data-k="cantidad" type="number" inputmode="decimal" min="0" value="${esc(i.cantidad)}" class="w-num"></td>
          <td><input data-i="${n}" data-k="precio" type="number" inputmode="decimal" min="0" step="any" value="${esc(i.precio)}" class="w-num"></td>
          <td class="r">${dinero((+i.cantidad || 0) * (+i.precio || 0))}</td>
          <td><button class="btn sm" data-del="${n}">✕</button></td></tr>`).join('') || '<tr><td colspan="6" class="empty">Agregue conceptos.</td></tr>'}
        </tbody></table></div>
        <label class="field"><span>Agregar de la lista de precios</span><select id="lp"><option value="">Elegir tratamiento…</option>${lp.filter(x => x.nombre).map((x, n) => `<option value="${n}">${esc(x.nombre)}${x.precio !== '' ? ' · ' + dinero(x.precio) : ''}</option>`).join('')}</select></label>
        <div class="btn-row"><button class="btn" id="add">+ Concepto libre</button><button class="btn" id="plan">Importar del plan de tratamiento</button><a class="btn" href="#/precios">Editar lista de precios</a></div>
      </section>
      <section class="card grid">
        <label class="field"><span>Descuento</span><span class="inline"><input type="number" id="desc" inputmode="decimal" min="0" step="any" value="${esc(pr.descuento)}">
          <select id="descTipo"><option${pr.descTipo === '$' ? ' selected' : ''}>$</option><option${pr.descTipo === '%' ? ' selected' : ''}>%</option></select></span></label>
        <label class="field"><span>Vigencia (días)</span><input type="number" id="vig" inputmode="numeric" min="1" value="${esc(pr.vigencia)}"></label>
        <label class="field"><span>Estado</span><select id="estado">${['Vigente', 'Aceptado', 'Terminado', 'Cancelado'].map(x => `<option${x === pr.estado ? ' selected' : ''}>${x}</option>`).join('')}</select></label>
        <label class="field"><span>Condiciones de pago</span><input id="fpago" value="${esc(pr.formaPago)}" placeholder="p. ej. 50 % de anticipo y el resto al terminar"></label>
        <label class="field full"><span>Notas para el paciente</span><textarea id="notas" rows="2">${esc(pr.notas)}</textarea></label>
      </section>
      ${cardEstudios()}
      <div class="totales card"><div><span>Subtotal</span><span>${dinero(c.subtotal)}</span></div>
        ${c.desc ? `<div><span>Descuento</span><span>− ${dinero(c.desc)}</span></div>` : ''}
        <div class="saldo"><span>Total</span><span>${dinero(c.total)}</span></div>
        <div><span>Pagado (anticipos y abonos)</span><span>${dinero(c.pagado)}</span></div>
        <div class="saldo"><span>Saldo pendiente</span><span>${dinero(c.saldo)}</span></div></div>
      <section class="card">
        <h2>Anticipos y abonos</h2>
        <ul class="reg">${(pr.pagos || []).map(x => `<li class="${x.anulado ? 'anulado' : ''}"><span><strong>${dinero(x.monto)}</strong> · ${fmtFecha(x.fecha)} · ${esc(x.forma)}${x.nota ? ` · ${esc(x.nota)}` : ''}${x.anulado ? `<br><small>Anulado: ${esc(x.anulado.motivo)}</small>` : ''}</span>
          ${x.anulado ? '' : `<span class="acts"><a class="btn sm" href="#/presupuesto/${pid}/${prid}/recibo/${x.id}">Recibo</a><button class="btn sm" data-anular="${x.id}">Anular</button></span>`}</li>`).join('') || '<li class="empty">Sin pagos registrados.</li>'}</ul>
        <div class="grid">
          <label class="field"><span>Monto</span><input type="number" id="pmonto" inputmode="decimal" min="0" step="any"></label>
          <label class="field"><span>Fecha</span><input type="date" id="pfecha" value="${hoyISO()}"></label>
          <label class="field"><span>Forma de pago</span><select id="pforma">${FORMAS.map(f => `<option>${f}</option>`).join('')}</select></label>
          <label class="field"><span>Nota</span><input id="pnota" placeholder="Anticipo, abono 2…"></label>
        </div>
        <div class="actions"><button class="btn primary" id="pagar">Registrar pago</button></div>
      </section>
      <a class="btn primary" href="#/presupuesto/${pid}/${prid}/imprimir">🖨 Ver e imprimir presupuesto</a>`;
    wire();
  };

  function wire() {
    const $ = s => el.querySelector(s);
    el.querySelectorAll('[data-i]').forEach(inp => inp.addEventListener('change', async () => {
      pr.items[+inp.dataset.i][inp.dataset.k] = inp.dataset.k === 'cantidad' || inp.dataset.k === 'precio' ? (+inp.value || 0) : inp.value.trim();
      await guardar(); draw();
    }));
    el.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', async () => { pr.items.splice(+b.dataset.del, 1); await guardar(); draw(); }));
    $('#add').addEventListener('click', async () => { pr.items.push({ concepto: '', od: '', cantidad: 1, precio: 0 }); await guardar(); draw(); el.querySelector(`[data-i="${pr.items.length - 1}"][data-k="concepto"]`)?.focus(); });
    $('#lp').addEventListener('change', async e => {
      const x = lp.filter(y => y.nombre)[+e.target.value]; if (!x) return;
      pr.items.push({ concepto: x.nombre, od: '', cantidad: 1, precio: +x.precio || 0 }); await guardar(); draw();
    });
    $('#plan').addEventListener('click', async () => {
      const plan = (await byIndex('odontograma', 'pacienteId', pid)).filter(e => e.modo === 'tratamiento' && !e.anulado && e.estado !== 'realizado');
      if (!plan.length) return toast('No hay tratamientos pendientes en el odontograma', 'err');
      plan.forEach(e => pr.items.push({ concepto: NOMBRES[e.codigo] || e.codigo, od: e.od === 'GEN' ? '' : e.od + (e.caras?.length ? ' ' + e.caras.join('') : ''), cantidad: 1, precio: +e.costo || precioDe(NOMBRES[e.codigo]) }));
      await guardar(`${plan.length} concepto(s) importados; ajuste los precios`); draw();
    });
    const campo = (sel, key, num) => $(sel).addEventListener('change', async e => { pr[key] = num ? (+e.target.value || 0) : e.target.value; await guardar(); draw(); });
    campo('#desc', 'descuento', true); campo('#descTipo', 'descTipo'); campo('#vig', 'vigencia', true); campo('#estado', 'estado'); campo('#fpago', 'formaPago'); campo('#notas', 'notas');
    const sug = sugerencias(pr.items);
    const redraw = async () => { const y = scrollY; await guardar(); draw(); scrollTo(0, y); };
    el.querySelectorAll('[data-sug]').forEach(b => b.addEventListener('click', async () => {
      sug[+b.dataset.sug].estudios.forEach(id => { if (!es.sel.find(x => x.id === id)) es.sel.push({ id, zona: '' }); });
      await redraw();
    }));
    el.querySelectorAll('[data-est]').forEach(c => c.addEventListener('change', async () => {
      const id = c.dataset.est;
      es.sel = c.checked ? [...es.sel, { id, zona: '' }] : es.sel.filter(x => x.id !== id);
      es.sel.sort((a, b) => ESTUDIOS.findIndex(e => e.id === a.id) - ESTUDIOS.findIndex(e => e.id === b.id));
      await redraw();
    }));
    el.querySelectorAll('[data-zona]').forEach(i => i.addEventListener('change', async () => { es.sel.find(x => x.id === i.dataset.zona).zona = i.value.trim(); await guardar(); }));
    $('#eotros').addEventListener('change', async e => { es.otros = e.target.value.trim(); await redraw(); });
    $('#emotivo').addEventListener('change', async e => { es.motivo = e.target.value.trim(); await guardar(); });
    $('#eind').addEventListener('change', async e => { es.indicaciones = e.target.value.trim(); await guardar(); });
    $('#eincl').addEventListener('change', async e => { es.incluidos = e.target.checked; await guardar(); });
    $('#pagar').addEventListener('click', async () => {
      const monto = +$('#pmonto').value;
      if (!(monto > 0)) return toast('Escriba el monto', 'err');
      (pr.pagos ||= []).push({ id: uid(), monto, fecha: $('#pfecha').value || hoyISO(), forma: $('#pforma').value, nota: $('#pnota').value.trim(), registrado: new Date().toISOString(), anulado: null });
      if (pr.estado === 'Vigente') pr.estado = 'Aceptado';
      await guardar('Pago registrado'); draw();
    });
    el.querySelectorAll('[data-anular]').forEach(b => b.addEventListener('click', async () => {
      const motivo = prompt('Motivo de la anulación del pago (queda registrado):'); if (!motivo) return;
      pr.pagos.find(x => x.id === b.dataset.anular).anulado = { fecha: new Date().toISOString(), motivo };
      await guardar('Pago anulado'); draw();
    }));
  }
  draw();
}

export async function imprimirPresupuesto(el, pid, prid) {
  const p = await get('pacientes', pid), pr = await get('presupuestos', prid);
  if (!p || !pr) { el.innerHTML = '<p class="card">Presupuesto no encontrado.</p>'; return; }
  const c = calcular(pr);
  const vence = new Date(pr.fecha + 'T12:00:00'); vence.setDate(vence.getDate() + (+pr.vigencia || 30));
  const pagos = (pr.pagos || []).filter(x => !x.anulado);
  el.innerHTML = `${volver(`#/presupuesto/${pid}/${prid}`)}${barraImpresion()}
    <article class="doc docbn">${await encabezado('Presupuesto de tratamiento')}
      <div class="rx-meta"><span>Folio ${esc(pr.folio)}</span><span>Fecha: ${fmtFecha(pr.fecha)} · Vigente hasta ${fmtFecha(vence.toISOString())}</span></div>
      <p><b>Paciente:</b> ${esc(nombreCompleto(p))} · ${esc(edad(p.fechaNac))} · Expediente ${esc(p.folio)}</p>
      <table class="bit"><thead><tr><th>Concepto</th><th>O.D.</th><th>Cant.</th><th>Precio unit.</th><th>Importe</th></tr></thead><tbody>
        ${pr.items.map(i => `<tr><td>${esc(i.concepto)}</td><td>${esc(i.od)}</td><td>${esc(i.cantidad)}</td><td class="r">${dinero(i.precio)}</td><td class="r">${dinero((+i.cantidad || 0) * (+i.precio || 0))}</td></tr>`).join('')}</tbody></table>
      <div class="totales"><div><span>Subtotal</span><span>${dinero(c.subtotal)}</span></div>${c.desc ? `<div><span>Descuento${pr.descTipo === '%' ? ` (${pr.descuento} %)` : ''}</span><span>− ${dinero(c.desc)}</span></div>` : ''}
        <div class="saldo"><span>Total</span><span>${dinero(c.total)}</span></div>
        ${pagos.length ? `<div><span>Pagado</span><span>${dinero(c.pagado)}</span></div><div class="saldo"><span>Saldo pendiente</span><span>${dinero(c.saldo)}</span></div>` : ''}</div>
      ${pagos.length ? `<h3>Pagos recibidos</h3><table class="bit"><thead><tr><th>Fecha</th><th>Forma</th><th>Nota</th><th>Monto</th></tr></thead><tbody>${pagos.map(x => `<tr><td>${fmtFecha(x.fecha)}</td><td>${esc(x.forma)}</td><td>${esc(x.nota)}</td><td class="r">${dinero(x.monto)}</td></tr>`).join('')}</tbody></table>` : ''}
      ${estudiosTxt(pr) ? `<p><b>Estudios diagnósticos requeridos antes de iniciar:</b> ${esc(estudiosTxt(pr))}.${pr.estudios.incluidos ? ' Su costo está incluido en este presupuesto.' : ' Su costo no está incluido en este presupuesto; se pagan aparte en el gabinete de radiología.'}</p>` : ''}
      ${pr.formaPago ? `<p><b>Condiciones de pago:</b> ${esc(pr.formaPago)}</p>` : ''}
      ${pr.notas ? `<p><b>Notas:</b> ${esc(pr.notas)}</p>` : ''}
      <p class="pie">Precios en pesos mexicanos. El plan puede modificarse si durante el tratamiento se encuentran condiciones no visibles al momento del diagnóstico; cualquier cambio se informará y presupuestará antes de realizarse. Este documento no es un comprobante fiscal.</p>
      <div class="firmas f2"><div><span></span>Acepto el presupuesto · Nombre y firma del paciente o tutor</div><div><span></span>${esc(({ ...PERFIL_DEFAULT, ...(await getConfig('perfil', {})) }).odontologo)}</div></div>
    </article>`;
  activarImpresion(el, { nombre: `Presupuesto ${pr.folio} ${nombreCompleto(p)}` });
}

export async function recibo(el, pid, prid, pagoId) {
  const p = await get('pacientes', pid), pr = await get('presupuestos', prid);
  const x = pr?.pagos?.find(y => y.id === pagoId);
  if (!p || !x) { el.innerHTML = '<p class="card">Pago no encontrado.</p>'; return; }
  const c = calcular(pr);
  const perfil = { ...PERFIL_DEFAULT, ...(await getConfig('perfil', {})) };
  el.innerHTML = `${volver(`#/presupuesto/${pid}/${prid}`)}${barraImpresion({ conTamano: true, tamano: 'media' })}
    <article class="doc docbn">${await encabezado('Recibo de pago')}
      <div class="rx-meta"><span>Presupuesto ${esc(pr.folio)}</span><span>Fecha de pago: ${fmtFecha(x.fecha)}</span></div>
      <p>Recibí de <b>${esc(nombreCompleto(p))}</b> la cantidad de <b>${dinero(x.monto)}</b> (pesos mexicanos) por concepto de ${esc(x.nota || 'abono')} a tratamiento odontológico, mediante ${esc(x.forma.toLowerCase())}.</p>
      <div class="totales"><div><span>Total del presupuesto</span><span>${dinero(c.total)}</span></div><div><span>Total pagado a la fecha</span><span>${dinero(c.pagado)}</span></div><div class="saldo"><span>Saldo pendiente</span><span>${dinero(c.saldo)}</span></div></div>
      <div class="firmas f1"><div><span></span>${esc(perfil.odontologo)}<br>Recibió</div></div>
      <p class="pie">Registrado ${fmtFechaHora(x.registrado)}. Este recibo no es un comprobante fiscal.</p>
    </article>`;
  activarImpresion(el, { nombre: `Recibo ${pr.folio} ${nombreCompleto(p)}` });
}

const estudiosTxt = pr => [...(pr.estudios?.sel || []).map(x => nombreEstudio(x.id) + (x.zona ? ` (${x.zona})` : '')), pr.estudios?.otros].filter(Boolean).join('; ');

// ---------- Solicitud de estudios (hoja para el gabinete de radiología) ----------
export async function solicitudEstudios(el, pid, prid) {
  const p = await get('pacientes', pid), pr = await get('presupuestos', prid);
  if (!p || !pr) { el.innerHTML = '<p class="card">Presupuesto no encontrado.</p>'; return; }
  const es = pr.estudios || { sel: [] };
  const perfil = { ...PERFIL_DEFAULT, ...(await getConfig('perfil', {})) };
  const filas = [...es.sel.map(x => [nombreEstudio(x.id), x.zona]), ...(es.otros ? [[es.otros, '']] : [])];
  el.innerHTML = `${volver(`#/presupuesto/${pid}/${prid}`)}${barraImpresion({ conTamano: true, tamano: 'media' })}
    <article class="doc docbn">${await encabezado('Solicitud de estudios de imagen')}
      <div class="rx-meta"><span>Expediente ${esc(p.folio)}</span><span>Fecha: ${fmtFecha(hoyISO())}</span></div>
      <p><b>Paciente:</b> ${esc(nombreCompleto(p))} · ${esc(edad(p.fechaNac))}${p.sexo ? ' · ' + esc(p.sexo) : ''}</p>
      <table class="bit"><thead><tr><th>Estudio solicitado</th><th>Zona o dientes</th></tr></thead><tbody>
        ${filas.map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('') || '<tr><td colspan="2">—</td></tr>'}</tbody></table>
      <p><b>Información clínica:</b> ${esc(es.motivo) || '______________________________________________'}</p>
      ${es.indicaciones ? `<p><b>Indicaciones:</b> ${esc(es.indicaciones)}</p>` : ''}
      <p class="pie">Si existe la posibilidad de embarazo, infórmelo al técnico radiólogo antes de hacerse el estudio.</p>
      <div class="firmas f1"><div><span></span>${esc(perfil.odontologo)}<br>Cédula profesional ${esc(perfil.cedula)}</div></div>
    </article>`;
  activarImpresion(el, { nombre: `Solicitud de estudios ${nombreCompleto(p)}` });
}
