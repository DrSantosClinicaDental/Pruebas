# CONTEXTO — Expediente Dr. Santos Clínica Dental (PWA)

Pega este archivo al iniciar una sesión nueva.

## Decisiones tomadas
- Usuario único (C.D. Sebastián Roberto Santos Sánchez, céd. 15499482, UACJ). Máx. 2 dispositivos; principal: Samsung S23.
- Datos SOLO en el teléfono (IndexedDB). Sin servidor. Respaldo manual en JSON (Respaldo → Compartir/Descargar); restaurar = reemplazar todo.
- Publicación: GitHub Pages, cuenta DrSantosClinicaDental. El código es público; los datos de pacientes nunca salen del teléfono.
- Sin herramientas de compilación: HTML + CSS + JavaScript (módulos ES). Se edita y se sube tal cual.
- Notación dental FDI. Expediente apegado a NOM-004-SSA3-2012: historias versionadas (no se sobrescriben), notas de evolución inmutables, bitácora interna (store `auditoria`).
- Recetas: impresas para firma autógrafa (RIS art. 29). Dosis del vademécum con campos "fuente" y "validado por"; calculadora pediátrica orientativa con tope máximo.

## Estructura
```
index.html, manifest.webmanifest, sw.js (subir VERSION en cada cambio)
css/app.css
js/app.js        rutas (#/...), PIN, registro del service worker
js/db.js         IndexedDB: config, pacientes, historias, notas, odontograma, estudios, recetas,
                 consentimientos, bitacoras, auditoria (ya creados) + exportar/importar
js/ui.js         utilidades, encabezado de impresión, hashPin
js/forms.js      motor de formularios (text, number, date, select, check, checks, matrix, yesnolist, calc)
js/schemas.js    PERFIL, PACIENTE, HC_GENERAL, ESPECIALIDADES (7), NOTA
js/views/        inicio, pacientes (lista/form/detalle), historia (editar/imprimir/alertasClinicas),
                 notas, perfil (logo + PIN + ayuda impresora), respaldo,
                 odontograma (hallazgos / plan con costos), estudios (visor), receta (calculadora + ver), vademecum
js/odonto-catalogo.js  códigos del odontograma (FDI, caras V/P/L/M/D/O/I)
js/vademecum.js  fármacos, presentaciones, rangos pediátricos con fuente, calcular(), conflictoAlergia()
```
`alertasClinicas(hc)` en historia.js devuelve alergias y medicamentos de riesgo → reutilizar en el recetario.

## Hecho (sesión 1)
PWA instalable, perfil profesional precargado, PIN, pacientes con folio DS-0001, historia clínica general + 7 módulos por especialidad, impresión/PDF, notas de evolución, respaldo/restauración.

## Hecho (sesión 2)
Impresión unificada (ui.js: barraImpresion/activarImpresion/imprimir con tamaño Carta o Media carta + ayuda para impresora HP vía HP Print Service Plugin). Odontograma SVG con hallazgos y plan (rojo pendiente / azul realizado), registros anulables con motivo, filtro "ver al" por fecha, precios recordados, impresión de plan y presupuesto con firmas. Estudios: subir varias fotos/PDF, tipo, fecha, O.D., visor con zoom, negativo, brillo y contraste, compartir, anular. Receta: calculadora pediátrica (tope por toma y por día, redondeo a 0.5 mL o 0.1 mL en gotas, edad mínima), alerta de alergia cruzada, folio R-00001, impresión media carta. Vademécum con validación por fármaco y medicamentos propios.
Publicado en GitHub Pages: repositorio DrSantosClinicaDental/Pruebas, carpeta /expediente (sw VERSION v1.1.0).

## Pendiente
- **Sesión 3:** consentimientos por especialidad (texto original, firma en pantalla), indicaciones postoperatorias editables, documentación COFEPRIS/COESPRIS (bitácora de esterilización digital e imprimible: fecha, instrumental, ciclo/lote, temperatura y presión, inicio y fin, indicador químico, control biológico, responsable).
