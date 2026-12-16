import { getConfig } from './db.js';
import { PERFIL_DEFAULT } from './schemas.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function toast(msg, tipo = '') {
  const t = document.getElementById('toast');
  t.textContent = msg; t.className = 'show ' + tipo;
  clearTimeout(t._h); t._h = setTimeout(() => (t.className = ''), 2600);
}

export const diaLocal = iso => { const d = new Date(iso); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
export const hoyISO = () => {
  const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};

export function fmtFecha(iso) {
  if (!iso) return '—';
  const d = new Date(iso.length === 10 ? iso + 'T12:00:00' : iso);
  return d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
}
export function fmtFechaHora(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('es-MX', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function edad(fechaNac) {
  if (!fechaNac) return '';
  const n = new Date(fechaNac + 'T12:00:00'), h = new Date();
  let a = h.getFullYear() - n.getFullYear();
  let m = h.getMonth() - n.getMonth();
  if (h.getDate() < n.getDate()) m--;
  if (m < 0) { a--; m += 12; }
  if (a < 0) return '';
  return a < 3 ? `${a} a ${m} m` : `${a} años`;
}
export function edadAnios(fechaNac) {
  if (!fechaNac) return null;
  const n = new Date(fechaNac + 'T12:00:00'), h = new Date();
  let a = h.getFullYear() - n.getFullYear();
  if (h < new Date(h.getFullYear(), n.getMonth(), n.getDate())) a--;
  return a;
}

export const nombreCompleto = p => [p?.nombre, p?.apellido1, p?.apellido2].filter(Boolean).join(' ');

// Encabezado para todos los documentos impresos (datos del perfil profesional).
export async function encabezado(titulo) {
  const p = { ...PERFIL_DEFAULT, ...(await getConfig('perfil', {})) };
  return `<header class="doc-head">
    ${p.logo ? `<img src="${p.logo}" alt="" class="doc-logo">` : ''}
    <div>
      <strong class="doc-clinica">${esc(p.clinica)}</strong>
      <div>${esc(p.odontologo)} · ${esc(p.titulo)}</div>
      <div>${esc(p.institucion)} · Cédula profesional ${esc(p.cedula)}${p.cedulaEsp ? ` · Cédula de especialidad ${esc(p.cedulaEsp)}` : ''}</div>
      <div>${esc(p.domicilio)}${p.telefono ? ' · Tel. ' + esc(p.telefono) : ''}</div>
    </div>
  </header>
  <h1 class="doc-title">${esc(titulo)}</h1>`;
}

export async function hashPin(pin) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('expediente-dental:' + pin));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

// ---------- Impresión (HP u otra impresora vía Android/iOS) ----------
// window.print() abre el diálogo del sistema: ahí se elige la impresora HP o "Guardar como PDF".
export function imprimir(tamano = 'carta') {
  let st = document.getElementById('page-size');
  if (!st) { st = document.createElement('style'); st.id = 'page-size'; document.head.appendChild(st); }
  st.textContent = tamano === 'media'
    ? '@page { size: 139.7mm 215.9mm; margin: 8mm; } body { font-size: 9.5pt !important; }'
    : tamano === 'horizontal' ? '@page { size: letter landscape; margin: 10mm; }'
    : '@page { size: letter; margin: 12mm; }';
  setTimeout(() => window.print(), 50);
}

export const AYUDA_IMPRESORA = `<details class="ayuda-print no-print"><summary>¿Cómo imprimir en mi impresora HP?</summary>
  <ol>
    <li>Conecte el teléfono a la <strong>misma red Wi-Fi</strong> que la impresora.</li>
    <li>Solo la primera vez, en el Samsung: <em>Ajustes → Conexiones → Más ajustes de conexión → Impresión</em> y active <strong>HP Print Service Plugin</strong> (o "Servicio de impresión predeterminado"). Si no aparece, instálelo desde Play Store. En iPhone no hace falta: se usa AirPrint.</li>
    <li>Toque <strong>Imprimir</strong>. Arriba de la vista previa cambie "Guardar como PDF" por su <strong>impresora HP</strong>, revise el tamaño de papel y toque el botón de imprimir.</li>
  </ol></details>`;

// Botonera estándar: Imprimir + (opcional) tamaño de papel + ayuda.
export function barraImpresion({ conTamano = false, tamano = 'carta' } = {}) {
  return `<div class="print-bar no-print"><div class="btn-row">
    <button class="btn primary" data-print>🖨 Imprimir / PDF</button>
    ${conTamano ? `<select data-tamano class="sel-tamano"><option value="media"${tamano === 'media' ? ' selected' : ''}>Media carta</option><option value="carta"${tamano === 'carta' ? ' selected' : ''}>Carta</option></select>` : ''}
  </div>${AYUDA_IMPRESORA}</div>`;
}
export function activarImpresion(el) {
  el.querySelectorAll('[data-print]').forEach(b => b.addEventListener('click', () => imprimir(el.querySelector('[data-tamano]')?.value || 'carta')));
}

export const volver = (href, texto = 'Volver') => `<a class="back no-print" href="${href}">‹ ${texto}</a>`;
