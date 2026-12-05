# Progreso del módulo de IA (asignatura)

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
- [ ] `docs/ia/MEMORIA_TRABAJO_IA.md`
- [ ] `docs/ia/ANTEPROYECTO.md`
- [ ] `docs/ia/USO_DE_IA.md`
- [ ] `docs/ia/GUION_PRESENTACION.md`
- [ ] README y CLAUDE.md §12

### Cierre
- [ ] Todos los comandos en verde
- [ ] Push de `ia-asignatura` y resumen final
