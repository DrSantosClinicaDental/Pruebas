// Utilidades de receta: formas farmacéuticas, indicación en español e inglés,
// cantidad a surtir con número y letra, y nombres genéricos en inglés.

export const FORMAS = {
  'Tableta': { u: ['tableta', 'tabletas'], en: ['tablet', 'tablets'], verbo: 'Tomar', verboEn: 'Take', via: 'oral', dosis: 1, solido: true, surtir: ['tableta', 'tabletas'], surtirEn: ['tablet', 'tablets'] },
  'Cápsula': { u: ['cápsula', 'cápsulas'], en: ['capsule', 'capsules'], verbo: 'Tomar', verboEn: 'Take', via: 'oral', dosis: 1, solido: true, surtir: ['cápsula', 'cápsulas'], surtirEn: ['capsule', 'capsules'] },
  'Suspensión': { u: ['mL', 'mL'], en: ['mL', 'mL'], verbo: 'Tomar', verboEn: 'Take', via: 'oral', dosis: 5, surtir: ['frasco', 'frascos'], surtirEn: ['bottle', 'bottles'] },
  'Gotas': { u: ['mL', 'mL'], en: ['mL', 'mL'], verbo: 'Tomar', verboEn: 'Take', via: 'oral', dosis: 1, surtir: ['frasco', 'frascos'], surtirEn: ['bottle', 'bottles'] },
  'Enjuague bucal': { u: ['mL', 'mL'], en: ['mL', 'mL'], verbo: 'Enjuagar con', verboEn: 'Rinse with', via: 'enjuague', dosis: 15, surtir: ['frasco', 'frascos'], surtirEn: ['bottle', 'bottles'] },
  'Gel o pasta tópica': { u: ['aplicación', 'aplicaciones'], en: ['application', 'applications'], verbo: 'Aplicar', verboEn: 'Apply', via: 'topica', dosis: 1, surtir: ['tubo', 'tubos'], surtirEn: ['tube', 'tubes'] },
};
const VIA = { oral: [' por vía oral', ' by mouth'], enjuague: [' durante 30 segundos y escupir', ' for 30 seconds and spit out'], topica: [' sobre la zona afectada', ' to the affected area'] };
export const FRECUENCIAS = [4, 6, 8, 12, 24, 0]; // 0 = dosis única
export const EXTRAS = {
  alimentos: ['con alimentos', 'with food'],
  alcohol: ['no consumir alcohol durante el tratamiento', 'avoid alcohol during treatment'],
  ayuno30: ['no comer ni beber en los 30 minutos siguientes', 'do not eat or drink for 30 minutes after use'],
};

export const NOMBRE_EN = {
  'Amoxicilina': 'Amoxicillin', 'Amoxicilina / ácido clavulánico': 'Amoxicillin / clavulanate', 'Clindamicina': 'Clindamycin', 'Metronidazol': 'Metronidazole',
  'Azitromicina': 'Azithromycin', 'Claritromicina': 'Clarithromycin', 'Ibuprofeno': 'Ibuprofen', 'Paracetamol': 'Acetaminophen', 'Naproxeno': 'Naproxen', 'Naproxeno sódico': 'Naproxen sodium', 'Diclofenaco potásico': 'Diclofenac potassium',
  'Ketorolaco': 'Ketorolac', 'Paracetamol / tramadol': 'Tramadol / acetaminophen', 'Clorhexidina 0.12 %': 'Chlorhexidine gluconate 0.12% oral rinse',
  'Cefalexina': 'Cephalexin', 'Dexametasona': 'Dexamethasone', 'Nistatina': 'Nystatin', 'Fluconazol': 'Fluconazole', 'Valaciclovir': 'Valacyclovir',
  'Aciclovir': 'Acyclovir', 'Triamcinolona 0.1 %': 'Triamcinolone acetonide 0.1% dental paste',
};
// Sustancias controladas en EE. UU.: una farmacia de Texas no puede surtirlas con receta mexicana.
export const CONTROLADOS_US = /tramad|code[ií]n|hidrocod|hydrocod|oxicod|oxycod|alprazol|diazepam|clonazep|lorazep|zolpid/i;

const UNI = ['cero', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte', 'veintiún', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve'];
const DEC = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'];
const CEN = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos'];
export function letrasEs(n) {
  n = Math.floor(n);
  if (n < 30) return UNI[n];
  if (n < 100) return DEC[Math.floor(n / 10)] + (n % 10 ? ' y ' + UNI[n % 10] : '');
  if (n === 100) return 'cien';
  if (n < 1000) return CEN[Math.floor(n / 100)] + (n % 100 ? ' ' + letrasEs(n % 100) : '');
  return String(n);
}
const EU = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const ET = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
export function letrasEn(n) {
  n = Math.floor(n);
  if (n < 20) return EU[n];
  if (n < 100) return ET[Math.floor(n / 10)] + (n % 10 ? '-' + EU[n % 10] : '');
  if (n < 1000) return EU[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' ' + letrasEn(n % 100) : '');
  return String(n);
}

const num = v => { const x = +v; return Number.isInteger(x) ? String(x) : String(x).replace('.', '.'); };
const pl = (arr, n) => (+n === 1 ? arr[0] : arr[1]);

export function sigEs(it) {
  const f = FORMAS[it.forma]; if (!f) return it.sigEs || '';
  const n = +it.dosis || f.dosis;
  let s = `${f.verbo} ${num(n)} ${pl(f.u, n)}${VIA[f.via][0]}`;
  s += +it.cadaH ? ` cada ${it.cadaH} horas` : ' en una sola dosis';
  if (+it.cadaH && +it.dias) s += ` por ${it.dias} ${+it.dias === 1 ? 'día' : 'días'}`;
  if (it.prn) s += ', en caso de dolor';
  (it.extras || []).forEach(k => EXTRAS[k] && (s += ', ' + EXTRAS[k][0]));
  return s + '.';
}
export function sigEn(it) {
  const f = FORMAS[it.forma]; if (!f) return it.sigEn || '';
  const n = +it.dosis || f.dosis;
  let s = `${f.verboEn} ${num(n)} ${pl(f.en, n)}${VIA[f.via][1]}`;
  s += +it.cadaH ? ` every ${it.cadaH} hours` : ' as a single dose';
  if (+it.cadaH && +it.dias) s += ` for ${it.dias} ${+it.dias === 1 ? 'day' : 'days'}`;
  if (it.prn) s += ' as needed for pain';
  (it.extras || []).forEach(k => EXTRAS[k] && (s += ', ' + EXTRAS[k][1]));
  return s + '.';
}

// Cantidad sugerida a surtir.
export function cantidadSugerida(it) {
  const f = FORMAS[it.forma]; if (!f) return 1;
  if (!f.solido) return 1;
  const tomas = +it.cadaH ? Math.ceil(24 / it.cadaH) * (+it.dias || 1) : 1;
  return Math.max(1, Math.ceil((+it.dosis || 1) * tomas));
}
export function cantidadTexto(it, en = false) {
  const f = FORMAS[it.forma] || { surtir: ['pieza', 'piezas'], surtirEn: ['unit', 'units'] };
  const n = +it.cantidad || 1;
  return en ? `#${n} (${letrasEn(n)}) ${pl(f.surtirEn, n)}` : `${n} (${letrasEs(n)}) ${pl(f.surtir, n)}`;
}

// Forma y concentración a partir del texto de la presentación del vademécum.
export function desdePresentacion(txt = '') {
  const t = txt.toLowerCase();
  const forma = /tableta/.test(t) ? 'Tableta' : /cápsula|capsula/.test(t) ? 'Cápsula' : /suspensi/.test(t) ? 'Suspensión' : /gota/.test(t) ? 'Gotas'
    : /enjuague/.test(t) ? 'Enjuague bucal' : /pasta|gel|orabase|crema/.test(t) ? 'Gel o pasta tópica' : '';
  const conc = txt.replace(/^(tabletas?|cápsulas?|suspensión|gotas|enjuague bucal|pasta dental \(orabase\)|solución inyectable)\s*/i, '').trim();
  return { forma, conc };
}

// Intenta leer una indicación en texto ("Tomar 1 tableta de 400 mg cada 8 horas por 3 días…").
export function leerIndicacion(txt = '') {
  const t = txt.toLowerCase(), o = {};
  const d = t.match(/(?:tomar|administrar|enjuagar con|aplicar)\s+(\d+(?:\.\d+)?)\s*(tabletas?|cápsulas?|ml|aplicaci)/);
  if (d) o.dosis = +d[1];
  const c = t.match(/cada\s+(\d+)(?:\s+a\s+\d+)?\s+horas/); if (c) o.cadaH = +c[1];
  if (/una sola toma|dosis única|en una toma/.test(t) && !c) o.cadaH = 0;
  if (/una vez al día/.test(t) && !c) o.cadaH = 24;
  const p = t.match(/por\s+(?:\d+\s+a\s+)?(\d+)\s+días/); if (p) o.dias = +p[1];
  if (/en caso de dolor/.test(t)) o.prn = true;
  const ex = [];
  if (/con alimentos|después de alimentos/.test(t)) ex.push('alimentos');
  if (/alcohol/.test(t)) ex.push('alcohol');
  if (/30 minutos siguientes/.test(t)) ex.push('ayuno30');
  o.extras = ex;
  o.completa = d && (c || o.cadaH === 0 || o.cadaH === 24);
  return o;
}
