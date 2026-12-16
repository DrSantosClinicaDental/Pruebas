// Paginador: convierte un <article class="doc"> en hojas de tamaño real (carta,
// carta horizontal o media carta). Las mismas hojas se muestran en pantalla (a escala),
// se imprimen y se convierten en PDF, así la vista previa es idéntica al resultado.

const MM = 96 / 25.4; // px por mm en CSS
export const TAMANOS = {
  carta: { w: 215.9, h: 279.4, m: 12, nombre: 'Carta' },
  horizontal: { w: 279.4, h: 215.9, m: 10, nombre: 'Carta horizontal' },
  media: { w: 139.7, h: 215.9, m: 8, nombre: 'Media carta' },
};
const NO_DIVIDIR = /^(H1|H2|H3|H4|P|TR|IMG|SVG|SPAN|LI|DT|DD|B|STRONG|EM|A|FOOTER)$/;
const TITULO = /^(H1|H2|H3|H4|DT)$/;

function construir(article, tamano) {
  const t = TAMANOS[tamano] || TAMANOS.carta;
  const W = t.w * MM, H = t.h * MM, M = t.m * MM, PIE = 5 * MM, CH = H - 2 * M - PIE;
  const src = article.cloneNode(true);
  src.querySelectorAll('.no-print').forEach(n => n.remove());
  src.querySelectorAll('.print-only, .print-only-grid').forEach(n => n.classList.remove('print-only', 'print-only-grid'));

  const host = document.createElement('div');
  host.style.cssText = 'position:absolute;left:-20000px;top:0;visibility:hidden';
  document.body.appendChild(host);
  const wrap = document.createElement('div');
  wrap.className = 'hojas';
  host.appendChild(wrap);

  let body, abiertos, ultimo = null;
  const clases = article.className.replace(/\bdoc\b/, '').trim();
  const nueva = () => {
    const pg = document.createElement('div');
    pg.className = `hoja doc ${clases}`;
    Object.assign(pg.style, { width: W + 'px', height: H + 'px', padding: M + 'px' });
    body = document.createElement('div');
    body.className = 'hoja-cuerpo';
    pg.appendChild(body);
    wrap.appendChild(pg);
    abiertos = []; ultimo = null;
  };
  const contenedor = chain => {
    let parent = body;
    chain.forEach((orig, i) => {
      if (abiertos[i]?.orig === orig) { parent = abiertos[i].clone; return; }
      abiertos.length = i;
      const c = orig.cloneNode(false);
      if (orig.tagName === 'OL') c.start = (orig.start || 1) + (orig._n || 0);
      if (orig.tagName === 'TABLE' && orig.tHead) c.appendChild(orig.tHead.cloneNode(true));
      parent.appendChild(c);
      abiertos.push({ orig, clone: c });
      parent = c;
    });
    abiertos.length = chain.length;
    return parent;
  };
  const excede = () => body.offsetHeight > CH + 0.5;
  const conContenido = () => !!(body.textContent.trim() || body.querySelector('svg,img,table,.linea'));
  const divisible = n => n.nodeType === 1 && !NO_DIVIDIR.test(n.tagName) && !n.classList.contains('firmas') && !n.classList.contains('nosplit')
    && [...n.childNodes].filter(k => k.nodeType === 1 || k.textContent.trim()).length > 1;

  function colocar(node, chain) {
    if (node.nodeType === 3 && !node.textContent.trim()) return;
    if (node.nodeType === 1 && node.tagName === 'THEAD') return; // ya se clona con la tabla
    if (node.nodeType === 1 && node.classList.contains('salto')) {
      if (conContenido()) nueva();
      node.classList.remove('salto');
      if (!node.childNodes.length) return;
    }
    const parent = contenedor(chain);
    parent.appendChild(node);
    if (!excede()) {
      const top = abiertos[abiertos.length - 1];
      if (top?.orig.tagName === 'OL' && node.tagName === 'LI') top.orig._n = (top.orig._n || 0) + 1;
      ultimo = { node, chain };
      return;
    }
    parent.removeChild(node);
    if (divisible(node)) { [...node.childNodes].forEach(k => colocar(k, [...chain, node])); return; }
    if (conContenido()) {
      let arrastre = null; // un título no se queda solo al final de la hoja
      if (ultimo && ultimo.node.nodeType === 1 && TITULO.test(ultimo.node.tagName) && ultimo.node.parentNode) {
        arrastre = ultimo; ultimo.node.parentNode.removeChild(ultimo.node);
      }
      nueva();
      if (arrastre) colocar(arrastre.node, arrastre.chain);
      return colocar(node, chain);
    }
    contenedor(chain).appendChild(node); // no cabe ni en hoja vacía: se acepta
  }

  nueva();
  [...src.childNodes].forEach(n => colocar(n, []));
  // quita contenedores vacíos y numera
  const hojas = [...wrap.querySelectorAll('.hoja')].filter(h => h.textContent.trim() || h.querySelector('svg,table,img') || h.remove());
  hojas.forEach((h, i) => { h.classList.add('listo'); if (hojas.length > 1) h.insertAdjacentHTML('beforeend', `<div class="hoja-num">Hoja ${i + 1} de ${hojas.length}</div>`); });
  host.remove();
  return { wrap, W, H, t };
}

// Muestra las hojas a escala dentro de `destino`.
function mostrar(destino, wrap, W, H) {
  destino.innerHTML = '';
  const vista = document.createElement('div');
  vista.className = 'hojas-vista';
  destino.appendChild(vista);
  const s = Math.min(1, (vista.clientWidth || destino.clientWidth || window.innerWidth - 28) / W);
  [...wrap.children].forEach(h => {
    const marco = document.createElement('div');
    marco.className = 'hoja-marco';
    marco.style.width = W * s + 'px';
    marco.style.height = H * s + 'px';
    h.style.transform = `scale(${s})`;
    marco.appendChild(h);
    vista.appendChild(marco);
  });
}

// Monta la vista paginada en lugar del <article>. Devuelve las hojas.
export function montar(article, tamano = 'carta') {
  if (!article._orig) article._orig = article.cloneNode(true);
  const { wrap, W, H } = construir(article._orig, tamano);
  article.classList.add('montado');
  article.dataset.tamano = tamano;
  mostrar(article, wrap, W, H);
  return article;
}

// Hojas sin escala, para imprimir o generar PDF.
function hojasReales(origen, tamano) {
  const { wrap, t } = construir(origen, tamano);
  [...wrap.children].forEach(h => (h.style.transform = 'none'));
  return { wrap, t };
}

export function imprimirHojas(origen, tamano = 'carta') {
  const { wrap, t } = hojasReales(origen, tamano);
  document.getElementById('print-root')?.remove();
  const root = document.createElement('div');
  root.id = 'print-root';
  root.appendChild(wrap);
  document.body.appendChild(root);
  let st = document.getElementById('page-size');
  if (!st) { st = document.createElement('style'); st.id = 'page-size'; document.head.appendChild(st); }
  st.textContent = `@page { size: ${t.w}mm ${t.h}mm; margin: 0; }`;
  document.body.classList.add('imprimiendo');
  const fin = () => { document.body.classList.remove('imprimiendo'); root.remove(); window.removeEventListener('afterprint', fin); };
  window.addEventListener('afterprint', fin);
  setTimeout(() => { window.print(); setTimeout(fin, 1500); }, 80);
}

// ---------- PDF ----------
const cargar = src => new Promise((res, rej) => {
  if (document.querySelector(`script[src="${src}"]`)) return res();
  const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('No se pudo cargar ' + src));
  document.head.appendChild(s);
});

export async function generarPDF(origen, tamano = 'carta', nombre = 'documento') {
  await cargar('./vendor/html2canvas.min.js');
  await cargar('./vendor/jspdf.umd.min.js');
  const { wrap, t } = hojasReales(origen, tamano);
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;left:-20000px;top:0';
  host.appendChild(wrap);
  document.body.appendChild(host);
  try {
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ unit: 'mm', format: [t.w, t.h], orientation: t.w > t.h ? 'landscape' : 'portrait', compress: true });
    const hojas = [...wrap.children];
    for (let i = 0; i < hojas.length; i++) {
      const c = await window.html2canvas(hojas[i], { scale: 2.2, backgroundColor: '#ffffff', logging: false });
      if (i) pdf.addPage([t.w, t.h], t.w > t.h ? 'landscape' : 'portrait');
      pdf.addImage(c.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, t.w, t.h);
    }
    const archivo = (nombre || 'documento').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').slice(0, 80) + '.pdf';
    const blob = pdf.output('blob');
    const file = new File([blob], archivo, { type: 'application/pdf' });
    const tactil = matchMedia('(pointer: coarse)').matches;
    if (tactil && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], title: archivo }); return 'compartido'; }
      catch (e) { if (e.name === 'AbortError') return 'cancelado'; }
    }
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: archivo });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    return 'descargado';
  } finally { host.remove(); }
}

// Vista previa en ventana completa (para pantallas de trabajo como odontograma o notas).
export function vistaPrevia(article, tamano, nombre, { onPrint, onPdf } = {}) {
  const ov = document.createElement('div');
  ov.className = 'preview-ov';
  ov.innerHTML = `<div class="preview-bar"><button class="btn sm primary" data-p>🖨 Imprimir</button><button class="btn sm" data-d>⬇ PDF</button><span class="preview-t">${TAMANOS[tamano].nombre}</span><button class="btn sm" data-x>Cerrar</button></div><div class="preview-body"></div>`;
  document.body.appendChild(ov);
  document.body.classList.add('con-visor');
  const cuerpo = ov.querySelector('.preview-body');
  const { wrap, W, H } = construir(article, tamano);
  mostrar(cuerpo, wrap, W, H);
  const cerrar = () => { ov.remove(); document.body.classList.remove('con-visor'); };
  ov.querySelector('[data-x]').addEventListener('click', cerrar);
  window.addEventListener('hashchange', cerrar, { once: true });
  ov.querySelector('[data-p]').addEventListener('click', () => (onPrint ? onPrint() : imprimirHojas(article, tamano)));
  ov.querySelector('[data-d]').addEventListener('click', () => (onPdf ? onPdf() : generarPDF(article, tamano, nombre)));
}
