// Registro que llena el propio paciente (pensado para el iPad del consultorio).
// Pide solo datos de identificación, motivo, higiene y hábitos; el interrogatorio
// clínico lo completa el odontólogo en la historia clínica.
import { get, put, uid, getConfig, siguienteFolio } from '../db.js';
import { esc, toast, edadAnios, nombreCompleto, volver, fmtFecha } from '../ui.js';
import { PERFIL_DEFAULT } from '../schemas.js';
import { AVISO_PRIVACIDAD } from '../docs-contenido.js';
import { ultimaHistoria } from './historia.js';

const KEY = 'registroPaciente';
const leer = () => JSON.parse(sessionStorage.getItem(KEY) || 'null');
const guardarSt = st => sessionStorage.setItem(KEY, JSON.stringify(st));

// Opciones: [valor que se guarda en la historia, texto que ve el paciente]
const MOTIVOS = ['Revisión y limpieza', 'Dolor', 'Caries o empaste roto', 'Me falta uno o más dientes', 'Brackets o alineadores',
  'Blanqueamiento o estética', 'Me sangran las encías', 'Muela del juicio', 'Prótesis o placa', 'Golpe o diente roto', 'Otro'];
const ULTIMA = ['Hace menos de 6 meses', 'Entre 6 meses y 1 año', 'Entre 1 y 2 años', 'Hace más de 2 años', 'Nunca he ido', 'No recuerdo'];
const CEPILLADO = [['Ocasional', 'No todos los días'], ['1 vez al día'], ['2 veces al día'], ['3 o más veces al día']];
const AUXILIARES = [['Hilo dental'], ['Enjuague', 'Enjuague bucal'], ['Cepillo interdental'], ['Irrigador', 'Irrigador de agua']];
const SENSIB = [['Frío'], ['Calor'], ['Dulce'], ['Al masticar']];
const DIETA = [['Balanceada'], ['Regular'], ['Alta en azúcares / refrescos', 'Muchos dulces o refrescos']];
const SALUD = [['Buena'], ['Regular'], ['Mala']];
const TABACO = [['No'], ['Sí', 'Sí, fumo'], ['Exfumador', 'Fumaba, ya no']];
const ALCOHOL = [['No'], ['Ocasional', 'Ocasionalmente'], ['Semanal', 'Cada semana'], ['Diario', 'Diario']];
const PARAF = [['Bruxismo / apretamiento', 'Aprieto o rechino los dientes'], ['Onicofagia', 'Me muerdo las uñas'], ['Morder objetos', 'Muerdo objetos (plumas, lápices)'],
  ['Respiración oral', 'Respiro por la boca'], ['Succión digital', 'Me chupo el dedo'], ['Interposición lingual', 'Empujo los dientes con la lengua'],
  ['Mordisqueo de labios o carrillos', 'Me muerdo labios o mejillas']];
const REFERIDO = ['Recomendación', 'Redes sociales', 'Google / Maps', 'Página web', 'Paso por el consultorio', 'Otro'];
const INFORMANTE = [['El propio paciente', 'Soy el paciente'], ['Madre / padre / tutor', 'Soy madre, padre o tutor del paciente'], ['Otro familiar', 'Soy otro familiar']];

const op = a => Array.isArray(a) ? a : [a];
const NINGUNO = '__ninguno';

// ---------- Pantalla para el odontólogo ----------
export async function inicio(el, pid) {
  const p = pid ? await get('pacientes', pid) : null;
  const pin = await getConfig('pinHash');
  el.innerHTML = `${volver(p ? `#/paciente/${pid}` : '#/')}
    <h1>Registro por el paciente</h1>
    <p class="sub">El paciente llena sus datos personales, motivo de consulta, higiene y hábitos, acepta el aviso de privacidad y firma. Después usted completa el interrogatorio clínico en la historia.</p>
    ${p ? `<div class="alert info">Actualizará los datos de <b>${esc(nombreCompleto(p))}</b> (${esc(p.folio)}).</div>` : ''}
    ${pin ? '' : '<div class="alert warn">Recomendación: active un PIN en <a href="#/perfil">Perfil y PIN</a>. Así, al terminar, la app se bloquea y el paciente no puede ver otros expedientes.</div>'}
    <div class="actions"><button class="btn primary" id="go">Entregar el iPad al paciente</button></div>`;
  el.querySelector('#go').addEventListener('click', async () => {
    let datos = {};
    if (p) {
      const hc = await ultimaHistoria(pid);
      datos = { ...pick(p, ['nombre', 'apellido1', 'apellido2', 'fechaNac', 'sexo', 'celular', 'correo', 'domicilio', 'tutor', 'emergNombre', 'emergTel', 'referido']) };
      Object.assign(datos, pick(hc?.data || {}, ['cepillado', 'auxiliares', 'sensibilidad', 'dieta', 'saludPercibida', 'estetica', 'tabaco', 'tabacoCant', 'vapeo', 'alcohol', 'otrasSust', 'parafunciones']));
    }
    guardarSt({ paso: 0, pid: pid || null, d: datos });
    location.hash = '#/registro/llenar';
  });
}
const pick = (o, ks) => Object.fromEntries(ks.filter(k => o[k] !== undefined && o[k] !== '').map(k => [k, o[k]]));

// ---------- Asistente para el paciente ----------
export async function llenar(el) {
  const st = leer();
  if (!st) { location.hash = '#/registro'; return; }
  const d = st.d;
  const perfil = { ...PERFIL_DEFAULT, ...(await getConfig('perfil', {})) };
  const menor = () => d.fechaNac && edadAnios(d.fechaNac) < 18;

  // Componentes
  const botones = (k, opciones, { multi = false, ninguno = '' } = {}) => {
    const sel = multi ? (d[k] || []) : d[k];
    const on = v => multi ? sel.includes(v) : sel === v;
    return `<div class="ops${multi ? ' multi' : ''}" data-k="${k}"${multi ? ' data-multi' : ''}>${opciones.map(o => { const [v, t] = op(o);
      return `<button type="button" class="op" data-v="${esc(v)}" aria-pressed="${on(v)}">${esc(t || v)}</button>`; }).join('')}
      ${ninguno ? `<button type="button" class="op" data-v="${NINGUNO}" aria-pressed="${multi && d[k + '_no'] ? 'true' : 'false'}">${esc(ninguno)}</button>` : ''}</div>`;
  };
  const campo = (k, label, { tipo = 'text', ph = '', req = false, modo = '', area = false, auto = '' } = {}) => `<label class="field kf"><span>${esc(label)}${req ? ' *' : ''}</span>
    ${area ? `<textarea data-f="${k}" rows="2" placeholder="${esc(ph)}">${esc(d[k] || '')}</textarea>`
      : `<input data-f="${k}" type="${tipo}" value="${esc(d[k] || '')}" placeholder="${esc(ph)}"${modo ? ` inputmode="${modo}"` : ''}${auto ? ` autocomplete="${auto}"` : ''}>`}</label>`;
  const preg = (t, extra = '') => `<h2 class="kq">${esc(t)}</h2>${extra ? `<p class="sub">${esc(extra)}</p>` : ''}`;
  const quien = () => d.informante && d.informante !== 'El propio paciente';

  const PASOS = [
    { t: 'Bienvenida', html: () => `<h1>Bienvenido(a) a ${esc(perfil.clinica)}</h1>
        <p class="kt">Le haremos unas preguntas sencillas antes de su consulta. Toma unos 5 minutos. Toque las opciones que correspondan.</p>
        ${preg('¿Quién llena este formulario?')}${botones('informante', INFORMANTE)}
        ${quien() ? campo('informanteNombre', 'Su nombre completo', { req: true, auto: 'name' }) : ''}`,
      ok: () => !d.informante ? 'Elija quién llena el formulario' : quien() && !d.informanteNombre ? 'Escriba su nombre' : '' },
    { t: 'Datos del paciente', html: () => `<h1>${quien() ? 'Datos del paciente' : 'Sus datos'}</h1>
        <div class="grid">${campo('nombre', 'Nombre(s)', { req: true, auto: 'given-name' })}${campo('apellido1', 'Primer apellido', { req: true, auto: 'family-name' })}
        ${campo('apellido2', 'Segundo apellido')}${campo('fechaNac', 'Fecha de nacimiento', { tipo: 'date', req: true })}</div>
        ${preg('Sexo')}${botones('sexo', ['Mujer', 'Hombre', ['Otro / prefiere no decir', 'Prefiero no decir']])}`,
      ok: () => !d.nombre || !d.apellido1 ? 'Escriba el nombre y el primer apellido' : !d.fechaNac ? 'Escriba la fecha de nacimiento'
        : d.fechaNac > new Date().toISOString().slice(0, 10) || d.fechaNac < '1900-01-01' ? 'Revise la fecha de nacimiento' : !d.sexo ? 'Elija una opción de sexo' : '' },
    { t: 'Contacto', html: () => `<h1>Datos de contacto</h1>
        <div class="grid">${campo('celular', 'Celular', { tipo: 'tel', modo: 'tel', req: true, auto: 'tel' })}${campo('correo', 'Correo electrónico (opcional)', { tipo: 'email', modo: 'email', auto: 'email' })}</div>
        ${campo('domicilio', 'Domicilio', { area: true, ph: 'Calle, número, colonia, C.P. y ciudad', req: true })}
        ${menor() ? campo('tutor', 'Nombre de la madre, padre o tutor', { req: true }) : ''}
        <div class="grid">${campo('emergNombre', 'Contacto de emergencia (nombre)')}${campo('emergTel', 'Teléfono de emergencia', { tipo: 'tel', modo: 'tel' })}</div>
        ${preg('¿Cómo nos conoció?')}${botones('referido', REFERIDO)}`,
      ok: () => (d.celular || '').replace(/\D/g, '').length < 10 ? 'Escriba un celular de 10 dígitos' : !d.domicilio ? 'Escriba el domicilio'
        : menor() && !d.tutor ? 'Escriba el nombre de la madre, padre o tutor' : d.correo && !/^\S+@\S+\.\S+$/.test(d.correo) ? 'Revise el correo' : '' },
    { t: 'Motivo', html: () => `<h1>¿Por qué nos visita?</h1>
        ${preg('Puede elegir varias opciones')}${botones('motivos', MOTIVOS, { multi: true })}
        ${campo('motivoTxt', 'Cuéntenos con sus palabras (opcional)', { area: true, ph: 'Por ejemplo: me duele una muela de abajo desde hace 3 días' })}
        ${preg('¿Cuándo fue su última visita al dentista?')}${botones('ultimaVisita', ULTIMA)}`,
      ok: () => !(d.motivos || []).length ? 'Elija al menos un motivo' : '' },
    { t: 'Higiene', html: () => `<h1>Cuidado de su boca</h1>
        ${preg('¿Cuántas veces se cepilla los dientes?')}${botones('cepillado', CEPILLADO)}
        ${preg('¿Qué más usa para limpiar su boca?', 'Puede elegir varias')}${botones('auxiliares', AUXILIARES, { multi: true, ninguno: 'Ninguno' })}
        ${preg('¿Siente molestia en los dientes con…?', 'Puede elegir varias')}${botones('sensibilidad', SENSIB, { multi: true, ninguno: 'No tengo molestias' })}
        ${preg('¿Cómo es su alimentación?')}${botones('dieta', DIETA)}
        ${preg('¿Cómo considera su salud en general?')}${botones('saludPercibida', SALUD)}
        ${preg('¿Le interesa mejorar la apariencia de sus dientes?')}${botones('estetica', ['Sí', 'No'])}`,
      ok: () => !d.cepillado ? 'Responda cuántas veces se cepilla' : '' },
    { t: 'Hábitos', html: () => `<h1>Hábitos</h1>
        ${preg('¿Fuma?')}${botones('tabaco', TABACO)}
        ${d.tabaco && d.tabaco !== 'No' ? campo('tabacoCant', '¿Cuántos cigarros al día y por cuántos años?', { ph: 'Por ejemplo: 5 al día, 10 años' }) : ''}
        ${preg('¿Usa vapeador o productos con nicotina?')}${botones('vapeo', ['No', 'Sí'])}
        ${preg('¿Toma bebidas alcohólicas?')}${botones('alcohol', ALCOHOL)}
        ${preg('¿Usa alguna otra sustancia?', 'Esta información es confidencial y ayuda a atenderle con seguridad.')}${botones('otrasOp', ['No', 'Sí', 'Prefiero no responder'])}
        ${d.otrasOp === 'Sí' ? campo('otrasTxt', '¿Cuál y con qué frecuencia?') : ''}
        ${preg('¿Tiene alguno de estos hábitos?', 'Puede elegir varios')}${botones('parafunciones', PARAF, { multi: true, ninguno: 'Ninguno' })}`,
      ok: () => !d.tabaco || !d.alcohol ? 'Responda si fuma y si toma bebidas alcohólicas' : '' },
    { t: 'Privacidad', html: () => { const av = AVISO_PRIVACIDAD(perfil); return `<h1>Aviso de privacidad</h1>
        <div class="aviso-box">${av.secciones.map(([h, t]) => `<p><b>${esc(h)}.</b> ${esc(t.replace(/ Si no desea estas finalidades, márquelo aquí: ☐ No acepto las finalidades adicionales\./, ''))}</p>`).join('')}</div>
        <button type="button" class="kchk" data-c="aviso" aria-pressed="${!!d.aviso}">He leído el aviso de privacidad. ${esc(av.consentimiento)}</button>
        <button type="button" class="kchk" data-c="noAdicionales" aria-pressed="${!!d.noAdicionales}">No acepto las finalidades adicionales (recordatorios e información de servicios)</button>
        <button type="button" class="kchk" data-c="veraz" aria-pressed="${!!d.veraz}">Declaro que los datos que proporcioné son verdaderos.</button>
        ${preg(quien() ? 'Firma de quien llena el formulario' : 'Su firma')}
        <div class="firma-box"><canvas id="firma"></canvas><button type="button" class="btn sm" id="borrarFirma">Borrar firma</button></div>`; },
      ok: () => !d.aviso ? 'Para continuar debe aceptar el aviso de privacidad' : !d.veraz ? 'Marque la declaración de que los datos son verdaderos' : !d.firma ? 'Firme con el dedo en el recuadro' : '' },
    { t: 'Revisar', html: () => `<h1>Revise sus respuestas</h1>
        <dl class="resumen">${resumen(d).map(([a, b, paso]) => `<div><dt>${esc(a)}</dt><dd>${esc(b) || '—'}</dd><button type="button" class="btn sm" data-ir="${paso}">Cambiar</button></div>`).join('')}</dl>`,
      ok: () => '' },
  ];

  const pintar = () => {
    guardarSt(st);
    const P = PASOS[st.paso];
    el.innerHTML = `<div class="kiosco-top"><div class="kprog"><span style="width:${Math.round((st.paso + 1) / PASOS.length * 100)}%"></span></div>
        <small>Paso ${st.paso + 1} de ${PASOS.length}</small><button type="button" class="klink" id="salir">Salir</button></div>
      <section class="kcard">${P.html()}</section>
      <div class="knav">${st.paso ? '<button type="button" class="btn kbtn" id="atras">‹ Anterior</button>' : '<span></span>'}
        <button type="button" class="btn primary kbtn" id="sig">${st.paso === PASOS.length - 1 ? 'Enviar' : 'Siguiente ›'}</button></div>`;
    wire();
    scrollTo(0, 0);
  };

  function wire() {
    el.querySelectorAll('.ops').forEach(g => g.addEventListener('click', e => {
      const b = e.target.closest('.op'); if (!b) return;
      const k = g.dataset.k, v = b.dataset.v;
      if (g.hasAttribute('data-multi')) {
        if (v === NINGUNO) { d[k] = []; d[k + '_no'] = !d[k + '_no']; }
        else { const s = new Set(d[k] || []); s.has(v) ? s.delete(v) : s.add(v); d[k] = [...s]; d[k + '_no'] = false; }
      } else d[k] = v;
      const repinta = ['informante', 'tabaco', 'otrasOp'].includes(k);
      if (repinta) { const y = scrollY; pintar(); scrollTo(0, y); return; }
      g.querySelectorAll('.op').forEach(x => x.setAttribute('aria-pressed', g.hasAttribute('data-multi')
        ? String(x.dataset.v === NINGUNO ? !!d[k + '_no'] : (d[k] || []).includes(x.dataset.v)) : String(x.dataset.v === d[k])));
      guardarSt(st);
    }));
    el.querySelectorAll('[data-f]').forEach(i => i.addEventListener('input', () => {
      d[i.dataset.f] = i.value; guardarSt(st);
    }));
    el.querySelectorAll('.kchk').forEach(b => b.addEventListener('click', () => { d[b.dataset.c] = !d[b.dataset.c]; b.setAttribute('aria-pressed', d[b.dataset.c]); guardarSt(st); }));
    el.querySelectorAll('[data-ir]').forEach(b => b.addEventListener('click', () => { st.paso = +b.dataset.ir; pintar(); }));
    const cv = el.querySelector('#firma'); if (cv) firma(cv);
    el.querySelector('#atras')?.addEventListener('click', () => { st.paso--; pintar(); });
    el.querySelector('#sig').addEventListener('click', async () => {
      el.querySelectorAll('[data-f]').forEach(i => { d[i.dataset.f] = i.value.trim(); });
      const err = PASOS[st.paso].ok();
      if (err) return toast(err, 'err');
      if (st.paso < PASOS.length - 1) { st.paso++; pintar(); return; }
      el.querySelector('#sig').disabled = true;
      try { await enviar(st); } catch (e) { el.querySelector('#sig').disabled = false; throw e; }
      sessionStorage.removeItem(KEY);
      sessionStorage.removeItem('desbloqueado'); // la siguiente persona necesita el PIN
      el.innerHTML = `<section class="kcard kfin"><h1>¡Gracias!</h1><p class="kt">Sus datos quedaron registrados. Por favor, entregue el iPad al personal del consultorio.</p>
        <button class="btn kbtn" id="fin">Entregar al doctor</button></section>`;
      el.querySelector('#fin').addEventListener('click', () => { location.hash = '#/pacientes'; });
    });
    el.querySelector('#salir').addEventListener('click', () => {
      if (!confirm('¿Salir del registro? Las respuestas no se guardarán.')) return;
      sessionStorage.removeItem(KEY); sessionStorage.removeItem('desbloqueado'); location.hash = '#/';
    });
  }

  function firma(cv) {
    const r = cv.getBoundingClientRect(), dpr = devicePixelRatio || 1;
    cv.width = r.width * dpr; cv.height = r.height * dpr;
    const c = cv.getContext('2d'); c.scale(dpr, dpr); c.lineWidth = 2.4; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = '#000';
    if (d.firma) { const im = new Image(); im.onload = () => c.drawImage(im, 0, 0, r.width, r.height); im.src = d.firma; }
    let dib = false;
    const pt = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    cv.addEventListener('pointerdown', e => { dib = true; cv.setPointerCapture(e.pointerId); c.beginPath(); c.moveTo(...pt(e)); e.preventDefault(); });
    cv.addEventListener('pointermove', e => { if (!dib) return; c.lineTo(...pt(e)); c.stroke(); e.preventDefault(); });
    const fin = () => { if (!dib) return; dib = false; d.firma = cv.toDataURL('image/png'); guardarSt(st); };
    cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin);
    el.querySelector('#borrarFirma').addEventListener('click', () => { c.clearRect(0, 0, cv.width, cv.height); d.firma = ''; guardarSt(st); });
  }
  pintar();
}

function resumen(d) {
  const lista = (k, ning) => d[k + '_no'] ? ning : (d[k] || []).join(', ');
  return [
    ['Llena el formulario', d.informante === 'El propio paciente' ? 'El paciente' : `${d.informante} · ${d.informanteNombre || ''}`, 0],
    ['Nombre', [d.nombre, d.apellido1, d.apellido2].filter(Boolean).join(' '), 1],
    ['Fecha de nacimiento', d.fechaNac ? fmtFecha(d.fechaNac) : '', 1], ['Sexo', d.sexo, 1],
    ['Celular', d.celular, 2], ['Correo', d.correo, 2], ['Domicilio', d.domicilio, 2], ['Madre, padre o tutor', d.tutor, 2],
    ['Contacto de emergencia', [d.emergNombre, d.emergTel].filter(Boolean).join(' · '), 2], ['Cómo nos conoció', d.referido, 2],
    ['Motivo de la visita', [(d.motivos || []).join(', '), d.motivoTxt].filter(Boolean).join('. '), 3], ['Última visita al dentista', d.ultimaVisita, 3],
    ['Cepillado', d.cepillado, 4], ['Además usa', lista('auxiliares', 'Ninguno'), 4], ['Molestia con', lista('sensibilidad', 'No tiene'), 4],
    ['Alimentación', d.dieta, 4], ['Salud en general', d.saludPercibida, 4], ['Interés estético', d.estetica, 4],
    ['Fuma', [d.tabaco, d.tabacoCant].filter(Boolean).join(' · '), 5], ['Vapeador', d.vapeo, 5], ['Alcohol', d.alcohol, 5],
    ['Otras sustancias', d.otrasOp === 'Sí' ? d.otrasTxt || 'Sí' : d.otrasOp, 5], ['Hábitos', lista('parafunciones', 'Ninguno'), 5],
    ['Aviso de privacidad', d.aviso ? 'Aceptado' + (d.noAdicionales ? ' (sin finalidades adicionales)' : '') : '', 6],
  ];
}

async function enviar(st) {
  const d = st.d, ahora = new Date().toISOString();
  const ficha = pick(d, ['nombre', 'apellido1', 'apellido2', 'fechaNac', 'sexo', 'celular', 'correo', 'domicilio', 'tutor', 'emergNombre', 'emergTel', 'referido']);
  for (const k of ['nombre', 'apellido1', 'apellido2']) if (ficha[k]) ficha[k] = ficha[k].replace(/\s+/g, ' ').trim();
  const registro = { fecha: ahora, informante: d.informante, informanteNombre: d.informanteNombre || '', avisoAceptado: true, finalidadesAdicionales: !d.noAdicionales, firma: d.firma };
  let p = st.pid ? await get('pacientes', st.pid) : null;
  p = p ? { ...p, ...ficha, actualizado: ahora, registro } : { id: uid(), folio: await siguienteFolio(), creado: ahora, actualizado: ahora, ...ficha, registro };
  await put('pacientes', p);

  const motivo = [(d.motivos || []).join(', '), d.motivoTxt].filter(Boolean).join('. ');
  const hcDatos = {
    motivo, ultimaVisita: d.ultimaVisita || '',
    cepillado: d.cepillado, auxiliares: d.auxiliares || [], sensibilidad: d.sensibilidad || [], dieta: d.dieta || '', saludPercibida: d.saludPercibida || '', estetica: d.estetica || '',
    tabaco: d.tabaco, tabacoCant: d.tabaco !== 'No' ? d.tabacoCant || '' : '', vapeo: d.vapeo || '', alcohol: d.alcohol,
    otrasSust: d.otrasOp === 'Sí' ? d.otrasTxt || 'Sí' : d.otrasOp === 'No' ? 'Niega' : d.otrasOp === 'Prefiero no responder' ? 'Prefiere no responder' : '',
    parafunciones: d.parafunciones || [],
    informante: d.informante, informanteNombre: d.informanteNombre || '', declaracion: !!d.veraz,
  };
  const prev = await ultimaHistoria(p.id);
  await put('historias', { id: uid(), pacienteId: p.id, version: (prev?.version || 0) + 1, fecha: ahora, especialidades: prev?.especialidades || [],
    data: { ...(prev?.data || {}), ...hcDatos }, elaboro: '', cedula: '', porPaciente: true });
}
