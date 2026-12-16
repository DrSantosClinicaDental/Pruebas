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

## Hecho (sesión 3)
- Sección Documentos (#/documentos, js/views/documentos.js + js/docs-contenido.js): HC en blanco de 2 hojas (NOM-013 9.2), 11 consentimientos (NOM-013 9.6.9 + NOM-004 10.1.1, dos testigos; al imprimirlos con paciente se registran en el store consentimientos), carta de alta voluntaria (9.7), aviso de privacidad integral y simplificado (LFPDPPP 2025), 7 protocolos de control de infecciones, 10 protocolos clínicos, 6 bitácoras horizontales + bitácora diaria de pacientes generada desde la app, letreros (lavado de manos, RPBI, rayos X, privacidad). El letrero antitabaco se imprime del manual oficial de COFEPRIS.
- Presupuestos (#/presupuestos/:pid): precio libre por concepto, descuento $ o %, vigencia, importar del plan del odontograma, anticipos y abonos con recibo imprimible, pagos anulables con motivo. Sin IVA. DB_VERSION 2 (store presupuestos).
- Impresión: js/hojas.js pagina cada <article class="doc"> en hojas reales (carta, horizontal, media carta) con medidas en mm/pt. La pantalla muestra esas hojas a escala; Imprimir usa las mismas hojas (#print-root, @page margin 0) y Descargar PDF las rasteriza con html2canvas + jsPDF (vendor/, en caché offline). En móvil el PDF se comparte (Guardar en Archivos / Imprimir). Pantallas de trabajo (odontograma, notas) usan Vista previa en ventana completa. Estilos de hoja: bloque '.hoja' en app.css (sin @media print salvo #print-root y visor).
- HC en blanco rediseñada en rejilla de 12 columnas (.hc2), 2 hojas exactas.
- Guía de regularización (doc en Claude): https://claude.ai/artifact/22NLaWjGR7yAyjvwvcunYt
- Publicado en https://drsantosclinicadental.github.io/Pruebas/ (repo DrSantosClinicaDental/Pruebas, raíz; sw v1.3.0).

## Hecho (sesión 4)
- Vademécum por situación clínica (js/situaciones.js + js/views/situacion-ui.js): 21 situaciones en 7 categorías (dolor, infección, cirugía e implantes, encías, profilaxis, mucosa, niños). Cada una: "Primero" (tratamiento local), recomendado, alternativas (dolor intenso, alergia o contraindicación a AINE, alergia a penicilina con o sin anafilaxia, embarazo, niño, falla), evitar y fuentes (ADA 2024 dolor, ADA 2019 antibióticos, AHA, Cochrane implantes, AAPD 2025, FDA, HSE, SDCEP). En la receta resalta "Aplica a este paciente" y marca en rojo lo que choca con alergias; botón Agregar a la receta. MEDS_EXTRA añade cefalexina, dexametasona, nistatina, fluconazol, valaciclovir, aciclovir y triamcinolona. sw v1.4.0.

## Pendiente
- Constancia dental para paciente (azafata): en espera de los datos de la exploración.
- Nube cifrada: requiere que el usuario cree cuenta en Supabase y elija contraseña maestra (cifrado en el teléfono; si la olvida, no hay recuperación).
- Indicaciones postoperatorias por procedimiento (editables, imprimibles y para enviar).
- **Sesión 3:** consentimientos por especialidad (texto original, firma en pantalla), indicaciones postoperatorias editables, documentación COFEPRIS/COESPRIS (bitácora de esterilización digital e imprimible: fecha, instrumental, ciclo/lote, temperatura y presión, inicio y fin, indicador químico, control biológico, responsable).

## Sesión 5 — Recetas (v1.5.0)
- Nueva sección **Recetas** (`#/recetas`, mosaico en Inicio). Flujo: elegir 🇲🇽 México / 🇺🇸 USA → datos del paciente (registrado o a mano; fecha = hoy) → medicamentos (vademécum, situación clínica o calculadora pediátrica; indicación generada y editable) → indicaciones posoperatorias opcionales por procedimiento (`js/indicaciones.js`, editables).
- `js/receta-util.js`: formas, frecuencias, texto en español/inglés (Sig), cantidad a surtir con número y letra, lista de controlados en USA.
- Hoja carta completa: logo, datos del odontólogo, tabla del paciente, ℞, recuadro de sello y línea de firma al pie; hoja 2 con indicaciones al paciente. USA: bilingüe, Disp/Refills, domicilio del paciente obligatorio, teléfono del consultorio obligatorio, bloquea controlados (22 TAC §291.34(b)(2)(C)). México: RIS arts. 29 y 30.
- Logo de la clínica por defecto (`assets/logo-drsantos.png`, extraído de la foto) en todos los documentos; en Perfil se puede quitar o cambiar (`logo:'none'` = sin logo). `logoSrc()` en ui.js.
- Rutas nuevas: `#/recetas`, `#/receta/nueva(/mx|us)`, `#/receta/ver/:id`. Las recetas antiguas siguen abriendo.
- Pruebas: /tmp/rx.py (flujo MX y USA, PDF 2 hojas, bloqueo de tramadol).

## Sesión 6 — Vademécum ampliado y receta segura (v1.6.0)
- `js/farmaco-info.js`: contraindicaciones clave, clasificación (antibiótico = farmacia retiene; Fracción III = controlado), `noUS` (no se vende en EE. UU.), marcas verificadas por presentación (Tempra, Flanax, Dolac, Cataflam DD, Arcoxia, Neo-Melubrina, Dorixina, Dorixina Flam, Dalacin C, Flagyl, Augmentin, Vantal, Perioxidin). Regex de estupefacientes (bloquea) y Fracción III.
- Nuevos fármacos: naproxeno sódico 550, diclofenaco potásico 50, etoricoxib 90 (máx. 3 días), metamizol 500, clonixinato 125/250, clonixinato/diclofenaco 250/50, bencidamina 0.15 %; ketorolaco y paracetamol/tramadol con datos de etiqueta FDA. Tramadol = Fracción III desde 14-jul-2026.
- Situaciones: alternativas de dolor (otro AINE, metamizol, clonixinato, tramadol último recurso, hipertensión, AINE contraindicado, embarazo, niño); alveolitis con manejo local (Cochrane 2022); aftas con bencidamina, clorhexidina y triamcinolona. Indicaciones al paciente: alveolitis y aftas.
- Receta: marca de ejemplo editable + leyenda de intercambiable; controlados Fracción III en hoja aparte (folio -C); hoja para el paciente con tabla de medicamentos + indicaciones; "Fin de la prescripción: N (letra)"; espacio en blanco cancelado con línea; estupefacientes bloqueados; en USA bloquea los que no se venden allá. Logo por defecto en blanco y negro.
- Prueba: /tmp/rx2.py.
