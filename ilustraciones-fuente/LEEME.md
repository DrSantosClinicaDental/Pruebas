# Fuente de los videos de Ilustraciones

No forma parte de la app; sirve para volver a generar los videos.

- `main.js`: modelo del premolar inferior (corte en el plano r, y girado sobre su eje), encía, hueso e instrumentos; escenas `endodoncia`, `corona`, `poste` y `alineadores` (arcada inferior de primer molar a primer molar; anchos de corona aproximados: central 5.4, lateral 6.0, canino 7.0, premolares 7.0–7.2, molar 11 mm).
- Requisitos: `npm i three@0.170.0 polygon-clipping@0.15.7` en esta carpeta, servirla con `python3 -m http.server 8790` y correr `python3 render.py endodoncia corona poste` (Playwright + ffmpeg). Salen MP4 verticales 1080×1920 a 30 cps.
- Referencias usadas: medidas de Wheeler para premolar inferior; preparación con 1.5–2 mm oclusal, 1–1.5 mm axial, chaflán y 10–20° de convergencia; poste dejando 4–5 mm de gutapercha y ≥2 mm de férula.
