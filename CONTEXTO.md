# CONTEXTO — App "Expediente Dr. Santos Clínica Dental" (PWA)

Adjunte este archivo y el .zip de la app al iniciar una conversación nueva.
Estado al 16 de diciembre de 2026 · versión publicada **v1.11.1**.

## Para Claude: cómo trabajar con este usuario
- Usuario: C.D. Sebastián Roberto Santos Sánchez, Cirujano Dentista (UACJ), cédula 15499482. Clínica "Dr. Santos Clínica Dental", Av. Plutarco Elías Calles #315, Col. Colegio, C.P. 32340, Cd. Juárez, Chih. Trabaja solo. Sitio público para pacientes: clinicadentaldrsantos.com (no tiene relación con la app).
- Escribe en español de México; responder en español, claro y sin tecnicismos (no es programador).
- Tiene plan de $20: ahorrar tokens. No reescribir archivos que ya funcionan; editar solo lo necesario; respuestas breves.
- Reglas del usuario: **no inventar ni un mínimo detalle**; investigar en internet y citar fuentes confiables (normas, guías, etiquetas oficiales); redactar con texto original (no copiar sus formatos); todo imprimible en **blanco y negro** en su impresora HP y descargable en PDF, con vista previa idéntica a la impresión. Todo procedimiento se hace en la unidad dental (no mencionar quirófano ni área de lavado de manos).
- Ilustraciones: exige exactitud anatómica (ejemplo de error reprobado: pulpa bajando por la furca entre dos raíces en vez de entrar a cada conducto). No copiar ilustraciones de internet; usar referencias anatómicas y, si se usan imágenes ajenas, solo con licencia que lo permita (p. ej. CC BY con atribución).
- Ya autorizó que Claude haga los cambios y los suba a GitHub ("tú harás todo").
- Los datos de pacientes nunca van al repositorio (es público).

## Usuarios (desde v1.11.0)
- La app tiene dos usuarios en js/usuarios.js: **Dr. Santos** (base IndexedDB `expediente-dental`, folios DS-, logo de la clínica) y **Dra. Martha Imelda Sánchez Sapién** (Cirujano Dentista, U.A.G., céd. 1093598, Plutarco Elías Calles #315 Sur, Fracc. El Colegio; tel. consultorio 251-9940, cel. (656) 638-0579; base `expediente-dental-msanchez`, folios MS-, SIN logo de Dr. Santos).
- Al abrir: "¿Quién entra?" → PIN del usuario (se crea obligatoriamente la primera vez). Opción "Entrar siempre con este usuario en este dispositivo" (localStorage usuarioFijo). "Cambiar de usuario" en Inicio y en la pantalla de PIN.
- "¿Olvidó su PIN?" en la pantalla del PIN: con la clave para compartir (claveSync) crea PIN nuevo sin perder datos; si no, "BORRAR" elimina solo la base de ese usuario en ese equipo para volver a recibirla por AirDrop. Tras 5 PIN incorrectos espera 30 s. Ya no existe "Quitar PIN".
- Cada usuario: su propio perfil, PIN, pacientes, respaldos y archivos de AirDrop; un archivo de un usuario no se puede recibir/restaurar en otro.
- Textos neutros en género donde aparece el nombre del odontólogo; si no hay nombre de establecimiento se usa el nombre del odontólogo.

## Dónde está
- App: https://drsantosclinicadental.github.io/Pruebas/ (GitHub Pages, rama main, raíz).
- Repo: DrSantosClinicaDental/Pruebas. Para trabajar: adjuntar el repo a la sesión (add_repo) y clonarlo, o descomprimir el .zip.
- Publicar: copiar los archivos al clon del repo, **subir `VERSION` en sw.js** (y agregar archivos nuevos a la lista `ARCHIVOS` de sw.js), commit y push. En el iPhone el usuario cierra y abre la app para ver la versión nueva.
- Probar en local: `python3 -m http.server 8765` en la carpeta de la app + Playwright (viewport 390×844). Revisar los PDF descargados rasterizándolos.
- Guía de regularización sanitaria (doc en Claude): https://claude.ai/artifact/22NLaWjGR7yAyjvwvcunYt

## Tecnología
- HTML + CSS + JavaScript (módulos ES), sin compilación. PWA instalable en iPhone 15 Pro y iPad Pro 2018 (Safari). El Samsung quedó fuera.
- Datos solo en el teléfono: IndexedDB (`js/db.js`, DB_VERSION 2). Stores: config, pacientes, historias, notas, odontograma, estudios, recetas, consentimientos, bitacoras, presupuestos, auditoria. Respaldo manual en JSON.
- PIN opcional (SHA-256). Rutas con hash en `js/app.js`.
- Impresión: `js/hojas.js` arma hojas reales (carta 215.9×279.4 mm, horizontal, media carta) y las muestra a escala. Imprimir usa `#print-root` con `@page margin 0`; PDF con html2canvas + jsPDF (`vendor/`). Clases: `.salto` (hoja nueva), `.nosplit`, `.firmas`. En `ui.js`: `activarImpresion(el,{tamano,nombre})`, `barraImpresion()`, `encabezado()`, `logoSrc(perfil)`.

## Archivos principales
```
index.html, manifest.webmanifest, sw.js, css/app.css, assets/ (logo-drsantos.png azul, logo-drsantos-negro.png = predeterminado)
js/app.js  db.js  ui.js  hojas.js  forms.js  schemas.js
js/vademecum.js      fármacos base, calcular() pediátrico, conflictoAlergia()
js/situaciones.js    CATEGORIAS, SITUACIONES (dolor, infección, cirugía, encías, profilaxis, mucosa, niños) con fuentes; MEDS_EXTRA
js/farmaco-info.js   contraindicaciones, control (antibiótico / Fracción III), noUS, MARCAS verificadas, regex ESTUPEFACIENTES y FRACCION_III
js/receta-util.js    formas, frecuencias, Sig en español e inglés, cantidad con letra
js/indicaciones.js   indicaciones al paciente por procedimiento (extracción, terceros, endodoncia, blanqueamiento, implantes, resinas, prótesis, periodoncia, ortodoncia, alveolitis, aftas)
js/docs-contenido.js consentimientos, protocolos, aviso de privacidad, bitácoras
js/views/  inicio, pacientes, historia, notas, odontograma, estudios, receta, vademecum, situacion-ui, documentos, presupuestos, perfil, respaldo
```

## Qué hace la app hoy
- Pacientes (folio DS-0001), historia clínica general + 7 especialidades (versionada), alertas clínicas, notas de evolución inmutables, odontograma FDI con plan y costos, estudios (fotos/PDF con visor), presupuestos con anticipos y abonos (sin IVA), respaldo.
- Documentos imprimibles: HC en blanco (2 hojas), 11 consentimientos (2 testigos), alta voluntaria, aviso de privacidad, protocolos de esterilización y clínicos, bitácoras, letreros con diseño (lavado de manos, RPBI, rayos X, privacidad).
- Vademécum interactivo por situación clínica, con recomendado, alternativas según el paciente (dolor intenso, otro AINE, metamizol, clonixinato, tramadol como último recurso, hipertensión, alergias, embarazo, niño), contraindicaciones, marcas y fuentes.
- Presupuestos (#/presupuestos, mosaico en Inicio): resumen (por cobrar, cobrado este mes, vigentes sin aceptar), lista de todos los pacientes con filtros por estado y buscador, nuevo presupuesto eligiendo paciente, lista de precios editable (#/precios, guardada en config 'precios'; al inicio trae los tratamientos del odontograma sin precio). En el editor: agregar de la lista de precios; al importar del plan, si el tratamiento no tiene costo usa el de la lista. Sección "Estudios diagnósticos" (pr.estudios; catálogo y reglas en js/estudios-catalogo.js): sugiere estudios según los conceptos (ortodoncia → panorámica + lateral de cráneo; implantes → panorámica + CBCT; terceros molares → panorámica; endodoncia → periapical; periodoncia → serie completa + aletas), con fuentes (ADA/AAOMR JADA 2026;157(1):20-35; BOS 2015; AAOMR 2012). Hoja "Solicitud de estudios de imagen" (#/presupuesto/pid/prid/estudios, media carta) con nombre, cédula, fecha y firma (NOM-229-SSA1-2002, 7.3.2); el presupuesto impreso lista los estudios e indica si su costo está incluido.
- Registro por el paciente (#/registro, #/registro/<pid>, asistente en #/registro/llenar con body.kiosco): pensado para el iPad. 8 pasos con botones grandes: quién llena, datos, contacto (tutor si es menor), motivo y última visita, higiene, hábitos, aviso de privacidad (AVISO_PRIVACIDAD) con consentimiento expreso, declaración de veracidad y firma con el dedo, revisión. Crea o actualiza el paciente (p.registro: fecha, informante, firma, finalidadesAdicionales) y una versión de historia con porPaciente:true (el expediente avisa que falta el interrogatorio clínico). Al terminar borra el desbloqueo para que pida PIN. Botón English/Español: diccionario EN en registro.js y AVISO_EN en docs-contenido.js; solo cambia lo que ve el paciente, los valores se guardan en español (p.registro.idioma = 'en'; el texto libre queda como lo escribió).
- Compartir iPhone ↔ iPad (Respaldo → "Compartir entre iPhone e iPad", js/sync.js): archivo JSON cifrado AES-GCM (PBKDF2 600 000, clave en config claveSync) enviado por AirDrop; "Recibir datos" UNE sin borrar (gana el _mod más reciente; db.put ahora pone _mod). Comparte config perfil, precios, vadPropio, vadValidado. Contadores de folio = máximo; paciente recién recibido con folio repetido se renumera. La sincronización automática en la nube sigue pendiente (Supabase).
- Ilustraciones (#/ilustraciones, js/views/ilustraciones.js): 4 videos verticales sin voz en assets/videos (endodoncia, corona, poste, alineadores: arcada inferior 36-46 con attachments) con portada .jpg; el service worker no intercepta .mp4 (Safari necesita pedir el video por partes). Fuente para regenerarlos en ilustraciones-fuente/ (three.js + polygon-clipping, premolar inferior en corte 3D estilo caricatura).
- Recetas (#/recetas): elegir México o USA; datos del paciente; medicamentos desde el vademécum, por situación o con la calculadora pediátrica; indicaciones al paciente editables. Hoja carta completa con logo B/N, sello y firma al pie. México: genérico + marca de ejemplo + leyenda de genérico intercambiable; controlados de Fracción III (tramadol, benzodiacepinas) en hoja aparte; estupefacientes bloqueados; "Fin de la prescripción" con número en letra y espacio en blanco cancelado; hoja para el paciente con medicamentos e indicaciones. USA: bilingüe, solo no controlados y vendidos en EE. UU., domicilio del paciente y teléfono del consultorio obligatorios.

## Normas y datos ya verificados (no volver a investigar salvo duda)
- Receta MX: RIS arts. 29 y 30 (nombre, domicilio y cédula impresos; fecha y firma autógrafa; dosis, presentación, vía, frecuencia y duración). Impresa por computadora es válida; el sello no es requisito.
- Antibióticos: solo con receta; la farmacia la sella, registra y retiene; no se surte pasado el tiempo del tratamiento (Acuerdo de 2010).
- Tramadol: Fracción III desde el 14-jul-2026 (receta ordinaria con cédula, retenida). Estupefacientes: recetario especial con código de barras (permiso COFEPRIS-03-006-A).
- Texas: receta escrita original de dentista mexicano solo para medicamentos no controlados (22 TAC §291.34(b)(2)(C)); no copias, fotos ni fax.
- NOM-004-SSA3-2012, NOM-013-SSA2-2015, NOM-087-SEMARNAT-SSA1-2002, LFPDPPP 2025.

## Pendiente
1. Nube automática: iCloud no sincroniza datos de apps web; opciones = Supabase (cuenta gratuita) o CloudKit JS (requiere Apple Developer Program de pago). Esperando decisión, para no depender de AirDrop: el usuario debe crear la cuenta y elegir una contraseña maestra (el cifrado se hace en el teléfono; si la olvida, no hay recuperación). Esperando su decisión.
2. Revisar en Vademécum → Medicamentos y tocar "Validar" en cada fármaco nuevo (lo hace el usuario).
3. Ilustraciones pendientes que mencionó antes: implante y blanqueamiento (ya hechas: endodoncia, preparación y corona, poste y corona, alineadores y attachments).
4. Opcional: cambiar el nombre del repositorio "Pruebas" por uno formal.
