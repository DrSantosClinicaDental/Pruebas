// Service worker: guarda la app para que abra sin internet.
// Al publicar cambios, suba el número de VERSION para que el teléfono se actualice.
const VERSION = 'v1.11.1';
const CACHE = 'expediente-' + VERSION;
const ARCHIVOS = [
  './', './index.html', './manifest.webmanifest', './css/app.css',
  './js/app.js', './js/db.js', './js/ui.js', './js/forms.js', './js/schemas.js',
  './js/views/inicio.js', './js/views/pacientes.js', './js/views/historia.js',
  './js/views/notas.js', './js/views/perfil.js', './js/views/respaldo.js',
  './js/views/odontograma.js', './js/views/estudios.js', './js/views/receta.js', './js/views/vademecum.js',
  './js/odonto-catalogo.js', './js/estudios-catalogo.js', './js/sync.js', './js/usuarios.js', './js/views/registro.js', './js/views/ilustraciones.js', './js/vademecum.js', './js/docs-contenido.js',
  './js/views/documentos.js', './js/views/presupuestos.js', './js/hojas.js', './js/situaciones.js', './js/views/situacion-ui.js', './js/indicaciones.js', './js/receta-util.js', './js/farmaco-info.js',
  './assets/logo-drsantos.png', './assets/logo-drsantos-negro.png',
  './vendor/html2canvas.min.js', './vendor/jspdf.umd.min.js',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('expediente-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Primero la copia guardada (rápido y sin conexión); si no existe, la red.
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.endsWith('.mp4')) return; // Safari necesita pedir el video por partes directo a la red
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
