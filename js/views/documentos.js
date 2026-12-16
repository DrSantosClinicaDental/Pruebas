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
        <p>${quien} declaro que el ${esc(p.odontologo)}, cédula profesional ${esc(p.cedula)}, de ${esc(p.clinica)}, me explicó en lenguaje claro lo siguiente y que pude hacer todas mis preguntas:</p>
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

// ---------- Letreros ----------
async function letrero(el, clave, p) {
  const BIO = '<div class="bio">☣&#xFE0E;</div>';
  const t = {
    manos: `<h1 class="let-t">Lavado de manos</h1><p class="let-s">Antes y después de atender a cada paciente · 40 a 60 segundos</p>
      <ol class="let-pasos">${['Retire anillos, pulseras y reloj', 'Moje sus manos con agua', 'Aplique jabón antiséptico suficiente', 'Frote palma con palma', 'Palma sobre dorso, entrelazando los dedos; cambie de mano', 'Palma con palma, con los dedos entrelazados', 'Dorso de los dedos contra la palma opuesta', 'Pulgares con movimiento de rotación', 'Yemas de los dedos contra la palma, en círculos', 'Enjuague con agua corriente', 'Seque con toalla desechable', 'Cierre la llave con la misma toalla'].map(s => `<li>${s}</li>`).join('')}</ol>`,
    rayosx: `<div class="bio">☢&#xFE0E;</div><h1 class="let-t">Rayos X</h1><p class="let-g">Si está embarazada o cree estarlo,<br>avise al odontólogo antes de tomar radiografías.</p><p class="let-s">Durante la toma solo permanece el paciente en la unidad.</p>`,
    punzo: `${BIO}<h1 class="let-t">Residuos peligrosos punzocortantes biológico-infecciosos</h1><p class="let-s">Contenedor rígido rojo · Llenar máximo al 80 % · No reencapuchar agujas</p><p class="let-s">Fecha de apertura: ${L(40)} &nbsp; Fecha de cierre: ${L(40)}</p>`,
    roja: `${BIO}<h1 class="let-t">Residuos peligrosos biológico-infecciosos</h1><p class="let-g">BOLSA ROJA</p><p class="let-s">Gasas y algodones empapados o goteando sangre · Cerrar al 80 %</p>`,
    amarilla: `${BIO}<h1 class="let-t">Residuos peligrosos biológico-infecciosos</h1><p class="let-g">BOLSA AMARILLA · PATOLÓGICOS</p><p class="let-s">Tejidos retirados en cirugía · Cerrar al 80 %</p>`,
    areaRpbi: `${BIO}<h1 class="let-t">Almacenamiento temporal de RPBI</h1><p class="let-g">Acceso solo a personal autorizado</p><p class="let-s">Tiempo máximo de almacenamiento: 30 días · NOM-087-SEMARNAT-SSA1-2002</p>`,
    privacidad: `<h1 class="let-t">Aviso de privacidad simplificado</h1><div class="let-txt">
      <p><b>${esc(p.odontologo)}</b>, con domicilio en ${esc(p.domicilio)}, es responsable de sus datos personales.</p>
      <p>Recabamos datos de identificación y contacto y datos <b>sensibles</b> sobre su salud (antecedentes, alergias, medicamentos, radiografías y expediente clínico).</p>
      <p>Los usamos para brindarle atención odontológica, integrar su expediente clínico, emitir recetas y presupuestos y agendar sus citas. De forma adicional, para enviarle recordatorios de revisiones; puede negarse a esta finalidad al firmar el aviso integral.</p>
      <p>Consulte el aviso de privacidad integral en recepción${p.web ? ` o en ${esc(p.web)}` : ''}.</p></div>`,
  }[clave];
  if (!t) { el.innerHTML = '<p class="card">Letrero no encontrado.</p>'; return; }
  el.innerHTML = `${volver('#/documentos', 'Documentos')}${barraImpresion()}<article class="doc docbn letrero"><div class="let-caja">${t}<p class="let-pie">${esc(p.clinica)}</p></div></article>`;
  activarImpresion(el);
}
