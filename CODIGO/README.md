# RADAR

RADAR detecta qué parte de cada tema le cuesta a cada alumno de primaria y le da ejercicios para esa parte. Funciona sin internet y se adapta a alumnos con dislexia, TDAH, baja visión o discapacidad auditiva.

Hecho para Hack4Edu 2026 (ProFuturo), pensando en escuelas con tablets sencillas, sin conexión y con aulas grandes.

Los niveles Ciclo I a VI corresponden a los seis años de educación primaria; se usan ciclos porque así se organiza la enseñanza en muchos países donde trabaja ProFuturo.

## Cómo ejecutarlo

Comprobado con Node 26.

```bash
npm install
```

```bash
npm run dev
```

Para probar la versión final, con modo sin conexión:

```bash
npm run build && npm run preview
```

Otros comandos: `npm test`, `npm run muestras` (genera `docs/MUESTRA_PREGUNTAS.md`), `npm run e2e` y `npm run capturas` (estos dos usan Chrome y `npm run preview`).

La demo trae una clase de Ciclo II con 20 alumnos simulados y 3 sin empezar.

## Cómo funciona

- **Alumno:** elige su nombre, hace los tests asignados y recibe ejercicios de lo que necesita, sin notas.
- **Profesor:** con un PIN ve una sola pantalla: "Mañana explica primero…", grupos y semáforo por alumno.
- **Temario:** 6 niveles (Ciclo I a VI), 3 bloques (números, lectura, pensar y decidir), 90 temas, 221 subhabilidades y 126 tests, en [docs/TEMARIO.md](docs/TEMARIO.md). Las preguntas se generan con semilla.
- **Motor:** modelo DINA con inferencia bayesiana exacta y selección de la pregunta que más información aporta, más un modelo aprendido a partir de datos como segunda opinión y k-medias para los grupos. En `src/core`, sin mostrarse nunca en la interfaz.

## Módulo de IA

Trabajo final de la asignatura de Inteligencia Artificial (UPSA). Además del motor probabilístico, RADAR usa aprendizaje automático entrenado y evaluado por nosotros:

- **Semáforo con segunda opinión:** una regresión logística aprendida de datos (sobre la proporción de aciertos, la variable que eligió la selección dentro de la validación cruzada) revisa cada resultado de los tests de tema. Si no coincide con el motor bayesiano, el color queda en 🟡.
- **Grupos por k-medias:** los grupos de "Mi clase" se forman con k-medias (2 a 4 grupos, elegidos por silueta).
- El cuaderno `../ENTREGA_IA/cuaderno/RADAR_IA.ipynb` compara 8 técnicas vistas en clase con el motor bayesiano, analiza sesgo y varianza, aprende los parámetros de la red bayesiana, estudia el cluster de alumnos, analiza la contribución de las variables (ablación y selección anidada) y prueba la robustez en 7 escenarios de simulación. La memoria está en [../ENTREGA_IA/2_Memoria.pdf](../ENTREGA_IA/2_Memoria.pdf).

Cómo reproducirlo:

```bash
npm run dataset                     # alumnos simulados → ../ENTREGA_IA/cuaderno/datos/ (siempre igual)
python3 -m venv .venv && source .venv/bin/activate && pip install -r ../ENTREGA_IA/cuaderno/requirements.txt
jupyter nbconvert --to notebook --execute --inplace ../ENTREGA_IA/cuaderno/RADAR_IA.ipynb   # entrena y exporta src/core/ml/modelo.json
npm test                            # comprueba, entre otras cosas, que TypeScript da lo mismo que Python
```

`npm run e2e` y `npm run capturas` usan Chrome; fuera de Mac, indica dónde está: `CHROME=/usr/bin/google-chrome npm run e2e`.

## Accesibilidad

El profesor activa las ayudas por alumno, y se pueden combinar. Solo se guardan las ayudas, nunca un diagnóstico. Las preguntas son las mismas: cambia la presentación.

| Ayuda | Qué cambia |
|---|---|
| Dislexia | Enunciado fácil, botón Escuchar, letra mayor y más interlineado |
| TDAH | Sin elementos extra, barra de progreso, pausas cada 5 preguntas, test en 2 partes si es largo |
| Baja visión | Letra al 150 %, alto contraste, botones grandes y Escuchar |
| Auditiva | Nada depende del sonido: siempre icono y texto |

## Limitaciones

- **Sin calibrar:** umbrales, slip, guess, ε y la transición de aprendizaje son supuestos, no medidas. No se ha probado con alumnos reales, ni demuestra mejora educativa.
- **PIN local:** sin servidor, protege de forma sencilla pero no es seguridad fuerte. Los datos solo están en ese dispositivo y se pierden si se borra el navegador.
- **Temario:** propuesta internacional basada en marcos de UNESCO-UIS y UNICEF, no el currículo oficial de ningún país.
- **Contenido:** solo en español. Pendiente de revisión por docentes.
- **Voz:** depende de que el dispositivo tenga una voz en español. Si no, el botón se oculta.
- **Sin conexión:** la app debe abrirse una vez con red para quedar instalada.


## Volver a la versión anterior

La versión de ESO, con el simulador y el benchmark, sigue intacta:

```bash
git checkout v1-eso
```
## Licencia

- **Código:** [MIT](LICENSE) © 2026 Adrián Rubio Sevillano, Luis Herrero Insúa y Pablo Hernández Martín.
- **Contenido educativo** (preguntas, textos y temario de `src/content` y `docs/`): [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.es). Puedes compartirlo y adaptarlo citando a los autores.
- **Tipografías:** Fredoka y Atkinson Hyperlegible, bajo SIL Open Font License.
