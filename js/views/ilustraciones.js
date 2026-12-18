// Videos ilustrativos (3D estilo caricatura) para explicar procedimientos al paciente.
import { esc } from '../ui.js';

export const VIDEOS = [
  { id: 'endodoncia', titulo: 'Endodoncia', desc: 'Caries profunda, acceso, limpieza y conformación del conducto, obturación con gutapercha y restauración.' },
  { id: 'corona', titulo: 'Preparación y corona', desc: 'Diente debilitado por una restauración grande, preparación (reducción oclusal y axial con margen en chaflán) y colocación de la corona.' },
  { id: 'alineadores', titulo: 'Alineadores y attachments', desc: 'Arcada inferior con apiñamiento, colocación de attachments de resina, alineador transparente, movimiento por etapas y retiro de attachments al terminar.' },
  { id: 'poste', titulo: 'Poste y corona', desc: 'Diente con tratamiento de conductos y poca estructura: espacio para poste dejando gutapercha apical, poste, reconstrucción, preparación con férula y corona.' },
];

export function render(el) {
  el.innerHTML = `<h1>Ilustraciones</h1>
    <p class="sub">Videos cortos, sin voz, para explicarle al paciente su tratamiento. Toque el video para reproducir o pausar; use pantalla completa en el iPad.</p>
    <div class="videos">${VIDEOS.map(v => `<section class="card video-card">
      <h2>${esc(v.titulo)}</h2>
      <video src="assets/videos/${v.id}.mp4" poster="assets/videos/${v.id}.jpg" controls playsinline preload="none"></video>
      <p class="hint">${esc(v.desc)}</p></section>`).join('')}</div>`;
  // solo un video a la vez
  el.querySelectorAll('video').forEach(v => v.addEventListener('play', () => el.querySelectorAll('video').forEach(o => { if (o !== v) o.pause(); })));
}
