# Guion de la defensa · 5 minutos

Sin código. Una idea por diapositiva. Cifras del cuaderno `cuaderno/RADAR_IA.ipynb`.

## 1. El problema (0:00 – 0:50)

- Una maestra, 40 alumnos, una tablet sin internet. Sabe qué tema da, pero no qué parte le cuesta a cada niño.
- RADAR: test adaptativo de 10 preguntas → para cada **subhabilidad**, ¿la domina o no? → ejercicios justo de eso.
- La maestra solo ve un semáforo, "Mañana explica primero…" y los grupos.
- *Mostrar:* captura de "Mi clase" (`docs/capturas-v2/1280-06-mi-clase.png`).
- La pregunta del trabajo: **¿puede el aprendizaje automático decidir mejor que el modelo probabilístico que ya teníamos?** Y lo que más importa: **que no se escape ningún alumno que necesita ayuda.**

## 2. Los datos (0:50 – 1:30)

- No hay alumnos reales todavía, así que los simulamos **con la propia app**: 4.000 alumnos, motor real, preguntas reales.
- Cada alumno tiene una verdad oculta. Para que sea difícil: alumnos que se cansan, que saben "a medias", que contestan al azar…
- 18 características a partir de las respuestas, calculadas con la misma función en la app y en los datos.
- Separación por alumno: 80 % para entrenar, 20 % para probar.

## 3. Los métodos (1:30 – 2:20)

- Primero, como en clase, un problema sintético 2D: los lineales trazan una recta y se quedan en el 71 %; los no lineales llegan al 86 %. *(Figura de fronteras.)*
- En el problema real, ocho clasificadores con validación cruzada: LDA, regresión logística, SVM lineal y RBF, KNN, Naive Bayes, MLP y Random Forest.
- Además: aprender los parámetros de la red bayesiana y agrupar alumnos con k-medias y cluster jerárquico.

## 4. Los resultados (2:20 – 4:00)

- **Todos empatan alrededor del 89 %**, también el modelo bayesiano. Y el bayesiano es el que **mejor detecta a los que no dominan**: 92 %. *(Gráfico de barras.)*
- ¿Por qué? Las curvas de aprendizaje: entrenamiento y validación iguales, sin sobreajuste. El límite es la información: 2–5 preguntas por subhabilidad.
- **Lo que sí funciona: dos opiniones.** Si el modelo aprendido no coincide con el bayesiano → amarillo, "aún no está claro". El semáforo pasa del 90,8 % al 92,0 % de acierto cuando decide, y se escapan menos alumnos en verde (119 → 105). A cambio, 3 puntos más de amarillo.
- Parámetros aprendidos: salen más altos que los supuestos porque recogen a todo tipo de alumnos; con ellos se escaparían más alumnos, así que no los cambiamos todavía.
- Cluster: los alumnos no forman grupos naturales claros, pero k-medias da 2–4 grupos por clase frente a unos 8 por reglas, y algo más parecidos a la realidad.

## 5. Conclusiones (4:00 – 5:00)

- El modelo probabilístico era bueno: lo hemos **comprobado** (con datos simulados) comparándolo con ocho métodos.
- Un modelo sencillo (regresión logística: 18 pesos y un sesgo) basta, y corre en cualquier tablet sin internet.
- En la app: semáforo con **segunda opinión** y **grupos por k-medias**. La maestra no ve nada técnico.
- Límite principal: datos simulados. Siguiente paso: un piloto en un aula y recalibrar con respuestas reales.
- Cierre: "RADAR no pone notas: le dice a la maestra qué explicar mañana y a quién."
