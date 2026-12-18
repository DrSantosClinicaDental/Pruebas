import { get, put, uid, all, byIndex, getConfig, setConfig } from '../db.js';
import { esc, nombreCompleto, edad, edadAnios, fmtFecha, hoyISO, toast, volver, barraImpresion, activarImpresion, logoSrc } from '../ui.js';
import { VADEMECUM, calcular, conflictoAlergia } from '../vademecum.js';
import { MEDS_EXTRA } from '../situaciones.js';
import { INDICACIONES } from '../indicaciones.js';
import { FORMAS, FRECUENCIAS, EXTRAS, NOMBRE_EN, CONTROLADOS_US, sigEs, sigEn, cantidadSugerida, cantidadTexto, desdePresentacion, leerIndicacion, letrasEs, letrasEn } from '../receta-util.js';
import { montarSelector } from './situacion-ui.js';
import { ultimaHistoria } from './historia.js';
import { PERFIL_DEFAULT } from '../schemas.js';
import { enriquecer, ESTUPEFACIENTES, FRACCION_III } from '../farmaco-info.js';

export async function catalogo() {
  const propios = await getConfig('vadPropio', []);
  const validado = await getConfig('vadValidado', {});
  return { meds: [...VADEMECUM, ...MEDS_EXTRA, ...propios.map(m => ({ ...m, propio: true }))].map(enriquecer), validado };
}
const perfilAct = async () => ({ ...PERFIL_DEFAULT, ...(await getConfig('perfil', {})) });
const edadMeses = fn => { if (!fn) return null; const n = new Date(fn + 'T12:00:00'), h = new Date(); return (h.getFullYear() - n.getFullYear()) * 12 + h.getMonth() - n.getMonth() - (h.getDate() < n.getDate() ? 1 : 0); };
async function siguienteFolio() { const n = (await getConfig('recetaSeq', 0)) + 1; await setConfig('recetaSeq', n); return 'R-' + String(n).padStart(5, '0'); }
const FORMA_EN = { 'Tableta': 'tablets', 'Cápsula': 'capsules', 'Suspensión': 'oral suspension', 'Gotas': 'oral drops', 'Enjuague bucal': 'oral rinse', 'Gel o pasta tópica': 'dental paste' };

// Texto final de cada medicamento (respeta lo editado a mano).
const textoEs = it => (it.manualEs ? it.sigEs : sigEs(it)) || it.sigEs || '';
const textoEn = it => (it.manualEn ? it.sigEn : (FORMAS[it.forma] ? sigEn(it) : it.sigEn)) || '';

function itemBase(m, pr, extra = {}) {
  const { forma, conc } = desdePresentacion(pr?.txt || '');
  const f = FORMAS[forma] || FORMAS['Tableta'];
  const analgesico = /Analgésico|AINE/.test(m?.grupo || '');
  const it = {
    med: m?.nombre || extra.med || '', medEn: NOMBRE_EN[m?.nombre] || m?.nombre || extra.med || '', medId: m?.id || null,
    conc, forma: forma || 'Tableta', dosis: f.dosis, cadaH: m?.id === 'clorhexidina' ? 12 : (m?.ped?.cadaH ?? 8),
    dias: m?.ped?.dias || (/Antibiótico/.test(m?.grupo || '') ? 7 : 3), prn: analgesico,
    extras: [/AINE|clavul/.test((m?.grupo || '') + (m?.nombre || '')) ? 'alimentos' : null, m?.id === 'metronidazol' ? 'alcohol' : null, forma === 'Enjuague bucal' || forma === 'Gel o pasta tópica' ? 'ayuno30' : null].filter(Boolean),
    resurtidos: 0, manualEs: false, manualEn: false, cantManual: false,
    marca: pr?.marca || '', control: m?.control || (FRACCION_III.test(m?.nombre || extra.med || '') ? 'III' : ''), noUS: !!m?.noUS, ...extra,
  };
  const ad = m?.adulto || '';
  if ((/Tableta|Cápsula/.test(it.forma) && /tableta|cápsula/i.test(ad)) || (it.forma === 'Enjuague bucal' && /enjuag/i.test(ad))) {
    const l = leerIndicacion(ad);
    ['dosis', 'cadaH', 'dias'].forEach(k => { if (l[k] !== undefined) it[k] = l[k]; });
    if (l.prn) it.prn = true;
    it.extras = [...new Set([...it.extras, ...l.extras])];
  }
  if (!it.cantManual) it.cantidad = cantidadSugerida(it);
  return it;
}
function itemDesdeTexto(r, meds) {
  const m = meds.find(x => x.id === r.medId) || meds.find(x => x.nombre === r.med);
  const it = itemBase(m, m?.pres?.find(x => x.txt === r.pres) || { txt: r.pres }, { med: r.med });
  const l = leerIndicacion(r.ind || r.indicacion || '');
  Object.assign(it, Object.fromEntries(Object.entries(l).filter(([k, v]) => k !== 'completa' && v !== undefined)));
  it.cantidad = cantidadSugerida(it);
  it.sigEs = r.ind || r.indicacion || ''; it.manualEs = true;
  if (!l.completa) { it.manualEn = true; it.sigEn = ''; }
  return it;
}

// ---------- Lista general ----------
export async function lista(el) {
  const [rs, pacs] = await Promise.all([all('recetas'), all('pacientes')]);
  const pm = Object.fromEntries(pacs.map(p => [p.id, p]));
  rs.sort((a, b) => b.creado.localeCompare(a.creado));
  el.innerHTML = `<h1>Recetas</h1>
    <div class="pais-sel"><a class="pais" href="#/receta/nueva/mx"><b>🇲🇽</b>Nueva receta<br><small>México</small></a><a class="pais" href="#/receta/nueva/us"><b>🇺🇸</b>Nueva receta<br><small>USA (El Paso)</small></a></div>
    <h2>Recientes</h2>
    <ul class="list">${rs.slice(0, 60).map(r => `<li><a href="#/receta/ver/${r.id}"><strong>${esc(r.folio)} · ${esc(r.paciente?.nombre || nombreCompleto(pm[r.pacienteId]) || '—')}</strong>
      <small>${r.modo === 'us' ? '🇺🇸 USA' : '🇲🇽 México'} · ${fmtFecha(r.fecha)} · ${r.items.map(i => esc(i.med)).join(', ') || 'Solo indicaciones'}</small></a></li>`).join('') || '<li class="empty">Aún no hay recetas.</li>'}</ul>`;
}

// ---------- Formulario ----------
export async function render(el, pidOModo, modoRuta) {
  const pid = pidOModo === 'nueva' ? null : pidOModo;
  const p = pid ? await get('pacientes', pid) : null;
  if (pid && !p) { el.innerHTML = '<p class="card">Paciente no encontrado.</p>'; return; }
  const { meds, validado } = await catalogo();
  const perfil = await perfilAct();
  const key = 'rx2-' + (pid || 'libre');
  let b = JSON.parse(sessionStorage.getItem(key) || 'null');
  const nuevoBorrador = () => ({ modo: modoRuta || null, pacienteId: pid, paciente: { nombre: '', edad: '', fechaNac: '', sexo: '', peso: '', domicilio: '', alergias: '' }, fecha: hoyISO(), dx: '', items: [], indicaciones: '', post: { proc: '', titulo: '', lineas: [] }, intercambiable: true, copia: true });
  if (!b) b = nuevoBorrador();
  if (modoRuta) b.modo = modoRuta;
  b.intercambiable ??= true; b.copia ??= true;
  const guarda = () => sessionStorage.setItem(key, JSON.stringify(b));

  async function cargarPaciente(id) {
    const x = await get('pacientes', id); if (!x) return;
    const hc = await ultimaHistoria(id), d = hc?.data || {};
    b.pacienteId = id;
    b.paciente = { nombre: nombreCompleto(x), edad: edad(x.fechaNac), fechaNac: x.fechaNac || '', sexo: x.sexo || '', domicilio: x.domicilio || '',
      peso: d.pedPeso || d.peso || '', alergias: d.alergiaNiega ? 'Niega' : [d.alergiaMed, ...(d.alergiaOtras || [])].filter(Boolean).join(', ') };
  }
  if (p && !b.paciente.nombre) await cargarPaciente(pid);
  const hcPac = b.pacienteId ? await ultimaHistoria(b.pacienteId) : null;
  const hcCtx = hcPac || (b.paciente.alergias && b.paciente.alergias !== 'Niega' ? { data: { alergiaMed: b.paciente.alergias } } : null);
  const pacientes = pid ? [] : (await all('pacientes')).sort((x, y) => nombreCompleto(x).localeCompare(nombreCompleto(y), 'es'));
  const previas = pid ? (await byIndex('recetas', 'pacienteId', pid)).sort((x, y) => y.creado.localeCompare(x.creado)) : [];

  const draw = () => {
    guarda();
    if (!b.modo) {
      el.innerHTML = `${volver(pid ? `#/paciente/${pid}` : '#/recetas')}<h1>Nueva receta</h1><p class="sub">¿Dónde se va a surtir?</p>
        <div class="pais-sel"><button class="pais" data-modo="mx"><b>🇲🇽</b>México<br><small>Farmacias de Cd. Juárez</small></button><button class="pais" data-modo="us"><b>🇺🇸</b>USA<br><small>Farmacias de El Paso, Texas</small></button></div>`;
      el.querySelectorAll('[data-modo]').forEach(x => x.addEventListener('click', () => { b.modo = x.dataset.modo; draw(); }));
      return;
    }
    const us = b.modo === 'us';
    const meses = b.paciente.fechaNac ? edadMeses(b.paciente.fechaNac) : null;
    const opcion = (m, pr) => `${m.nombre} — ${pr.txt}`;
    el.innerHTML = `${volver(pid ? `#/paciente/${pid}` : '#/recetas')}
      <div class="page-head"><h1>Receta ${us ? 'USA' : 'México'}</h1><div class="seg"><button data-modo="mx" class="${!us ? 'on' : ''}">🇲🇽 México</button><button data-modo="us" class="${us ? 'on' : ''}">🇺🇸 USA</button></div></div>
      ${us ? `<div class="alert info">Válida en farmacias de Texas solo como <b>receta original en papel con firma</b> y para medicamentos <b>no controlados</b>. No se aceptan copias, fotos ni fax. La indicación debe ir en inglés: la app la genera y usted puede corregirla.</div>` : ''}
      ${us && !perfil.telefono ? '<div class="alert danger">Falta el teléfono del consultorio en Perfil: en Texas la receta debe incluirlo.</div>' : ''}

      <section class="card"><h2>1. Datos del paciente</h2>
        ${pid ? '' : `<label class="field"><span>Paciente registrado (opcional)</span><select id="psel"><option value="">— Escribir datos a mano —</option>${pacientes.map(x => `<option value="${x.id}"${x.id === b.pacienteId ? ' selected' : ''}>${esc(nombreCompleto(x))} · ${esc(x.folio)}</option>`).join('')}</select></label>`}
        <div class="grid">
          <label class="field full"><span>Nombre completo *</span><input data-p="nombre" value="${esc(b.paciente.nombre)}"></label>
          <label class="field"><span>Fecha de la receta *</span><input type="date" id="rfecha" value="${esc(b.fecha)}"></label>
          <label class="field"><span>Edad *</span><input data-p="edad" value="${esc(b.paciente.edad)}" placeholder="p. ej. 34 años"></label>
          <label class="field"><span>Fecha de nacimiento${us ? ' *' : ''}</span><input type="date" data-p="fechaNac" value="${esc(b.paciente.fechaNac)}"></label>
          <label class="field"><span>Sexo</span><select data-p="sexo"><option></option>${['Mujer', 'Hombre'].map(s => `<option${s === b.paciente.sexo ? ' selected' : ''}>${s}</option>`).join('')}</select></label>
          <label class="field"><span>Peso (kg)${meses != null && meses < 144 ? ' *' : ''}</span><input data-p="peso" inputmode="decimal" value="${esc(b.paciente.peso)}"></label>
          <label class="field"><span>Alergias</span><input data-p="alergias" value="${esc(b.paciente.alergias)}" placeholder="Niega / penicilina…"></label>
          <label class="field full"><span>Domicilio del paciente${us ? ' * (requerido en Texas)' : ''}</span><input data-p="domicilio" value="${esc(b.paciente.domicilio)}"></label>
          <label class="field full"><span>Diagnóstico${us ? ' / uso indicado (Texas lo pide salvo que no convenga al paciente)' : ''}</span><input id="rdx" value="${esc(b.dx)}" placeholder="p. ej. Absceso apical agudo O.D. 36"></label>
        </div>
      </section>

      <section class="card"><h2>2. Medicamentos</h2>
        <div class="rx-lista-ed">${b.items.map((it, i) => editorItem(it, i, us)).join('') || '<p class="empty">Agregue medicamentos con cualquiera de las opciones de abajo.</p>'}</div>
        <div class="add-med">
          <label class="field"><span>Buscar en el vademécum o escribir otro</span><input id="imed" list="dl-meds" placeholder="Ibuprofeno, amoxicilina…" autocomplete="off"></label>
          <datalist id="dl-meds">${meds.flatMap(m => (m.pres || []).map(pr => `<option value="${esc(opcion(m, pr))}">`)).join('')}</datalist>
          <button class="btn" id="iadd">+ Agregar</button>
        </div>
        <details class="sub-box" id="sitBox"><summary><strong>Agregar por situación clínica</strong></summary><div id="sitCont"></div></details>
        <details class="sub-box" id="calcBox" ${meses != null && meses < 144 ? 'open' : ''}><summary><strong>Calculadora pediátrica por peso</strong></summary>
          <div class="alert warn">Cálculo orientativo; la decisión final es del odontólogo.</div>
          <div class="grid">
            <label class="field"><span>Peso (kg)</span><input type="number" id="cpeso" inputmode="decimal" step="0.1" value="${esc(b.paciente.peso)}"></label>
            <label class="field"><span>Medicamento</span><select id="cmed">${meds.filter(m => m.ped).map(m => `<option value="${m.id}">${esc(m.nombre)}</option>`).join('')}</select></label>
            <label class="field"><span>Presentación</span><select id="cpres"></select></label>
            <label class="field"><span>Días</span><input type="number" id="cdias" inputmode="numeric" min="1"></label>
            <label class="field full"><span id="cdosisLbl">Dosis</span><input type="range" id="cdosis"></label>
          </div><div id="cres" class="calc-res"></div>
        </details>
      </section>

      <section class="card"><h2>3. Indicaciones para el paciente (opcional)</h2>
        <label class="field"><span>Procedimiento</span><select id="proc"><option value="">— Ninguno —</option>${Object.entries(INDICACIONES).map(([k, v]) => `<option value="${k}"${k === b.post.proc ? ' selected' : ''}>${esc(v.titulo)}</option>`).join('')}</select></label>
        ${b.post.lineas.length ? `<p class="hint">Se imprimen en una hoja aparte para que el paciente la conserve. Puede editar, quitar o agregar renglones.</p>
          <ol class="post-ed">${b.post.lineas.map((l, i) => `<li><textarea data-l="${i}" rows="2">${esc(l)}</textarea><button class="btn sm" data-lq="${i}">✕</button></li>`).join('')}</ol>
          <button class="btn sm" id="ladd">+ Renglón</button>` : ''}
        <label class="check"><input type="checkbox" id="rcopia"${b.copia ? ' checked' : ''}> Imprimir hoja para el paciente con sus medicamentos y horarios (útil porque la farmacia retiene la receta de antibióticos)</label>
        ${!us ? `<label class="check"><input type="checkbox" id="rinter"${b.intercambiable ? ' checked' : ''}> Autorizar genérico intercambiable u otra marca (si anota una marca de ejemplo)</label>` : ''}
        <label class="field"><span>Indicaciones generales en la receta (opcional)</span><textarea id="rind" rows="2">${esc(b.indicaciones)}</textarea></label>
      </section>

      <div class="actions sticky"><button class="btn primary" id="rguardar">Guardar y ver receta</button></div>
      <button class="btn" id="rlimpiar">Empezar de nuevo</button>
      ${previas.length ? `<section class="card"><h2>Recetas anteriores</h2><ul class="mini">${previas.map(r => `<li><a href="#/receta/ver/${r.id}">${esc(r.folio)}</a> · ${fmtFecha(r.fecha)} · ${r.modo === 'us' ? 'USA' : 'México'} · ${r.items.map(i => esc(i.med)).join(', ')}</li>`).join('')}</ul></section>` : ''}`;
    wire();
  };

  function editorItem(it, i, us) {
    const f = FORMAS[it.forma];
    const m = meds.find(x => x.id === it.medId);
    const al = hcCtx && m ? conflictoAlergia(m, hcCtx) : null;
    const ctl = us && CONTROLADOS_US.test(it.med + ' ' + it.medEn);
    const estup = ESTUPEFACIENTES.test(it.med + ' ' + it.medEn), noUS = us && it.noUS, f3 = !us && it.control === 'III';
    const sinEn = us && !textoEn(it).trim();
    return `<div class="rxi${al || ctl || estup || noUS ? ' choca' : ''}">
      <div class="rxi-h"><b>${i + 1}. ${esc(it.med)}</b>${us ? ` <span class="sub">(${esc(it.medEn)})</span>` : ''}<button class="btn sm" data-q="${i}">Quitar</button></div>
      ${al ? `<div class="al-badge">⚠ ${esc(al)}</div>` : ''}${ctl ? '<div class="al-badge">⛔ Sustancia controlada: una farmacia de Texas no puede surtirla con receta mexicana.</div>' : ''}
      ${estup ? '<div class="al-badge">⛔ Estupefaciente: solo se receta en recetario especial con código de barras de COFEPRIS. No se puede imprimir aquí.</div>' : ''}
      ${noUS ? '<div class="al-badge">⛔ Este medicamento no se vende en EE. UU.: elija otro para la receta de El Paso.</div>' : ''}
      ${f3 ? '<div class="hint ctl-hint">Controlado Fracción III: se imprime en hoja aparte, porque la farmacia retiene esa receta.</div>' : ''}
      ${!us && it.control === 'antibiotico' ? '<div class="hint">Antibiótico: la farmacia retiene la receta; el paciente se queda con su hoja de indicaciones.</div>' : ''}
      ${it.medId && !validado[it.medId] ? '<div class="hint">Medicamento aún no validado en el Vademécum.</div>' : ''}
      <div class="rxi-g">
        <label class="field"><span>Concentración</span><input data-i="${i}" data-k="conc" value="${esc(it.conc)}" placeholder="500 mg"></label>
        <label class="field"><span>Forma</span><select data-i="${i}" data-k="forma">${Object.keys(FORMAS).map(k => `<option${k === it.forma ? ' selected' : ''}>${k}</option>`).join('')}</select></label>
        <label class="field"><span>Dosis por toma${f ? ` (${f.u[1]})` : ''}</span><input data-i="${i}" data-k="dosis" type="number" inputmode="decimal" step="any" value="${esc(it.dosis)}"></label>
        <label class="field"><span>Frecuencia</span><select data-i="${i}" data-k="cadaH">${FRECUENCIAS.map(h => `<option value="${h}"${+h === +it.cadaH ? ' selected' : ''}>${h ? `Cada ${h} h` : 'Dosis única'}</option>`).join('')}</select></label>
        <label class="field"><span>Días</span><input data-i="${i}" data-k="dias" type="number" inputmode="numeric" min="1" value="${esc(it.dias)}"></label>
        <label class="field"><span>Surtir (${f ? f.surtir[1] : 'piezas'})</span><input data-i="${i}" data-k="cantidad" type="number" inputmode="numeric" min="1" value="${esc(it.cantidad)}"></label>
        ${!us ? `<label class="field"><span>Marca de ejemplo (opcional)</span><input data-i="${i}" data-k="marca" value="${esc(it.marca || '')}" placeholder="Solo genérico"></label>` : ''}
        ${us ? `<label class="field"><span>Refills</span><select data-i="${i}" data-k="resurtidos">${[0, 1, 2, 3].map(n => `<option${n === +it.resurtidos ? ' selected' : ''}>${n}</option>`).join('')}</select></label>` : ''}
      </div>
      <div class="chips">${[['prn', 'En caso de dolor'], ...Object.entries(EXTRAS).map(([k, v]) => [k, v[0].replace(/^./, c => c.toUpperCase())])].map(([k, t]) =>
        `<label class="chip"><input type="checkbox" data-i="${i}" data-x="${k}"${k === 'prn' ? (it.prn ? ' checked' : '') : ((it.extras || []).includes(k) ? ' checked' : '')}><span>${esc(t)}</span></label>`).join('')}</div>
      <label class="field"><span>Indicación${us ? ' (español, para el paciente)' : ''}</span><textarea data-i="${i}" data-k="sigEs" rows="2">${esc(textoEs(it))}</textarea></label>
      ${us ? `<label class="field"><span>Sig (inglés, para la farmacia) *</span><textarea data-i="${i}" data-k="sigEn" rows="2"${sinEn ? ' class="falta"' : ''} placeholder="Take 1 tablet by mouth every 8 hours for 3 days">${esc(textoEn(it))}</textarea></label>` : ''}
    </div>`;
  }

  function wire() {
    const $ = s => el.querySelector(s);
    el.querySelectorAll('.seg [data-modo]').forEach(x => x.addEventListener('click', () => { b.modo = x.dataset.modo; draw(); }));
    $('#psel')?.addEventListener('change', async e => { if (e.target.value) await cargarPaciente(e.target.value); else b.pacienteId = null; guarda(); render(el, pidOModo, b.modo); });
    el.querySelectorAll('[data-p]').forEach(x => x.addEventListener('change', () => {
      b.paciente[x.dataset.p] = x.value.trim();
      if (x.dataset.p === 'fechaNac' && x.value) b.paciente.edad = edad(x.value);
      guarda(); if (['fechaNac', 'alergias'].includes(x.dataset.p)) render(el, pidOModo, b.modo);
    }));
    $('#rfecha').addEventListener('change', e => { b.fecha = e.target.value || hoyISO(); guarda(); });
    $('#rdx').addEventListener('change', e => { b.dx = e.target.value.trim(); guarda(); });
    $('#rind').addEventListener('change', e => { b.indicaciones = e.target.value.trim(); guarda(); });
    $('#rcopia').addEventListener('change', e => { b.copia = e.target.checked; guarda(); });
    $('#rinter')?.addEventListener('change', e => { b.intercambiable = e.target.checked; guarda(); });

    // edición de medicamentos
    el.querySelectorAll('[data-i][data-k]').forEach(x => x.addEventListener('change', () => {
      const it = b.items[+x.dataset.i], k = x.dataset.k;
      if (k === 'sigEs') { it.sigEs = x.value.trim(); it.manualEs = true; guarda(); return; }
      if (k === 'sigEn') { it.sigEn = x.value.trim(); it.manualEn = true; draw(); return; }
      it[k] = ['dosis', 'cadaH', 'dias', 'cantidad', 'resurtidos'].includes(k) ? +x.value : x.value.trim();
      if (k === 'cantidad') it.cantManual = true;
      if (['dosis', 'cadaH', 'dias', 'forma'].includes(k)) { it.manualEs = false; it.manualEn = false; if (!it.cantManual) it.cantidad = cantidadSugerida(it); }
      draw();
    }));
    el.querySelectorAll('[data-x]').forEach(x => x.addEventListener('change', () => {
      const it = b.items[+x.dataset.i], k = x.dataset.x;
      if (k === 'prn') it.prn = x.checked; else it.extras = x.checked ? [...new Set([...(it.extras || []), k])] : (it.extras || []).filter(e => e !== k);
      it.manualEs = false; it.manualEn = false; draw();
    }));
    el.querySelectorAll('[data-q]').forEach(x => x.addEventListener('click', () => { b.items.splice(+x.dataset.q, 1); draw(); }));
    const agregar = it => { b.items.push(it); toast(it.med + ' agregado'); draw(); };
    $('#iadd').addEventListener('click', () => {
      const v = $('#imed').value.trim(); if (!v) return toast('Escriba el medicamento', 'err');
      let m = null, pr = null;
      for (const mm of meds) for (const pp of mm.pres || []) if (`${mm.nombre} — ${pp.txt}` === v) { m = mm; pr = pp; }
      if (!m) m = meds.find(mm => mm.nombre.toLowerCase() === v.toLowerCase());
      if (m && !pr) pr = m.pres?.[0];
      const al = hcCtx && m ? conflictoAlergia(m, hcCtx) : null;
      if (al && !confirm(al + '\n\n¿Agregar de todos modos?')) return;
      agregar(m ? itemBase(m, pr) : itemBase(null, null, { med: v, medEn: v }));
    });

    // situación clínica
    montarSelector($('#sitCont'), {
      hc: hcCtx, meds, edad: b.paciente.fechaNac ? edadAnios(b.paciente.fechaNac) : null,
      agregar: (r, al) => { if (al && !confirm(al + '\n\n¿Agregar de todos modos?')) return; agregar(itemDesdeTexto(r, meds)); },
      calc: medId => { const box = $('#calcBox'); box.open = true; $('#cmed').value = medId; $('#cmed').dispatchEvent(new Event('change')); box.scrollIntoView({ behavior: 'smooth' }); },
    });

    // calculadora pediátrica
    const pedMeds = meds.filter(m => m.ped);
    const pintarCalc = (desdeMed = false) => {
      const m = pedMeds.find(x => x.id === $('#cmed').value); if (!m) return;
      if (desdeMed) {
        $('#cpres').innerHTML = [...m.pres.filter(x => x.mgMl), ...m.pres.filter(x => !x.mgMl)].map(x => `<option value="${x.id}">${esc(x.txt)}</option>`).join('');
        Object.assign($('#cdosis'), { min: m.ped.min, max: m.ped.max, step: 0.5, value: m.ped.def, disabled: m.ped.min === m.ped.max });
        $('#cdias').value = m.ped.dias;
      }
      const pr = m.pres.find(x => x.id === $('#cpres').value);
      const kg = parseFloat($('#cpeso').value), mgkg = parseFloat($('#cdosis').value), dias = parseInt($('#cdias').value) || m.ped.dias;
      $('#cdosisLbl').textContent = `Dosis: ${mgkg} ${m.ped.modo === 'dia' ? 'mg/kg/día' : m.ped.modo === 'carga' ? 'mg/kg el día 1' : 'mg/kg por toma'} (referencia ${m.ped.min}–${m.ped.max})`;
      const r = calcular(m, pr, kg, mgkg, dias, b.paciente.fechaNac ? edadMeses(b.paciente.fechaNac) : null);
      const al = hcCtx ? conflictoAlergia(m, hcCtx) : null;
      $('#cres').innerHTML = !r ? '<p class="hint">Capture el peso para calcular.</p>' : `${al ? `<div class="alert danger">⚠ ${esc(al)}</div>` : ''}
        <p class="calc-txt">${esc(r.texto)}</p><p class="hint">${r.mgkgDia ? `Equivale a ${r.mgkgDia.toFixed(1)} mg/kg/día · ` : ''}${esc(m.ped.nota || '')}<br>Fuente: ${esc(m.fuente)}</p>
        ${r.avisos.map(a => `<div class="alert warn">${esc(a)}</div>`).join('')}<button class="btn" id="cusar">Agregar a la receta</button>`;
      $('#cusar')?.addEventListener('click', () => {
        if (al && !confirm(al + '\n\n¿Agregar de todos modos?')) return;
        b.paciente.peso = $('#cpeso').value || b.paciente.peso;
        agregar(itemDesdeTexto({ med: m.nombre, medId: m.id, pres: pr.txt, ind: r.texto }, meds));
      });
    };
    if (pedMeds.length) { $('#cmed').addEventListener('change', () => pintarCalc(true)); ['#cpres', '#cpeso', '#cdosis', '#cdias'].forEach(s => $(s).addEventListener('input', () => pintarCalc())); pintarCalc(true); }

    // indicaciones posoperatorias
    $('#proc').addEventListener('change', e => { const k = e.target.value; b.post = k ? { proc: k, titulo: INDICACIONES[k].titulo, lineas: [...INDICACIONES[k].lineas] } : { proc: '', titulo: '', lineas: [] }; draw(); });
    el.querySelectorAll('[data-l]').forEach(x => x.addEventListener('change', () => { b.post.lineas[+x.dataset.l] = x.value.trim(); guarda(); }));
    el.querySelectorAll('[data-lq]').forEach(x => x.addEventListener('click', () => { b.post.lineas.splice(+x.dataset.lq, 1); draw(); }));
    $('#ladd')?.addEventListener('click', () => { b.post.lineas.push(''); draw(); el.querySelector(`[data-l="${b.post.lineas.length - 1}"]`)?.focus(); });

    $('#rlimpiar').addEventListener('click', () => { if (confirm('¿Borrar los datos capturados en esta receta?')) { sessionStorage.removeItem(key); render(el, pidOModo, modoRuta); } });
    $('#rguardar').addEventListener('click', guardar);
  }

  async function guardar() {
    const us = b.modo === 'us', P = b.paciente, faltan = [];
    if (!P.nombre) faltan.push('nombre del paciente');
    if (!P.edad) faltan.push('edad');
    if (us && !P.domicilio) faltan.push('domicilio del paciente');
    if (us && !perfil.telefono) faltan.push('teléfono del consultorio (en Perfil)');
    if (!b.items.length && !b.post.lineas.length) faltan.push('al menos un medicamento o indicaciones');
    b.items.forEach((it, i) => {
      if (!textoEs(it)) faltan.push(`indicación del medicamento ${i + 1}`);
      if (us && !textoEn(it)) faltan.push(`Sig en inglés del medicamento ${i + 1}`);
      if (us && CONTROLADOS_US.test(it.med + ' ' + it.medEn)) faltan.push(`quitar ${it.med} (sustancia controlada en USA)`);
      if (!(+it.cantidad > 0)) faltan.push(`cantidad a surtir del medicamento ${i + 1}`);
      if (ESTUPEFACIENTES.test(it.med + ' ' + it.medEn)) faltan.push(`quitar ${it.med} (requiere recetario especial de COFEPRIS)`);
      if (us && it.noUS) faltan.push(`quitar ${it.med} (no se vende en EE. UU.)`);
    });
    if (faltan.length) {
      toast('Falta: ' + faltan.join(', '), 'err');
      el.querySelector('#faltan')?.remove();
      el.querySelector('.actions').insertAdjacentHTML('beforebegin', `<div class="alert danger" id="faltan">Falta: ${faltan.map(esc).join(' · ')}</div>`);
      return;
    }
    const r = { id: uid(), folio: await siguienteFolio(), modo: b.modo, pacienteId: b.pacienteId || null, paciente: { ...P }, fecha: b.fecha, dx: b.dx,
      items: b.items.map(it => ({ ...it, sigEs: textoEs(it), sigEn: textoEn(it) })), indicaciones: b.indicaciones,
      post: b.post.lineas.filter(Boolean).length ? { ...b.post, lineas: b.post.lineas.filter(Boolean) } : null,
      copia: !!b.copia, intercambiable: us ? false : !!b.intercambiable,
      creado: new Date().toISOString(), elaboro: perfil.odontologo, cedula: perfil.cedula };
    await put('recetas', r);
    sessionStorage.removeItem(key);
    toast('Receta ' + r.folio + ' guardada');
    location.hash = `#/receta/ver/${r.id}`;
  }

  draw();
}

// ---------- Hoja impresa (carta completa, lista para sello y firma) ----------
const CANCELA = '<div class="rx-cancel"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><line x1="2" y1="98" x2="98" y2="2" stroke="#000" stroke-width="1" vector-effect="non-scaling-stroke" stroke-dasharray="4 3"/></svg></div>';

export async function ver(el, a, bId) {
  const rid = bId || a;
  const r = await get('recetas', rid);
  if (!r) { el.innerHTML = '<p class="card">Receta no encontrada.</p>'; return; }
  const p = await perfilAct();
  const pac = r.pacienteId ? await get('pacientes', r.pacienteId) : null;
  const P = r.paciente || { nombre: nombreCompleto(pac), edad: pac ? edad(pac.fechaNac) : '', fechaNac: pac?.fechaNac, peso: r.peso, alergias: r.alergias, domicilio: pac?.domicilio };
  const us = r.modo === 'us';
  const L = (es, en) => (us ? `${en} <span class="es">/ ${es}</span>` : es);
  const fechaTxt = iso => new Date(iso + 'T12:00:00').toLocaleDateString(us ? 'en-US' : 'es-MX', us ? { month: 'long', day: 'numeric', year: 'numeric' } : { day: 'numeric', month: 'long', year: 'numeric' });
  const logo = logoSrc(p);
  const items = (r.items || []).map(it => ({ ...it, sigEs: it.sigEs || it.indicacion || '', medEn: it.medEn || NOMBRE_EN[it.med] || it.med }));
  const ctrl = us ? [] : items.filter(it => it.control === 'III' || FRACCION_III.test(it.med));
  const normales = items.filter(it => !ctrl.includes(it));
  const cabeza = (mini = false) => `<header class="rx-h${mini ? ' mini' : ''}">
      ${logo ? `<img src="${logo}" class="rx-logo" alt="">` : p.clinica ? `<b class="rx-clin">${esc(p.clinica)}</b>` : ''}
      <div class="rx-dr"><b>${esc(p.odontologo)}</b><br>${us ? 'Cirujano Dentista · Dental Surgeon (Mexico)' : 'Cirujano Dentista'}${p.especialidad ? ` · ${esc(p.especialidad)}` : ''}<br>
      ${us ? 'Mexican professional license (Cédula Profesional)' : 'Cédula profesional'} ${esc(p.cedula)}${p.cedulaEsp ? ` · ${us ? 'Specialty' : 'Especialidad'} ${esc(p.cedulaEsp)}` : ''}<br>${esc(p.institucion)}</div></header>
      <div class="rx-dom">${esc(us ? p.domicilio.replace(/\.\s*$/, '') + ', México' : p.domicilio)}${p.telefono ? ` · Tel. ${us && !/^\+/.test(p.telefono) ? '+52 ' : ''}${esc(p.telefono)}` : ''}${p.correo ? ` · ${esc(p.correo)}` : ''}</div>`;
  const pacTabla = (conDom = false) => `<table class="rx-pac"><tbody>
      <tr><th>${L('Paciente', 'Patient')}</th><td colspan="3"><b>${esc(P.nombre || '')}</b></td></tr>
      <tr><th>${L('Edad', 'Age')}</th><td>${esc(us ? String(P.edad || '').replace(/años?/, 'years') : (P.edad || ''))}</td><th>${L('Fecha de nacimiento', 'Date of birth')}</th><td>${P.fechaNac ? (us ? new Date(P.fechaNac + 'T12:00:00').toLocaleDateString('en-US') : fmtFecha(P.fechaNac)) : '—'}</td></tr>
      ${us || conDom || P.domicilio ? `<tr><th>${L('Domicilio', 'Address')}</th><td colspan="3">${esc(P.domicilio || '')}</td></tr>` : ''}
      <tr><th>${L('Peso', 'Weight')}</th><td>${P.peso ? esc(P.peso) + ' kg' : '—'}</td><th>${L('Alergias', 'Allergies')}</th><td>${esc(P.alergias || (us ? 'None reported / No referidas' : 'No referidas'))}</td></tr>
      ${r.dx ? `<tr><th>${L('Diagnóstico', 'Diagnosis')}</th><td colspan="3">${esc(r.dx)}</td></tr>` : ''}
    </tbody></table>`;
  const marcaTxt = it => !us && it.marca ? ` <span class="rx-marca">(p. ej. ${esc(it.marca)})</span>` : '';
  const lista = arr => arr.map(it => us ? `<li><div class="rx-med"><b>${esc(it.medEn)}</b> ${esc(it.conc || '')} ${esc(FORMA_EN[it.forma] || '')}</div>
      <div><b>Sig:</b> ${esc(it.sigEn)}</div><div class="es-i">Indicación: ${esc(it.sigEs)}</div>
      <div class="rx-disp"><b>Disp:</b> ${esc(cantidadTexto(it, true))} · <b>Refills:</b> ${+it.resurtidos || 0} (${['zero', 'one', 'two', 'three'][+it.resurtidos || 0]}) · Generic substitution permitted</div></li>`
    : `<li><div class="rx-med"><b>${esc(it.med)}</b> ${esc(it.conc || '')}${it.forma ? ` · ${esc(it.forma)}` : ''}${marcaTxt(it)}</div>
      <div><b>Indicación:</b> ${esc(it.sigEs)}</div>${it.cantidad ? `<div class="rx-disp"><b>Surtir:</b> ${esc(cantidadTexto(it))}</div>` : ''}</li>`).join('');
  const fin = n => us ? `— End of prescription: ${n} (${letrasEn(n)}) item${n === 1 ? '' : 's'} / Fin de la receta —` : `— Fin de la prescripción: ${n} (${letrasEs(n === 1 ? 1 : n).replace(/^un$/, 'uno')}) medicamento${n === 1 ? '' : 's'} —`;
  const legal = (control = false) => us
    ? 'Original written prescription issued by a dentist licensed in the United Mexican States, for non-controlled (dangerous) drugs only (Texas Administrative Code, Title 22, §291.34(b)(2)(C)). Not valid if faxed, photocopied or photographed.'
    : control ? 'Medicamento controlado de la Fracción III (Ley General de Salud). La farmacia retiene esta receta y la registra en su libro de control. Válida con firma autógrafa del odontólogo (Reglamento de Insumos para la Salud, arts. 29 y 30).'
    : 'Receta válida con firma autógrafa del odontólogo (Reglamento de Insumos para la Salud, arts. 29 y 30). Los antibióticos se surten solo con receta, que la farmacia retiene.';
  const finalBloque = control => `<div class="rx-final">
      <div class="rx-pie"><div class="rx-sello">${us ? 'Stamp / Sello' : 'Sello'}</div>
        <div class="rx-firma"><span></span><b>${esc(r.elaboro || p.odontologo)}</b><br>${us ? 'License / Cédula' : 'Cédula profesional'} ${esc(r.cedula || p.cedula)}<br><small>${us ? 'Signature / Firma autógrafa' : 'Firma autógrafa'}</small></div></div>
      <p class="rx-legal">${legal(control)}</p></div>`;
  const titulo = control => `<div class="rx-tit"><span class="rx-tt">${us ? 'PRESCRIPTION · RECETA' : control ? 'RECETA · MEDICAMENTO CONTROLADO' : 'RECETA MÉDICA'}</span><span>Folio ${esc(r.folio)}${control ? '-C' : ''}</span><span>${us ? 'Date' : 'Fecha'}: ${esc(fechaTxt(r.fecha))}</span></div>`;
  const interc = arr => !us && r.intercambiable && arr.some(it => it.marca) ? '<p class="rx-gen">Se autoriza surtir genérico intercambiable u otra marca con la misma sustancia, concentración y forma farmacéutica.</p>' : '';
  const hojaReceta = (arr, control, primera) => `<section class="rx-pag${primera ? '' : ' salto'}">
      ${cabeza()}${titulo(control)}${pacTabla(control)}
      ${arr.length ? `<div class="rx-sym">℞</div><ol class="rx-lista-imp">${lista(arr)}</ol><p class="rx-fin">${fin(arr.length)}</p>${interc(arr)}` : ''}
      ${!control && r.indicaciones ? `<p class="rx-gen"><b>${us ? 'Notes / Indicaciones' : 'Indicaciones'}:</b> ${esc(r.indicaciones)}</p>` : ''}
      ${CANCELA}${finalBloque(control)}</section>`;
  const hojaPaciente = (r.copia && items.length) || r.post ? `<section class="rx-pag salto rx-post">${cabeza(true)}
      <div class="rx-tit"><span class="rx-tt">INDICACIONES PARA EL PACIENTE</span><span>${esc(fmtFecha(r.fecha))}</span></div>
      <p class="rx-ppac">Paciente: <b>${esc(P.nombre || '')}</b></p>
      ${r.copia && items.length ? `<h3 class="rx-sub">Sus medicamentos</h3><table class="rx-copia"><thead><tr><th>Medicamento</th><th>Cómo tomarlo</th></tr></thead><tbody>
        ${items.map(it => `<tr><td><b>${esc(it.med)}</b> ${esc(it.conc || '')}${it.forma ? `<br><small>${esc(it.forma)}</small>` : ''}</td><td>${esc(it.sigEs)}</td></tr>`).join('')}</tbody></table>
        ${r.indicaciones ? `<p class="rx-gen"><b>Indicaciones:</b> ${esc(r.indicaciones)}</p>` : ''}` : ''}
      ${r.post ? `<h3 class="rx-sub">${esc(r.post.titulo)}</h3><ol class="rx-plist">${r.post.lineas.map(l => `<li>${esc(l)}</li>`).join('')}</ol>` : ''}
      <div class="rx-final"><p class="rx-nota-pac">Esta hoja es para usted: no es una receta y no sirve para surtir medicamentos.</p>
      <p class="rx-contacto">Dudas o urgencias: ${esc(p.odontologo)}${p.telefono ? ` · Tel. ${esc(p.telefono)}` : ''}</p></div>
    </section>` : '';

  el.innerHTML = `${volver(r.pacienteId ? `#/receta/${r.pacienteId}` : '#/recetas', 'Recetas')}
    ${barraImpresion()}
    <div class="btn-row no-print"><a class="btn" href="${r.pacienteId ? `#/receta/${r.pacienteId}` : '#/receta/nueva/' + (r.modo || 'mx')}">+ Nueva receta</a></div>
    ${ctrl.length ? '<div class="alert info no-print">El medicamento controlado se imprime en una hoja aparte: firme y selle ambas recetas.</div>' : ''}
    <article class="doc rxp ${us ? 'us' : 'mx'}">
      ${normales.length || !ctrl.length ? hojaReceta(normales, false, true) : ''}
      ${ctrl.length ? hojaReceta(ctrl, true, !normales.length) : ''}
      ${hojaPaciente}
    </article>`;
  activarImpresion(el, { tamano: 'carta', nombre: `Receta ${r.folio} ${P.nombre || ''}` });
}
