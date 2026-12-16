// Vademécum odontológico de referencia. TODOS los valores deben ser validados por el
// odontólogo antes de usarse (pantalla Vademécum → "Validar"). La calculadora es orientativa.
// ped.modo 'dia' = mg/kg/día repartidos; 'dosis' = mg/kg por toma.

const AAPD = 'AAPD · Useful Medications for Oral Conditions (2025)';

export const VADEMECUM = [
  { id: 'amoxicilina', nombre: 'Amoxicilina', grupo: 'Antibiótico · penicilina', claves: ['penicil', 'amoxi', 'betalact', 'ampicil'],
    pres: [
      { id: 's250', txt: 'Suspensión 250 mg/5 mL', mgMl: 50 },
      { id: 's500', txt: 'Suspensión 500 mg/5 mL', mgMl: 100 },
      { id: 'c500', txt: 'Cápsulas 500 mg', mg: 500, unidad: 'cápsula' },
    ],
    adulto: 'Tomar 1 cápsula de 500 mg cada 8 horas por 7 días.',
    ped: { modo: 'dia', min: 20, max: 40, def: 30, cadaH: 8, maxToma: 500, dias: 7, edadMinMeses: 3,
      nota: 'Alternativa: 25–45 mg/kg/día cada 12 h (máx. 875 mg por toma).' },
    fuente: AAPD },
  { id: 'amoxclav', nombre: 'Amoxicilina / ácido clavulánico', grupo: 'Antibiótico · penicilina', claves: ['penicil', 'amoxi', 'clavul', 'betalact'],
    pres: [
      { id: 's400', txt: 'Suspensión 400 mg/57 mg en 5 mL', mgMl: 80 },
      { id: 't875', txt: 'Tabletas 875 mg/125 mg', mg: 875, unidad: 'tableta' },
      { id: 't500', txt: 'Tabletas 500 mg/125 mg', mg: 500, unidad: 'tableta' },
    ],
    adulto: 'Tomar 1 tableta de 875/125 mg cada 12 horas por 7 días, con alimentos.',
    ped: { modo: 'dia', min: 25, max: 45, def: 35, cadaH: 12, maxToma: 875, dias: 7, edadMinMeses: 3,
      nota: 'Dosis calculada sobre el componente amoxicilina. Usar presentación 7:1 (400/57) para el esquema cada 12 h.' },
    fuente: AAPD },
  { id: 'clindamicina', nombre: 'Clindamicina', grupo: 'Antibiótico · lincosamida', claves: ['clinda', 'lincos'],
    pres: [
      { id: 's75', txt: 'Suspensión 75 mg/5 mL (verificar disponibilidad)', mgMl: 15 },
      { id: 'c300', txt: 'Cápsulas 300 mg', mg: 300, unidad: 'cápsula' },
      { id: 'c150', txt: 'Cápsulas 150 mg', mg: 150, unidad: 'cápsula' },
    ],
    adulto: 'Tomar 1 cápsula de 300 mg cada 8 horas por 7 días.',
    ped: { modo: 'dia', min: 8, max: 20, def: 15, cadaH: 8, maxToma: 450, dias: 7, edadMinMeses: 1,
      nota: 'Opción en alergia a penicilinas. Referencia: 8–20 mg/kg/día en 3–4 tomas.' },
    fuente: AAPD },
  { id: 'metronidazol', nombre: 'Metronidazol', grupo: 'Antibiótico · nitroimidazol', claves: ['metronid', 'nitroimid'],
    pres: [
      { id: 's250', txt: 'Suspensión 250 mg/5 mL', mgMl: 50 },
      { id: 't500', txt: 'Tabletas 500 mg', mg: 500, unidad: 'tableta' },
    ],
    adulto: 'Tomar 1 tableta de 500 mg cada 8 horas por 7 días. Evitar alcohol durante el tratamiento y 72 h después.',
    ped: { modo: 'dia', min: 30, max: 30, def: 30, cadaH: 8, maxToma: 500, maxDia: 2000, dias: 7, edadMinMeses: 1,
      nota: 'Referencia: 30 mg/kg/día cada 8 h, máx. 2 g/día.' },
    fuente: 'Tabla de antibióticos pediátricos en infecciones dentales (PMC7861949)' },
  { id: 'azitromicina', nombre: 'Azitromicina', grupo: 'Antibiótico · macrólido', claves: ['azitro', 'macrol', 'eritro', 'claritro'],
    pres: [
      { id: 's200', txt: 'Suspensión 200 mg/5 mL', mgMl: 40 },
      { id: 't500', txt: 'Tabletas 500 mg', mg: 500, unidad: 'tableta' },
    ],
    adulto: 'Día 1: 500 mg en una toma. Días 2 a 5: 250 mg una vez al día.',
    ped: { modo: 'carga', min: 10, max: 12, def: 10, cadaH: 24, maxToma: 500, mant: { mgkg: 5, max: 250 }, dias: 5, edadMinMeses: 6,
      nota: 'Día 1: 10–12 mg/kg (máx. 500 mg); después 5–6 mg/kg/día (máx. 250 mg) por 2–5 días.' },
    fuente: AAPD },
  { id: 'claritromicina', nombre: 'Claritromicina', grupo: 'Antibiótico · macrólido', claves: ['claritro', 'macrol', 'eritro', 'azitro'],
    pres: [
      { id: 's250', txt: 'Suspensión 250 mg/5 mL', mgMl: 50 },
      { id: 's125', txt: 'Suspensión 125 mg/5 mL', mgMl: 25 },
      { id: 't500', txt: 'Tabletas 500 mg', mg: 500, unidad: 'tableta' },
    ],
    adulto: 'Tomar 1 tableta de 500 mg cada 12 horas por 7 días.',
    ped: { modo: 'dia', min: 15, max: 15, def: 15, cadaH: 12, maxToma: 500, dias: 7, edadMinMeses: 6,
      nota: 'Valor de referencia general: verificar con su fuente antes de validar.' },
    fuente: 'Referencia general — requiere verificación' },
  { id: 'ibuprofeno', nombre: 'Ibuprofeno', grupo: 'Analgésico · AINE', claves: ['ibupro', 'aine', 'antiinflam', 'naprox', 'ketorol', 'diclofen', 'aspirina', 'acido acetil'],
    pres: [
      { id: 's100', txt: 'Suspensión 100 mg/5 mL', mgMl: 20 },
      { id: 's200', txt: 'Suspensión 200 mg/5 mL', mgMl: 40 },
      { id: 'g40', txt: 'Gotas 40 mg/mL', mgMl: 40, gotas: true },
      { id: 't400', txt: 'Tabletas 400 mg', mg: 400, unidad: 'tableta' },
      { id: 't600', txt: 'Tabletas 600 mg', mg: 600, unidad: 'tableta' },
    ],
    adulto: 'Tomar 1 tableta de 400 mg cada 8 horas por 3 días en caso de dolor, después de alimentos.',
    ped: { modo: 'dosis', min: 5, max: 10, def: 10, cadaH: 8, maxToma: 400, maxDiaMgKg: 40, dias: 3, edadMinMeses: 6,
      nota: 'Referencia: 4–10 mg/kg por toma cada 6–8 h; máx. 400 mg por toma y 40 mg/kg/día.' },
    fuente: AAPD },
  { id: 'paracetamol', nombre: 'Paracetamol', grupo: 'Analgésico · antipirético', claves: ['paracet', 'acetamin'],
    pres: [
      { id: 'g100', txt: 'Gotas 100 mg/mL', mgMl: 100, gotas: true },
      { id: 's160', txt: 'Suspensión 160 mg/5 mL', mgMl: 32 },
      { id: 't500', txt: 'Tabletas 500 mg', mg: 500, unidad: 'tableta' },
    ],
    adulto: 'Tomar 1 tableta de 500 mg cada 6 horas en caso de dolor (máximo 4 g al día).',
    ped: { modo: 'dosis', min: 10, max: 15, def: 15, cadaH: 6, maxToma: 1000, maxDiaMgKg: 75, maxDia: 4000, dias: 3, edadMinMeses: 0,
      nota: 'Referencia: 10–15 mg/kg por toma cada 4–6 h; máx. 75 mg/kg/día sin exceder 4 g/día.' },
    fuente: AAPD },
  { id: 'naproxeno', nombre: 'Naproxeno sódico', grupo: 'Analgésico · AINE', claves: ['naprox', 'aine', 'antiinflam', 'ibupro', 'ketorol', 'diclofen'],
    pres: [{ id: 't550', txt: 'Tabletas 550 mg', mg: 550, unidad: 'tableta' }, { id: 't275', txt: 'Tabletas 275 mg', mg: 275, unidad: 'tableta' }],
    adulto: 'Tomar 1 tableta de 550 mg cada 12 horas por 3 días, con alimentos (máximo 1,100 mg al día).',
    nota: 'Efecto prolongado: el naproxeno 500/550 mg alivia 8 horas o más tras una dosis (Cochrane).',
    fuente: 'Cochrane 2015 · Analgésicos orales en dosis única para dolor posoperatorio; IPP Flanax' },
  { id: 'diclofenaco', nombre: 'Diclofenaco potásico', grupo: 'Analgésico · AINE', claves: ['diclofen', 'aine', 'antiinflam', 'ibupro', 'naprox', 'ketorol'],
    pres: [{ id: 't50', txt: 'Tabletas 50 mg', mg: 50, unidad: 'tableta' }],
    adulto: 'Tomar 1 tableta de 50 mg cada 8 horas por 3 días, con alimentos (máximo 150 mg al día).',
    nota: 'Diclofenaco potásico 50 mg: NNT 2.1 en dolor posoperatorio (Cochrane), similar al ibuprofeno de acción rápida.',
    fuente: 'Cochrane 2015 · Analgésicos orales en dosis única; IPP Cataflam DD (máx. 150 mg/día)' },
  { id: 'etoricoxib', nombre: 'Etoricoxib', grupo: 'Analgésico · AINE inhibidor COX-2', claves: ['etoricox', 'coxib', 'aine', 'antiinflam'],
    pres: [{ id: 't90', txt: 'Tabletas 90 mg', mg: 90, unidad: 'tableta' }],
    adulto: 'Tomar 1 tableta de 90 mg una vez al día, máximo 3 días.',
    nota: 'Indicado en dolor posoperatorio de cirugía dental: 90 mg al día por máximo 3 días. Útil cuando hay riesgo digestivo, pero no en riesgo cardiovascular. No se vende en EE. UU.',
    fuente: 'Ficha técnica de etoricoxib (MHRA, Reino Unido); Cochrane 2015 (etoricoxib 120 mg, NNT 1.8)' },
  { id: 'ketorolaco', nombre: 'Ketorolaco', grupo: 'Analgésico · AINE', claves: ['ketorol', 'aine', 'antiinflam', 'ibupro', 'naprox', 'diclofen'],
    pres: [{ id: 't10', txt: 'Tabletas 10 mg', mg: 10, unidad: 'tableta' }],
    adulto: 'Tomar 1 tableta de 10 mg cada 6 horas en caso de dolor, máximo 4 tabletas (40 mg) al día y máximo 5 días.',
    fuente: 'Etiqueta FDA de ketorolaco tabletas (máx. 40 mg/día y 5 días); IPP Dolac' },
  { id: 'metamizol', nombre: 'Metamizol sódico', grupo: 'Analgésico · pirazolona', claves: ['metamiz', 'dipiron', 'pirazol'],
    pres: [{ id: 't500', txt: 'Tabletas 500 mg', mg: 500, unidad: 'tableta' }],
    adulto: 'Tomar 1 tableta de 500 mg cada 8 horas en caso de dolor, por máximo 3 días.',
    nota: 'Cochrane: 500 mg dan buen alivio a cerca de 7 de cada 10 pacientes (NNT 2.4), con evidencia limitada. Riesgo raro pero grave de agranulocitosis; prohibido en EE. UU.',
    fuente: 'Cochrane 2016 · Dipirona (metamizol) en dosis única; IPP metamizol (PLM México); MSF' },
  { id: 'clonixinato', nombre: 'Clonixinato de lisina', grupo: 'Analgésico · AINE', claves: ['clonix', 'aine', 'antiinflam'],
    pres: [{ id: 't125', txt: 'Tabletas 125 mg', mg: 125, unidad: 'tableta' }, { id: 't250', txt: 'Tabletas 250 mg', mg: 250, unidad: 'tableta' }],
    adulto: 'Tomar 1 tableta de 125 mg cada 6 a 8 horas en caso de dolor (máximo 6 tabletas al día), por 3 días.',
    nota: 'Evidencia limitada: en un ensayo de extracciones, ibuprofeno 400 mg fue más eficaz que clonixinato 125 mg; combinado con paracetamol superó a ibuprofeno solo en extracciones simples.',
    fuente: 'Dorixina 125 mg (PR Vademécum); ensayos U. Andrés Bello 2011 y Rev. Salud U. Rosario' },
  { id: 'clonixdiclo', nombre: 'Clonixinato de lisina / diclofenaco', grupo: 'Analgésico · combinación de AINE', claves: ['clonix', 'diclofen', 'aine', 'antiinflam'],
    pres: [{ id: 't250', txt: 'Tabletas 250 mg/50 mg', mg: 250, unidad: 'tableta' }],
    adulto: 'Tomar 1 tableta cada 8 horas por 3 días, con alimentos.',
    nota: 'Al inicio puede tomarse cada 6 horas (máximo 4 al día) por no más de 2 días; después cada 8 horas. Combina dos AINE: sus riesgos se suman.',
    fuente: 'Dorixina Flam (Vademécum México); IPP Dorixina Flam (PLM)' },
  { id: 'paratram', nombre: 'Paracetamol / tramadol', grupo: 'Analgésico con opioide · controlado', claves: ['paracet', 'acetamin', 'tramad', 'opio'],
    pres: [{ id: 't325', txt: 'Tabletas 325 mg/37.5 mg', mg: 325, unidad: 'tableta' }],
    adulto: 'Tomar 2 tabletas cada 6 horas en caso de dolor intenso, máximo 8 tabletas al día, por máximo 3 días.',
    nota: 'Desde el 14 de julio de 2026 el tramadol es psicotrópico de Fracción III en México: receta ordinaria con cédula, que la farmacia retiene. En EE. UU. es controlado y no se surte con receta mexicana. La etiqueta limita su uso a 5 días o menos.',
    fuente: 'Etiqueta FDA tramadol/acetaminofén (máx. 8 tabletas/día, ≤5 días); COFEPRIS julio 2026' },
  { id: 'clorhexidina', nombre: 'Clorhexidina 0.12 %', grupo: 'Antiséptico bucal', claves: ['clorhex'],
    pres: [{ id: 'enj', txt: 'Enjuague bucal 0.12 %' }],
    adulto: 'Enjuagar con 15 mL durante 30 segundos cada 12 horas por 7 días. No comer ni beber en los 30 min siguientes.', fuente: 'Referencia general — requiere verificación' },
];

// ---------- Calculadora pediátrica (orientativa) ----------
const redondea = (v, paso) => Math.round(v / paso) * paso;
const fmt = n => (Math.round(n * 100) / 100).toLocaleString('es-MX');

export function calcular(med, pres, kg, mgkg, dias, edadMeses) {
  const p = med.ped, avisos = [];
  if (!p || !(kg > 0)) return null;
  if (edadMeses != null && edadMeses < p.edadMinMeses) avisos.push(`Referencia para mayores de ${p.edadMinMeses} meses: valore con el pediatra.`);
  if (kg >= 40) avisos.push('Con 40 kg o más normalmente se usa la dosis de adulto.');
  const tomas = 24 / p.cadaH;
  let objetivo = p.modo === 'dia' ? (mgkg * kg) / tomas : mgkg * kg;
  let tope = p.maxToma || Infinity;
  const maxDia = Math.min(p.maxDiaMgKg ? p.maxDiaMgKg * kg : Infinity, p.maxDia || Infinity);
  if (p.modo !== 'carga') tope = Math.min(tope, maxDia / tomas);
  if (objetivo > tope) { objetivo = tope; avisos.push(`Se limitó a la dosis máxima de referencia (${fmt(tope)} mg por toma).`); }

  const aPresentacion = mg => {
    if (pres.mgMl) {
      const paso = pres.gotas ? 0.1 : 0.5;
      let ml = Math.max(paso, redondea(mg / pres.mgMl, paso));
      if (ml * pres.mgMl > tope * 1.0001) ml = Math.floor(mg / pres.mgMl / paso) * paso;
      return { cant: ml, unidad: 'mL', mg: ml * pres.mgMl };
    }
    if (pres.mg) {
      const u = Math.floor((mg / pres.mg) * 2) / 2;
      if (u < 0.5) return { cant: 0, unidad: pres.unidad, mg: 0, error: 'La presentación sólida es demasiado concentrada para este peso: use suspensión.' };
      return { cant: u, unidad: pres.unidad + (u > 1 ? 's' : ''), mg: u * pres.mg };
    }
    return null;
  };

  const r = aPresentacion(objetivo);
  if (!r) return null;
  if (r.error) avisos.push(r.error);
  const via = pres.mgMl ? 'Administrar' : 'Tomar';
  let texto, resumen;
  if (p.modo === 'carga') {
    const mantMg = Math.min(p.mant.mgkg * kg, p.mant.max);
    const m = aPresentacion(mantMg);
    texto = `${via} ${fmt(r.cant)} ${r.unidad} (${fmt(r.mg)} mg) el día 1 en una sola toma; después ${fmt(m.cant)} ${m.unidad} (${fmt(m.mg)} mg) una vez al día del día 2 al ${dias}.`;
    resumen = { porToma: r.mg, diario: r.mg, mant: m.mg };
  } else {
    texto = `${via} ${fmt(r.cant)} ${r.unidad} (${fmt(r.mg)} mg) cada ${p.cadaH} horas por ${dias} días.`;
    resumen = { porToma: r.mg, diario: r.mg * tomas, mgkgDia: (r.mg * tomas) / kg };
  }
  return { texto, avisos, ...resumen, tomas };
}

// ¿El fármaco choca con alguna alergia registrada?
export function conflictoAlergia(med, hc) {
  const d = hc?.data || {};
  const txt = [d.alergiaMed, d.alergiaReaccion].filter(Boolean).join(' ').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  if (!txt || !med?.claves) return null;
  const c = med.claves.find(k => txt.includes(k));
  return c ? `Alergia registrada: ${d.alergiaMed}.` : null;
}
