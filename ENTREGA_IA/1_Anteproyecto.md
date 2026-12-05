# Anteproyecto · Trabajo final de Inteligencia Artificial

**Título:** RADAR: aprendizaje automático para detectar qué le cuesta a cada alumno de primaria

**Equipo:** Adrián Rubio Sevillano · Luis Herrero Insúa · Pablo Hernández Martín (4.º Ingeniería Informática, UPSA)

**Descripción.** RADAR es nuestra app para el Hack4Edu 2026 (ProFuturo): un alumno de primaria hace un test adaptativo de 10 preguntas y la app detecta qué subhabilidad de cada tema no domina, para darle ejercicios justo de eso. Funciona sin internet en tablets sencillas. Hoy decide con una red bayesiana (modelo DINA) con parámetros supuestos. En este trabajo añadimos aprendizaje automático entrenado y evaluado por nosotros, lo comparamos con el modelo actual y lo integramos en la app.

**Objetivos.**
1. Generar un conjunto de datos de alumnos simulados con el motor y las preguntas reales de la app, con perfiles que el modelo actual no describe del todo.
2. Comparar varios clasificadores (domina / no domina) entre sí y con la red bayesiana, primero en datos sintéticos 2D y luego en el problema real, dando prioridad a no dejar escapar a los alumnos que necesitan refuerzo.
3. Aprender de los datos los parámetros de la red bayesiana (*slip* y *guess*).
4. Agrupar a los alumnos de una clase con algoritmos de cluster para organizar el refuerzo.
5. Usar el modelo elegido y el cluster dentro de la app, en el navegador y sin conexión.

**Técnicas.** LDA de Fisher, regresión logística, SVM lineal y RBF, KNN, Naive Bayes, perceptrón multicapa y Random Forest; validación cruzada agrupada, curvas de aprendizaje y análisis sesgo-varianza; red bayesiana (inferencia exacta y aprendizaje de parámetros por máxima verosimilitud); k-medias, cluster jerárquico aglomerativo, mixturas gaussianas y validación con silueta. Python (numpy, pandas, matplotlib, scikit-learn) en un cuaderno Jupyter; TypeScript para la app.

**Desglose de tareas por componente** — ⚠️ *PROPUESTA, pendiente de revisar por el equipo*

| Componente | Tareas |
|---|---|
| Adrián Rubio Sevillano | Simulación de alumnos y generación del dataset; integración en la app (semáforo combinado, grupos por k-medias) y tests. |
| Luis Herrero Insúa | Clasificadores supervisados, validación cruzada, comparación con el motor bayesiano y análisis sesgo-varianza. |
| Pablo Hernández Martín | Aprendizaje de parámetros de la red bayesiana, cluster de alumnos y redacción de la memoria. |
| Todos | Revisión de resultados, discusión, presentación y declaración de uso de IA. |
