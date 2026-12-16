// Vademécum por situación clínica. Cada indicación cita su fuente.
// Estructura: recomendado (rec) + alternativas (alt) según el caso del paciente.
// tipo de alternativa: intenso | aine | penicilina | anafilaxia | embarazo | nino | falla | otro

const F = {
  adaDolor: { t: 'ADA 2024 · Manejo del dolor dental agudo en adolescentes y adultos', u: 'https://www.ada.org/resources/research/science/evidence-based-dental-research/living-guideline-program/adult-adolescent-pain-management-toothache' },
  adaDolorDosis: { t: 'Resumen de la guía ADA 2024 (dosis: ibuprofeno 400 mg ± paracetamol 500 mg)', u: 'https://epocrates.com/online/article/ada-releases-guidance-for-acute-dental-pain-management-in-adolescents-and' },
  adaAntib: { t: 'ADA 2019 · Antibióticos en dolor e inflamación de origen pulpar o periapical', u: 'https://www.cdc.gov/antibiotic-use/pdfs/ada-treatment-guidelines-508.pdf' },
  adaAlergia: { t: 'ADA 2019 · Alternativas en alergia a penicilina', u: 'https://guidelinecentral.com/guideline/15366' },
  merck: { t: 'Manual Merck · Urgencias dentales (falla al tratamiento)', u: 'https://merckmanuals.com/professional/dental-disorders/dental-emergencies/overview-of-dental-emergencies' },
  aha: { t: 'AHA · Profilaxis de endocarditis infecciosa', u: 'https://www.heart.org/en/-/media/Files/Health-Topics/Infective-Endocarditis/Infective-Endocarditis-Wallet-Card.pdf' },
  adaProf: { t: 'ADA · Profilaxis antibiótica antes de procedimientos dentales', u: 'https://www.ada.org/resources/ada-library/oral-health-topics/antibiotic-prophylaxis/' },
  cochrane: { t: 'Cochrane · Antibióticos al colocar implantes dentales', u: 'https://www.cochrane.org/CD004152/ORAL_antibiotics-at-dental-implant-placement-to-prevent-complications' },
  aapd: { t: 'AAPD · Useful Medications for Oral Conditions (2025)', u: 'https://www.aapd.org/globalassets/media/policies_guidelines/r_usefulmeds25.pdf' },
  fda: { t: 'FDA · Evitar AINE desde la semana 20 del embarazo', u: 'https://www.fda.gov/drugs/drug-safety-and-availability/fda-recommends-avoiding-use-nsaids-pregnancy-20-weeks-or-later-because-they-can-result-low-amniotic' },
  hse: { t: 'HSE Irlanda · Prescripción antimicrobiana en odontología', u: 'https://assets.hse.ie/media/documents/Antimicrobial_Prescribing_in_Dentistry_Summary_Guidance_for_Common_Conditions__hHVqDFo.pdf' },
  hsePeri: { t: 'HSE Irlanda · Guía de pericoronitis', u: 'https://assets.hse.ie/media/documents/Pericoronitis_guideline.pdf' },
  hseAlv: { t: 'HSE Irlanda · Alveolitis seca (sin antibiótico preventivo)', u: 'https://hse.ie/eng/services/list/2/gp/antibiotic-prescribing/conditions-and-treatments/dental/dry-socket' },
  sdcepAlv: { t: 'SDCEP · Alveolitis (manejo inicial)', u: 'https://www.acutedentalproblems.sdcep.org.uk/guidance/management-of-oral-conditions/common-oral-conditions/alveolar-osteitis-dry-socket/' },
  dexa: { t: 'Metaanálisis: dexametasona submucosa en cirugía de terceros molares', u: 'https://link.springer.com/10.1038/sj.ebd.6401174' },
  dexaVO: { t: 'Dexametasona 8 mg VO preoperatoria en terceros molares (ensayo clínico)', u: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5402228' },
};

// ---------- Esquemas reutilizables ----------
const R = {
  ibu400: { med: 'Ibuprofeno', medId: 'ibuprofeno', pres: 'Tabletas 400 mg', ind: 'Tomar 1 tableta de 400 mg cada 8 horas por 3 días, con alimentos.' },
  ibu400c6: { med: 'Ibuprofeno', medId: 'ibuprofeno', pres: 'Tabletas 400 mg', ind: 'Tomar 1 tableta de 400 mg cada 6 a 8 horas por 3 días, con alimentos.' },
  para500combo: { med: 'Paracetamol', medId: 'paracetamol', pres: 'Tabletas 500 mg', ind: 'Tomar 1 tableta de 500 mg junto con cada dosis de ibuprofeno, cada 6 a 8 horas por 3 días.' },
  para1g: { med: 'Paracetamol', medId: 'paracetamol', pres: 'Tabletas 500 mg', ind: 'Tomar 2 tabletas (1 g) cada 6 horas en caso de dolor, máximo 4 g al día, por 3 días.' },
  amox: { med: 'Amoxicilina', medId: 'amoxicilina', pres: 'Cápsulas 500 mg', ind: 'Tomar 1 cápsula de 500 mg cada 8 horas por 3 a 7 días. Suspender 24 horas después de que desaparezcan los síntomas.' },
  cefa: { med: 'Cefalexina', medId: 'cefalexina', pres: 'Cápsulas 500 mg', ind: 'Tomar 1 cápsula de 500 mg cada 6 horas por 3 a 7 días.' },
  azi: { med: 'Azitromicina', medId: 'azitromicina', pres: 'Tabletas 500 mg', ind: 'Día 1: 500 mg en una toma. Días 2 a 5: 250 mg (media tableta) una vez al día.' },
  clinda: { med: 'Clindamicina', medId: 'clindamicina', pres: 'Cápsulas 300 mg', ind: 'Tomar 1 cápsula de 300 mg cada 6 horas por 3 a 7 días. Suspender y avisar si presenta diarrea.' },
  amoxclav: { med: 'Amoxicilina / ácido clavulánico', medId: 'amoxclav', pres: 'Tabletas 500 mg/125 mg', ind: 'Tomar 1 tableta de 500/125 mg cada 8 horas por 7 días, con alimentos.' },
  metro: { med: 'Metronidazol', medId: 'metronidazol', pres: 'Tabletas 500 mg', ind: 'Tomar 1 tableta de 500 mg cada 8 horas por 3 a 5 días. No consumir alcohol durante el tratamiento ni 72 horas después.' },
  chx: { med: 'Clorhexidina 0.12 %', medId: 'clorhexidina', pres: 'Enjuague bucal 0.12 %', ind: 'Enjuagar con 15 mL durante 30 segundos, cada 12 horas (después del desayuno y antes de dormir), y escupir. No comer ni beber en los 30 minutos siguientes.' },
};
const NINO_DOLOR = { cuando: 'Niño o adolescente menor de 12 años', tipo: 'nino', calc: 'ibuprofeno', nota: 'Ibuprofeno 4 a 10 mg/kg por toma cada 6 a 8 horas (máx. 400 mg por toma) o paracetamol 10 a 15 mg/kg cada 4 a 6 horas. Use la calculadora por peso.', fuentes: [F.aapd] };
const ALT_DOLOR = [
  { cuando: 'Dolor intenso', tipo: 'intenso', regs: [R.ibu400c6, R.para500combo], nota: 'Combinar ibuprofeno con paracetamol alivia más que subir el ibuprofeno a 800 mg y no suma efectos adversos.', fuentes: [F.adaDolorDosis, F.adaDolor] },
  { cuando: 'Alergia o contraindicación a AINE (gastritis o úlcera, anticoagulantes, enfermedad renal, asma por AINE)', tipo: 'aine', regs: [R.para1g], nota: 'No exceder 4 g de paracetamol al día ni combinar con otros productos que lo contengan.', fuentes: [F.aapd] },
  { cuando: 'Embarazo', tipo: 'embarazo', regs: [R.para1g], nota: 'Evitar AINE desde la semana 20 del embarazo; el paracetamol es la opción para dolor y fiebre.', fuentes: [F.fda] },
  NINO_DOLOR,
];

export const CATEGORIAS = ['Dolor', 'Infección', 'Cirugía e implantes', 'Encías', 'Profilaxis', 'Mucosa oral', 'Niños'];

export const SITUACIONES = [
  // ---------------- Dolor ----------------
  { id: 'pulpitis', cat: 'Dolor', titulo: 'Dolor dental · Pulpitis irreversible sintomática',
    primero: 'El tratamiento es eliminar la causa: pulpectomía, endodoncia o extracción. Los antibióticos no alivian este dolor y no están indicados.',
    rec: [R.ibu400], alt: ALT_DOLOR,
    evitar: 'Antibióticos (no tratan la pulpitis y generan resistencia).', fuentes: [F.adaDolor, F.adaAntib] },
  { id: 'apical', cat: 'Dolor', titulo: 'Necrosis pulpar o periodontitis apical sintomática (sin absceso)',
    primero: 'Acceso y limpieza de conductos o extracción. Sin inflamación ni signos sistémicos no se necesita antibiótico.',
    rec: [R.ibu400], alt: ALT_DOLOR, evitar: 'Antibióticos sin signos de infección que se extiende.', fuentes: [F.adaAntib, F.adaDolor] },
  { id: 'postendo', cat: 'Dolor', titulo: 'Dolor después de endodoncia',
    primero: 'Revise oclusión y ajuste si hay contacto prematuro. Es normal cierta molestia los primeros días.',
    rec: [R.ibu400], alt: ALT_DOLOR, fuentes: [F.adaDolor] },
  { id: 'sensibilidad', cat: 'Dolor', titulo: 'Sensibilidad después de blanqueamiento',
    primero: 'Suspender o espaciar las aplicaciones de gel y aplicar desensibilizante en consultorio.',
    rec: [R.ibu400], alt: [ALT_DOLOR[1], ALT_DOLOR[2]], fuentes: [F.adaDolor] },

  // ---------------- Infección ----------------
  { id: 'absLocal', cat: 'Infección', titulo: 'Absceso apical localizado, sin fiebre ni inflamación que se extienda',
    primero: 'Drenaje: apertura de conductos, incisión o extracción. Con tratamiento el mismo día, el antibiótico no está indicado.',
    rec: [R.ibu400],
    alt: [
      { cuando: 'No es posible tratar hoy', tipo: 'otro', regs: [R.amox], nota: 'Receta diferida: iniciarla solo si los síntomas empeoran antes de la cita, y referir de forma urgente.', fuentes: [F.adaAntib] },
      ALT_DOLOR[0], ALT_DOLOR[1],
    ], fuentes: [F.adaAntib] },
  { id: 'absSistemico', cat: 'Infección', titulo: 'Absceso con afectación sistémica (fiebre, malestar, celulitis, ganglios, trismus)',
    primero: 'Drenar y eliminar la causa siempre. Revalorar a los 3 días. Si la inflamación avanza al cuello, piso de boca u ojo, o hay dificultad para tragar o respirar: urgencias hospitalarias.',
    rec: [R.amox, R.ibu400],
    alt: [
      { cuando: 'Alergia a penicilina SIN anafilaxia, angioedema ni urticaria', tipo: 'penicilina', regs: [R.cefa], fuentes: [F.adaAlergia] },
      { cuando: 'Alergia a penicilina CON anafilaxia, angioedema o urticaria', tipo: 'anafilaxia', regs: [R.azi], nota: 'Otra opción: clindamicina 300 mg cada 6 horas por 3 a 7 días (mayor riesgo de colitis por C. difficile). La azitromicina tiene más resistencia: vigile la evolución.', regsExtra: [R.clinda], fuentes: [F.adaAlergia] },
      { cuando: 'Sin mejoría con amoxicilina a las 48-72 horas', tipo: 'falla', regs: [R.amoxclav], nota: 'También puede agregarse metronidazol 500 mg cada 8 horas a la amoxicilina.', regsExtra: [R.metro], fuentes: [F.merck] },
      { cuando: 'Niño', tipo: 'nino', calc: 'amoxicilina', nota: 'Amoxicilina 20 a 40 mg/kg/día dividida cada 8 horas (máx. 500 mg por toma). Use la calculadora por peso.', fuentes: [F.aapd] },
    ],
    evitar: 'Antibiótico sin drenaje ni tratamiento de la causa.', fuentes: [F.adaAntib, F.adaAlergia] },
  { id: 'pericoronitis', cat: 'Infección', titulo: 'Pericoronitis',
    primero: 'Irrigar y limpiar bajo el capuchón, aliviar la mordida del diente antagonista y enjuagues con agua tibia con sal o clorhexidina. El antibiótico solo se usa con fiebre, inflamación que se extiende o trismus.',
    rec: [R.chx, R.ibu400],
    alt: [
      { cuando: 'Con fiebre, inflamación que se extiende o trismus', tipo: 'otro', regs: [R.metro], nota: 'Alternativa: amoxicilina 500 mg cada 8 horas por 3 a 5 días.', regsExtra: [{ ...R.amox, ind: 'Tomar 1 cápsula de 500 mg cada 8 horas por 3 a 5 días.' }], fuentes: [F.hsePeri, F.hse] },
      ALT_DOLOR[1],
    ], fuentes: [F.hsePeri] },
  { id: 'absPerio', cat: 'Infección', titulo: 'Absceso periodontal',
    primero: 'Drenaje por la bolsa con raspado, incisión o extracción. Antibiótico solo si las medidas locales fallan o hay afectación sistémica.',
    rec: [R.ibu400, R.chx],
    alt: [{ cuando: 'Con afectación sistémica', tipo: 'otro', regs: [R.amox], nota: 'Mismo esquema y alternativas que el absceso con afectación sistémica.', fuentes: [F.hse, F.adaAntib] }, ALT_DOLOR[1]],
    fuentes: [F.hse] },

  // ---------------- Cirugía ----------------
  { id: 'extraccion', cat: 'Cirugía e implantes', titulo: 'Extracción simple',
    primero: 'Hemostasia con gasa 30 a 45 minutos e indicaciones escritas. No se requiere antibiótico preventivo.',
    rec: [R.ibu400], alt: ALT_DOLOR, evitar: 'Antibiótico "por si acaso".', fuentes: [F.adaDolor, F.hseAlv] },
  { id: 'terceros', cat: 'Cirugía e implantes', titulo: 'Cirugía de terceros molares',
    primero: 'Analgesia desde antes de que pase la anestesia. Para reducir inflamación y trismus puede aplicarse dexametasona en el consultorio.',
    rec: [R.ibu400c6, R.para500combo, { ...R.chx, ind: 'A partir de las 24 horas: enjuagar con 15 mL durante 30 segundos cada 12 horas por 7 días, sin buches enérgicos.' }],
    alt: [
      { cuando: 'Reducir inflamación y trismus (aplicación en consultorio)', tipo: 'otro', regs: [{ med: 'Dexametasona', medId: 'dexametasona', pres: 'Solución inyectable 8 mg/2 mL', ind: 'Aplicación única en consultorio: 4 a 8 mg submucosa en la zona quirúrgica o intramuscular al iniciar la cirugía.' }], nota: 'Contraindicada en diabetes descontrolada; dosis única.', fuentes: [F.dexa, F.dexaVO] },
      ALT_DOLOR[1], ALT_DOLOR[2],
    ], evitar: 'Antibiótico de rutina para prevenir alveolitis.', fuentes: [F.adaDolorDosis, F.dexa, F.hseAlv] },
  { id: 'alveolitis', cat: 'Cirugía e implantes', titulo: 'Alveolitis seca',
    primero: 'Irrigar el alveolo con solución salina y colocar apósito; control a las 48-72 horas. Evitar fumar.',
    rec: [R.ibu400c6], alt: [ALT_DOLOR[0], ALT_DOLOR[1]],
    evitar: 'Antibióticos, salvo infección que se extiende o afectación sistémica.', fuentes: [F.sdcepAlv, F.hseAlv] },
  { id: 'implante', cat: 'Cirugía e implantes', titulo: 'Colocación de implantes',
    primero: 'Una dosis única de amoxicilina antes de la cirugía reduce la pérdida temprana de implantes. No hay evidencia de beneficio por dar más días.',
    rec: [{ med: 'Amoxicilina', medId: 'amoxicilina', pres: 'Cápsulas 500 mg', ind: 'Tomar 4 cápsulas (2 g) juntas, 1 hora antes de la cirugía. Dosis única.' }, R.ibu400c6, R.chx],
    alt: [
      { cuando: 'Alergia a penicilina', tipo: 'anafilaxia', regs: [{ med: 'Clindamicina', medId: 'clindamicina', pres: 'Cápsulas 300 mg', ind: 'Tomar 2 cápsulas (600 mg) juntas, 1 hora antes de la cirugía. Dosis única.' }], nota: 'Un estudio pequeño no encontró diferencia frente a la amoxicilina; la evidencia es limitada.', fuentes: [F.cochrane] },
      ALT_DOLOR[1],
    ], fuentes: [F.cochrane] },

  // ---------------- Encías ----------------
  { id: 'gingivitis', cat: 'Encías', titulo: 'Gingivitis y después de raspado y alisado',
    primero: 'Control de placa: técnica de cepillado e hilo o cepillo interdental. La clorhexidina es un apoyo temporal.',
    rec: [{ ...R.chx, ind: R.chx.ind + ' Usar 1 a 2 semanas: su uso prolongado mancha los dientes.' }],
    alt: [ALT_DOLOR[1]], fuentes: [F.aapd] },
  { id: 'periodontitis', cat: 'Encías', titulo: 'Periodontitis avanzada en casos seleccionados (antibiótico como complemento)',
    primero: 'Solo como complemento del raspado y alisado, en casos seleccionados; no sustituye el tratamiento mecánico.',
    rec: [{ med: 'Amoxicilina', medId: 'amoxicilina', pres: 'Cápsulas 500 mg', ind: 'Tomar 1 cápsula de 500 mg cada 8 horas por 7 días.' }, { med: 'Metronidazol', medId: 'metronidazol', pres: 'Tabletas 250 mg', ind: 'Tomar 1 tableta de 250 mg cada 8 horas por 7 días, junto con la amoxicilina. No consumir alcohol.' }],
    alt: [{ cuando: 'Alergia a penicilina', tipo: 'penicilina', regs: [{ med: 'Metronidazol', medId: 'metronidazol', pres: 'Tabletas 500 mg', ind: 'Tomar 1 tableta de 500 mg cada 8 horas por 7 días. No consumir alcohol.' }], fuentes: [F.aapd] }],
    fuentes: [F.aapd] },
  { id: 'necrosante', cat: 'Encías', titulo: 'Enfermedad periodontal necrosante',
    primero: 'Desbridamiento, irrigación, higiene y analgesia. El antibiótico se reserva para afectación sistémica, inmunocompromiso o diabetes descontrolada.',
    rec: [R.chx, R.ibu400],
    alt: [{ cuando: 'Con afectación sistémica, inmunocompromiso o diabetes descontrolada', tipo: 'otro', regs: [R.metro], fuentes: [F.hse] }],
    fuentes: [F.hse] },

  // ---------------- Profilaxis ----------------
  { id: 'endocarditis', cat: 'Profilaxis', titulo: 'Profilaxis de endocarditis (solo cardiopatía de alto riesgo)',
    primero: 'Solo para: válvula cardiaca protésica o reparada con material protésico, endocarditis previa, ciertas cardiopatías congénitas y trasplante cardiaco con valvulopatía; en procedimientos que manipulan encía o zona periapical o perforan la mucosa. No está indicada para prótesis articulares de rutina.',
    rec: [{ med: 'Amoxicilina', medId: 'amoxicilina', pres: 'Cápsulas 500 mg', ind: 'Tomar 4 cápsulas (2 g) juntas, 30 a 60 minutos antes del procedimiento. Dosis única.' }],
    alt: [
      { cuando: 'Alergia a penicilina SIN anafilaxia, angioedema ni urticaria', tipo: 'penicilina', regs: [{ med: 'Cefalexina', medId: 'cefalexina', pres: 'Cápsulas 500 mg', ind: 'Tomar 4 cápsulas (2 g) juntas, 30 a 60 minutos antes del procedimiento. Dosis única.' }], fuentes: [F.aha] },
      { cuando: 'Alergia a penicilina CON anafilaxia, angioedema o urticaria', tipo: 'anafilaxia', regs: [{ med: 'Azitromicina', medId: 'azitromicina', pres: 'Tabletas 500 mg', ind: 'Tomar 1 tableta de 500 mg, 30 a 60 minutos antes del procedimiento. Dosis única.' }], nota: 'También: claritromicina 500 mg o doxiciclina 100 mg. La clindamicina ya no se recomienda para esta profilaxis.', fuentes: [F.aha, F.aapd] },
      { cuando: 'Niño', tipo: 'nino', nota: 'Amoxicilina 50 mg/kg (máx. 2 g); con alergia: azitromicina 15 mg/kg (máx. 500 mg). Dosis única 30 a 60 minutos antes.', fuentes: [F.aha] },
    ], fuentes: [F.aha, F.adaProf] },

  // ---------------- Mucosa ----------------
  { id: 'candidiasis', cat: 'Mucosa oral', titulo: 'Candidiasis oral',
    primero: 'Revisar y desinfectar prótesis removibles (retirarlas de noche) y buscar causas: antibióticos, inhaladores de esteroide, diabetes.',
    rec: [{ med: 'Nistatina', medId: 'nistatina', pres: 'Suspensión 100,000 UI/mL', ind: 'Enjuagar con 4 a 6 mL varios minutos y tragar, 4 veces al día, por 7 a 14 días; continuar 48 horas después de que desaparezcan las lesiones. No comer ni beber en los 30 minutos siguientes.' }],
    alt: [
      { cuando: 'Sin respuesta o caso extenso', tipo: 'otro', regs: [{ med: 'Fluconazol', medId: 'fluconazol', pres: 'Cápsulas 100 mg', ind: 'Día 1: 200 mg (2 cápsulas). Después 100 mg una vez al día por 7 a 14 días.' }], nota: 'Interactúa con muchos medicamentos (CYP450): revise los que toma el paciente.', fuentes: [F.aapd] },
      { cuando: 'Lactante', tipo: 'nino', regs: [{ med: 'Nistatina', medId: 'nistatina', pres: 'Suspensión 100,000 UI/mL', ind: 'Aplicar 2 mL (1 mL en cada lado de la boca) 4 veces al día por 7 a 14 días.' }], fuentes: [F.aapd] },
    ], fuentes: [F.aapd] },
  { id: 'herpes', cat: 'Mucosa oral', titulo: 'Herpes labial recurrente',
    primero: 'Funciona mejor si se inicia en los primeros signos (hormigueo o ardor). Posponer tratamientos dentales electivos con lesión activa.',
    rec: [{ med: 'Valaciclovir', medId: 'valaciclovir', pres: 'Tabletas 1 g', ind: 'Tomar 2 g (2 tabletas) cada 12 horas por un solo día (2 tomas en total), al primer síntoma.' }],
    alt: [{ cuando: 'Alternativa', tipo: 'otro', regs: [{ med: 'Aciclovir', medId: 'aciclovir', pres: 'Tabletas 400 mg', ind: 'Tomar 1 tableta de 400 mg cada 8 horas por 5 a 10 días.' }], fuentes: [F.aapd] }],
    fuentes: [F.aapd] },
  { id: 'aftas', cat: 'Mucosa oral', titulo: 'Úlceras aftosas (aftas)',
    primero: 'Descartar traumatismo (prótesis, bracket, diente fracturado). Úlcera de más de 2 semanas sin sanar: biopsia o referencia.',
    rec: [{ med: 'Triamcinolona 0.1 %', medId: 'triamcinolona', pres: 'Pasta dental (orabase) 0.1 %', ind: 'Aplicar una capa delgada sobre la úlcera 2 a 4 veces al día, después de comer y al acostarse, por máximo 14 días. No comer ni beber en los 30 minutos siguientes.' }],
    alt: [ALT_DOLOR[1]], fuentes: [F.aapd] },

  // ---------------- Niños ----------------
  { id: 'dolorNino', cat: 'Niños', titulo: 'Dolor dental en niños', primero: 'Tratar la causa. Calcular siempre por peso y con presentación pediátrica.',
    rec: [], alt: [NINO_DOLOR], fuentes: [F.aapd] },
  { id: 'gingivoestomatitis', cat: 'Niños', titulo: 'Gingivoestomatitis herpética primaria',
    primero: 'Hidratación, dieta blanda y fría, y control del dolor y la fiebre. El antiviral es más útil en los primeros días.',
    rec: [], alt: [{ cuando: 'Niño (antiviral por peso)', tipo: 'nino', nota: 'Aciclovir 20 mg/kg por toma, 4 veces al día por 5 a 7 días (máx. 800 mg por toma). Analgesia con paracetamol o ibuprofeno por peso.', calc: 'paracetamol', fuentes: [F.aapd] }],
    fuentes: [F.aapd] },
];

// Medicamentos que aparecen en las situaciones y no estaban en el vademécum base.
export const MEDS_EXTRA = [
  { id: 'cefalexina', nombre: 'Cefalexina', grupo: 'Antibiótico · cefalosporina', claves: ['cefal', 'cefalospor'], pres: [{ id: 'c500', txt: 'Cápsulas 500 mg', mg: 500, unidad: 'cápsula' }], adulto: 'Tomar 1 cápsula de 500 mg cada 6 horas por 3 a 7 días.', fuente: F.adaAlergia.t },
  { id: 'dexametasona', nombre: 'Dexametasona', grupo: 'Corticosteroide', claves: ['dexamet', 'corticoid'], pres: [{ id: 'iny8', txt: 'Solución inyectable 8 mg/2 mL' }], adulto: 'Aplicación única en consultorio: 4 a 8 mg submucosa o intramuscular al iniciar la cirugía.', fuente: F.dexa.t },
  { id: 'nistatina', nombre: 'Nistatina', grupo: 'Antifúngico', claves: ['nistat'], pres: [{ id: 's100', txt: 'Suspensión 100,000 UI/mL' }], adulto: 'Enjuagar con 4 a 6 mL y tragar, 4 veces al día por 7 a 14 días.', fuente: F.aapd.t },
  { id: 'fluconazol', nombre: 'Fluconazol', grupo: 'Antifúngico', claves: ['flucon', 'azol'], pres: [{ id: 'c100', txt: 'Cápsulas 100 mg', mg: 100, unidad: 'cápsula' }, { id: 'c150', txt: 'Cápsulas 150 mg', mg: 150, unidad: 'cápsula' }], adulto: 'Día 1: 200 mg; después 100 a 200 mg una vez al día por 7 a 14 días.', fuente: F.aapd.t },
  { id: 'valaciclovir', nombre: 'Valaciclovir', grupo: 'Antiviral', claves: ['valacic', 'aciclov'], pres: [{ id: 't1g', txt: 'Tabletas 1 g', mg: 1000, unidad: 'tableta' }, { id: 't500', txt: 'Tabletas 500 mg', mg: 500, unidad: 'tableta' }], adulto: 'Herpes labial: 2 g cada 12 horas por un día.', fuente: F.aapd.t },
  { id: 'aciclovir', nombre: 'Aciclovir', grupo: 'Antiviral', claves: ['aciclov', 'valacic'], pres: [{ id: 't400', txt: 'Tabletas 400 mg', mg: 400, unidad: 'tableta' }], adulto: 'Tomar 400 mg cada 8 horas por 5 a 10 días.', fuente: F.aapd.t },
  { id: 'triamcinolona', nombre: 'Triamcinolona 0.1 %', grupo: 'Corticosteroide tópico', claves: ['triamcin'], pres: [{ id: 'pas', txt: 'Pasta dental (orabase) 0.1 %' }], adulto: 'Aplicar sobre la úlcera 2 a 4 veces al día, máximo 14 días.', fuente: F.aapd.t },
];
