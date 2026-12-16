import { getConfig, setConfig } from '../db.js';
import { toast, hashPin, AYUDA_IMPRESORA, logoSrc } from '../ui.js';
import { renderSecciones, leerSecciones } from '../forms.js';
import { PERFIL_SCHEMA, PERFIL_DEFAULT } from '../schemas.js';

export async function render(el) {
  const perfil = { ...PERFIL_DEFAULT, ...(await getConfig('perfil', {})) };
  const tienePin = !!(await getConfig('pinHash'));
  el.innerHTML = `
    <h1>Perfil</h1>
    <form id="pf">${renderSecciones(PERFIL_SCHEMA, perfil)}
      <fieldset class="sec"><legend>Logotipo (opcional)</legend>
        <div class="logo-row">${logoSrc(perfil) ? `<img src="${logoSrc(perfil)}" class="logo-prev" alt="">` : '<span class="hint">Sin logo</span>'}
          <input type="file" id="logo" accept="image/*">
          ${perfil.logo !== 'none' ? '<button type="button" class="btn" id="quitarLogo">Quitar logo</button>' : ''}
          ${perfil.logo ? '<button type="button" class="btn" id="logoClinica">Usar logo de la clínica</button>' : ''}</div>
      </fieldset>
      <div class="actions sticky"><button class="btn primary" type="submit">Guardar perfil</button></div>
    </form>
    <section class="card">
      <h2>Bloqueo con PIN</h2>
      <p class="sub">${tienePin ? 'El PIN está activo. La app lo pide al abrirse y tras 5 minutos en segundo plano.' : 'Recomendado: protege los expedientes si alguien más usa el teléfono.'}</p>
      <div class="btn-row"><input type="password" id="pin" inputmode="numeric" maxlength="6" placeholder="4 a 6 dígitos" class="pin-in">
        <button class="btn" id="setPin">${tienePin ? 'Cambiar PIN' : 'Activar PIN'}</button>
        ${tienePin ? '<button class="btn" id="delPin">Quitar PIN</button>' : ''}</div>
    </section>
    <section class="card"><h2>Impresora</h2>${AYUDA_IMPRESORA.replace('<details class="ayuda-print no-print">', '<details class="ayuda-print" open>')}</section>`;

  let logo = perfil.logo;
  el.querySelector('#logo').addEventListener('change', e => {
    const f = e.target.files[0]; if (!f) return;
    const img = new Image();
    img.onload = () => { // reduce el logo para no inflar los respaldos
      const s = Math.min(1, 900 / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = img.width * s; c.height = img.height * s;
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      logo = c.toDataURL('image/png'); toast('Logo listo; pulse Guardar perfil');
    };
    img.src = URL.createObjectURL(f);
  });
  el.querySelector('#quitarLogo')?.addEventListener('click', () => { logo = 'none'; toast('Logo quitado; pulse Guardar perfil'); });
  el.querySelector('#logoClinica')?.addEventListener('click', () => { logo = ''; toast('Se usará el logo de la clínica; pulse Guardar perfil'); });

  el.querySelector('#pf').addEventListener('submit', async e => {
    e.preventDefault();
    await setConfig('perfil', { ...leerSecciones(e.target, PERFIL_SCHEMA), logo });
    toast('Perfil guardado'); render(el);
  });
  el.querySelector('#setPin').addEventListener('click', async () => {
    const v = el.querySelector('#pin').value;
    if (!/^\d{4,6}$/.test(v)) return toast('El PIN debe tener de 4 a 6 dígitos', 'err');
    await setConfig('pinHash', await hashPin(v)); toast('PIN guardado'); render(el);
  });
  el.querySelector('#delPin')?.addEventListener('click', async () => { await setConfig('pinHash', null); toast('PIN eliminado'); render(el); });
}
