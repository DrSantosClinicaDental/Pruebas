// Estudios de imagen que se pueden solicitar desde un presupuesto, y sugerencias
// según los tratamientos del presupuesto. Las sugerencias son orientativas: cada
// estudio debe justificarse después de la exploración clínica (NOM-229-SSA1-2002, 7.3.3).

export const ESTUDIOS = [
  { id: 'pano', nombre: 'Radiografía panorámica (ortopantomografía)' },
  { id: 'lateral', nombre: 'Radiografía lateral de cráneo (cefalométrica)' },
  { id: 'pa', nombre: 'Radiografía posteroanterior de cráneo' },
  { id: 'cbct', nombre: 'Tomografía computarizada de haz cónico (CBCT)', zona: true },
  { id: 'periapical', nombre: 'Radiografía periapical', zona: true },
  { id: 'serie', nombre: 'Serie radiográfica periapical completa' },
  { id: 'aleta', nombre: 'Radiografías de aleta de mordida (bitewing)' },
  { id: 'oclusal', nombre: 'Radiografía oclusal', zona: true },
];

const ADA = 'ADA y AAOMR, guía de selección de pacientes para radiografía dental y CBCT. J Am Dent Assoc 2026;157(1):20-35';
const BOS = 'British Orthodontic Society, Guidelines for the Use of Radiographs in Clinical Orthodontics, 4.ª ed., 2015, sección 10';
const AAOMR = 'AAOMR, postura sobre radiología en implantología con énfasis en CBCT. Oral Surg Oral Med Oral Pathol Oral Radiol 2012';

// patron: se busca en el nombre del concepto (sin acentos, en minúsculas).
export const REGLAS = [
  { patron: /ortodon|bracket|brakets|alineador|invisalign|ortopedi/, tratamiento: 'Ortodoncia (brackets o alineadores)',
    estudios: ['pano', 'lateral'],
    nota: 'La panorámica es el estudio inicial para valorar erupción y posición de raíces (ADA rec. 3.1). La lateral de cráneo sirve para valorar la severidad de una clase II o III y es útil cuando los aparatos van a mover los incisivos en una discrepancia esquelética (ADA rec. 3.2; BOS).',
    fuentes: [ADA + ', recs. 3.1 y 3.2', BOS] },
  { patron: /implante/, tratamiento: 'Implantes',
    estudios: ['pano', 'cbct'],
    nota: 'La panorámica puede usarse para la valoración inicial; para planear la cirugía se recomienda CBCT de la zona del implante (ADA rec. 7.1.1; AAOMR).',
    fuentes: [ADA + ', rec. 7.1.1', AAOMR] },
  { patron: /tercer|terceros|cordal|retenid|incluid/, tratamiento: 'Terceros molares o dientes retenidos',
    estudios: ['pano'],
    nota: 'Con indicación clínica se recomienda panorámica. La CBCT solo se considera si la panorámica muestra riesgo para el nervio dentario inferior (ADA recs. 4.2 y 4.4).',
    fuentes: [ADA + ', recs. 4.2 a 4.5'] },
  { patron: /endodon|pulpectom|conducto/, tratamiento: 'Endodoncia',
    estudios: ['periapical'],
    nota: 'Para la valoración inicial, la radiografía intraoral (periapical) es el estudio principal; la CBCT de campo pequeño solo si hace falta después.',
    fuentes: [ADA + ', sección de endodoncia'] },
  { patron: /raspado|alisado|periodon|curetaje/, tratamiento: 'Periodoncia',
    estudios: ['serie', 'aleta'],
    nota: 'Se recomienda serie periapical completa y aletas de mordida verticales en pacientes con enfermedad periodontal (ADA recs. 2.4 y 2.6).',
    fuentes: [ADA + ', recs. 2.2, 2.4 y 2.6'] },
];

const norm = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Devuelve las reglas que aplican a los conceptos del presupuesto.
export function sugerencias(items) {
  const txt = items.map(i => norm(i.concepto)).join(' | ');
  return REGLAS.filter(r => r.patron.test(txt));
}

export const nombreEstudio = id => ESTUDIOS.find(e => e.id === id)?.nombre || id;
