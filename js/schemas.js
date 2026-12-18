// Plantillas declarativas. Para agregar o cambiar un apartado se edita este
// archivo; no hace falta tocar las pantallas.
// Tipos de campo: text, number, date, tel, email, textarea, select, check,
// checks (varias opciones), matrix (filas x columnas), yesnolist (Sí/No + detalle), calc.

import { USUARIOS, usuarioActivo } from './usuarios.js';
// Datos por omisión del perfil = los del usuario que entró (cada uno puede editarlos en Perfil).
export const PERFIL_DEFAULT = { ...(usuarioActivo() || USUARIOS[0]).perfil };

export const PERFIL_SCHEMA = [{
  id: 'perfil', titulo: 'Datos profesionales y del establecimiento',
  nota: 'Aparecen en el encabezado de recetas, historias y documentos impresos.',
  campos: [
    { id: 'clinica', label: 'Nombre del establecimiento', tipo: 'text', ancho: 'full' },
    { id: 'odontologo', label: 'Nombre del odontólogo (como aparece en la cédula)', tipo: 'text', ancho: 'full' },
    { id: 'titulo', label: 'Título profesional', tipo: 'text' },
    { id: 'institucion', label: 'Institución que expidió el título', tipo: 'text' },
    { id: 'cedula', label: 'Cédula profesional', tipo: 'text' },
    { id: 'especialidad', label: 'Especialidad (si aplica)', tipo: 'text' },
    { id: 'cedulaEsp', label: 'Cédula de especialidad (si aplica)', tipo: 'text' },
    { id: 'domicilio', label: 'Domicilio completo del consultorio', tipo: 'textarea', ancho: 'full' },
    { id: 'telefono', label: 'Teléfono del consultorio', tipo: 'tel' },
    { id: 'correo', label: 'Correo', tipo: 'email' },
    { id: 'web', label: 'Página web', tipo: 'text' },
    { id: 'responsableSanitario', label: 'Responsable sanitario', tipo: 'text' },
    { id: 'avisoFuncionamiento', label: 'Núm. de aviso de funcionamiento / licencia', tipo: 'text' },
  ],
}];

export const PACIENTE_SCHEMA = [{
  id: 'ficha', titulo: 'Ficha de identificación',
  campos: [
    { id: 'nombre', label: 'Nombre(s) *', tipo: 'text', req: true },
    { id: 'apellido1', label: 'Primer apellido *', tipo: 'text', req: true },
    { id: 'apellido2', label: 'Segundo apellido', tipo: 'text' },
    { id: 'fechaNac', label: 'Fecha de nacimiento *', tipo: 'date', req: true },
    { id: 'sexo', label: 'Sexo', tipo: 'select', opciones: ['Mujer', 'Hombre', 'Otro / prefiere no decir'] },
    { id: 'curp', label: 'CURP', tipo: 'text', mayus: true },
    { id: 'estadoCivil', label: 'Estado civil', tipo: 'select', opciones: ['Soltero(a)', 'Casado(a)', 'Unión libre', 'Divorciado(a)', 'Viudo(a)'] },
    { id: 'ocupacion', label: 'Ocupación', tipo: 'text' },
    { id: 'escolaridad', label: 'Escolaridad', tipo: 'select', opciones: ['Ninguna', 'Primaria', 'Secundaria', 'Bachillerato', 'Licenciatura', 'Posgrado'] },
    { id: 'tipoSangre', label: 'Grupo y Rh', tipo: 'select', opciones: ['Desconoce', 'O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'] },
    { id: 'celular', label: 'Celular', tipo: 'tel' },
    { id: 'correo', label: 'Correo', tipo: 'email' },
    { id: 'domicilio', label: 'Domicilio', tipo: 'textarea', ancho: 'full' },
    { id: 'tutor', label: 'Padre, madre o tutor (menores o personas bajo tutela)', tipo: 'text', ancho: 'full' },
    { id: 'emergNombre', label: 'Contacto de emergencia', tipo: 'text' },
    { id: 'emergTel', label: 'Teléfono de emergencia', tipo: 'tel' },
    { id: 'referido', label: '¿Cómo llegó a la clínica?', tipo: 'select', opciones: ['Recomendación', 'Redes sociales', 'Google / Maps', 'Página web', 'Paso por el consultorio', 'Otro'] },
  ],
}];

const AHF_FILAS = ['Diabetes', 'Hipertensión arterial', 'Cardiopatías', 'Cáncer', 'Epilepsia / convulsiones', 'Malformaciones congénitas', 'Enfermedad renal', 'Enfermedad hepática', 'Trastornos de coagulación', 'Enfermedad autoinmune / artritis', 'Padecimientos mentales'];
const AHF_COLS = ['Madre', 'Padre', 'Hermanos', 'Abuelos mat.', 'Abuelos pat.', 'Otros'];

export const HC_GENERAL = [
  { id: 'motivo', titulo: 'Motivo de consulta y padecimiento actual', campos: [
    { id: 'motivo', label: 'Motivo de consulta', tipo: 'textarea', ph: 'Con las palabras del paciente' },
    { id: 'padecimiento', label: 'Padecimiento actual', tipo: 'textarea', filas: 3, ph: 'Inicio, evolución, síntomas, tratamientos recibidos' },
    { id: 'ultimaVisita', label: 'Última atención dental', tipo: 'text', ancho: 'full', ph: 'Cuándo y qué se realizó' },
  ]},
  { id: 'ahf', titulo: 'Antecedentes heredofamiliares', campos: [
    { id: 'ahfNiega', label: 'Niega antecedentes heredofamiliares de importancia', tipo: 'check', ancho: 'full' },
    { id: 'ahf', label: 'Marque el familiar que presenta o presentó el padecimiento', tipo: 'matrix', filas: AHF_FILAS, cols: AHF_COLS },
    { id: 'ahfOtros', label: 'Otros / observaciones', tipo: 'textarea' },
  ]},
  { id: 'app', titulo: 'Antecedentes personales patológicos', campos: [
    { id: 'app', label: 'Padecimientos', tipo: 'yesnolist', ph: 'Tiempo de evolución, tratamiento, control', items: [
      'Diabetes', 'Hipertensión arterial', 'Cardiopatía / soplo / marcapasos', 'Fiebre reumática o endocarditis previa',
      'Asma u otra enfermedad respiratoria', 'Epilepsia / convulsiones', 'Enfermedad renal', 'Hepatitis u otra enfermedad hepática',
      'VIH u otra infección transmisible', 'Sangrado prolongado o trastorno de coagulación', 'Anemia', 'Enfermedad de tiroides',
      'Cáncer / radioterapia de cabeza y cuello / quimioterapia', 'Osteoporosis', 'Enfermedad autoinmune / artritis',
      'Padecimiento psiquiátrico o neurológico', 'Gastritis / reflujo'] },
    { id: 'appQx', label: 'Hospitalizaciones y cirugías previas', tipo: 'textarea' },
    { id: 'appTransf', label: 'Transfusiones', tipo: 'select', opciones: ['No', 'Sí'] },
    { id: 'appTrauma', label: 'Traumatismos (cara, dientes, cráneo)', tipo: 'text' },
    { id: 'appComplic', label: 'Complicaciones en procedimientos previos', tipo: 'textarea', ph: 'Sangrado excesivo, reacción a la anestesia, desmayo, infección…' },
    { id: 'medicoTratante', label: 'Médico tratante y teléfono (si aplica)', tipo: 'text', ancho: 'full' },
  ]},
  { id: 'alergias', titulo: 'Alergias y medicamentos actuales', alerta: true, campos: [
    { id: 'alergiaNiega', label: 'Niega alergias conocidas', tipo: 'check', ancho: 'full' },
    { id: 'alergiaMed', label: 'Alergia a medicamentos', tipo: 'text', ancho: 'full', ph: 'p. ej. penicilinas, ibuprofeno, sulfas' },
    { id: 'alergiaOtras', label: 'Otras alergias', tipo: 'checks', opciones: ['Látex', 'Anestésico local', 'Yodo / povidona', 'Clorhexidina', 'Metales', 'Alimentos'] },
    { id: 'alergiaReaccion', label: 'Reacción presentada', tipo: 'textarea' },
    { id: 'medActual', label: 'Medicamentos que toma actualmente', tipo: 'textarea', ph: 'Nombre, dosis y frecuencia' },
    { id: 'medRiesgo', label: 'Medicamentos que modifican la atención dental', tipo: 'checks', opciones: ['Anticoagulantes', 'Antiagregantes plaquetarios', 'Antirresortivos (bisfosfonatos, denosumab)', 'Corticosteroides', 'Inmunosupresores', 'Anticonvulsivos'] },
  ]},
  { id: 'gineco', titulo: 'Embarazo y lactancia (si aplica)', campos: [
    { id: 'embarazo', label: '¿Embarazo?', tipo: 'select', opciones: ['No aplica', 'No', 'Sí', 'Posible / no sabe'] },
    { id: 'semanas', label: 'Semanas de gestación', tipo: 'number' },
    { id: 'lactancia', label: '¿Lactancia?', tipo: 'select', opciones: ['No aplica', 'No', 'Sí'] },
  ]},
  { id: 'apnp', titulo: 'Antecedentes no patológicos e higiene oral', campos: [
    { id: 'cepillado', label: 'Cepillado', tipo: 'select', opciones: ['Ocasional', '1 vez al día', '2 veces al día', '3 o más veces al día'] },
    { id: 'auxiliares', label: 'Auxiliares de higiene', tipo: 'checks', opciones: ['Hilo dental', 'Enjuague', 'Cepillo interdental', 'Irrigador'] },
    { id: 'sensibilidad', label: 'Sensibilidad dental', tipo: 'checks', opciones: ['Frío', 'Calor', 'Dulce', 'Al masticar'] },
    { id: 'dieta', label: 'Alimentación', tipo: 'select', opciones: ['Balanceada', 'Regular', 'Alta en azúcares / refrescos'] },
    { id: 'saludPercibida', label: 'El paciente percibe su salud como', tipo: 'select', opciones: ['Buena', 'Regular', 'Mala'] },
    { id: 'estetica', label: '¿Le interesa mejorar la apariencia de sus dientes?', tipo: 'select', opciones: ['No', 'Sí'] },
  ]},
  { id: 'habitos', titulo: 'Hábitos', campos: [
    { id: 'tabaco', label: 'Tabaco', tipo: 'select', opciones: ['No', 'Sí', 'Exfumador'] },
    { id: 'tabacoCant', label: 'Cantidad y tiempo', tipo: 'text', ph: 'cigarros al día / años' },
    { id: 'vapeo', label: 'Vapeador / nicotina', tipo: 'select', opciones: ['No', 'Sí'] },
    { id: 'alcohol', label: 'Alcohol', tipo: 'select', opciones: ['No', 'Ocasional', 'Semanal', 'Diario'] },
    { id: 'otrasSust', label: 'Otras sustancias', tipo: 'text', ancho: 'full' },
    { id: 'parafunciones', label: 'Hábitos orales', tipo: 'checks', opciones: ['Bruxismo / apretamiento', 'Onicofagia', 'Morder objetos', 'Respiración oral', 'Succión digital', 'Interposición lingual', 'Mordisqueo de labios o carrillos'] },
  ]},
  { id: 'signos', titulo: 'Signos vitales y somatometría', campos: [
    { id: 'taSis', label: 'TA sistólica', tipo: 'number', unidad: 'mmHg' },
    { id: 'taDia', label: 'TA diastólica', tipo: 'number', unidad: 'mmHg' },
    { id: 'fc', label: 'Frec. cardiaca', tipo: 'number', unidad: 'lpm' },
    { id: 'fr', label: 'Frec. respiratoria', tipo: 'number', unidad: 'rpm' },
    { id: 'temp', label: 'Temperatura', tipo: 'number', unidad: '°C', step: '0.1' },
    { id: 'spo2', label: 'SpO₂', tipo: 'number', unidad: '%' },
    { id: 'glucosa', label: 'Glucosa capilar (si se tomó)', tipo: 'number', unidad: 'mg/dL' },
    { id: 'peso', label: 'Peso', tipo: 'number', unidad: 'kg', step: '0.1' },
    { id: 'talla', label: 'Talla', tipo: 'number', unidad: 'cm' },
    { id: 'imc', label: 'IMC (automático)', tipo: 'calc', unidad: 'kg/m²' },
  ]},
  { id: 'sistemas', titulo: 'Interrogatorio por aparatos y sistemas', nota: 'Escriba "Sin alteraciones" cuando el paciente no refiera síntomas.', campos: [
    ['sisCardio', 'Cardiovascular'], ['sisResp', 'Respiratorio'], ['sisDigest', 'Digestivo'], ['sisGenito', 'Genitourinario'],
    ['sisEndo', 'Endocrino'], ['sisNerv', 'Nervioso'], ['sisHemato', 'Hematológico'], ['sisMusc', 'Musculoesquelético'], ['sisPiel', 'Piel y anexos'],
  ].map(([id, label]) => ({ id, label, tipo: 'text', ancho: 'full' })) },
  { id: 'exploracion', titulo: 'Exploración extraoral e intraoral', campos: [
    { id: 'exCabeza', label: 'Cabeza, cara y cuello', tipo: 'text' },
    { id: 'exGanglios', label: 'Ganglios', tipo: 'text' },
    { id: 'exATM', label: 'ATM (ruidos, dolor, desviación)', tipo: 'text' },
    { id: 'exApertura', label: 'Apertura bucal máxima', tipo: 'number', unidad: 'mm' },
    { id: 'exLabios', label: 'Labios y comisuras', tipo: 'text' },
    { id: 'exCarrillos', label: 'Carrillos y mucosa', tipo: 'text' },
    { id: 'exLengua', label: 'Lengua', tipo: 'text' },
    { id: 'exPiso', label: 'Piso de boca', tipo: 'text' },
    { id: 'exPaladar', label: 'Paladar', tipo: 'text' },
    { id: 'exOrofaringe', label: 'Orofaringe', tipo: 'text' },
    { id: 'exEncia', label: 'Encía', tipo: 'text' },
    { id: 'exHigiene', label: 'Higiene oral', tipo: 'select', opciones: ['Buena', 'Regular', 'Deficiente'] },
    { id: 'exOclusion', label: 'Oclusión', tipo: 'text', ancho: 'full' },
    { id: 'exHallazgos', label: 'Otros hallazgos', tipo: 'textarea', ph: 'El registro por pieza dental se hará en el odontograma' },
  ]},
  { id: 'diagnostico', titulo: 'Diagnóstico, pronóstico y plan', campos: [
    { id: 'dx', label: 'Diagnóstico(s)', tipo: 'textarea' },
    { id: 'pronostico', label: 'Pronóstico', tipo: 'select', opciones: ['Bueno', 'Reservado', 'Malo'] },
    { id: 'asa', label: 'Riesgo anestésico (ASA)', tipo: 'select', opciones: ['ASA I', 'ASA II', 'ASA III', 'ASA IV'] },
    { id: 'estudios', label: 'Estudios solicitados', tipo: 'checks', opciones: ['Radiografía periapical', 'Aleta de mordida', 'Panorámica', 'Lateral de cráneo', 'Tomografía (CBCT)', 'Laboratorio'] },
    { id: 'plan', label: 'Plan de tratamiento', tipo: 'textarea', filas: 3 },
    { id: 'interconsulta', label: 'Interconsulta / referencia', tipo: 'text', ancho: 'full' },
  ]},
  { id: 'informante', titulo: 'Informante', campos: [
    { id: 'informante', label: 'Quién proporciona la información', tipo: 'select', opciones: ['El propio paciente', 'Madre / padre / tutor', 'Otro familiar'] },
    { id: 'informanteNombre', label: 'Nombre del informante (si no es el paciente)', tipo: 'text' },
    { id: 'declaracion', label: 'El informante manifiesta que los datos son verdaderos y que no ha omitido información de su salud', tipo: 'check', ancho: 'full' },
  ]},
];

// Módulos por especialidad: se agregan a la historia cuando se activan.
// Cada uno tendrá su consentimiento informado en la sesión 3.
export const ESPECIALIDADES = {
  endodoncia: { nombre: 'Endodoncia', secciones: [{ id: 'esp-endo', titulo: 'Endodoncia · valoración pulpar y periapical', campos: [
    { id: 'endoOD', label: 'O.D. (FDI)', tipo: 'text' },
    { id: 'endoDolor', label: 'Dolor', tipo: 'checks', opciones: ['Espontáneo', 'Provocado', 'Nocturno', 'Irradiado', 'Persistente al retirar el estímulo'] },
    { id: 'endoPruebas', label: 'Pruebas', tipo: 'matrix', filas: ['Frío', 'Calor', 'Percusión vertical', 'Percusión horizontal', 'Palpación apical', 'Prueba eléctrica'], cols: ['Normal', 'Aumentada', 'Disminuida', 'Sin respuesta'] },
    { id: 'endoMov', label: 'Movilidad', tipo: 'select', opciones: ['0', '1', '2', '3'] },
    { id: 'endoSondaje', label: 'Sondaje máximo', tipo: 'number', unidad: 'mm' },
    { id: 'endoDxPulpar', label: 'Diagnóstico pulpar', tipo: 'select', opciones: ['Pulpa sana', 'Pulpitis reversible', 'Pulpitis irreversible sintomática', 'Pulpitis irreversible asintomática', 'Necrosis pulpar', 'Previamente tratado', 'Tratamiento previamente iniciado'] },
    { id: 'endoDxApical', label: 'Diagnóstico periapical', tipo: 'select', opciones: ['Tejidos apicales normales', 'Periodontitis apical sintomática', 'Periodontitis apical asintomática', 'Absceso apical agudo', 'Absceso apical crónico', 'Osteítis condensante'] },
    { id: 'endoRx', label: 'Hallazgos radiográficos', tipo: 'textarea' },
  ]}]},
  periodoncia: { nombre: 'Periodoncia', secciones: [{ id: 'esp-perio', titulo: 'Periodoncia', campos: [
    { id: 'perioPlaca', label: 'Índice de placa', tipo: 'number', unidad: '%' },
    { id: 'perioSangrado', label: 'Sangrado al sondaje', tipo: 'number', unidad: '%' },
    { id: 'perioPSmax', label: 'Profundidad de sondaje máxima', tipo: 'number', unidad: 'mm' },
    { id: 'perioNIC', label: 'Pérdida de inserción máxima', tipo: 'number', unidad: 'mm' },
    { id: 'perioRecesiones', label: 'Recesiones (O.D. y mm)', tipo: 'text', ancho: 'full' },
    { id: 'perioFurcas', label: 'Lesiones de furca (O.D. y grado)', tipo: 'text', ancho: 'full' },
    { id: 'perioMovilidad', label: 'Movilidad (O.D. y grado)', tipo: 'text', ancho: 'full' },
    { id: 'perioEstadio', label: 'Estadio', tipo: 'select', opciones: ['Salud gingival', 'Gingivitis', 'Estadio I', 'Estadio II', 'Estadio III', 'Estadio IV'] },
    { id: 'perioGrado', label: 'Grado', tipo: 'select', opciones: ['A', 'B', 'C'] },
    { id: 'perioExtension', label: 'Extensión', tipo: 'select', opciones: ['Localizada', 'Generalizada', 'Patrón molar-incisivo'] },
  ]}]},
  cirugia: { nombre: 'Cirugía oral', secciones: [{ id: 'esp-cx', titulo: 'Cirugía oral y maxilofacial', campos: [
    { id: 'cxOD', label: 'O.D. / zona', tipo: 'text' },
    { id: 'cxIndicacion', label: 'Indicación', tipo: 'select', opciones: ['Caries no restaurable', 'Enfermedad periodontal', 'Tercer molar retenido', 'Indicación ortodóncica', 'Fractura', 'Lesión de tejidos blandos', 'Otra'] },
    { id: 'cxPell', label: 'Pell y Gregory (clase / posición)', tipo: 'text', ph: 'p. ej. II-B' },
    { id: 'cxWinter', label: 'Winter', tipo: 'select', opciones: ['Vertical', 'Mesioangular', 'Distoangular', 'Horizontal', 'Invertido', 'Bucoangular / linguoangular'] },
    { id: 'cxRelacion', label: 'Relación con estructuras anatómicas', tipo: 'checks', opciones: ['Conducto dentario inferior', 'Seno maxilar', 'Agujero mentoniano', 'Sin relación aparente'] },
    { id: 'cxLab', label: 'Laboratorio prequirúrgico (si se solicitó)', tipo: 'textarea' },
    { id: 'cxNotas', label: 'Observaciones', tipo: 'textarea' },
  ]}]},
  implantologia: { nombre: 'Implantología', secciones: [{ id: 'esp-impl', titulo: 'Implantología', campos: [
    { id: 'implZona', label: 'Zona / O.D. a rehabilitar', tipo: 'text' },
    { id: 'implAltura', label: 'Altura ósea disponible', tipo: 'number', unidad: 'mm' },
    { id: 'implAncho', label: 'Ancho óseo disponible', tipo: 'number', unidad: 'mm' },
    { id: 'implDensidad', label: 'Densidad ósea (Misch)', tipo: 'select', opciones: ['D1', 'D2', 'D3', 'D4'] },
    { id: 'implQueratinizada', label: 'Encía queratinizada', tipo: 'number', unidad: 'mm' },
    { id: 'implEspacio', label: 'Espacio protésico', tipo: 'number', unidad: 'mm' },
    { id: 'implRiesgo', label: 'Factores de riesgo', tipo: 'checks', opciones: ['Tabaquismo', 'Diabetes no controlada', 'Antirresortivos', 'Radioterapia previa', 'Bruxismo', 'Periodontitis activa'] },
    { id: 'implCBCT', label: 'Tomografía revisada', tipo: 'select', opciones: ['Sí', 'No', 'Pendiente'] },
    { id: 'implPlan', label: 'Plan (sistema, diámetro, longitud, injerto)', tipo: 'textarea' },
  ]}]},
  protesis: { nombre: 'Rehabilitación / prótesis', secciones: [{ id: 'esp-prot', titulo: 'Rehabilitación oral y prótesis', campos: [
    { id: 'protTipo', label: 'Tipo de rehabilitación', tipo: 'checks', opciones: ['Corona', 'Puente fijo', 'Incrustación', 'Carilla', 'Prótesis parcial removible', 'Prótesis total', 'Sobre implantes'] },
    { id: 'protPilares', label: 'O.D. pilares y su estado', tipo: 'textarea' },
    { id: 'protDV', label: 'Dimensión vertical', tipo: 'select', opciones: ['Conservada', 'Disminuida', 'Aumentada'] },
    { id: 'protGuia', label: 'Guía', tipo: 'select', opciones: ['Canina', 'Función de grupo', 'Sin guía definida'] },
    { id: 'protDesgaste', label: 'Desgaste / facetas', tipo: 'text' },
    { id: 'protColor', label: 'Color / guía de color', tipo: 'text' },
    { id: 'protMaterial', label: 'Material propuesto', tipo: 'text' },
  ]}]},
  ortodoncia: { nombre: 'Ortodoncia', secciones: [{ id: 'esp-orto', titulo: 'Ortodoncia', campos: [
    { id: 'ortoPerfil', label: 'Perfil', tipo: 'select', opciones: ['Recto', 'Convexo', 'Cóncavo'] },
    { id: 'ortoMolarD', label: 'Clase molar derecha', tipo: 'select', opciones: ['I', 'II', 'III', 'No valorable'] },
    { id: 'ortoMolarI', label: 'Clase molar izquierda', tipo: 'select', opciones: ['I', 'II', 'III', 'No valorable'] },
    { id: 'ortoCaninaD', label: 'Clase canina derecha', tipo: 'select', opciones: ['I', 'II', 'III', 'No valorable'] },
    { id: 'ortoCaninaI', label: 'Clase canina izquierda', tipo: 'select', opciones: ['I', 'II', 'III', 'No valorable'] },
    { id: 'ortoOverjet', label: 'Sobremordida horizontal', tipo: 'number', unidad: 'mm' },
    { id: 'ortoOverbite', label: 'Sobremordida vertical', tipo: 'number', unidad: 'mm' },
    { id: 'ortoHallazgos', label: 'Hallazgos', tipo: 'checks', opciones: ['Apiñamiento', 'Diastemas', 'Mordida cruzada anterior', 'Mordida cruzada posterior', 'Mordida abierta', 'Mordida profunda', 'Línea media desviada'] },
    { id: 'ortoEstudios', label: 'Estudios', tipo: 'checks', opciones: ['Lateral de cráneo', 'Panorámica', 'Modelos / escaneo', 'Fotografías'] },
    { id: 'ortoNotas', label: 'Observaciones', tipo: 'textarea' },
  ]}]},
  odontopediatria: { nombre: 'Odontopediatría', secciones: [{ id: 'esp-ped', titulo: 'Odontopediatría', campos: [
    { id: 'pedDenticion', label: 'Dentición', tipo: 'select', opciones: ['Temporal', 'Mixta', 'Permanente'] },
    { id: 'pedFrankl', label: 'Conducta (Frankl)', tipo: 'select', opciones: ['1 · Definitivamente negativa', '2 · Negativa', '3 · Positiva', '4 · Definitivamente positiva'] },
    { id: 'pedRiesgo', label: 'Riesgo de caries', tipo: 'select', opciones: ['Bajo', 'Moderado', 'Alto'] },
    { id: 'pedAlimentacion', label: 'Alimentación', tipo: 'checks', opciones: ['Biberón nocturno', 'Pecho a libre demanda', 'Bebidas azucaradas frecuentes', 'Golosinas frecuentes'] },
    { id: 'pedHigiene', label: '¿Quién realiza el cepillado?', tipo: 'select', opciones: ['El adulto', 'El niño supervisado', 'El niño solo'] },
    { id: 'pedFluor', label: 'Exposición a flúor', tipo: 'checks', opciones: ['Pasta fluorada', 'Barniz en consultorio', 'Ninguna'] },
    { id: 'pedPeso', label: 'Peso actual (para cálculo de dosis)', tipo: 'number', unidad: 'kg', step: '0.1' },
    { id: 'pedNotas', label: 'Observaciones', tipo: 'textarea' },
  ]}]},
};

export const NOTA_SCHEMA = [{ id: 'nota', titulo: 'Nota de evolución', campos: [
  { id: 'fecha', label: 'Fecha', tipo: 'date', req: true },
  { id: 'od', label: 'O.D. / zona', tipo: 'text' },
  { id: 'subjetivo', label: 'Evolución / lo que refiere el paciente', tipo: 'textarea' },
  { id: 'signos', label: 'Signos vitales', tipo: 'text', ancho: 'full', ph: 'TA, FC, temperatura' },
  { id: 'objetivo', label: 'Exploración y resultados de estudios', tipo: 'textarea' },
  { id: 'dx', label: 'Diagnóstico', tipo: 'text', ancho: 'full' },
  { id: 'procedimiento', label: 'Procedimiento realizado', tipo: 'textarea', ph: 'Incluya anestesia (tipo, cartuchos), materiales, incidencias' },
  { id: 'indicaciones', label: 'Indicaciones y medicamentos', tipo: 'textarea' },
  { id: 'pronostico', label: 'Pronóstico', tipo: 'select', opciones: ['Bueno', 'Reservado', 'Malo'] },
  { id: 'proximaCita', label: 'Próxima cita', tipo: 'date' },
]}];
