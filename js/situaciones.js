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
  cochraneAnalg: { t: 'Cochrane 2015 · Analgésicos orales en dosis única para dolor posoperatorio (resumen de revisiones)', u: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6485441' },
  cochraneMetam: { t: 'Cochrane 2016 · Dipirona (metamizol) en dosis única para dolor posoperatorio', u: 'https://www.cochrane.org/CD011421/SYMPT_single-dose-dipyrone-treatment-acute-postoperative-pain' },
  etoriFT: { t: 'Ficha técnica de etoricoxib (dolor dental: 90 mg/día, máx. 3 días; contraindicaciones)', u: 'https://www.medicines.org.uk/emc/product/733/smpc' },
  ketoFDA: { t: 'Etiqueta FDA · Ketorolaco tabletas (máx. 40 mg/día, máx. 5 días)', u: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=49e04373-568d-48fa-ac1c-b7d6b493e777' },
  tramFDA: { t: 'Etiqueta FDA · Tramadol/acetaminofén (contraindicaciones, máx. 8 tabletas/día)', u: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=ef1ddb8e-80d1-4f59-8935-4e6be7b3eff5' },
  tramMx: { t: 'COFEPRIS: tramadol pasa a Fracción III desde el 14 de julio de 2026', u: 'https://www.saludyfarmacos.org/boletin-farmacos/boletines/ago202603/17_me/' },
  metamPLM: { t: 'IPP metamizol sódico tabletas (PLM México): contraindicaciones', u: 'https://www.medicamentosplm.com/Home/productos/metamizol.sodico.tabletas/10/101/64756/210' },
  clonixIbu: { t: 'Ensayo: clonixinato de lisina 125 mg vs. ibuprofeno 400 mg en extracciones (U. Andrés Bello)', u: 'https://repositorio.unab.cl/items/5cf1f8be-08e4-4f69-906c-44319da7ce40' },
  clonixPara: { t: 'Ensayo: clonixinato de lisina + paracetamol vs. ibuprofeno en extracciones (U. del Rosario)', u: 'https://revistas.urosario.edu.co/index.php/revsalud/article/view/7943' },
  aineHTA: { t: 'AINE y antihipertensivos: cómo se relacionan (OOOO 2014)', u: 'https://scholars.uky.edu/es/publications/nonsteroidal-anti-inflammatory-drugs-and-antihypertensives-how-do/' },
  aineInter: { t: 'Interacciones de analgésicos en odontología (diurético + IECA/ARA II)', u: 'https://fomm.amegroups.org/article/view/79914/html' },
  cochraneAlv: { t: 'Cochrane 2022 · Intervenciones locales para la alveolitis seca', u: 'https://www.cochrane.org/CD006968/ORAL_local-interventions-management-alveolar-osteitis-dry-socket' },
  bmjAftas: { t: 'BMJ Clinical Evidence · Tratamientos tópicos de aftas recurrentes (revisión sistemática)', u: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4356175' },
  nmaAftas: { t: 'Metaanálisis en red 2022 · Tratamientos tópicos de aftas', u: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9227309' },
  nhsAftas: { t: 'NHS Scotland · Tratamiento de úlceras aftosas (bencidamina, clorhexidina)', u: 'https://formulary.nhs.scot/east/pharmacy-first-minor-ailments/mouth/oral-ulceration/' },
  triamLabel: { t: 'Etiqueta de triamcinolona 0.1 % pasta dental (DailyMed)', u: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=15ab1090-47d1-4925-8362-d7dda6fe74a9' },
  vantal: { t: 'IPP Vantal Bucofaríngeo (bencidamina 0.15 %, PLM México)', u: 'https://www.medicamentosplm.com/Home/productos/vantal.bucofaringeo.solucion/66/101/10894/146' },
  ulceraPJ: { t: 'Pharmaceutical Journal · Úlceras bucales: causas y manejo', u: 'https://pharmaceutical-journal.com/article/ld/oral-ulceration-causes-and-management' },
  dexaVO: { t: 'Dexametasona 8 mg VO preoperatoria en terceros molares (ensayo clínico)', u: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5402228' },
};

// ---------- Esquemas reutilizables ----------
const R = {
  ibu400: { med: 'Ibuprofeno', medId: 'ibuprofeno', pres: 'Tabletas 400 mg', ind: 'Tomar 1 tableta de 400 mg cada 8 horas por 3 días, con alimentos.' },
  ibu400c6: { med: 'Ibuprofeno', medId: 'ibuprofeno', pres: 'Tabletas 400 mg', ind: 'Tomar 1 tableta de 400 mg cada 6 a 8 horas por 3 días, con alimentos.' },
  para500combo: { med: 'Paracetamol', medId: 'paracetamol', pres: 'Tabletas 500 mg', ind: 'Tomar 1 tableta de 500 mg junto con cada dosis de ibuprofeno, cada 6 a 8 horas por 3 días.' },
  napro: { med: 'Naproxeno sódico', medId: 'naproxeno', pres: 'Tabletas 550 mg', ind: 'Tomar 1 tableta de 550 mg cada 12 horas por 3 días, con alimentos.' },
  diclo: { med: 'Diclofenaco potásico', medId: 'diclofenaco', pres: 'Tabletas 50 mg', ind: 'Tomar 1 tableta de 50 mg cada 8 horas por 3 días, con alimentos.' },
  etori: { med: 'Etoricoxib', medId: 'etoricoxib', pres: 'Tabletas 90 mg', ind: 'Tomar 1 tableta de 90 mg una vez al día por 3 días.' },
  keto: { med: 'Ketorolaco', medId: 'ketorolaco', pres: 'Tabletas 10 mg', ind: 'Tomar 1 tableta de 10 mg cada 6 horas en caso de dolor por 3 días (máximo 4 tabletas al día).' },
  metam: { med: 'Metamizol sódico', medId: 'metamizol', pres: 'Tabletas 500 mg', ind: 'Tomar 1 tableta de 500 mg cada 8 horas en caso de dolor por 3 días.' },
  clonix: { med: 'Clonixinato de lisina', medId: 'clonixinato', pres: 'Tabletas 125 mg', ind: 'Tomar 1 tableta de 125 mg cada 8 horas en caso de dolor por 3 días.' },
  clonixDiclo: { med: 'Clonixinato de lisina / diclofenaco', medId: 'clonixdiclo', pres: 'Tabletas 250 mg/50 mg', ind: 'Tomar 1 tableta cada 8 horas por 3 días, con alimentos.' },
  paratram: { med: 'Paracetamol / tramadol', medId: 'paratram', pres: 'Tabletas 325 mg/37.5 mg', ind: 'Tomar 2 tabletas cada 6 horas en caso de dolor intenso por 3 días (máximo 8 tabletas al día).' },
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
const A_INTENSO = { cuando: 'Dolor intenso', tipo: 'intenso', regs: [R.ibu400c6, R.para500combo], nota: 'Combinar ibuprofeno con paracetamol alivia más que subir el ibuprofeno a 800 mg y no suma efectos adversos.', fuentes: [F.adaDolorDosis, F.adaDolor] };
const A_OTRO_AINE = { cuando: 'Dolor que no cede con ibuprofeno + paracetamol: cambiar a otro AINE (elegir solo uno)', tipo: 'intenso',
  regs: [R.etori, R.napro, R.diclo, R.keto],
  nota: 'Nunca combine dos AINE. Puede mantener el paracetamol. En dolor posoperatorio dental, etoricoxib 120 mg (NNT 1.8) y diclofenaco potásico 50 mg (NNT 2.1) están entre los más eficaces; naproxeno 550 mg y etoricoxib duran 8 horas o más. Ketorolaco: máximo 40 mg al día y 5 días. Etoricoxib: máximo 3 días; no en hipertensión no controlada ni cardiopatía. Revise reacciones y contraindicaciones de cada uno en el vademécum.',
  fuentes: [F.cochraneAnalg, F.etoriFT, F.ketoFDA] };
const A_METAM = { cuando: 'Opción no ácida: metamizol (de uso común en México)', tipo: 'otro', regs: [R.metam],
  nota: 'Evidencia limitada: 500 mg alivian a cerca de 7 de cada 10 pacientes (NNT 2.4). Riesgo raro pero grave de agranulocitosis: no usar en embarazo, lactancia, alteraciones de la sangre, alergia a pirazolonas ni hipotensión. Prohibido en EE. UU.',
  fuentes: [F.cochraneMetam, F.metamPLM] };
const A_CLONIX = { cuando: 'Clonixinato de lisina (solo o con diclofenaco): menos evidencia', tipo: 'otro', regs: [R.clonix], regsExtra: [R.clonixDiclo],
  nota: 'En un ensayo de extracciones, ibuprofeno 400 mg fue más eficaz que clonixinato 125 mg; combinado con paracetamol superó a ibuprofeno solo. La combinación con diclofenaco suma dos AINE: mismas contraindicaciones (embarazo, úlcera, hipertensión, enfermedad renal).',
  fuentes: [F.clonixIbu, F.clonixPara] };
const A_TRAMADOL = { cuando: 'Último recurso: dolor muy intenso que no cede (con tramadol, controlado)', tipo: 'ctrl', regs: [R.paratram],
  nota: 'Desde el 14 de julio de 2026 es Fracción III en México: receta ordinaria con cédula que la farmacia retiene (la app la imprime en hoja aparte). No se surte en EE. UU. Contraindicado en menores de 12 años, con IMAO, epilepsia o antidepresivos serotoninérgicos. Máximo 8 tabletas al día; la etiqueta limita el uso a 5 días o menos.',
  fuentes: [F.tramMx, F.tramFDA] };
const A_AINE = { cuando: 'Alergia o contraindicación a AINE (gastritis o úlcera, anticoagulantes, enfermedad renal, asma por AINE)', tipo: 'aine', regs: [R.para1g], nota: 'No exceder 4 g de paracetamol al día ni combinar con otros productos que lo contengan.', fuentes: [F.aapd] };
const A_HTA = { cuando: 'Hipertensión arterial', tipo: 'hta', regs: [R.para1g],
  nota: 'Los AINE suben un poco la presión, más en hipertensos, y pueden restar efecto a los antihipertensivos (sobre todo con más de 5 días de uso). Si hace falta un AINE: el menor tiempo posible y con la presión controlada. Evite AINE si el paciente toma diurético junto con IECA o ARA II. Etoricoxib está contraindicado con presión no controlada (arriba de 140/90).',
  fuentes: [F.aineHTA, F.aineInter, F.etoriFT] };
const A_EMB = { cuando: 'Embarazo', tipo: 'embarazo', regs: [R.para1g], nota: 'Evitar AINE desde la semana 20 del embarazo; el paracetamol es la opción para dolor y fiebre. No usar metamizol ni clonixinato.', fuentes: [F.fda, F.metamPLM] };
const ALT_DOLOR = [A_INTENSO, A_OTRO_AINE, A_METAM, A_CLONIX, A_TRAMADOL, A_AINE, A_HTA, A_EMB, NINO_DOLOR];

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
      A_OTRO_AINE, A_AINE, A_HTA, A_EMB,
    ], evitar: 'Antibiótico de rutina para prevenir alveolitis.', fuentes: [F.adaDolorDosis, F.dexa, F.hseAlv] },
  { id: 'alveolitis', cat: 'Cirugía e implantes', titulo: 'Alveolitis seca',
    primero: 'El tratamiento principal es local: irrigar el alveolo con solución salina o clorhexidina y colocar un apósito calmante (p. ej. Alvogyl o eugenol con óxido de zinc); control a las 48-72 horas. Evitar fumar. Los analgésicos se dan además, en horario fijo.',
    rec: [R.ibu400c6, R.para500combo], alt: [A_OTRO_AINE, A_METAM, A_CLONIX, A_TRAMADOL, A_AINE, A_HTA, A_EMB],
    evitar: 'Antibióticos, salvo infección que se extiende o afectación sistémica.',
    nota: 'Cochrane 2022: Alvogyl alivió más el dolor al día 7 que el eugenol con óxido de zinc (certeza muy baja).',
    fuentes: [F.sdcepAlv, F.hseAlv, F.cochraneAlv] },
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
    primero: 'Descartar traumatismo (prótesis, bracket, diente fracturado). Úlcera de más de 3 semanas sin sanar, muy frecuente o muy grande: referir o biopsia y descartar anemia o deficiencia de hierro, B12 o ácido fólico.',
    rec: [
      { med: 'Bencidamina 0.15 %', medId: 'bencidamina', pres: 'Enjuague bucal 0.15 %', ind: 'Enjuagar con 15 mL durante 30 segundos y escupir, 3 a 4 veces al día, 10 minutos antes de comer. No tragar.' },
      { med: 'Clorhexidina 0.12 %', medId: 'clorhexidina', pres: 'Enjuague bucal 0.12 %', ind: 'Enjuagar con 15 mL durante 30 segundos cada 12 horas por 7 días y escupir. Usar 30 minutos después de cepillarse. No comer ni beber en los 30 minutos siguientes.' },
    ],
    alt: [
      { cuando: 'Corticoide tópico (desinflama y acelera la cicatrización)', tipo: 'otro', regs: [{ med: 'Triamcinolona 0.1 %', medId: 'triamcinolona', pres: 'Pasta dental (orabase) 0.1 %', ind: 'Secar la zona y presionar una pequeña cantidad (unos 6 mm) sobre la úlcera sin frotar, hasta formar una capa delgada. Aplicar al acostarse y, si hace falta, 2 a 3 veces al día después de comer, por máximo 7 días.' }],
        nota: 'La triamcinolona está entre los tópicos con mejor eficacia en el metaanálisis de 2022. No usar si hay infección por hongos, virus o bacterias en la boca. Su disponibilidad en farmacias de México no se confirmó; en El Paso se vende con receta.', fuentes: [F.nmaAftas, F.triamLabel] },
      { cuando: 'Dolor que impide comer', tipo: 'intenso', regs: [R.ibu400], nota: 'Analgésico oral por pocos días, además del tratamiento local.', fuentes: [F.adaDolor] },
      A_AINE,
    ],
    nota: 'La clorhexidina puede reducir la duración y el dolor de cada brote; la bencidamina antes de comer alivia el dolor. La evidencia sobre cuál tópico es mejor es limitada.',
    fuentes: [F.bmjAftas, F.nhsAftas, F.vantal, F.ulceraPJ] },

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
  { id: 'triamcinolona', nombre: 'Triamcinolona 0.1 %', grupo: 'Corticosteroide tópico', claves: ['triamcin'], pres: [{ id: 'pas', txt: 'Pasta dental (orabase) 0.1 %' }], adulto: 'Aplicar una pequeña cantidad (unos 6 mm) sobre la úlcera sin frotar, hasta formar una capa delgada: al acostarse y, si hace falta, 2 a 3 veces al día después de comer.', nota: 'No se confirmó una marca en farmacias de México; en EE. UU. se vende con receta como triamcinolone acetonide dental paste 0.1 %.', fuente: 'Etiqueta de triamcinolone acetonide dental paste 0.1 % (DailyMed)' },
  { id: 'bencidamina', nombre: 'Bencidamina 0.15 %', grupo: 'Antiinflamatorio tópico bucal', claves: ['bencidam', 'benzidam'], pres: [{ id: 'enj', txt: 'Enjuague bucal 0.15 %' }], adulto: 'Enjuagar con 15 mL durante 30 segundos y escupir, 3 a 4 veces al día, de preferencia 10 minutos antes de comer.', fuente: 'IPP Vantal Bucofaríngeo; NHS Scotland · úlceras aftosas' }
];
