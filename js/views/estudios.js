import { get, put, uid, byIndex } from '../db.js';
import { esc, nombreCompleto, fmtFecha, hoyISO, toast, volver } from '../ui.js';

export const TIPOS_ESTUDIO = ['Radiografía periapical', 'Aleta de mordida', 'Oclusal', 'Panorámica', 'Lateral de cráneo', 'Tomografía (CBCT)', 'Fotografía clínica', 'Laboratorio', 'Otro'];

// Reduce fotos muy grandes (cámara del S23) sin perder detalle diagnóstico.
async function prepararImagen(file) {
  if (!file.type.startsWith('image/') || file.size < 1.5e6) return { blob: file };
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, 2600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.92));
  return { blob, ancho: c.width, alto: c.height };
}

export async function render(el, pid, odFiltro = '') {
  const p = await get('pacientes', pid);
  if (!p) { el.innerHTML = '<p class="card">Paciente no encontrado.</p>'; return; }
  const urls = [];
  const url = b => { const u = URL.createObjectURL(b); urls.push(u); return u; };
  window.addEventListener('hashchange', () => urls.forEach(URL.revokeObjectURL), { once: true });

  let todos = (await byIndex('estudios', 'pacienteId', pid)).filter(e => !e.anulado);
  const f = { tipo: '', od: odFiltro };

  const draw = () => {
    const lista = todos.filter(e => (!f.tipo || e.tipo === f.tipo) && (!f.od || (e.od || []).includes(f.od)))
      .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado.localeCompare(a.creado));
    el.innerHTML = `
      ${volver(`#/paciente/${pid}`)}
      <h1>Estudios diagnósticos</h1>
      <p class="sub">${esc(nombreCompleto(p))} · ${esc(p.folio)}</p>
      <details class="card" ${todos.length ? '' : 'open'}><summary><strong>+ Agregar estudio</strong></summary>
        <form id="ef" class="grid1">
          <label class="field"><span>Archivo(s): foto, radiografía o PDF</span><input type="file" name="arch" accept="image/*,application/pdf" multiple required></label>
          <label class="field"><span>Tipo</span><select name="tipo">${TIPOS_ESTUDIO.map(t => `<option>${t}</option>`).join('')}</select></label>
          <label class="field"><span>Fecha del estudio</span><input type="date" name="fecha" value="${hoyISO()}" required></label>
          <label class="field"><span>O.D. relacionados (FDI, separados por coma)</span><input name="od" inputmode="numeric" value="${esc(odFiltro)}" placeholder="p. ej. 36, 37"></label>
          <label class="field"><span>Interpretación / notas</span><textarea name="nota" rows="2"></textarea></label>
          <button class="btn primary" type="submit">Guardar</button>
        </form>
      </details>
      <div class="toolbar">
        <select id="ftipo"><option value="">Todos los tipos</option>${TIPOS_ESTUDIO.map(t => `<option${t === f.tipo ? ' selected' : ''}>${t}</option>`).join('')}</select>
        <input id="fod" inputmode="numeric" placeholder="Filtrar O.D." value="${esc(f.od)}">
      </div>
      <div class="galeria">${lista.map(e => `
        <button class="est" data-id="${e.id}">
          ${e.mime === 'application/pdf' ? '<div class="pdf">PDF</div>' : `<img src="${url(e.archivo)}" alt="" loading="lazy">`}
          <span><strong>${esc(e.tipo)}</strong><br>${fmtFecha(e.fecha)}${e.od?.length ? ' · O.D. ' + esc(e.od.join(', ')) : ''}</span>
        </button>`).join('') || '<p class="empty">Sin estudios.</p>'}</div>`;

    el.querySelector('#ftipo').addEventListener('change', e => { f.tipo = e.target.value; draw(); });
    el.querySelector('#fod').addEventListener('change', e => { f.od = e.target.value.trim(); draw(); });
    el.querySelectorAll('.est').forEach(b => b.addEventListener('click', () => visor(todos.find(x => x.id === b.dataset.id))));
    el.querySelector('#ef').addEventListener('submit', async ev => {
      ev.preventDefault();
      const fm = ev.target, files = [...fm.arch.files];
      const od = fm.od.value.split(/[\s,;]+/).map(s => s.trim()).filter(Boolean);
      toast('Guardando…');
      for (const file of files) {
        const { blob, ancho, alto } = await prepararImagen(file);
        const reg = { id: uid(), pacienteId: pid, tipo: fm.tipo.value, fecha: fm.fecha.value, od, nota: fm.nota.value.trim(),
          archivo: blob, mime: blob.type || file.type, nombre: file.name, ancho, alto, creado: new Date().toISOString(), anulado: null };
        await put('estudios', reg); todos.push(reg);
      }
      toast(`${files.length} estudio(s) guardado(s)`); draw();
    });
  };

  function visor(e) {
    if (e.mime === 'application/pdf') { window.open(url(e.archivo), '_blank'); return; }
    const v = document.createElement('div');
    v.className = 'visor';
    v.innerHTML = `
      <div class="visor-bar no-print">
        <button class="btn sm" data-z="-1">−</button><button class="btn sm" data-z="1">+</button>
        <button class="btn sm" id="neg">Negativo</button>
        <label>Brillo <input type="range" id="br" min="50" max="200" value="100"></label>
        <label>Contraste <input type="range" id="ct" min="50" max="250" value="100"></label>
        <button class="btn sm" id="vprint">🖨</button><button class="btn sm" id="vshare">Compartir</button>
        <button class="btn sm" id="vanular">Anular</button><button class="btn sm primary" id="vcerrar">Cerrar</button>
      </div>
      <div class="visor-img"><img src="${url(e.archivo)}" alt=""></div>
      <div class="visor-info"><strong>${esc(e.tipo)}</strong> · ${fmtFecha(e.fecha)}${e.od?.length ? ' · O.D. ' + esc(e.od.join(', ')) : ''} · ${esc(nombreCompleto(p))}${e.nota ? `<br>${esc(e.nota)}` : ''}</div>`;
    document.body.appendChild(v); document.body.classList.add('con-visor');
    const img = v.querySelector('img');
    let zoom = 1, neg = false;
    const aplicar = () => {
      img.style.width = (zoom * 100) + '%';
      img.style.filter = `brightness(${v.querySelector('#br').value}%) contrast(${v.querySelector('#ct').value}%)${neg ? ' invert(1)' : ''}`;
    };
    v.querySelectorAll('[data-z]').forEach(b => b.addEventListener('click', () => { zoom = Math.min(5, Math.max(1, zoom + (+b.dataset.z) * 0.5)); aplicar(); }));
    v.querySelector('#neg').addEventListener('click', () => { neg = !neg; aplicar(); });
    v.querySelectorAll('input[type=range]').forEach(r => r.addEventListener('input', aplicar));
    const cerrar = () => { v.remove(); document.body.classList.remove('con-visor'); };
    v.querySelector('#vcerrar').addEventListener('click', cerrar);
    window.addEventListener('hashchange', cerrar, { once: true });
    v.querySelector('#vprint').addEventListener('click', () => window.print());
    v.querySelector('#vshare').addEventListener('click', async () => {
      const ext = (e.mime || 'image/jpeg').split('/')[1].replace('jpeg', 'jpg');
      const file = new File([e.archivo], `${e.tipo}-${e.fecha}.${ext}`.replace(/[^\w.\-]+/g, '_'), { type: e.mime });
      if (navigator.canShare?.({ files: [file] })) navigator.share({ files: [file] }).catch(() => {});
      else toast('Este navegador no permite compartir archivos', 'err');
    });
    v.querySelector('#vanular').addEventListener('click', async () => {
      const motivo = prompt('Motivo de la anulación (el estudio se oculta pero queda registrado):');
      if (!motivo) return;
      e.anulado = { fecha: new Date().toISOString(), motivo };
      await put('estudios', e); todos = todos.filter(x => x.id !== e.id);
      cerrar(); toast('Estudio anulado'); draw();
    });
  }

  draw();
}
