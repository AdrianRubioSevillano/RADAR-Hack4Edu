# Progreso del módulo de IA (asignatura)
> **Nota (5-dic-2026):** desde la reorganización de carpetas, lo que aquí aparece como `ia/` está en `ENTREGA_IA/cuaderno/`, y los documentos de `docs/ia/` están en `ENTREGA_IA/` con los nombres `1_Anteproyecto.md`, `2_Memoria.md`, `3_Uso_de_IA.md` y `4_Guion_presentacion.md`.

Rama: `ia-asignatura`. Si se pierde el contexto, retomar desde aquí.

## Decisiones tomadas sin preguntar (lo más sencillo que cumple)

- **Entorno:** el repo ya estaba clonado en la sesión. Node 22.23 ejecuta los `.ts` directamente (type stripping activado por defecto desde Node 22.18), así que no hizo falta instalar Node 26.
- **Chrome:** `scripts/cdp.ts` tenía la ruta de Chrome de macOS fija. Ahora acepta la variable `CHROME` (por defecto, la misma ruta de Mac) y añade `--no-sandbox` solo si se ejecuta como root. Así `CHROME=/usr/bin/google-chrome npm run e2e` funciona en Linux. En Mac no cambia nada.

- **Dificultad en las respuestas:** `RespuestaRegistrada` guarda ahora `dificultad` (opcional). Los resultados guardados antes no la tienen y las características los tratan como dificultad 2.
- **Dataset:** 4.000 alumnos × 2 tests de tema al azar (de los 90). 20 % de alumnos a prueba. Solo tests de tema: el modelo aprendido se aplica solo a tests de tema; los de repaso y final siguen solo con el motor bayesiano.
- **Parámetros reales de la simulación** (slip 0,10/0,15/0,22, guess abierta 0,08) distintos de los SUPUESTOS del motor, para que el aprendizaje de parámetros tenga algo que descubrir.
- **Clase para el cluster:** 400 alumnos con los 3 tests de la demo (9 subhabilidades), en `ia/datos/clase_perfiles.csv`.

- **Cuaderno:** se genera con un script auxiliar que no está en el repo; a partir de ahora se edita el `.ipynb` directamente. Sin scipy (no está en la lista): sin dendrograma; el scatter 2D usa dos ejes interpretables (p media en números / lectura) en vez de PCA, que no se ha visto.
- **Modelo para la app:** regla fijada antes de mirar la prueba: MLP solo si gana a la regresión logística en > 1 punto de VC. Ganó por 0,24 → regresión logística.

- **Dónde se aplica la segunda opinión:** en el resultado de los tests de tema que usa la app (refuerzos, cuadrícula, detalle del alumno y "Mañana explica primero"). El "superado" del mini-test sigue siendo solo bayesiano, porque incluye la transición de aprendizaje que el modelo no ve. Como la regla solo convierte en amarillo, nunca crea rojos nuevos.
- **Grupos:** k-medias solo sobre los evaluados con algún rojo (los demás, "Van bien"; sin respuestas, no cuentan). Vector = p de cada subhabilidad que aparezca; si un alumno no la tiene, 0,5. Grupos con el mismo nombre se juntan. "Mañana explica primero…" sigue por reglas (contando rojos, ya con el semáforo combinado).
- **Textos:** cambiada la nota de los grupos (es, fr) porque con k-medias ya no es exacto decir "cada alumno está en el grupo de lo que más necesita". El guaraní (`src/i18n/gn.ts`) NO se ha tocado: no sabemos escribirlo con garantías. Pendiente de revisión.
- **Demo:** no hizo falta cambiarla. Salen 2 grupos (Cambio sencillo, 13; Llevando, 5), 2 que van bien y 3 sin test; la segunda opinión cambia 3 de 180 celdas.
- **Capturas:** `npm run capturas` regeneró `docs/capturas-v2/` en Linux (las fuentes pueden verse algo distintas que en Mac).

## Checklist

### Fase 0 — Preparación
- [x] Leer CLAUDE.md, README, docs/engine, src/core, demo
- [x] Rama `ia-asignatura`, entorno Python en `.venv` (ignorado por git)
- [x] Comprobar base: typecheck, 1546 tests, build y e2e (41/41) en verde

### Fase 1 — Datos (TypeScript)
- [x] `src/core/ml/caracteristicas.ts`: función única de características (18)
- [x] `scripts/dataset.ts` + `npm run dataset` (simulador en `scripts/simulacion.ts`, 11 s, determinista: md5 idéntico en dos ejecuciones)
- [x] Perfiles de alumno simulados documentados (en `scripts/simulacion.ts` y en la memoria)
- [x] CSV en `ia/datos/` separados por alumno (entrenamiento / prueba)

### Fase 2 — Cuaderno
- [x] `ia/requirements.txt` (versiones fijadas)
- [x] `ia/RADAR_IA.ipynb` (10 apartados) ejecutado con salidas (≈3 min, sin errores ni avisos)
- [x] Figuras en `ia/figuras/` (11) y tablas en `ia/resultados/` (8 CSV)
- [x] `src/core/ml/modelo.json` (regresión logística, elegida por la regla de VC) y `tests/core/ml_fixture.json`

### Fase 3 — Integración en la app
- [x] Inferencia del modelo en TS (`src/core/ml/modelo.ts`, red densa genérica: sirve para logística o MLP)
- [x] k-medias con semilla + silueta (`src/core/ml/kmedias.ts`)
- [x] Semáforo combinado (segunda opinión), desactivable con `SEGUNDA_OPINION` (`src/core/ml/segundaOpinion.ts`)
- [x] Grupos por k-medias en la pantalla del profesor, desactivable con `GRUPOS_POR_CLUSTER` (`src/core/ml/grupos.ts`)
- [x] `tests/core/ml.test.ts` (21 tests)
- [x] Línea sencilla en "Acerca" (es y fr)
- [x] e2e 41/41 y capturas (42 pantallas, 0 incumplimientos de axe) con `CHROME=/usr/bin/google-chrome`

### Fase 4 — Documentación
- [x] `docs/ia/MEMORIA_TRABAJO_IA.md`
- [x] `docs/ia/ANTEPROYECTO.md`
- [x] `docs/ia/USO_DE_IA.md` (con huecos `[COMPLETAR POR EL EQUIPO]`)
- [x] `docs/ia/GUION_PRESENTACION.md`
- [x] README y CLAUDE.md §12

### Cierre
- [x] Todos los comandos en verde (última pasada completa, ver resumen)
- [x] Push de `ia-asignatura` y resumen final

## Resumen final

**Qué se ha hecho.** En la rama `ia-asignatura` (sin tocar `main`):
- `npm run dataset`: 4.000 alumnos simulados con el motor y las preguntas reales, 5 perfiles (ordenado, sin orden, parcial, cansado, al azar). 15.899 ejemplos de entrenamiento y 3.704 de prueba, separados por alumno. Determinista.
- `ia/RADAR_IA.ipynb`: problema, datos, sintéticos 2D, 8 clasificadores con validación cruzada agrupada, comparación con el motor bayesiano, sesgo-varianza, aprendizaje de *slip*/*guess*, cluster (k-medias, aglomerativo, mixturas) y exportación del modelo. Se ejecuta entero en ≈ 3 min, con salidas guardadas; 11 figuras en `ia/figuras/` y 8 tablas en `ia/resultados/`.
- App: semáforo con segunda opinión (regresión logística en TypeScript) y grupos de "Mi clase" por k-medias con silueta. Nada técnico en pantalla.
- Documentación: memoria, anteproyecto, uso de IA, guion, README y CLAUDE.md §12.

**Resultados principales** (conjunto de prueba, 3.704 subhabilidades de 750 alumnos):

| Método | Acierto | Sensibilidad "no domina" |
|---|---|---|
| MLP | 0,894 | 0,907 |
| Motor bayesiano actual (umbral 0,5) | 0,894 | **0,921** |
| Random Forest | 0,894 | 0,908 |
| SVM RBF | 0,893 | 0,904 |
| Regresión logística (la de la app) | 0,893 | 0,901 |
| SVM lineal | 0,889 | 0,900 |
| KNN | 0,888 | 0,892 |
| LDA de Fisher | 0,887 | 0,902 |
| Naive Bayes | 0,882 | 0,889 |

- El motor bayesiano **no pierde**: empata en acierto y es el que mejor detecta a los que no dominan.
- Semáforo con segunda opinión: acierto en los colores decididos 0,908 → 0,920; no dominan que salen en verde 119 → 105; amarillo 5,0 % → 8,1 %.
- *slip*/*guess* aprendidos más altos que los supuestos; con ellos se escapan más alumnos (119 → 141 en verde), así que la app mantiene los supuestos.
- Cluster: silueta baja (≈ 0,17): no hay grupos naturales marcados. k-medias da 2–4 grupos por clase y se parece algo más a la verdad que las reglas (ARI 0,085 frente a 0,024).

**Comprobaciones de la última pasada:** `npm run typecheck` OK · `npm test` 25 archivos, 1.567 tests OK (21 nuevos de ML) · `npm run build` OK · `npm run dataset` sin cambios en los CSV · cuaderno ejecutado sin errores y con `modelo.json`, fixture y tablas idénticos · `npm run e2e` 41/41 · `npm run capturas` 42 pantallas, 0 incumplimientos de accesibilidad (e2e y capturas con `CHROME=/usr/bin/google-chrome`).

**Pendiente o dudoso:**
- Guaraní: la nota de los grupos (`clase.gruposNota`) y la línea de "Acerca" no se han traducido al guaraní; `gn.ts` conserva el texto anterior ("cada alumno está en el grupo de lo que más necesita"), que con k-medias ya no es exacto.
- Los perfiles de alumno, sus porcentajes y los parámetros "reales" de la simulación son decisiones nuestras (SUPUESTO). Las conclusiones dependen de ellos.
- La segunda opinión pasa algunos rojos a amarillo (no dominan en rojo: 90,0 % → 87,7 %): esos alumnos no reciben práctica automática. Hay que decidir si se acepta este equilibrio.
- `docs/capturas-v2/` se regeneró en Linux: la tipografía puede verse algo distinta de las del Mac. Si preferís las vuestras, regeneradlas con `npm run capturas`.
- El cuaderno guarda unos 1,2 MB de salidas (gráficas incrustadas).

**Qué revisar a mano antes de entregar:**
1. Leer el cuaderno entero y la memoria comprobando que cada cifra coincide con las salidas (deberían, pero es vuestra firma).
2. Rellenar los huecos `[COMPLETAR POR EL EQUIPO]` de `docs/ia/USO_DE_IA.md` y revisar el reparto de tareas de `docs/ia/ANTEPROYECTO.md` (está marcado como propuesta).
3. Confirmar con el profesor que las técnicas usadas encajan con su lista (sobre todo: ARI para validar el cluster, mixturas gaussianas).
4. Pasar la memoria a PDF y comprobar que no pasa de 15 páginas (con figuras puede quedar justa: se pueden quitar las matrices de confusión o las curvas de complejidad).
5. Revisar en la app, en una tablet, la pantalla "Mi clase" con la demo (dos grupos: "Cambio sencillo" y "Llevando").
6. Decidir si se hace merge a `main` (no se ha hecho).
