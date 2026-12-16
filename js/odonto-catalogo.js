// Catálogo del odontograma. Convención de color: rojo = patología o pendiente,
// azul = existente o realizado. "cara" se marca por superficie; "diente" con símbolo.
// Símbolos: fill (rellena cara), x, circulo, linea (conducto), zigzag, texto.

export const HALLAZGOS = [
  { id: 'caries', nombre: 'Caries', tipo: 'cara', color: 'rojo', simbolo: 'fill' },
  { id: 'restauracion', nombre: 'Restauración en buen estado', tipo: 'cara', color: 'azul', simbolo: 'fill' },
  { id: 'restDefectuosa', nombre: 'Restauración defectuosa / filtrada', tipo: 'cara', color: 'naranja', simbolo: 'fill' },
  { id: 'sellador', nombre: 'Sellador', tipo: 'cara', color: 'verde', simbolo: 'fill' },
  { id: 'lesionCervical', nombre: 'Lesión cervical no cariosa', tipo: 'cara', color: 'amarillo', simbolo: 'fill' },
  { id: 'ausente', nombre: 'Ausente', tipo: 'diente', color: 'azul', simbolo: 'x' },
  { id: 'extraccionInd', nombre: 'Extracción indicada', tipo: 'diente', color: 'rojo', simbolo: 'x' },
  { id: 'restoRadicular', nombre: 'Resto radicular', tipo: 'diente', color: 'rojo', simbolo: 'texto', texto: 'RR' },
  { id: 'fractura', nombre: 'Fractura', tipo: 'diente', color: 'rojo', simbolo: 'zigzag' },
  { id: 'endoPrevia', nombre: 'Endodoncia previa', tipo: 'diente', color: 'azul', simbolo: 'linea' },
  { id: 'endoIndicada', nombre: 'Endodoncia indicada', tipo: 'diente', color: 'rojo', simbolo: 'linea' },
  { id: 'corona', nombre: 'Corona', tipo: 'diente', color: 'azul', simbolo: 'circulo' },
  { id: 'implante', nombre: 'Implante', tipo: 'diente', color: 'azul', simbolo: 'texto', texto: 'IMP' },
  { id: 'protesisFija', nombre: 'Prótesis fija (pilar o póntico)', tipo: 'diente', color: 'azul', simbolo: 'texto', texto: 'PF' },
  { id: 'erupcion', nombre: 'En erupción', tipo: 'diente', color: 'azul', simbolo: 'texto', texto: 'ER' },
  { id: 'retenido', nombre: 'Retenido / incluido', tipo: 'diente', color: 'rojo', simbolo: 'texto', texto: 'RET' },
  { id: 'movilidad', nombre: 'Movilidad', tipo: 'diente', color: 'rojo', simbolo: 'texto', texto: 'MOV' },
  { id: 'observacion', nombre: 'Otra observación', tipo: 'diente', color: 'rojo', simbolo: 'texto', texto: '•' },
];

export const TRATAMIENTOS = [
  { id: 'resina', nombre: 'Resina', tipo: 'cara', simbolo: 'fill' },
  { id: 'ionomero', nombre: 'Ionómero de vidrio', tipo: 'cara', simbolo: 'fill' },
  { id: 'selladorTx', nombre: 'Sellador de fosetas y fisuras', tipo: 'cara', simbolo: 'fill' },
  { id: 'incrustacion', nombre: 'Incrustación', tipo: 'cara', simbolo: 'fill' },
  { id: 'endodoncia', nombre: 'Endodoncia', tipo: 'diente', simbolo: 'linea' },
  { id: 'pulpotomia', nombre: 'Pulpotomía', tipo: 'diente', simbolo: 'texto', texto: 'PT' },
  { id: 'pulpectomia', nombre: 'Pulpectomía', tipo: 'diente', simbolo: 'texto', texto: 'PP' },
  { id: 'poste', nombre: 'Poste / reconstrucción', tipo: 'diente', simbolo: 'texto', texto: 'P' },
  { id: 'coronaTx', nombre: 'Corona', tipo: 'diente', simbolo: 'circulo' },
  { id: 'coronaAcero', nombre: 'Corona de acero', tipo: 'diente', simbolo: 'texto', texto: 'CA' },
  { id: 'carilla', nombre: 'Carilla', tipo: 'diente', simbolo: 'texto', texto: 'CAR' },
  { id: 'extraccion', nombre: 'Extracción', tipo: 'diente', simbolo: 'x' },
  { id: 'cirugiaTercer', nombre: 'Cirugía de tercer molar', tipo: 'diente', simbolo: 'x' },
  { id: 'implanteTx', nombre: 'Implante', tipo: 'diente', simbolo: 'texto', texto: 'IMP' },
  { id: 'otroDiente', nombre: 'Otro (por diente)', tipo: 'diente', simbolo: 'texto', texto: '•' },
  { id: 'profilaxis', nombre: 'Profilaxis', tipo: 'general' },
  { id: 'raspado', nombre: 'Raspado y alisado radicular', tipo: 'general' },
  { id: 'blanqueamiento', nombre: 'Blanqueamiento', tipo: 'general' },
  { id: 'fluor', nombre: 'Aplicación de flúor', tipo: 'general' },
  { id: 'protesisRem', nombre: 'Prótesis removible / total', tipo: 'general' },
  { id: 'ortodonciaTx', nombre: 'Ortodoncia', tipo: 'general' },
  { id: 'otroGeneral', nombre: 'Otro (general)', tipo: 'general' },
];

export const COLORES = { rojo: '#d92d20', azul: '#1d4ed8', naranja: '#ea7a0c', verde: '#15803d', amarillo: '#ca8a04' };

export const ARCADAS = {
  sup: [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28],
  inf: [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38],
  supT: [55, 54, 53, 52, 51, 61, 62, 63, 64, 65],
  infT: [85, 84, 83, 82, 81, 71, 72, 73, 74, 75],
};
export const TODOS = [...ARCADAS.sup, ...ARCADAS.inf, ...ARCADAS.supT, ...ARCADAS.infT].map(String);

// Nombre de cada superficie según la posición en el dibujo (FDI).
export function carasPos(od) {
  const q = Math.floor(od / 10), n = od % 10;
  const superior = [1, 2, 5, 6].includes(q);
  const ladoDerPaciente = [1, 4, 5, 8].includes(q); // se dibuja a la izquierda de la pantalla
  const anterior = n <= 3;
  return {
    top: superior ? 'V' : 'L', bottom: superior ? 'P' : 'V',
    left: ladoDerPaciente ? 'D' : 'M', right: ladoDerPaciente ? 'M' : 'D',
    center: anterior ? 'I' : 'O', superior,
  };
}
export const NOMBRE_CARA = { V: 'Vestibular', P: 'Palatina', L: 'Lingual', M: 'Mesial', D: 'Distal', O: 'Oclusal', I: 'Incisal' };
