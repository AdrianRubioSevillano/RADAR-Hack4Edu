# Progreso del módulo de IA (asignatura)

Rama: `ia-asignatura`. Si se pierde el contexto, retomar desde aquí.

## Decisiones tomadas sin preguntar (lo más sencillo que cumple)

- **Entorno:** el repo ya estaba clonado en la sesión. Node 22.23 ejecuta los `.ts` directamente (type stripping activado por defecto desde Node 22.18), así que no hizo falta instalar Node 26.
- **Chrome:** `scripts/cdp.ts` tenía la ruta de Chrome de macOS fija. Ahora acepta la variable `CHROME` (por defecto, la misma ruta de Mac) y añade `--no-sandbox` solo si se ejecuta como root. Así `CHROME=/usr/bin/google-chrome npm run e2e` funciona en Linux. En Mac no cambia nada.

## Checklist

### Fase 0 — Preparación
- [x] Leer CLAUDE.md, README, docs/engine, src/core, demo
- [x] Rama `ia-asignatura`, entorno Python en `.venv` (ignorado por git)
- [x] Comprobar base: typecheck, 1546 tests, build y e2e (41/41) en verde

### Fase 1 — Datos (TypeScript)
- [ ] `src/core/ml/caracteristicas.ts`: función única de características
- [ ] `scripts/dataset.ts` + `npm run dataset`
- [ ] Perfiles de alumno simulados documentados
- [ ] CSV en `ia/datos/` separados por alumno (entrenamiento / prueba)

### Fase 2 — Cuaderno
- [ ] `ia/requirements.txt`
- [ ] `ia/RADAR_IA.ipynb` (10 apartados) ejecutado con salidas
- [ ] Figuras en `ia/figuras/`
- [ ] `src/core/ml/modelo.json` y `tests/core/ml_fixture.json`

### Fase 3 — Integración en la app
- [ ] Inferencia del modelo en TS
- [ ] k-medias con semilla + silueta
- [ ] Semáforo combinado (segunda opinión), desactivable
- [ ] Grupos por k-medias en la pantalla del profesor
- [ ] `tests/core/ml.test.ts`
- [ ] Línea sencilla en "Acerca"

### Fase 4 — Documentación
- [ ] `docs/ia/MEMORIA_TRABAJO_IA.md`
- [ ] `docs/ia/ANTEPROYECTO.md`
- [ ] `docs/ia/USO_DE_IA.md`
- [ ] `docs/ia/GUION_PRESENTACION.md`
- [ ] README y CLAUDE.md §12

### Cierre
- [ ] Todos los comandos en verde
- [ ] Push de `ia-asignatura` y resumen final
