import { usuarioActivo } from './usuarios.js';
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
export const LOGO_DEFAULT = usuarioActivo()?.logo ?? 'assets/logo-drsantos-negro.png'; // solo el usuario que tiene logo propio
export const logoSrc = p => (p.logo === 'none' ? '' : p.logo || LOGO_DEFAULT);
export const nombreClinica = p => p.clinica || p.odontologo; // quien no tiene nombre de establecimiento usa su nombre

export async function encabezado(titulo) {
  const p = { ...PERFIL_DEFAULT, ...(await getConfig('perfil', {})) };
  const logo = logoSrc(p);
  return `<header class="doc-head${logo ? ' con-logo' : ''}">
    ${logo ? `<img src="${logo}" alt="" class="doc-logo">` : ''}
    <div class="doc-head-txt">
      ${logo ? '' : `<strong class="doc-clinica">${esc(nombreClinica(p))}</strong>`}
      <div>${logo || p.clinica ? `<b>${esc(p.odontologo)}</b> · ` : ''}${esc(p.titulo)}</div>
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

// ---------- Impresión, vista previa y PDF ----------
// Todo documento se arma en hojas reales (js/hojas.js): lo que se ve es lo que se imprime.
import { montar, imprimirHojas, generarPDF, vistaPrevia } from './hojas.js';

export const AYUDA_IMPRESORA = `<details class="ayuda-print no-print"><summary>¿Cómo imprimir en mi impresora HP?</summary>
  <ol>
    <li>Conecte el teléfono a la <strong>misma red Wi-Fi</strong> que la impresora.</li>
    <li>Solo la primera vez, en el Samsung: <em>Ajustes → Conexiones → Más ajustes de conexión → Impresión</em> y active <strong>HP Print Service Plugin</strong> (o "Servicio de impresión predeterminado"). En iPhone no hace falta: se usa AirPrint.</li>
    <li>Toque <strong>Imprimir</strong> y elija su <strong>impresora HP</strong>. Si la impresión no respeta los márgenes, use <strong>Descargar PDF</strong> e imprima el PDF: sale idéntico a la vista previa.</li>
  </ol></details>`;

export function barraImpresion({ conTamano = false, tamano = 'carta', previa = false } = {}) {
  return `<div class="print-bar no-print"><div class="btn-row">
    ${previa ? '<button class="btn primary" data-previa>👁 Vista previa</button>' : ''}
    <button class="btn${previa ? '' : ' primary'}" data-print>🖨 Imprimir</button>
    <button class="btn" data-pdf>⬇ Descargar PDF</button>
    ${conTamano ? `<select data-tamano class="sel-tamano"><option value="media"${tamano === 'media' ? ' selected' : ''}>Media carta</option><option value="carta"${tamano === 'carta' ? ' selected' : ''}>Carta</option></select>` : ''}
  </div>${AYUDA_IMPRESORA}</div>`;
}

// inline: la pantalla muestra las hojas (documentos). inline:false: pantallas de trabajo con vista previa aparte.
export function activarImpresion(el, { tamano, inline = true, nombre, onPrint } = {}) {
  const art = el.querySelector('article.doc');
  if (!art) return;
  const sel = el.querySelector('[data-tamano]');
  const tam = () => sel?.value || tamano || 'carta';
  const nom = () => nombre || (art._orig || art).querySelector('.doc-title')?.textContent || 'documento';
  const origen = () => (inline ? art._orig : art);
  if (inline) {
    montar(art, tam());
    let h; const re = () => { clearTimeout(h); h = setTimeout(() => art.isConnected && montar(art, tam()), 200); };
    window.addEventListener('resize', re);
    window.addEventListener('hashchange', () => window.removeEventListener('resize', re), { once: true });
  }
  sel?.addEventListener('change', () => inline && montar(art, tam()));
  const pdf = async btn => {
    onPrint?.();
    const txt = btn?.textContent; if (btn) { btn.disabled = true; btn.textContent = 'Generando PDF…'; }
    try { const r = await generarPDF(origen(), tam(), nom()); if (r === 'descargado') toast('PDF descargado'); }
    catch (e) { console.error(e); toast('No se pudo generar el PDF', 'err'); }
    finally { if (btn) { btn.disabled = false; btn.textContent = txt; } }
  };
  el.querySelectorAll('[data-print]').forEach(b => b.addEventListener('click', () => { onPrint?.(); imprimirHojas(origen(), tam()); }));
  el.querySelectorAll('[data-pdf]').forEach(b => b.addEventListener('click', () => pdf(b)));
  el.querySelectorAll('[data-previa]').forEach(b => b.addEventListener('click', () =>
    vistaPrevia(origen(), tam(), nom(), { onPrint: () => { onPrint?.(); imprimirHojas(origen(), tam()); }, onPdf: () => pdf() })));
}

export const volver = (href, texto = 'Volver') => `<a class="back no-print" href="${href}">‹ ${texto}</a>`;
