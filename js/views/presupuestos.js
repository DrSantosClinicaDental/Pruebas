import { get, put, uid, byIndex, getConfig, setConfig } from '../db.js';
import { esc, nombreCompleto, edad, fmtFecha, fmtFechaHora, hoyISO, toast, volver, encabezado, barraImpresion, activarImpresion } from '../ui.js';
import { PERFIL_DEFAULT } from '../schemas.js';
import { HALLAZGOS, TRATAMIENTOS } from '../odonto-catalogo.js';
import { dinero } from './odontograma.js';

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
  el.querySelector('#nuevo').addEventListener('click', async () => {
    const pr = { id: uid(), pacienteId: pid, folio: await folio(), fecha: hoyISO(), creado: new Date().toISOString(), vigencia: 30,
      items: [], descuento: 0, descTipo: '$', notas: '', formaPago: '', estado: 'Vigente', pagos: [] };
    await put('presupuestos', pr);
    location.hash = `#/presupuesto/${pid}/${pr.id}`;
  });
}

export async function editar(el, pid, prid) {
  const p = await get('pacientes', pid), pr = await get('presupuestos', prid);
  if (!p || !pr) { el.innerHTML = '<p class="card">Presupuesto no encontrado.</p>'; return; }
  const guardar = async (msg) => { await put('presupuestos', pr); if (msg) toast(msg); };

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
        <div class="btn-row"><button class="btn" id="add">+ Concepto</button><button class="btn" id="plan">Importar del plan de tratamiento</button></div>
      </section>
      <section class="card grid">
        <label class="field"><span>Descuento</span><span class="inline"><input type="number" id="desc" inputmode="decimal" min="0" step="any" value="${esc(pr.descuento)}">
          <select id="descTipo"><option${pr.descTipo === '$' ? ' selected' : ''}>$</option><option${pr.descTipo === '%' ? ' selected' : ''}>%</option></select></span></label>
        <label class="field"><span>Vigencia (días)</span><input type="number" id="vig" inputmode="numeric" min="1" value="${esc(pr.vigencia)}"></label>
        <label class="field"><span>Estado</span><select id="estado">${['Vigente', 'Aceptado', 'Terminado', 'Cancelado'].map(x => `<option${x === pr.estado ? ' selected' : ''}>${x}</option>`).join('')}</select></label>
        <label class="field"><span>Condiciones de pago</span><input id="fpago" value="${esc(pr.formaPago)}" placeholder="p. ej. 50 % de anticipo y el resto al terminar"></label>
        <label class="field full"><span>Notas para el paciente</span><textarea id="notas" rows="2">${esc(pr.notas)}</textarea></label>
      </section>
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
    $('#plan').addEventListener('click', async () => {
      const plan = (await byIndex('odontograma', 'pacienteId', pid)).filter(e => e.modo === 'tratamiento' && !e.anulado && e.estado !== 'realizado');
      if (!plan.length) return toast('No hay tratamientos pendientes en el odontograma', 'err');
      plan.forEach(e => pr.items.push({ concepto: NOMBRES[e.codigo] || e.codigo, od: e.od === 'GEN' ? '' : e.od + (e.caras?.length ? ' ' + e.caras.join('') : ''), cantidad: 1, precio: +e.costo || 0 }));
      await guardar(`${plan.length} concepto(s) importados; ajuste los precios`); draw();
    });
    const campo = (sel, key, num) => $(sel).addEventListener('change', async e => { pr[key] = num ? (+e.target.value || 0) : e.target.value; await guardar(); draw(); });
    campo('#desc', 'descuento', true); campo('#descTipo', 'descTipo'); campo('#vig', 'vigencia', true); campo('#estado', 'estado'); campo('#fpago', 'formaPago'); campo('#notas', 'notas');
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
