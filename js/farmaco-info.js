// Datos complementarios del vademécum: contraindicaciones clave, clasificación para surtir
// (México / EE. UU.) y marcas comerciales verificadas en farmacias o en el PLM de México.
// Solo se anota la marca cuando se confirmó la misma sustancia, concentración y forma.

const AINE = 'Úlcera o sangrado digestivo, uso de anticoagulantes, enfermedad renal, insuficiencia cardiaca, asma o alergia por AINE, embarazo desde la semana 20. En hipertensión puede subir la presión y restar efecto a los antihipertensivos; evitar si toma diurético junto con IECA o ARA II.';

// control: 'antibiotico' (la farmacia retiene la receta) · 'III' (psicotrópico Fracción III: receta retenida)
// noUS: no se vende en EE. UU. (no se puede surtir en El Paso)
export const INFO = {
  amoxicilina: { control: 'antibiotico', contra: 'Alergia a penicilinas.' },
  amoxclav: { control: 'antibiotico', contra: 'Alergia a penicilinas. Antecedente de ictericia o daño hepático con amoxicilina/clavulanato. Tomar con alimentos.' },
  clindamicina: { control: 'antibiotico', contra: 'Puede causar colitis por Clostridioides difficile: suspender y avisar si aparece diarrea. Tomar con un vaso lleno de agua.' },
  metronidazol: { control: 'antibiotico', contra: 'No consumir alcohol durante el tratamiento ni 72 horas después. Con warfarina hay que vigilar el INR.' },
  azitromicina: { control: 'antibiotico', contra: 'Alergia a macrólidos. Revise interacciones con los medicamentos del paciente.' },
  claritromicina: { control: 'antibiotico', contra: 'Alergia a macrólidos. Muchas interacciones (estatinas, anticoagulantes y otros): revise los medicamentos del paciente.' },
  cefalexina: { control: 'antibiotico', contra: 'No usar si hubo anafilaxia, angioedema o urticaria con penicilinas.' },
  ibuprofeno: { contra: AINE },
  naproxeno: { contra: AINE },
  ketorolaco: { contra: AINE + ' Más riesgo digestivo y renal que otros AINE: máximo 40 mg al día y 5 días. No indicado en niños.' },
  diclofenaco: { contra: AINE },
  etoricoxib: { noUS: true, contra: 'Hipertensión no controlada (persistentemente arriba de 140/90), cardiopatía isquémica, enfermedad cerebrovascular o arterial periférica, insuficiencia cardiaca, úlcera activa, asma o alergia por AINE, embarazo y lactancia, menores de 16 años.' },
  metamizol: { noUS: true, contra: 'Antecedente de agranulocitosis o alteraciones de la sangre, alergia a pirazolonas, deficiencia de G6PD, porfiria, insuficiencia hepática, hipotensión, embarazo (sobre todo el tercer trimestre) y lactancia. Indique al paciente suspender y acudir de inmediato si tiene fiebre, dolor de garganta o llagas en la boca.' },
  clonixinato: { noUS: true, contra: 'Embarazo, úlcera péptica activa, sangrado digestivo, alergia al medicamento. Como AINE, precaución en hipertensión y enfermedad renal.' },
  clonixdiclo: { noUS: true, contra: 'Combina dos AINE (clonixinato + diclofenaco). ' + AINE },
  paracetamol: { contra: 'Enfermedad hepática o consumo habitual de alcohol. No exceder 4 g al día ni combinar con otros productos que contengan paracetamol.' },
  paratram: { control: 'III', contra: 'Menores de 12 años, uso de IMAO en los últimos 14 días, epilepsia o riesgo de convulsiones, antidepresivos serotoninérgicos (riesgo de síndrome serotoninérgico), asma grave, alcohol o sedantes. No combinar con otros productos con paracetamol.' },
  clorhexidina: { contra: 'Puede pigmentar dientes y alterar el gusto temporalmente. Usar 30 minutos después de cepillarse con pasta dental.' },
  bencidamina: { noUS: true, contra: 'No tragar. Puede causar ardor o adormecimiento pasajero. En menores de 7 años, solo con supervisión de un adulto.' },
  triamcinolona: { contra: 'No usar si hay infección por hongos, virus o bacterias en la boca. Si la úlcera no mejora en 7 días, reevaluar.' },
  dexametasona: { contra: 'Diabetes descontrolada. Dosis única.' },
};

export const MARCAS = {
  'paracetamol:t500': 'Tempra',
  'naproxeno:t550': 'Flanax',
  'ketorolaco:t10': 'Dolac',
  'diclofenaco:t50': 'Cataflam DD',
  'etoricoxib:t90': 'Arcoxia',
  'metamizol:t500': 'Neo-Melubrina',
  'clonixinato:t125': 'Dorixina',
  'clonixinato:t250': 'Dorixina',
  'clonixdiclo:t250': 'Dorixina Flam',
  'clindamicina:c300': 'Dalacin C',
  'metronidazol:t500': 'Flagyl',
  'amoxclav:t500': 'Augmentin',
  'bencidamina:enj': 'Vantal Bucofaríngeo',
  'clorhexidina:enj': 'Perioxidin',
};

export function enriquecer(m) {
  const out = { ...m, ...(INFO[m.id] || {}) };
  out.pres = (m.pres || []).map(p => ({ ...p, marca: p.marca || MARCAS[`${m.id}:${p.id}`] || '' }));
  return out;
}

// Palabras que identifican medicamentos controlados (para lo que se escriba a mano).
export const ESTUPEFACIENTES = /morfin|oxicod|oxycod|hidrocod|hydrocod|fentan|code[ií]n|buprenorf|tapentad|metadon|meperid|petidin|hidromorf|nalbuf/i;
export const FRACCION_III = /tramad|alprazol|clonazep|diazep|lorazep|midazol|bromazep|triazol/i;
export const etiquetaControl = m => m?.control === 'antibiotico' ? 'Antibiótico · la farmacia retiene la receta'
  : m?.control === 'III' ? 'Controlado Fracción III · receta retenida' : '';
