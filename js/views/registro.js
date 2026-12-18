// Registro que llena el propio paciente (pensado para el iPad del consultorio).
// Pide solo datos de identificación, motivo, higiene y hábitos; el interrogatorio
// clínico lo completa el odontólogo en la historia clínica.
import { get, put, uid, getConfig, siguienteFolio } from '../db.js';
import { esc, toast, edadAnios, nombreCompleto, volver, fmtFecha } from '../ui.js';
import { PERFIL_DEFAULT } from '../schemas.js';
import { AVISO_PRIVACIDAD, AVISO_EN } from '../docs-contenido.js';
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

// Inglés para pacientes estadounidenses: solo cambia lo que VE el paciente; los valores
// se guardan en español para que la historia y su impresión salgan en español.
const EN = {
  'Revisión y limpieza': 'Checkup and cleaning', 'Dolor': 'Pain', 'Caries o empaste roto': 'Cavity or broken filling', 'Me falta uno o más dientes': 'Missing one or more teeth',
  'Brackets o alineadores': 'Braces or aligners', 'Blanqueamiento o estética': 'Whitening or cosmetic work', 'Me sangran las encías': 'My gums bleed', 'Muela del juicio': 'Wisdom tooth',
  'Prótesis o placa': 'Denture or partial denture', 'Golpe o diente roto': 'Injury or broken tooth', 'Otro': 'Other',
  'Hace menos de 6 meses': 'Less than 6 months ago', 'Entre 6 meses y 1 año': '6 months to 1 year ago', 'Entre 1 y 2 años': '1 to 2 years ago', 'Hace más de 2 años': 'More than 2 years ago', 'Nunca he ido': 'Never', 'No recuerdo': "I don't remember",
  'No todos los días': 'Not every day', '1 vez al día': 'Once a day', '2 veces al día': 'Twice a day', '3 o más veces al día': '3 or more times a day',
  'Hilo dental': 'Floss', 'Enjuague bucal': 'Mouthwash', 'Cepillo interdental': 'Interdental brush', 'Irrigador de agua': 'Water flosser',
  'Frío': 'Cold', 'Calor': 'Heat', 'Dulce': 'Sweets', 'Al masticar': 'Chewing',
  'Balanceada': 'Balanced', 'Regular': 'Fair', 'Muchos dulces o refrescos': 'Lots of sweets or sodas', 'Buena': 'Good', 'Mala': 'Poor',
  'No': 'No', 'Sí': 'Yes', 'Sí, fumo': 'Yes, I smoke', 'Fumaba, ya no': 'I used to smoke', 'Ocasionalmente': 'Occasionally', 'Cada semana': 'Every week', 'Diario': 'Every day',
  'Aprieto o rechino los dientes': 'I clench or grind my teeth', 'Me muerdo las uñas': 'I bite my nails', 'Muerdo objetos (plumas, lápices)': 'I chew on objects (pens, pencils)',
  'Respiro por la boca': 'I breathe through my mouth', 'Me chupo el dedo': 'I suck my thumb or fingers', 'Empujo los dientes con la lengua': 'I push my teeth with my tongue', 'Me muerdo labios o mejillas': 'I bite my lips or cheeks',
  'Recomendación': 'Someone recommended you', 'Redes sociales': 'Social media', 'Google / Maps': 'Google / Maps', 'Página web': 'Website', 'Paso por el consultorio': 'I walked or drove by',
  'Soy el paciente': 'I am the patient', 'Soy madre, padre o tutor del paciente': "I am the patient's parent or guardian", 'Soy otro familiar': 'I am another relative',
  'Mujer': 'Female', 'Hombre': 'Male', 'Prefiero no decir': 'Prefer not to say', 'Ninguno': 'None', 'No tengo molestias': 'No sensitivity', 'Prefiero no responder': 'Prefer not to answer',
  '¿Quién llena este formulario?': 'Who is filling out this form?', 'Su nombre completo': 'Your full name',
  'Datos del paciente': 'Patient information', 'Sus datos': 'Your information', 'Nombre(s)': 'First name', 'Primer apellido': 'Last name', 'Segundo apellido': 'Second last name (if any)',
  'Fecha de nacimiento': 'Date of birth', 'Sexo': 'Sex', 'Datos de contacto': 'Contact information', 'Celular': 'Cell phone', 'Correo electrónico (opcional)': 'Email (optional)',
  'Domicilio': 'Home address', 'Calle, número, colonia, C.P. y ciudad': 'Street, number, city, state and ZIP code', 'Nombre de la madre, padre o tutor': "Parent or guardian's full name",
  'Contacto de emergencia (nombre)': 'Emergency contact (name)', 'Teléfono de emergencia': 'Emergency contact phone', '¿Cómo nos conoció?': 'How did you hear about us?',
  '¿Por qué nos visita?': 'Why are you visiting us?', 'Puede elegir varias opciones': 'You can choose more than one', 'Cuéntenos con sus palabras (opcional)': 'Tell us in your own words (optional)',
  'Por ejemplo: me duele una muela de abajo desde hace 3 días': 'For example: a lower back tooth has hurt for 3 days', '¿Cuándo fue su última visita al dentista?': 'When was your last dental visit?',
  'Cuidado de su boca': 'Caring for your mouth', '¿Cuántas veces se cepilla los dientes?': 'How often do you brush your teeth?', '¿Qué más usa para limpiar su boca?': 'What else do you use to clean your mouth?',
  'Puede elegir varias': 'You can choose more than one', 'Puede elegir varios': 'You can choose more than one', '¿Siente molestia en los dientes con…?': 'Do your teeth feel sensitive to…?',
  '¿Cómo es su alimentación?': 'How would you describe your diet?', '¿Cómo considera su salud en general?': 'How would you rate your general health?', '¿Le interesa mejorar la apariencia de sus dientes?': 'Would you like to improve how your teeth look?',
  'Hábitos': 'Habits', '¿Fuma?': 'Do you smoke?', '¿Cuántos cigarros al día y por cuántos años?': 'How many cigarettes a day, and for how many years?', 'Por ejemplo: 5 al día, 10 años': 'For example: 5 a day, for 10 years',
  '¿Usa vapeador o productos con nicotina?': 'Do you vape or use other nicotine products?', '¿Toma bebidas alcohólicas?': 'Do you drink alcohol?', '¿Usa alguna otra sustancia?': 'Do you use any other substances?',
  'Esta información es confidencial y ayuda a atenderle con seguridad.': 'This information is confidential and helps us treat you safely.', '¿Cuál y con qué frecuencia?': 'Which one, and how often?',
  '¿Tiene alguno de estos hábitos?': 'Do you have any of these habits?', 'Aviso de privacidad': 'Privacy notice',
  'No acepto las finalidades adicionales (recordatorios e información de servicios)': 'I do not accept the additional purposes (reminders and information about our services)',
  'Declaro que los datos que proporcioné son verdaderos.': 'I declare that the information I provided is true.', 'Firma de quien llena el formulario': 'Signature of the person filling out this form',
  'Su firma': 'Your signature', 'Borrar firma': 'Clear signature', 'Revise sus respuestas': 'Please review your answers', 'Cambiar': 'Edit',
  'Paso': 'Step', 'de': 'of', 'Salir': 'Exit', '‹ Anterior': '‹ Back', 'Siguiente ›': 'Next ›', 'Enviar': 'Submit',
  '¡Gracias!': 'Thank you!', 'Sus datos quedaron registrados. Por favor, entregue el iPad al personal del consultorio.': 'Your information has been saved. Please hand the iPad back to our staff.', 'Entregar al doctor': 'Hand to the doctor',
  '¿Salir del registro? Las respuestas no se guardarán.': 'Exit the form? Your answers will not be saved.',
  'Elija quién llena el formulario': 'Choose who is filling out the form', 'Escriba su nombre': 'Please enter your name', 'Escriba el nombre y el primer apellido': 'Please enter the first and last name',
  'Escriba la fecha de nacimiento': 'Please enter the date of birth', 'Revise la fecha de nacimiento': 'Please check the date of birth', 'Elija una opción de sexo': 'Please choose an option for sex',
  'Escriba un celular de 10 dígitos': 'Please enter a 10-digit cell phone number', 'Escriba el domicilio': 'Please enter the home address', 'Escriba el nombre de la madre, padre o tutor': "Please enter the parent or guardian's name",
  'Revise el correo': 'Please check the email address', 'Elija al menos un motivo': 'Please choose at least one reason', 'Responda cuántas veces se cepilla': 'Please answer how often you brush',
  'Responda si fuma y si toma bebidas alcohólicas': 'Please answer whether you smoke and whether you drink alcohol', 'Para continuar debe aceptar el aviso de privacidad': 'To continue, you must accept the privacy notice',
  'Marque la declaración de que los datos son verdaderos': 'Please check the statement that your information is true', 'Firme con el dedo en el recuadro': 'Please sign with your finger in the box',
  'Llena el formulario': 'Filled out by', 'El paciente': 'The patient', 'Nombre': 'Name', 'Correo': 'Email', 'Madre, padre o tutor': 'Parent or guardian', 'Contacto de emergencia': 'Emergency contact',
  'Cómo nos conoció': 'How you heard about us', 'Motivo de la visita': 'Reason for visit', 'Última visita al dentista': 'Last dental visit', 'Cepillado': 'Brushing', 'Además usa': 'Also uses',
  'Molestia con': 'Sensitive to', 'No tiene': 'None', 'Alimentación': 'Diet', 'Salud en general': 'General health', 'Interés estético': 'Interest in cosmetic work', 'Fuma': 'Smokes',
  'Vapeador': 'Vapes', 'Alcohol': 'Alcohol', 'Otras sustancias': 'Other substances', 'Aceptado': 'Accepted', ' (sin finalidades adicionales)': ' (without additional purposes)',
  'Madre / padre / tutor': 'Parent or guardian', 'Otro familiar': 'Another relative', 'Exfumador': 'Former smoker', 'Ocasional': 'Occasionally', 'Semanal': 'Every week',
  'Bruxismo / apretamiento': 'I clench or grind my teeth', 'Onicofagia': 'I bite my nails', 'Morder objetos': 'I chew on objects (pens, pencils)', 'Respiración oral': 'I breathe through my mouth',
  'Succión digital': 'I suck my thumb or fingers', 'Interposición lingual': 'I push my teeth with my tongue', 'Mordisqueo de labios o carrillos': 'I bite my lips or cheeks',
  'Alta en azúcares / refrescos': 'Lots of sweets or sodas', 'Otro / prefiere no decir': 'Prefer not to say', 'Enjuague': 'Mouthwash', 'Irrigador': 'Water flosser',
};
let LANG = 'es';
const T = s => (LANG === 'en' && EN[s] !== undefined ? EN[s] : s);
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
      return `<button type="button" class="op" data-v="${esc(v)}" aria-pressed="${on(v)}">${esc(T(t || v))}</button>`; }).join('')}
      ${ninguno ? `<button type="button" class="op" data-v="${NINGUNO}" aria-pressed="${multi && d[k + '_no'] ? 'true' : 'false'}">${esc(T(ninguno))}</button>` : ''}</div>`;
  };
  const campo = (k, label, { tipo = 'text', ph = '', req = false, modo = '', area = false, auto = '' } = {}) => `<label class="field kf"><span>${esc(T(label))}${req ? ' *' : ''}</span>
    ${area ? `<textarea data-f="${k}" rows="2" placeholder="${esc(T(ph))}">${esc(d[k] || '')}</textarea>`
      : `<input data-f="${k}" type="${tipo}" value="${esc(d[k] || '')}" placeholder="${esc(T(ph))}"${modo ? ` inputmode="${modo}"` : ''}${auto ? ` autocomplete="${auto}"` : ''}>`}</label>`;
  const preg = (t, extra = '') => `<h2 class="kq">${esc(T(t))}</h2>${extra ? `<p class="sub">${esc(T(extra))}</p>` : ''}`;
  const quien = () => d.informante && d.informante !== 'El propio paciente';

  const PASOS = [
    { t: 'Bienvenida', html: () => `<h1>${perfil.clinica ? `${LANG === 'en' ? 'Welcome to' : 'Bienvenido(a) a'} ${esc(perfil.clinica)}` : (LANG === 'en' ? 'Welcome' : 'Bienvenido(a)')}</h1>
        <p class="kt">${LANG === 'en' ? 'We will ask you a few simple questions before your appointment. It takes about 5 minutes. Tap the options that apply to you.' : 'Le haremos unas preguntas sencillas antes de su consulta. Toma unos 5 minutos. Toque las opciones que correspondan.'}</p>
        ${preg('¿Quién llena este formulario?')}${botones('informante', INFORMANTE)}
        ${quien() ? campo('informanteNombre', 'Su nombre completo', { req: true, auto: 'name' }) : ''}`,
      ok: () => !d.informante ? 'Elija quién llena el formulario' : quien() && !d.informanteNombre ? 'Escriba su nombre' : '' },
    { t: 'Datos del paciente', html: () => `<h1>${T(quien() ? 'Datos del paciente' : 'Sus datos')}</h1>
        <div class="grid">${campo('nombre', 'Nombre(s)', { req: true, auto: 'given-name' })}${campo('apellido1', 'Primer apellido', { req: true, auto: 'family-name' })}
        ${campo('apellido2', 'Segundo apellido')}${campo('fechaNac', 'Fecha de nacimiento', { tipo: 'date', req: true })}</div>
        ${preg('Sexo')}${botones('sexo', ['Mujer', 'Hombre', ['Otro / prefiere no decir', 'Prefiero no decir']])}`,
      ok: () => !d.nombre || !d.apellido1 ? 'Escriba el nombre y el primer apellido' : !d.fechaNac ? 'Escriba la fecha de nacimiento'
        : d.fechaNac > new Date().toISOString().slice(0, 10) || d.fechaNac < '1900-01-01' ? 'Revise la fecha de nacimiento' : !d.sexo ? 'Elija una opción de sexo' : '' },
    { t: 'Contacto', html: () => `<h1>${T('Datos de contacto')}</h1>
        <div class="grid">${campo('celular', 'Celular', { tipo: 'tel', modo: 'tel', req: true, auto: 'tel' })}${campo('correo', 'Correo electrónico (opcional)', { tipo: 'email', modo: 'email', auto: 'email' })}</div>
        ${campo('domicilio', 'Domicilio', { area: true, ph: 'Calle, número, colonia, C.P. y ciudad', req: true })}
        ${menor() ? campo('tutor', 'Nombre de la madre, padre o tutor', { req: true }) : ''}
        <div class="grid">${campo('emergNombre', 'Contacto de emergencia (nombre)')}${campo('emergTel', 'Teléfono de emergencia', { tipo: 'tel', modo: 'tel' })}</div>
        ${preg('¿Cómo nos conoció?')}${botones('referido', REFERIDO)}`,
      ok: () => (d.celular || '').replace(/\D/g, '').length < 10 ? 'Escriba un celular de 10 dígitos' : !d.domicilio ? 'Escriba el domicilio'
        : menor() && !d.tutor ? 'Escriba el nombre de la madre, padre o tutor' : d.correo && !/^\S+@\S+\.\S+$/.test(d.correo) ? 'Revise el correo' : '' },
    { t: 'Motivo', html: () => `<h1>${T('¿Por qué nos visita?')}</h1>
        ${preg('Puede elegir varias opciones')}${botones('motivos', MOTIVOS, { multi: true })}
        ${campo('motivoTxt', 'Cuéntenos con sus palabras (opcional)', { area: true, ph: 'Por ejemplo: me duele una muela de abajo desde hace 3 días' })}
        ${preg('¿Cuándo fue su última visita al dentista?')}${botones('ultimaVisita', ULTIMA)}`,
      ok: () => !(d.motivos || []).length ? 'Elija al menos un motivo' : '' },
    { t: 'Higiene', html: () => `<h1>${T('Cuidado de su boca')}</h1>
        ${preg('¿Cuántas veces se cepilla los dientes?')}${botones('cepillado', CEPILLADO)}
        ${preg('¿Qué más usa para limpiar su boca?', 'Puede elegir varias')}${botones('auxiliares', AUXILIARES, { multi: true, ninguno: 'Ninguno' })}
        ${preg('¿Siente molestia en los dientes con…?', 'Puede elegir varias')}${botones('sensibilidad', SENSIB, { multi: true, ninguno: 'No tengo molestias' })}
        ${preg('¿Cómo es su alimentación?')}${botones('dieta', DIETA)}
        ${preg('¿Cómo considera su salud en general?')}${botones('saludPercibida', SALUD)}
        ${preg('¿Le interesa mejorar la apariencia de sus dientes?')}${botones('estetica', ['Sí', 'No'])}`,
      ok: () => !d.cepillado ? 'Responda cuántas veces se cepilla' : '' },
    { t: 'Hábitos', html: () => `<h1>${T('Hábitos')}</h1>
        ${preg('¿Fuma?')}${botones('tabaco', TABACO)}
        ${d.tabaco && d.tabaco !== 'No' ? campo('tabacoCant', '¿Cuántos cigarros al día y por cuántos años?', { ph: 'Por ejemplo: 5 al día, 10 años' }) : ''}
        ${preg('¿Usa vapeador o productos con nicotina?')}${botones('vapeo', ['No', 'Sí'])}
        ${preg('¿Toma bebidas alcohólicas?')}${botones('alcohol', ALCOHOL)}
        ${preg('¿Usa alguna otra sustancia?', 'Esta información es confidencial y ayuda a atenderle con seguridad.')}${botones('otrasOp', ['No', 'Sí', 'Prefiero no responder'])}
        ${d.otrasOp === 'Sí' ? campo('otrasTxt', '¿Cuál y con qué frecuencia?') : ''}
        ${preg('¿Tiene alguno de estos hábitos?', 'Puede elegir varios')}${botones('parafunciones', PARAF, { multi: true, ninguno: 'Ninguno' })}`,
      ok: () => !d.tabaco || !d.alcohol ? 'Responda si fuma y si toma bebidas alcohólicas' : '' },
    { t: 'Privacidad', html: () => { const av = LANG === 'en' ? AVISO_EN(perfil) : AVISO_PRIVACIDAD(perfil); return `<h1>${T('Aviso de privacidad')}</h1>${LANG === 'en' ? '<p class="sub">Courtesy English translation of our privacy notice (Aviso de privacidad integral).</p>' : ''}
        <div class="aviso-box">${av.secciones.map(([h, t]) => `<p><b>${esc(h)}.</b> ${esc(t.replace(/ Si no desea estas finalidades, márquelo aquí: ☐ No acepto las finalidades adicionales\./, ''))}</p>`).join('')}</div>
        <button type="button" class="kchk" data-c="aviso" aria-pressed="${!!d.aviso}">${LANG === 'en' ? 'I have read the privacy notice.' : 'He leído el aviso de privacidad.'} ${esc(av.consentimiento)}</button>
        <button type="button" class="kchk" data-c="noAdicionales" aria-pressed="${!!d.noAdicionales}">${T('No acepto las finalidades adicionales (recordatorios e información de servicios)')}</button>
        <button type="button" class="kchk" data-c="veraz" aria-pressed="${!!d.veraz}">${T('Declaro que los datos que proporcioné son verdaderos.')}</button>
        ${preg(quien() ? 'Firma de quien llena el formulario' : 'Su firma')}
        <div class="firma-box"><canvas id="firma"></canvas><button type="button" class="btn sm" id="borrarFirma">${T('Borrar firma')}</button></div>`; },
      ok: () => !d.aviso ? 'Para continuar debe aceptar el aviso de privacidad' : !d.veraz ? 'Marque la declaración de que los datos son verdaderos' : !d.firma ? 'Firme con el dedo en el recuadro' : '' },
    { t: 'Revisar', html: () => `<h1>${T('Revise sus respuestas')}</h1>
        <dl class="resumen">${resumen(d).map(([a, b, paso]) => `<div><dt>${esc(T(a))}</dt><dd>${esc(b) || '—'}</dd><button type="button" class="btn sm" data-ir="${paso}">${T('Cambiar')}</button></div>`).join('')}</dl>`,
      ok: () => '' },
  ];

  const pintar = () => {
    LANG = st.lang || 'es'; document.documentElement.lang = LANG;
    guardarSt(st);
    const P = PASOS[st.paso];
    el.innerHTML = `<div class="kiosco-top"><div class="kprog"><span style="width:${Math.round((st.paso + 1) / PASOS.length * 100)}%"></span></div>
        <small>${T('Paso')} ${st.paso + 1} ${T('de')} ${PASOS.length}</small><button type="button" class="klang" id="lang">${LANG === 'en' ? 'Español' : 'English'}</button><button type="button" class="klink" id="salir">${T('Salir')}</button></div>
      <section class="kcard">${P.html()}</section>
      <div class="knav">${st.paso ? `<button type="button" class="btn kbtn" id="atras">${T('‹ Anterior')}</button>` : '<span></span>'}
        <button type="button" class="btn primary kbtn" id="sig">${T(st.paso === PASOS.length - 1 ? 'Enviar' : 'Siguiente ›')}</button></div>`;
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
      if (err) return toast(T(err), 'err');
      if (st.paso < PASOS.length - 1) { st.paso++; pintar(); return; }
      el.querySelector('#sig').disabled = true;
      try { await enviar(st); } catch (e) { el.querySelector('#sig').disabled = false; throw e; }
      sessionStorage.removeItem(KEY);
      sessionStorage.removeItem('desbloqueado'); // la siguiente persona necesita el PIN
      el.innerHTML = `<section class="kcard kfin"><h1>${T('¡Gracias!')}</h1><p class="kt">${T('Sus datos quedaron registrados. Por favor, entregue el iPad al personal del consultorio.')}</p>
        <button class="btn kbtn" id="fin">${T('Entregar al doctor')}</button></section>`;
      el.querySelector('#fin').addEventListener('click', () => { document.documentElement.lang = 'es'; LANG = 'es'; location.hash = '#/pacientes'; });
    });
    el.querySelector('#lang').addEventListener('click', () => {
      el.querySelectorAll('[data-f]').forEach(i => { d[i.dataset.f] = i.value; });
      st.lang = LANG === 'en' ? 'es' : 'en'; const y = scrollY; pintar(); scrollTo(0, y);
    });
    el.querySelector('#salir').addEventListener('click', () => {
      if (!confirm(T('¿Salir del registro? Las respuestas no se guardarán.'))) return;
      sessionStorage.removeItem(KEY); sessionStorage.removeItem('desbloqueado'); document.documentElement.lang = 'es'; location.hash = '#/';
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
  const lista = (k, ning) => d[k + '_no'] ? T(ning) : (d[k] || []).map(T).join(', ');
  const fecha = f => !f ? '' : LANG === 'en' ? new Date(f + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : fmtFecha(f);
  return [
    ['Llena el formulario', d.informante === 'El propio paciente' ? T('El paciente') : `${T(d.informante)} · ${d.informanteNombre || ''}`, 0],
    ['Nombre', [d.nombre, d.apellido1, d.apellido2].filter(Boolean).join(' '), 1],
    ['Fecha de nacimiento', fecha(d.fechaNac), 1], ['Sexo', T(d.sexo === 'Otro / prefiere no decir' ? 'Prefiero no decir' : d.sexo || ''), 1],
    ['Celular', d.celular, 2], ['Correo', d.correo, 2], ['Domicilio', d.domicilio, 2], ['Madre, padre o tutor', d.tutor, 2],
    ['Contacto de emergencia', [d.emergNombre, d.emergTel].filter(Boolean).join(' · '), 2], ['Cómo nos conoció', T(d.referido || ''), 2],
    ['Motivo de la visita', [(d.motivos || []).map(T).join(', '), d.motivoTxt].filter(Boolean).join('. '), 3], ['Última visita al dentista', T(d.ultimaVisita || ''), 3],
    ['Cepillado', T(d.cepillado === 'Ocasional' ? 'No todos los días' : d.cepillado || ''), 4], ['Además usa', lista('auxiliares', 'Ninguno'), 4], ['Molestia con', lista('sensibilidad', 'No tiene'), 4],
    ['Alimentación', T(d.dieta || ''), 4], ['Salud en general', T(d.saludPercibida || ''), 4], ['Interés estético', T(d.estetica || ''), 4],
    ['Fuma', [T(d.tabaco || ''), d.tabacoCant].filter(Boolean).join(' · '), 5], ['Vapeador', T(d.vapeo || ''), 5], ['Alcohol', T(d.alcohol || ''), 5],
    ['Otras sustancias', d.otrasOp === 'Sí' ? d.otrasTxt || T('Sí') : T(d.otrasOp || ''), 5], ['Hábitos', lista('parafunciones', 'Ninguno'), 5],
    ['Aviso de privacidad', d.aviso ? T('Aceptado') + (d.noAdicionales ? T(' (sin finalidades adicionales)') : '') : '', 6],
  ];
}

async function enviar(st) {
  const d = st.d, ahora = new Date().toISOString();
  const ficha = pick(d, ['nombre', 'apellido1', 'apellido2', 'fechaNac', 'sexo', 'celular', 'correo', 'domicilio', 'tutor', 'emergNombre', 'emergTel', 'referido']);
  for (const k of ['nombre', 'apellido1', 'apellido2']) if (ficha[k]) ficha[k] = ficha[k].replace(/\s+/g, ' ').trim();
  const registro = { fecha: ahora, idioma: st.lang || 'es', informante: d.informante, informanteNombre: d.informanteNombre || '', avisoAceptado: true, finalidadesAdicionales: !d.noAdicionales, firma: d.firma };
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
