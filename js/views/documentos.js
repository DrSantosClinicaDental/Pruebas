import { all, get, put, uid, getConfig } from '../db.js';
import { esc, nombreCompleto, edad, fmtFecha, hoyISO, diaLocal, volver, encabezado, barraImpresion, activarImpresion } from '../ui.js';
import { PERFIL_DEFAULT } from '../schemas.js';
import { CONSENTIMIENTOS, PROTOCOLOS, CLINICOS, AVISO_PRIVACIDAD, BITACORAS } from '../docs-contenido.js';
import { odontogramaSVG } from './odontograma.js';

const perfil = async () => ({ ...PERFIL_DEFAULT, ...(await getConfig('perfil', {})) });
const L = (w = 0) => `<span class="linea"${w ? ` style="min-width:${w}mm"` : ''}></span>`;
const fechaLarga = iso => { const d = new Date(iso + 'T12:00:00'); return `${d.getDate()} de ${d.toLocaleDateString('es-MX', { month: 'long' })} de ${d.getFullYear()}`; };
const ciudad = p => (p.domicilio.match(/Cd\.?\s*Juárez|Ciudad Juárez/i) ? 'Ciudad Juárez, Chihuahua' : '');

const LETREROS = {
  manos: 'Técnica de lavado de manos', rayosx: 'Aviso de rayos X', punzo: 'Etiqueta: punzocortantes',
  roja: 'Etiqueta: bolsa roja', amarilla: 'Etiqueta: bolsa amarilla', areaRpbi: 'Área de RPBI', privacidad: 'Aviso de privacidad simplificado',
};

// ---------- Catálogo ----------
export async function catalogo(el) {
  const pacientes = (await all('pacientes')).sort((a, b) => nombreCompleto(a).localeCompare(nombreCompleto(b), 'es'));
  const sel = sessionStorage.getItem('docPaciente') || '';
  const q = () => { const v = el.querySelector('#dpac')?.value || ''; return v ? '/' + v : ''; };
  const grupo = (titulo, items, conPaciente = false) => `<section class="card"><h2>${titulo}</h2><ul class="doclist">${items.map(([href, txt]) =>
    `<li><a href="${href}" ${conPaciente ? 'data-pac' : ''}>${esc(txt)}</a></li>`).join('')}</ul></section>`;

  el.innerHTML = `
    <h1>Documentos para imprimir</h1>
    <p class="sub">Formatos en blanco y negro, tamaño carta. Fundamento: NOM-004-SSA3-2012, NOM-013-SSA2-2015, NOM-087-SEMARNAT-SSA1-2002 y LFPDPPP 2025.</p>
    <section class="card">
      <label class="field"><span>Llenar con los datos de un paciente (opcional)</span>
        <select id="dpac"><option value="">— En blanco —</option>${pacientes.map(p => `<option value="${p.id}"${p.id === sel ? ' selected' : ''}>${esc(nombreCompleto(p))} · ${esc(p.folio)}</option>`).join('')}</select></label>
      <p class="hint">Aplica a consentimientos, carta de alta y aviso de privacidad. La historia clínica ya llenada se imprime desde el expediente del paciente.</p>
    </section>
    ${grupo('Expediente del paciente', [
      ['#/doc/hc', 'Historia clínica odontológica (en blanco, 2 hojas)'],
      ['#/doc/aviso', 'Aviso de privacidad integral con firma de consentimiento'],
      ['#/doc/alta', 'Carta de alta voluntaria'],
    ], true)}
    ${grupo('Consentimientos informados', Object.entries(CONSENTIMIENTOS).map(([k, c]) => [`#/doc/consentimiento/${k}`, c.titulo]), true)}
    ${grupo('Protocolos de control de infecciones', Object.entries(PROTOCOLOS).map(([k, c]) => [`#/doc/protocolo/${k}`, c.titulo]))}
    ${grupo('Protocolos clínicos', [['#/doc/clinicos/todos', 'Todos los protocolos clínicos (un solo documento)'], ...Object.entries(CLINICOS).map(([k, c]) => [`#/doc/clinico/${k}`, c.titulo])])}
    ${grupo('Bitácoras', [['#/doc/pacientes', 'Bitácora diaria de pacientes (desde la app)'], ...Object.entries(BITACORAS).map(([k, b]) => [`#/doc/bitacora/${k}`, b.titulo])])}
    ${grupo('Letreros', [...Object.entries(LETREROS).map(([k, t]) => [`#/doc/letrero/${k}`, t])])}
    <section class="card"><h2>Letrero oficial de espacio libre de humo</h2>
      <p class="sub">Tiene diseño, colores y teléfono de denuncia fijados por COFEPRIS. Imprímalo desde el manual oficial: <a href="https://www.gob.mx/cms/uploads/attachment/file/829988/MANUAL_TABACO_2023_02062023_compressed.pdf" target="_blank" rel="noopener">Manual de identidad gráfica (COFEPRIS)</a>.</p></section>`;

  const dp = el.querySelector('#dpac');
  dp.addEventListener('change', () => sessionStorage.setItem('docPaciente', dp.value));
  el.querySelectorAll('[data-pac]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); location.hash = a.getAttribute('href') + q(); }));
}

// ---------- Visor común ----------
async function pagina(el, titulo, cuerpo, { horizontal = false, alImprimir, antes = '' } = {}) {
  el.innerHTML = `${volver('#/documentos', 'Documentos')}${antes}
    ${barraImpresion()}
    <article class="doc docbn">${await encabezado(titulo)}${cuerpo}</article>`;
  activarImpresion(el, { tamano: horizontal ? 'horizontal' : 'carta', onPrint: alImprimir });
}

const firmas = (lista) => `<div class="firmas f${lista.length}">${lista.map(t => `<div><span></span>${t}</div>`).join('')}</div>`;
const control = (p) => `<footer class="doc-control">Elaboró y autorizó: ${esc(p.odontologo)}, responsable sanitario · Cédula ${esc(p.cedula)} · Fecha de emisión: ${L(28)} · Próxima revisión: ${L(28)} · Firma: ${L(40)}</footer>`;

export async function ver(el, tipo, clave, pid) {
  if (/^[\w-]{20,}$/.test(clave || '') && !pid) { pid = clave; clave = undefined; }
  const p = await perfil();
  const pac = pid ? await get('pacientes', pid) : null;
  const nombre = pac ? esc(nombreCompleto(pac)) : L(80);
  const fecha = pac ? `${ciudad(p) || L(40)}, a ${fechaLarga(hoyISO())}` : `${ciudad(p) || L(40)}, a ${L(10)} de ${L(30)} de ${L(12)}`;

  switch (tipo) {
    case 'consentimiento': {
      const c = CONSENTIMIENTOS[clave]; if (!c) break;
      const quien = c.pediatrico
        ? `Yo, ${L(70)}, en mi carácter de ☐ padre ☐ madre ☐ tutor(a) de la persona menor ${nombre}${pac ? ` (${esc(edad(pac.fechaNac))})` : `, de ${L(10)} años`},`
        : `Yo, ${nombre}${pac ? `, de ${esc(edad(pac.fechaNac))}` : `, de ${L(10)} años`}, ☐ por mi propio derecho ☐ como representante legal de ${L(60)},`;
      const cuerpo = `
        <p class="doc-meta">${fecha}${pac ? ` · Expediente ${esc(pac.folio)}` : ''}</p>
        <p>${quien} declaro que ${esc(p.odontologo)}, cédula profesional ${esc(p.cedula)}${p.clinica ? `, de ${esc(p.clinica)}` : ''}, me explicó en lenguaje claro lo siguiente y que pude hacer todas mis preguntas:</p>
        <dl class="cons">
          <dt>Procedimiento</dt><dd>${esc(c.procedimiento)}<br>Diente(s) o zona: ${L(60)}</dd>
          <dt>Objetivo</dt><dd>${esc(c.objetivo)}</dd>
          <dt>Beneficios esperados</dt><dd>${esc(c.beneficios)}</dd>
          <dt>Molestias y riesgos más importantes</dt><dd><ul>${c.riesgos.map(r => `<li>${esc(r)}</li>`).join('')}</ul></dd>
          <dt>Alternativas</dt><dd>${esc(c.alternativas)}</dd>
          <dt>Si no me trato</dt><dd>${esc(c.sinTratamiento)}</dd>
          <dt>Riesgos particulares de mi caso</dt><dd>${L(150)}<br>${L(150)}</dd>
        </dl>
        ${c.extra ? `<p>${esc(c.extra)}</p>` : ''}
        <p>Autorizo al odontólogo tratante a atender cualquier contingencia o urgencia derivada del procedimiento autorizado, conforme a su criterio profesional. Entiendo que la odontología no es una ciencia exacta y que no se me han garantizado resultados. Me comprometo a seguir las indicaciones y a informar con veracidad sobre mi salud. Sé que puedo revocar este consentimiento antes de iniciar el procedimiento. Recibí copia de este documento.</p>
        ${firmas([`Nombre y firma del paciente${c.pediatrico ? '' : ' o representante legal'}${c.pediatrico ? '<br>(padre, madre o tutor)' : ''}`, `${esc(p.odontologo)}<br>Cédula profesional ${esc(p.cedula)}`])}
        ${firmas(['Testigo 1: nombre y firma', 'Testigo 2: nombre y firma'])}
        <p class="pie">Carta de consentimiento informado conforme a NOM-013-SSA2-2015 (9.6) y NOM-004-SSA3-2012 (10.1).</p>`;
      return pagina(el, `Consentimiento informado · ${c.titulo}`, cuerpo, {
        alImprimir: pac ? () => put('consentimientos', { id: uid(), pacienteId: pac.id, tipo: clave, titulo: c.titulo, fecha: new Date().toISOString() }) : null,
      });
    }

    case 'alta': {
      const cuerpo = `<p class="doc-meta">${fecha}${pac ? ` · Expediente ${esc(pac.folio)}` : ''}</p>
        <p>Yo, ${nombre}, ☐ por mi propio derecho ☐ como representante legal de ${L(60)}, solicito de manera voluntaria suspender el tratamiento odontológico que recibo en ${esc(p.clinica)}.</p>
        <p>Tratamiento pendiente o en curso: ${L(120)}<br>${L(165)}</p>
        <p>Motivo (opcional): ${L(140)}</p>
        <p>El ${esc(p.odontologo)} me explicó el estado actual de mi padecimiento, los riesgos de suspender el tratamiento y las recomendaciones a seguir: ${L(80)}<br>${L(165)}</p>
        <p>Libero al odontólogo tratante de la responsabilidad derivada de las consecuencias de mi decisión.</p>
        ${firmas(['Nombre y firma del paciente o representante', `${esc(p.odontologo)}<br>Cédula profesional ${esc(p.cedula)}`])}
        ${firmas(['Testigo 1: nombre y firma', 'Testigo 2: nombre y firma'])}
        <p class="pie">Hoja de egreso voluntario conforme a NOM-013-SSA2-2015, numeral 9.7.</p>`;
      return pagina(el, 'Carta de alta voluntaria', cuerpo);
    }

    case 'aviso': {
      const a = AVISO_PRIVACIDAD(p);
      const cuerpo = `${a.secciones.map(([t, x]) => `<h3>${esc(t)}</h3><p>${esc(x)}</p>`).join('')}
        <div class="consent-box"><p>${esc(a.consentimiento)}</p>
        <p>Nombre: ${nombre} &nbsp; Fecha: ${pac ? fmtFecha(hoyISO()) : L(30)}</p>${firmas(['Firma del titular o de su representante'])}</div>
        <p class="pie">Elaborado conforme a la Ley Federal de Protección de Datos Personales en Posesión de los Particulares (DOF 20-03-2025).</p>`;
      return pagina(el, a.titulo, cuerpo);
    }

    case 'protocolo': case 'clinico': case 'clinicos': {
      const lista = tipo === 'clinicos' ? Object.values(CLINICOS) : [(tipo === 'protocolo' ? PROTOCOLOS : CLINICOS)[clave]].filter(Boolean);
      if (!lista.length) break;
      const cuerpo = lista.map((x, i) => `<section class="proto${i ? ' salto' : ''}">
        ${lista.length > 1 || tipo === 'clinico' ? `<h2>${esc(x.titulo)}</h2>` : ''}
        ${x.ref ? `<p class="pie">Fundamento: ${esc(x.ref)}</p>` : ''}
        ${x.objetivo ? `<p><b>Objetivo:</b> ${esc(x.objetivo)}</p>` : ''}
        <p><b>Alcance:</b> consultorio dental, procedimientos en la unidad dental. <b>Responsable:</b> ${esc(p.odontologo)}.</p>
        <ol class="pasos">${x.pasos.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
        ${tipo !== 'protocolo' ? '<p class="pie">Protocolo de referencia: los tiempos y técnicas de cada material se ajustan a las instrucciones de su fabricante y al criterio clínico.</p>' : ''}
      </section>`).join('') + control(p);
      const titulo = tipo === 'clinicos' ? 'Protocolos clínicos' : tipo === 'clinico' ? 'Protocolo clínico' : `Protocolo: ${lista[0].titulo}`;
      return pagina(el, titulo, cuerpo);
    }

    case 'bitacora': {
      const b = BITACORAS[clave]; if (!b) break;
      const cuerpo = `<p class="pie">Fundamento: ${esc(b.ref)} · Hoja núm. ${L(12)} · Mes / año: ${L(30)}</p>
        <table class="bit"><thead><tr>${b.cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead>
        <tbody>${Array.from({ length: b.filas }, () => `<tr>${b.cols.map(() => '<td></td>').join('')}</tr>`).join('')}</tbody></table>
        ${b.nota ? `<p class="pie">${esc(b.nota)}</p>` : ''}
        <p class="pie">Revisó: ${esc(p.odontologo)}, responsable sanitario · Firma: ${L(50)}</p>`;
      return pagina(el, b.titulo, cuerpo, { horizontal: true });
    }

    case 'pacientes': return bitacoraPacientes(el, p);
    case 'hc': return hcBlanco(el, p);
    case 'letrero': return letrero(el, clave, p);
  }
  el.innerHTML = '<p class="card">Documento no encontrado. <a href="#/documentos">Volver</a></p>';
}

// ---------- Historia clínica en blanco (NOM-013-SSA2-2015, 9.2) ----------
async function hcBlanco(el, p) {
  const c = (label, s = 4) => `<span class="c s${s}"><b>${label}</b><span class="ln"></span></span>`;
  const k = (items, cls = '') => `<div class="chk ${cls}">${items.map(i => `<span>☐ ${i}</span>`).join('')}</div>`;
  const h = (n, t, nota = '') => `<h3>${n}. ${t}${nota ? `<span class="nota-h">${nota}</span>` : ''}</h3>`;
  const perio = arc => `<table class="perio"><thead><tr><th class="lbl"></th>${arc.map(d => `<th>${d}</th>`).join('')}</tr></thead><tbody>
    ${['Movilidad', 'Furca', 'Sangrado', 'Sondaje V', 'Sondaje P/L', 'Recesión'].map(r => `<tr><th>${r}</th>${arc.map(() => '<td></td>').join('')}</tr>`).join('')}</tbody></table>`;
  const cuerpo = `<div class="hc2">
    <div class="cmp">${c('Expediente núm.', 4)}${c('Fecha de la primera consulta', 5)}${c('Hora', 3)}</div>
    ${h(1, 'Ficha de identificación')}
    <div class="cmp">
      ${c('Nombre completo', 8)}${c('Fecha de nacimiento', 4)}
      ${c('Edad', 2)}<span class="c s2"><b>Sexo</b> ☐ M ☐ H</span>${c('CURP', 4)}${c('Estado civil', 4)}
      ${c('Ocupación', 4)}${c('Escolaridad', 4)}${c('Celular', 4)}
      ${c('Domicilio', 9)}${c('Grupo y Rh', 3)}
      ${c('Vivienda y servicios (agua, drenaje, luz)', 6)}${c('Correo', 6)}
      ${c('Padre, madre o tutor (menores)', 6)}${c('En emergencia avisar a (tel.)', 6)}
    </div>
    ${h(2, 'Motivo de consulta y padecimiento actual', '(en palabras del paciente)')}
    <div class="cmp">${c('Motivo de consulta', 12)}${c('Padecimiento actual (inicio, evolución, síntomas)', 12)}</div>
    ${h(3, 'Antecedentes heredofamiliares', 'Anote: P padre · M madre · H hermanos · A abuelos · O otros')}
    <div class="cmp">${['Diabetes', 'Hipertensión', 'Cardiopatías', 'Cáncer', 'Epilepsia', 'Malformaciones', 'Enf. renal', 'Enf. hepática', 'Coagulación', 'Autoinmunes', 'Mentales', 'Otros'].map(x => c(x, 3)).join('')}</div>
    ${h(4, 'Antecedentes personales patológicos', 'Marque lo que padece o ha padecido')}
    ${k(['Diabetes', 'Hipertensión arterial', 'Cardiopatía / marcapasos', 'Endocarditis / fiebre reumática', 'Asma / enf. respiratoria', 'Epilepsia / convulsiones', 'Enfermedad renal', 'Hepatitis / enf. hepática', 'VIH / infección transmisible', 'Sangrado prolongado', 'Anemia', 'Enfermedad tiroidea', 'Cáncer / radio o quimioterapia', 'Osteoporosis', 'Enf. autoinmune / artritis', 'Padecimiento psiquiátrico'])}
    <div class="cmp">${c('Detalle (evolución, tratamiento, control)', 12)}${c('Cirugías, hospitalizaciones, transfusiones o complicaciones con anestesia o tratamientos dentales', 12)}</div>
    <div class="al">
    ${h(5, 'Alergias y medicamentos')}
    ${k(['Niega alergias', 'Penicilinas', 'AINE (ibuprofeno…)', 'Látex', 'Anestésico local', 'Yodo'], 'c6')}
    <div class="cmp">${c('Otras alergias y reacción', 12)}${c('Medicamentos actuales (nombre, dosis, frecuencia)', 12)}</div>
    ${k(['Anticoagulantes', 'Antiagregantes', 'Antirresortivos (bisfosfonatos)', 'Corticosteroides'])}
    <div class="cmp"><span class="c s4"><b>Embarazo</b>&nbsp;☐ No ☐ Sí</span>${c('Semanas de gestación', 4)}<span class="c s4"><b>Lactancia</b>&nbsp;☐ No ☐ Sí</span></div>
    </div>
    ${h(6, 'Antecedentes no patológicos y hábitos')}
    <div class="cmp">${c('Cepillado al día', 4)}${c('Hilo, enjuague u otros', 4)}${c('Última visita dental', 4)}
      ${c('Alimentación', 4)}${c('Tabaco (cantidad y años)', 4)}${c('Alcohol', 4)}</div>
    ${k(['Bruxismo', 'Onicofagia', 'Respiración oral', 'Succión digital', 'Morder objetos', 'Otras sustancias'], 'c6')}
    ${h(7, 'Interrogatorio por aparatos y sistemas', 'SA = sin alteraciones')}
    <div class="cmp">${['Cardiovascular', 'Respiratorio', 'Digestivo', 'Genitourinario', 'Endocrino', 'Nervioso', 'Hematológico', 'Musculoesquelético', 'Piel y anexos'].map(x => c(x, 4)).join('')}</div>
    ${h(8, 'Signos vitales y somatometría')}
    <div class="cmp">${c('TA (mmHg)', 2)}${c('FC (lpm)', 2)}${c('FR (rpm)', 2)}${c('Temp. (°C)', 2)}${c('Peso (kg)', 2)}${c('Talla (cm)', 2)}</div>
    ${h(9, 'Exploración de cabeza, cuello y cavidad bucal')}
    <div class="cmp">${['Cabeza y cuello', 'ATM', 'Ganglios', 'Labios', 'Carrillos', 'Lengua', 'Piso de boca', 'Paladar', 'Orofaringe', 'Encía', 'Oclusión', 'Higiene oral'].map(x => c(x, 3)).join('')}</div>
    <section class="salto"></section>
    ${h(10, 'Odontograma inicial', 'Rojo: patología o pendiente · Azul: existente o realizado')}
    <div class="odo-print">${odontogramaSVG('mixta', {}, null)}</div>
    ${h(11, 'Periodontograma', 'Sondaje en mm (tres sitios por cara)')}
    ${perio([18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28])}
    ${perio([48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38])}
    ${h(12, 'Estudios auxiliares de diagnóstico', 'con interpretación')}
    <div class="cmp">${c('', 12)}${c('', 12)}</div>
    ${h(13, 'Diagnóstico (CIE-10) y pronóstico')}
    <div class="cmp">${c('Diagnóstico', 12)}${c('', 12)}<span class="c s6"><b>Pronóstico</b> ☐ Bueno ☐ Reservado ☐ Malo</span>${c('Riesgo ASA', 6)}</div>
    ${h(14, 'Plan de tratamiento por fases')}
    <table class="bit"><thead><tr><th style="width:28%">Fase</th><th>Tratamiento</th><th style="width:16%">O.D.</th></tr></thead><tbody>
      ${['Urgencia', 'Control de enfermedad / periodontal', 'Restauradora', 'Rehabilitación', 'Mantenimiento'].map(f => `<tr><td>${f}</td><td></td><td></td></tr>`).join('')}</tbody></table>
    ${h(15, 'Citas')}
    <table class="bit"><thead><tr><th style="width:18%">Fecha</th><th>Actividad</th><th style="width:30%">Firma del paciente</th></tr></thead><tbody>${'<tr><td></td><td></td><td></td></tr>'.repeat(3)}</tbody></table>
    <p class="decl">Declaro que la información proporcionada es verdadera y que no he omitido datos sobre mi salud.</p>
    ${firmas(['Nombre y firma del paciente o representante', `${esc(p.odontologo)}<br>Cédula profesional ${esc(p.cedula)}`])}
    <p class="pie">Contenido conforme a NOM-013-SSA2-2015, numeral 9.2. Conservar al menos 5 años desde la última atención.</p></div>`;
  return pagina(el, 'Historia clínica odontológica', cuerpo);
}

// ---------- Bitácora diaria de pacientes ----------
async function bitacoraPacientes(el, p) {
  const desde = sessionStorage.getItem('bpDesde') || hoyISO(), hasta = sessionStorage.getItem('bpHasta') || hoyISO();
  const [pacs, notas, hcs, rxs] = await Promise.all([all('pacientes'), all('notas'), all('historias'), all('recetas')]);
  const pm = Object.fromEntries(pacs.map(x => [x.id, x]));
  const filas = new Map();
  const add = (pid, f, act) => {
    if (!pm[pid] || f < desde || f > hasta) return;
    const k = f + pid; const r = filas.get(k) || { f, p: pm[pid], act: new Set() }; r.act.add(act); filas.set(k, r);
  };
  notas.forEach(n => add(n.pacienteId, n.data.fecha, n.data.procedimiento || n.data.dx || 'Consulta'));
  hcs.forEach(h => add(h.pacienteId, diaLocal(h.fecha), h.version === 1 ? 'Primera vez · historia clínica' : 'Actualización de historia'));
  rxs.forEach(r => add(r.pacienteId, r.fecha, 'Receta ' + r.folio));
  pacs.forEach(x => x.creado && add(x.id, diaLocal(x.creado), 'Registro de paciente'));
  const lista = [...filas.values()].sort((a, b) => a.f.localeCompare(b.f) || nombreCompleto(a.p).localeCompare(nombreCompleto(b.p)));
  const antes = `<div class="toolbar no-print"><label class="inline">Del <input type="date" id="bpd" value="${desde}"></label><label class="inline">al <input type="date" id="bph" value="${hasta}"></label></div>`;
  const cuerpo = `<p class="pie">Periodo: ${fmtFecha(desde)} a ${fmtFecha(hasta)}</p>
    <table class="bit"><thead><tr><th>Fecha</th><th>Expediente</th><th>Paciente</th><th>Edad</th><th>Sexo</th><th>Atención realizada</th></tr></thead><tbody>
    ${lista.map(r => `<tr><td>${fmtFecha(r.f)}</td><td>${esc(r.p.folio)}</td><td>${esc(nombreCompleto(r.p))}</td><td>${esc(edad(r.p.fechaNac))}</td><td>${esc((r.p.sexo || '').slice(0, 1))}</td><td>${esc([...r.act].join('; '))}</td></tr>`).join('')}
    ${'<tr><td></td><td></td><td></td><td></td><td></td><td></td></tr>'.repeat(Math.max(4, 12 - lista.length))}</tbody></table>
    <p class="pie">Responsable: ${esc(p.odontologo)} · Firma: ${L(50)}</p>`;
  await pagina(el, 'Bitácora diaria de pacientes', cuerpo, { horizontal: true, antes });
  ['#bpd', '#bph'].forEach((s, i) => el.querySelector(s).addEventListener('change', e => { sessionStorage.setItem(i ? 'bpHasta' : 'bpDesde', e.target.value); bitacoraPacientes(el, p); }));
}

// ---------- Letreros (diseño para blanco y negro) ----------
const ICO = {
  bio: `<svg viewBox="-60 -60 120 120" class="ico-bio"><defs><mask id="mb"><rect x="-60" y="-60" width="120" height="120" fill="#fff"/>
    ${[90, 210, 330].map(a => { const r = a * Math.PI / 180; return `<circle cx="${30 * Math.cos(r)}" cy="${-30 * Math.sin(r)}" r="19" fill="#000"/>`; }).join('')}
    <circle r="7" fill="#000"/>${[30, 150, 270].map(a => { const r = a * Math.PI / 180; return `<line x1="0" y1="0" x2="${14 * Math.cos(r)}" y2="${-14 * Math.sin(r)}" stroke="#000" stroke-width="3"/>`; }).join('')}</mask></defs>
    <g mask="url(#mb)" fill="#000">${[90, 210, 330].map(a => { const r = a * Math.PI / 180; return `<circle cx="${20 * Math.cos(r)}" cy="${-20 * Math.sin(r)}" r="27"/>`; }).join('')}</g>
    <circle r="23" fill="none" stroke="#000" stroke-width="5" mask="url(#mb)"/></svg>`,
  rad: `<svg viewBox="-50 -50 100 100" class="ico-bio"><circle r="47" fill="none" stroke="#000" stroke-width="3"/><circle r="8" fill="#000"/>
    ${[90, 210, 330].map(a => { const p = (d, r) => `${r * Math.cos(d * Math.PI / 180)},${-r * Math.sin(d * Math.PI / 180)}`; return `<path d="M${p(a - 30, 13)} L${p(a - 30, 40)} A40 40 0 0 1 ${p(a + 30, 40)} L${p(a + 30, 13)} A13 13 0 0 0 ${p(a - 30, 13)}Z" fill="#000"/>`; }).join('')}</svg>`,
  manos: '<path d="M7 21V10a1.5 1.5 0 0 1 3 0v4M10 14V8a1.5 1.5 0 0 1 3 0v6M13 14V9a1.5 1.5 0 0 1 3 0v6c0 3-2 6-5 6H9.5C8 21 7 20 7 18"/>',
  reloj: '<rect x="8" y="2" width="8" height="4" rx="1"/><rect x="8" y="18" width="8" height="4" rx="1"/><circle cx="12" cy="12" r="6"/><path d="M12 9v3l2 1"/>',
  gota: '<path d="M12 3C12 3 5.5 10.5 5.5 15a6.5 6.5 0 0 0 13 0C18.5 10.5 12 3 12 3z"/>',
  jabon: '<rect x="7" y="10" width="10" height="11" rx="2"/><path d="M10 10V7h4v3M12 7V4h4"/><circle cx="17" cy="14" r="1"/>',
  palmas: '<rect x="4" y="5" width="7" height="15" rx="3.5"/><rect x="13" y="5" width="7" height="15" rx="3.5"/><path d="M9 12h6M13 10l2 2-2 2"/>',
  dorso: '<rect x="5" y="4" width="8" height="16" rx="4"/><rect x="11" y="6" width="8" height="15" rx="4" fill="#ddd"/><path d="M13 9l4 2M13 13l4 2"/>',
  dedos: '<rect x="4" y="5" width="7" height="15" rx="3.5"/><rect x="13" y="5" width="7" height="15" rx="3.5"/><path d="M8 8l8 8M16 8l-8 8"/>',
  ganchos: '<path d="M5 9c3-3 6-3 7 0s4 3 7 0M5 15c3 3 6 3 7 0s4-3 7 0"/>',
  pulgar: '<rect x="6" y="7" width="9" height="13" rx="4"/><path d="M15 12c2-1 3-3 2-6"/><path d="M19 13a5 5 0 1 1-2-5"/><path d="M19 9v4h-4"/>',
  yemas: '<circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="1.5" fill="#000"/><path d="M18 8a7 7 0 1 0 1 6"/><path d="M19 4v4h-4"/>',
  llave: '<path d="M4 8h9a3 3 0 0 1 3 3v2"/><path d="M8 5h4M10 5v3"/><path d="M16 16v1M14 19v1M18 19v1"/>',
  toalla: '<rect x="5" y="4" width="14" height="16" rx="1"/><path d="M5 8h14M5 16h14"/>',
  cerrar: '<path d="M4 8h9a3 3 0 0 1 3 3v2"/><path d="M8 5h4M10 5v3"/><rect x="13" y="14" width="7" height="7" rx="1"/>',
  escudo: '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/><rect x="9" y="11" width="6" height="5" rx="1"/><path d="M10 11V9.5a2 2 0 0 1 4 0V11"/>',
  aguja: '<path d="M3 21l4-4M7 17l3 3 9-9-3-3zM16 8l3-3M18 4l2 2"/>',
  bolsa: '<path d="M6 8h12l-1 13H7zM9 8V6a3 3 0 0 1 6 0v2"/>',
  mujer: '<circle cx="12" cy="6" r="3"/><path d="M8 21v-5l-2-1 3-5h6l3 5-2 1v5"/><path d="M14 13c2 1 2 4 0 5"/>',
  persona: '<circle cx="12" cy="6" r="3"/><path d="M7 21v-6a5 5 0 0 1 10 0v6"/>',
  mandil: '<path d="M8 3h8l2 4v14H6V7z"/><path d="M9 3c0 2 1.5 3 3 3s3-1 3-3"/>',
};
const ic = (k, cls = 'ico') => ICO[k].startsWith('<svg') ? ICO[k] : `<svg viewBox="0 0 24 24" class="${cls}" fill="none" stroke="#000" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICO[k]}</svg>`;
const banda = (icono, kicker, titulo) => `<div class="lt-banda"><div class="lt-bico">${icono}</div><div><div class="lt-kicker">${kicker}</div><h1 class="lt-h">${titulo}</h1></div></div>`;

async function letrero(el, clave, p) {
  const pie = ref => `<div class="lt-pie"><span>${esc(p.clinica || p.odontologo)}</span><span>${ref}</span></div>`;
  const etiqueta = (titulo, contenido, nota) => `<div class="lt-eti">
      <div class="lt-eti-ico">${ICO.bio}</div>
      <div class="lt-eti-txt"><div class="lt-eti-t">${titulo}</div><div class="lt-eti-c">${contenido}</div>
        <div class="lt-eti-campos"><span>Generador: <b>${esc(p.clinica || p.odontologo)}</b></span><span>Fecha de inicio: ${L(32)}</span><span>Fecha de cierre: ${L(32)}</span></div>
        <div class="lt-eti-nota">${nota}</div></div></div>`;
  const doble = html => `<div class="lt-doble">${html}<div class="lt-corte">✂ - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -</div>${html}</div>`;
  const pasos = [['reloj', 'Retire anillos, pulseras y reloj'], ['gota', 'Moje sus manos con agua'], ['jabon', 'Aplique jabón antiséptico suficiente'],
    ['palmas', 'Frote palma con palma'], ['dorso', 'Palma sobre dorso con los dedos entrelazados; cambie de mano'], ['dedos', 'Palma con palma, dedos entrelazados'],
    ['ganchos', 'Dorso de los dedos contra la palma opuesta'], ['pulgar', 'Frote cada pulgar con movimiento de rotación'], ['yemas', 'Yemas de los dedos contra la palma, en círculos'],
    ['llave', 'Enjuague con agua corriente'], ['toalla', 'Seque con toalla desechable'], ['cerrar', 'Cierre la llave con la misma toalla']];
  const t = {
    manos: `<div class="lt nosplit">${banda(ic('manos', 'ico-b'), 'Área clínica · Control de infecciones', 'Lavado de manos')}
      <div class="lt-chips"><span>${ic('persona', 'ico-s')} Antes y después de cada paciente</span><span>${ic('reloj', 'ico-s')} 40 a 60 segundos</span><span>${ic('jabon', 'ico-s')} Jabón antiséptico</span></div>
      <div class="lt-pasos">${pasos.map(([i, x], n) => `<div class="lt-paso"><div class="lt-num">${n + 1}</div>${ic(i, 'ico-p')}<div class="lt-ptxt">${x}</div></div>`).join('')}</div>
      <div class="lt-aviso">Si las manos no están visiblemente sucias puede usar solución alcoholada: frote 20 a 30 segundos hasta que sequen.</div>
      ${pie('NOM-013-SSA2-2015, numerales 8.3 y 8.4')}</div>`,
    rayosx: `<div class="lt nosplit">${banda(ICO.rad, 'Precaución', 'Rayos X')}
      <div class="lt-grande">${ICO.rad}</div>
      <div class="lt-cajas">
        <div class="lt-caja fuerte">${ic('mujer', 'ico-c')}<div><b>¿Está embarazada o cree estarlo?</b><br>Avise al odontólogo antes de tomar radiografías.</div></div>
        <div class="lt-caja">${ic('persona', 'ico-c')}<div><b>Durante la toma</b><br>Solo permanece el paciente en la unidad dental.</div></div>
        <div class="lt-caja">${ic('mandil', 'ico-c')}<div><b>Protección</b><br>A cada paciente se le coloca mandil plomado.</div></div>
      </div>${pie('NOM-013-SSA2-2015, numerales 8.10 y 8.11')}</div>`,
    areaRpbi: `<div class="lt nosplit">${banda(ICO.bio, 'Peligro · Residuos peligrosos biológico-infecciosos', 'Almacenamiento temporal de RPBI')}
      <div class="lt-grande sm">${ICO.bio}</div>
      <div class="lt-aviso fuerte">Acceso solo a personal autorizado · Tiempo máximo de almacenamiento: 30 días</div>
      <table class="lt-tabla"><thead><tr><th></th><th>Tipo de residuo</th><th>Ejemplos</th><th>Envase</th></tr></thead><tbody>
        <tr><td>${ic('aguja', 'ico-c')}</td><td><b>Punzocortantes</b></td><td>Agujas, hojas de bisturí, limas y alambres contaminados</td><td>Contenedor rígido <b>ROJO</b>, máximo 80 %</td></tr>
        <tr><td>${ic('bolsa', 'ico-c')}</td><td><b>No anatómicos</b></td><td>Gasas y algodones empapados o goteando sangre</td><td>Bolsa <b>ROJA</b> calibre 200</td></tr>
        <tr><td>${ic('bolsa', 'ico-c')}</td><td><b>Patológicos</b></td><td>Tejidos retirados en cirugía</td><td>Bolsa <b>AMARILLA</b> calibre 300</td></tr>
      </tbody></table>
      <div class="lt-aviso">No mezclar con basura municipal. Cerrar bolsas y contenedores al 80 % y no volver a abrirlos.</div>
      ${pie('NOM-087-SEMARNAT-SSA1-2002')}</div>`,
    punzo: doble(etiqueta('Residuos peligrosos punzocortantes biológico-infecciosos', 'Contenedor rígido de polipropileno rojo', 'Llenar máximo al 80 % · No reencapuchar agujas · No reabrir')),
    roja: doble(etiqueta('Residuos peligrosos biológico-infecciosos', 'BOLSA ROJA · No anatómicos: gasas y algodones con sangre', 'Cerrar al 80 % · No reabrir · NOM-087-SEMARNAT-SSA1-2002')),
    amarilla: doble(etiqueta('Residuos peligrosos biológico-infecciosos', 'BOLSA AMARILLA · Patológicos: tejidos retirados en cirugía', 'Cerrar al 80 % · No reabrir · NOM-087-SEMARNAT-SSA1-2002')),
    privacidad: `<div class="lt nosplit">${banda(ic('escudo', 'ico-b'), 'Protección de datos personales', 'Aviso de privacidad simplificado')}
      <div class="lt-cajas dos">
        <div class="lt-caja"><div><b>Responsable</b><br>${esc(p.odontologo)}, con domicilio en ${esc(p.domicilio.replace(/\.\s*$/, ''))}.</div></div>
        <div class="lt-caja"><div><b>Datos que recabamos</b><br>Identificación y contacto, y datos <b>sensibles</b> de salud: antecedentes, alergias, medicamentos, radiografías y expediente clínico.</div></div>
        <div class="lt-caja"><div><b>Para qué los usamos</b><br>Atención odontológica, expediente clínico, recetas, presupuestos y citas. De forma adicional, recordatorios de revisión: puede negarse al firmar el aviso integral.</div></div>
        <div class="lt-caja"><div><b>Sus derechos</b><br>Puede solicitar acceso, rectificación, cancelación u oposición al tratamiento de sus datos en el consultorio.</div></div>
      </div>
      <div class="lt-aviso fuerte">Consulte el aviso de privacidad integral en recepción${p.web ? ` o en ${esc(p.web)}` : ''}.</div>
      ${pie('Ley Federal de Protección de Datos Personales en Posesión de los Particulares')}</div>`,
  }[clave];
  if (!t) { el.innerHTML = '<p class="card">Letrero no encontrado.</p>'; return; }
  el.innerHTML = `${volver('#/documentos', 'Documentos')}${barraImpresion()}<article class="doc docbn letrero">${t}</article>`;
  activarImpresion(el, { nombre: 'Letrero ' + (LETREROS[clave] || clave) });
}
