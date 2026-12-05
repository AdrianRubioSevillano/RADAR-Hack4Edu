# Declaración de uso de inteligencia artificial

Este trabajo se ha hecho con ayuda de **Claude Code** (asistente de programación de Anthropic, modelo Claude Opus), ejecutado de forma autónoma en una sesión en la nube sobre nuestro repositorio, en la rama `ia-asignatura`. No se ha usado ningún modelo de lenguaje **dentro** de la app ni en los métodos del trabajo: todas las técnicas son de la asignatura y se han programado con scikit-learn y TypeScript.

## Qué se le pidió

Resumen del encargo que le dimos (prompt único, para una noche de trabajo sin supervisión):

- Mantener el motor actual (DINA + inferencia bayesiana exacta + ganancia de información) y **añadir aprendizaje automático visto en clase**, entrenado y evaluado por nosotros y usado de verdad en la app.
- Usar **solo** las técnicas de la lista de la asignatura (LDA, regresión logística, SVM, KNN, MLP, Random Forest, Naive Bayes, redes bayesianas, k-medias, jerárquico, mixturas, validación cruzada, sesgo-varianza…) y las librerías numpy, pandas, matplotlib y scikit-learn. Prohibidos LLMs, APIs externas, modelos preentrenados, PyTorch, XGBoost, etc.
- Fase 1: generar datos simulando alumnos con el motor y las preguntas reales, con perfiles que DINA no modela del todo, y separar entrenamiento y prueba por alumno.
- Fase 2: un cuaderno Jupyter con problema, datos, experimento sintético 2D, comparación de clasificadores con validación cruzada, comparación con el motor bayesiano, sesgo-varianza, aprendizaje de *slip* y *guess*, cluster de alumnos, elección y exportación del modelo, y conclusiones.
- Fase 3: integrar el modelo en la app (semáforo con segunda opinión y grupos por k-medias), sin que la maestra vea nada técnico, con tests que comprueben que TypeScript da lo mismo que Python.
- Fase 4: borradores de la memoria, el anteproyecto, esta declaración y el guion de la presentación.
- Reglas: ser honesto con los resultados (si el método bayesiano gana, decirlo), no inventar cifras, todo reproducible con semillas, no romper nada de lo que ya funcionaba.

## Qué partes hizo la IA

| Parte | Hecho por la IA | Revisado / cambiado por el equipo |
|---|---|---|
| Simulador de alumnos y dataset (`scripts/simulacion.ts`, `scripts/dataset.ts`) | Código, perfiles y porcentajes propuestos | [COMPLETAR POR EL EQUIPO] |
| Función de características (`src/core/ml/caracteristicas.ts`) | Código y elección de las 18 características | [COMPLETAR POR EL EQUIPO] |
| Cuaderno `cuaderno/RADAR_IA.ipynb` | Código, gráficas y textos | [COMPLETAR POR EL EQUIPO] |
| Integración en la app (`src/core/ml/`, `src/services/clase.ts`) | Código y tests | [COMPLETAR POR EL EQUIPO] |
| Memoria, anteproyecto y guion | Borradores | [COMPLETAR POR EL EQUIPO] |

Decisiones que tomó la IA sin consultarnos (están todas en `docs/ia/PROGRESO_IA.md`): los perfiles de alumno y sus porcentajes, los parámetros "reales" de la simulación, las 18 características, la regla para elegir el modelo de la app (MLP solo si gana en más de 1 punto en validación cruzada), aplicar la segunda opinión solo en los tests de tema, y cómo nombrar los grupos de k-medias.

## Diferencias entre lo propuesto por la IA y lo que hemos revisado y cambiado

[COMPLETAR POR EL EQUIPO]

- ¿Qué resultados hemos comprobado a mano y cómo?
- ¿Qué decisiones de la IA hemos cambiado y por qué?
- ¿Qué errores o exageraciones encontramos en los textos generados?
- ¿Qué hemos aprendido de las técnicas que no habríamos visto sin hacerlo nosotros?

## Valoración del uso de la IA

[COMPLETAR POR EL EQUIPO]
