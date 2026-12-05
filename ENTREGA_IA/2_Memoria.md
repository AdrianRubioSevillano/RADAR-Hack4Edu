# RADAR: aprendizaje automático para detectar qué le cuesta a cada alumno de primaria

**Trabajo final de Inteligencia Artificial · 4.º de Ingeniería Informática · Universidad Pontificia de Salamanca**
Adrián Rubio Sevillano · Luis Herrero Insúa · Pablo Hernández Martín

> Borrador para pasar a PDF (máximo 15 páginas). Todas las cifras salen de `cuaderno/RADAR_IA.ipynb` (tablas en `cuaderno/resultados/`, figuras en `cuaderno/figuras/`). Si se vuelve a ejecutar el cuaderno, salen las mismas, porque todo usa semillas fijas.

---

## 1. Introducción y relevancia del problema

En muchas escuelas de Latinoamérica, África y Asia, una sola maestra atiende a 40 alumnos o más, con tablets sencillas y a menudo sin internet. Sabe qué tema está dando, pero no tiene tiempo de averiguar **qué parte concreta** de ese tema le cuesta a cada alumno. Si un niño no entiende "llevar" en las sumas, repetir el tema entero no le ayuda: necesita practicar justo eso.

**RADAR** es la app que hemos presentado al Hack4Edu 2026 (ProFuturo) para resolverlo. Cada tema de primaria se divide en 2 o 3 **subhabilidades** ordenadas (por ejemplo, en el tema "Dinero": contar monedas → pagar una cantidad → cambio sencillo). El alumno hace un test adaptativo de 10 preguntas y la app decide, para cada subhabilidad, si la domina o no. La maestra ve un semáforo (🟢 lo domina, 🟡 aún no está claro, 🔴 necesita refuerzo), una frase del tipo "Mañana explica primero: Cambio sencillo" y los grupos de alumnos que necesitan lo mismo. Los alumnos en rojo reciben ejercicios de esa subhabilidad.

Hasta ahora la decisión la tomaba un **modelo probabilístico**: una red bayesiana (modelo DINA) con inferencia exacta. Para este trabajo nos hemos planteado tres preguntas, todas con técnicas vistas en clase:

1. **Clasificación supervisada.** ¿Un clasificador aprendido a partir de datos detecta igual de bien, o mejor, qué subhabilidad no domina el alumno?
2. **Aprendizaje de parámetros de una red bayesiana.** ¿Se pueden aprender de los datos los parámetros del modelo, que hoy son supuestos escritos a mano?
3. **Cluster.** ¿Agrupar a los alumnos con algoritmos de cluster da grupos de refuerzo razonables para la maestra?

Lo más importante para nosotros no es solo acertar, sino **no dejar escapar a un alumno que necesita refuerzo**. Por eso, además de la tasa de acierto, medimos la **sensibilidad para "no domina"**: de los alumnos que no dominan una subhabilidad, qué porcentaje detecta el método.

Siguiendo la forma de trabajar de las prácticas de la asignatura, comparamos varias técnicas, primero en un problema sintético sencillo y después en el problema real. El resultado no es solo un estudio: el modelo elegido y el cluster **se usan de verdad dentro de la app**, ejecutados en el navegador y sin conexión.

## 2. Datos

### 2.1 Por qué simulamos

Todavía no tenemos respuestas de alumnos reales: la app no se ha probado en un aula. Además, para evaluar un método necesitamos saber la **verdad** (si el alumno domina de verdad la subhabilidad), y eso en un aula no se conoce. Por eso generamos los datos **con la propia app**: el script `scripts/dataset.ts` (`npm run dataset`) hace que alumnos simulados respondan a los tests usando el **motor real** de RADAR, que elige cada pregunta de forma adaptativa, y las **preguntas reales** del banco.

### 2.2 Los alumnos simulados

Simulamos **4.000 alumnos** que hacen **2 tests de tema** cada uno, elegidos al azar entre los 90 temas del temario (6 cursos × 3 bloques × 5 temas). Cada alumno tiene una **verdad oculta**: qué subhabilidades domina. La app no la ve; es la etiqueta que queremos predecir.

Si todos los alumnos respondieran exactamente como supone el modelo DINA, el motor bayesiano sería imbatible por construcción. Para que la comparación sea justa, mezclamos perfiles que el modelo no describe del todo:

| Perfil | % | Cómo se comporta |
|---|---|---|
| Ordenado | 35 | Respeta los prerrequisitos: domina las primeras *m* subhabilidades del tema. Responde según DINA. |
| Sin orden | 20 | Domina cada subhabilidad al 50 %, sin respetar el orden. |
| Parcial | 25 | Tiene un nivel continuo entre 0 y 1: acierta antes las fáciles que las difíciles. Domina si el nivel es ≥ 0,5. |
| Cansado | 15 | Como el ordenado, pero desde la 7.ª pregunta falla más aunque sepa. |
| Al azar | 5 | Contesta sin leer: ruido que ningún método puede explicar. |

Además, los alumnos se equivocan y adivinan con unos parámetros "reales" (descuido de 0,10, 0,15 y 0,22 según la dificultad, y acierto por azar de 0,08 en preguntas de respuesta abierta) **distintos de los supuestos del motor** (0,08, 0,12, 0,16 y 0,05), como pasaría en un aula. Todo esto son decisiones nuestras y están documentadas en `scripts/simulacion.ts`.

### 2.3 Características

Cada ejemplo es un par (alumno, test, subhabilidad). Calculamos **18 características** usando solo lo que la app ve, es decir, las respuestas:

- del test: número de subhabilidades (*k*), posición de la subhabilidad en el orden del tema y si es la primera;
- de la subhabilidad: número de respuestas, aciertos, proporción de aciertos (suavizada como (aciertos + 1)/(n + 2)), aciertos y fallos en cada dificultad (fácil, media, difícil), si acertó la última y la dificultad a la que había llegado;
- del contexto: proporción de aciertos en la subhabilidad anterior (el prerrequisito), en el resto del test y en el último tercio del test (una señal de cansancio), y en qué parte del test cayeron sus preguntas.

Un detalle importante: estas características se calculan con **una única función en TypeScript** (`src/core/ml/caracteristicas.ts`) que usan tanto el script que genera los datos como la app. Así el modelo recibe en el aula exactamente lo mismo con lo que se entrenó. Los tests de la app lo comprueban volviendo a simular alumnos del conjunto de datos.

También guardamos la probabilidad que da el motor bayesiano actual (`p_bayes`), **no como característica**, sino para compararnos con él.

### 2.4 Separación y análisis exploratorio

Separamos los datos **por alumno**: el 20 % de los alumnos va al conjunto de prueba, de forma que nunca está el mismo alumno en entrenamiento y en prueba. Quedan **15.899 ejemplos** de 3.250 alumnos para entrenar y **3.704** de 750 alumnos para la prueba. Las clases están equilibradas (domina el 50,7 % y el 50,2 %).

![Exploración](cuaderno/figuras/01_exploracion.png)

*Figura 1. Ejemplos por perfil, proporción de aciertos según la etiqueta y número de preguntas por subhabilidad.*

Con un test de 10 preguntas y 2–3 subhabilidades, cada subhabilidad recibe entre **2 y 5 preguntas** casi siempre. Es muy poca información: un alumno que domina puede fallar una por descuido y uno que no domina puede acertar por azar. Por eso las dos clases se solapan bastante (figura 2), aunque el motor bayesiano ya separa bien la mayoría de casos.

![Scatter](cuaderno/figuras/02_scatter_y_p_bayes.png)

*Figura 2. Izquierda: aciertos en la subhabilidad frente a aciertos en el resto del test, por etiqueta. Derecha: probabilidad del motor bayesiano actual.*

## 3. Métodos

Todos los métodos son de la asignatura y se usan con **scikit-learn**, **numpy**, **pandas** y **matplotlib**. No usamos ningún modelo preentrenado ni librerías externas a esa lista.

### 3.1 El punto de partida: una red bayesiana (modelo DINA)

El motor actual es una red bayesiana muy sencilla. El "estado" del alumno es qué subhabilidades domina (con 3 subhabilidades hay 2³ = 8 estados posibles). Cada respuesta depende del estado:

- si domina la subhabilidad, acierta salvo que tenga un descuido: probabilidad 1 − *slip*;
- si no la domina, solo acierta por azar: probabilidad *guess*.

Con la **regla de Bayes**, cada respuesta actualiza la probabilidad de cada estado, y sumando se obtiene la probabilidad de dominar cada subhabilidad. Es inferencia exacta, porque el número de estados es pequeño. El *a priori* da menos peso a los estados que no respetan el orden de prerrequisitos (dominar la c sin la b). El semáforo sale de esa probabilidad: verde si es ≥ 0,7, rojo si es ≤ 0,3 y amarillo en medio o con menos de 2 respuestas.

### 3.2 Clasificadores supervisados

Comparamos ocho clasificadores. Para cada uno, en una frase:

- **LDA de Fisher**: busca la dirección que mejor separa las dos clases y corta por ella.
- **Regresión logística**: suma ponderada de las características que se pasa por una función sigmoide y da una probabilidad. Los pesos se ajustan por máxima verosimilitud con descenso de gradiente.
- **SVM lineal**: la recta (hiperplano) que separa las clases con el mayor margen.
- **SVM con kernel RBF**: lo mismo, pero en un espacio transformado, lo que permite fronteras curvas.
- **KNN**: clasifica según los *k* ejemplos más parecidos.
- **Naive Bayes gaussiano**: aplica la regla de Bayes suponiendo características independientes dentro de cada clase.
- **Perceptrón multicapa (MLP)**: red neuronal con una capa oculta entrenada con *backpropagation*.
- **Random Forest**: muchos árboles de decisión entrenados con muestras distintas que votan.

Todos trabajan con las características **estandarizadas** (media 0 y desviación 1, calculadas solo con el entrenamiento). Los hiperparámetros (C en regresión logística y SVM; C y γ en la SVM RBF; *k* en KNN; neuronas y regularización en el MLP; profundidad y tamaño de hoja en Random Forest) se eligen con **validación cruzada de 5 particiones agrupada por alumno**, para que un mismo alumno no caiga a la vez en entrenamiento y en validación. El conjunto de prueba solo se usa al final.

### 3.3 Sesgo y varianza

Para entender por qué falla cada modelo usamos **curvas de aprendizaje** (error de entrenamiento y de validación al aumentar el número de datos) y **curvas de complejidad** (el mismo error al variar *k* en KNN o el número de neuronas del MLP). Si los dos errores son altos y parecidos, el problema es de **sesgo**; si el de entrenamiento es mucho menor que el de validación, es de **varianza** (sobreajuste).

### 3.4 Aprendizaje de parámetros de la red bayesiana

Con datos etiquetados, los parámetros *slip* y *guess* se estiman por **máxima verosimilitud contando frecuencias**: el *slip* de cada dificultad es la proporción de fallos de los alumnos que dominan, y el *guess* de cada tipo de pregunta es la proporción de aciertos de los que no dominan. Después repetimos la inferencia bayesiana con los parámetros aprendidos para ver cómo cambia el semáforo.

### 3.5 Cluster

Para los grupos de refuerzo usamos **k-medias**, **cluster jerárquico aglomerativo** (enlace de Ward) y un **modelo de mixturas gaussianas**, sobre el perfil de cada alumno: el vector de probabilidades de dominar cada subhabilidad. El número de grupos se elige con el **método del codo** y con el **coeficiente de silueta**. Para comparar agrupaciones usamos el **índice de Rand ajustado** (ARI): vale 1 si dos agrupaciones coinciden y alrededor de 0 si se parecen como dos agrupaciones al azar.

## 4. Resultados experimentales

### 4.1 Experimento previo con datos sintéticos 2D

Como en las prácticas, empezamos con un problema de dos dimensiones donde se puede dibujar la frontera: la clase 0 es una gaussiana en el centro y la clase 1, dos gaussianas a los lados.

![Sintéticos](cuaderno/figuras/03_sinteticos_fronteras.png)

*Figura 3. Fronteras de decisión. Los puntos son el conjunto de prueba.*

| Método | Acierto en entrenamiento | Acierto en prueba |
|---|---|---|
| LDA de Fisher | 0,686 | 0,711 |
| Regresión logística | 0,683 | 0,711 |
| SVM lineal | 0,690 | 0,717 |
| SVM RBF | 0,850 | 0,856 |
| KNN (k = 15) | 0,855 | 0,839 |
| Naive Bayes | 0,838 | 0,833 |
| MLP (10 neuronas) | 0,843 | 0,861 |
| Random Forest | 0,926 | 0,817 |

Los tres métodos lineales trazan una recta y no pueden rodear a una clase que está a ambos lados de la otra: se quedan en el 71–72 %. Los no lineales llegan al 82–86 %. Naive Bayes funciona bien aquí porque cada clase tiene una varianza distinta y eso le da una frontera curva. Random Forest es un ejemplo claro de **varianza**: 93 % en entrenamiento y 82 % en prueba.

### 4.2 Clasificación en el problema real

| Método | Acierto (prueba) | Sensibilidad "no domina" | No dominan y se escapan | Acierto en validación cruzada |
|---|---|---|---|---|
| MLP (8 neuronas, α = 0,01) | **0,894** | 0,907 | 171 | **0,880** |
| **Motor bayesiano actual** (umbral 0,5) | 0,894 | **0,921** | **146** | — |
| Random Forest (profundidad 12) | 0,894 | 0,908 | 170 | 0,879 |
| SVM RBF (C = 0,3, γ = 0,1) | 0,893 | 0,904 | 178 | 0,878 |
| Regresión logística (C = 1) | 0,893 | 0,901 | 183 | 0,878 |
| SVM lineal (C = 1) | 0,889 | 0,900 | 185 | 0,877 |
| KNN (k = 15) | 0,888 | 0,892 | 199 | 0,875 |
| LDA de Fisher | 0,887 | 0,902 | 181 | 0,874 |
| Naive Bayes | 0,882 | 0,889 | 204 | 0,869 |

*Tabla 2. Conjunto de prueba: 3.704 subhabilidades de 750 alumnos que el entrenamiento no ha visto, de las que 1.845 no se dominan.*

![Comparación](cuaderno/figuras/05_comparacion_metodos.png)

*Figura 4. Acierto y sensibilidad para "no domina" de todos los métodos.*

Los ocho clasificadores quedan en una franja de poco más de un punto (88,2–89,4 %) y el motor bayesiano está en lo alto de esa franja. En lo que más nos importa, detectar a los que **no dominan**, el motor bayesiano es el mejor: detecta el 92,1 % frente al 88,9–90,8 % de los clasificadores, y se le escapan 146 casos frente a 170–204. Las matrices de confusión de cada método están en `cuaderno/figuras/04_matrices_confusion.png`.

### 4.3 Sesgo y varianza

![Curvas de aprendizaje](cuaderno/figuras/06_curvas_aprendizaje.png)

*Figura 5. Curvas de aprendizaje del MLP (el mejor en validación cruzada) y de la regresión logística.*

Con todos los datos, el error de entrenamiento y el de validación prácticamente coinciden (MLP: 0,121 y 0,121; regresión logística: 0,122 y 0,122). Los modelos **no sobreajustan**, y más alumnos simulados no mejorarían el resultado.

![Sesgo-varianza](cuaderno/figuras/07_sesgo_varianza.png)

*Figura 6. Curvas de complejidad de KNN y del MLP.*

En KNN se ve la forma clásica: con *k* = 1 el error de entrenamiento baja al 7 % y el de validación sube al 18 % (varianza); con *k* grande los dos se juntan. En el MLP, añadir neuronas apenas cambia el error de validación. El error que queda (≈ 12 %) es sobre todo **ruido del propio problema**: con 2–5 preguntas por subhabilidad, alumnos que contestan al azar y otros con dominio parcial cerca del umbral, ningún método puede acertar siempre. Es un límite de la información disponible, no del modelo.

### 4.4 El semáforo con una segunda opinión

No sustituimos al motor bayesiano: le añadimos una **segunda opinión**. El color sale del motor como siempre, pero si el clasificador no está de acuerdo (uno dice "domina" y el otro "no domina"), la subhabilidad pasa a 🟡 "Aún no está claro".

| Semáforo | Verde | Amarillo | Rojo | Acierto en los que decide | No dominan y salen en verde | Dominan y salen en rojo | No dominan en rojo |
|---|---|---|---|---|---|---|---|
| Solo motor bayesiano | 44,7 % | 5,0 % | 50,4 % | 0,908 | 119 | 204 | 90,0 % |
| Con segunda opinión (regresión logística) | 43,7 % | 8,1 % | 48,2 % | **0,920** | **105** | **166** | 87,7 % |
| Con segunda opinión (MLP) | 43,7 % | 7,5 % | 48,8 % | 0,919 | 105 | 174 | 88,6 % |

*Tabla 3. Semáforo en el conjunto de prueba.*

Con la segunda opinión, el semáforo **acierta más cuando decide** (del 90,8 % al 92,0 %), se escapan en verde menos alumnos que no dominan (de 119 a 105) y se marcan en rojo menos alumnos que sí dominan (de 204 a 166). El precio es honesto: unos 3 puntos más de amarillo, y algunos alumnos que no dominan pasan de rojo a amarillo (del 90,0 % al 87,7 % en rojo), así que no reciben práctica automática hasta que se aclare. Nos parece un buen equilibrio para la maestra: menos errores en lo que el semáforo afirma, y más "no está claro" cuando dos métodos distintos no coinciden.

### 4.5 Parámetros de la red bayesiana aprendidos de los datos

| Dificultad | Respuestas | *slip* aprendido | *slip* supuesto (app) | *slip* real (simulación) |
|---|---|---|---|---|
| Fácil | 11.833 | 0,192 | 0,08 | 0,10 |
| Media | 11.729 | 0,216 | 0,12 | 0,15 |
| Difícil | 10.362 | 0,302 | 0,16 | 0,22 |

| Tipo de pregunta | Respuestas | *guess* aprendido | *guess* supuesto (app) |
|---|---|---|---|
| 3 opciones | 12.865 | 0,361 | 0,333 |
| 4 opciones | 12.424 | 0,292 | 0,250 |
| Respuesta abierta | 5.787 | 0,141 | 0,050 |

![Parámetros](cuaderno/figuras/08_parametros_bayes.png)

*Figura 7. Parámetros supuestos, aprendidos y reales.*

Los parámetros aprendidos salen **más altos** que los supuestos y que los "reales" de los alumnos que siguen el modelo. No es un error: el conteo mezcla a todo el alumnado, y los cansados fallan aunque sepan, los de dominio parcial fallan las difíciles y los que contestan al azar "dominan" pero aciertan poco. Los parámetros aprendidos describen al alumnado **tal y como es**.

Para comprobar el efecto, repetimos la inferencia bayesiana en Python. Con los parámetros supuestos reproducimos la app con una diferencia máxima de 1,4·10⁻¹⁰, lo que confirma que la reimplementación es correcta. Con los aprendidos:

| Parámetros | Acierto | Sensibilidad "no domina" | Acierto en los que decide | Amarillo | No dominan y salen en verde |
|---|---|---|---|---|---|
| Supuestos (app actual) | 0,894 | **0,921** | 0,908 | 5,0 % | **119** |
| Aprendidos | 0,893 | 0,893 | **0,918** | 8,1 % | 141 |

El acierto global es el mismo, pero con los parámetros aprendidos **se escapan más alumnos que no dominan**. Los supuestos, más optimistas sobre los descuidos, resultan ser más prudentes para lo que nos importa. Por eso **no los cambiamos en la app**: el método funciona, pero hay que aplicarlo con respuestas de alumnos reales.

### 4.6 Cluster de alumnos

Usamos 400 alumnos simulados que hacen los 3 tests de la demo (9 subhabilidades).

![Elección de k](cuaderno/figuras/09_eleccion_k.png)

*Figura 8. Método del codo y coeficiente de silueta para k = 2 … 8.*

El codo no es claro y la silueta es baja para todos los valores de k y todos los métodos (0,16–0,17 con k-medias, 0,14–0,15 con el aglomerativo y 0,04–0,13 con mixturas). Es decir, **los alumnos no forman grupos naturales bien separados**: cada uno tiene su propia combinación de subhabilidades, y se reparten como una nube continua. La silueta elige k = 2: un grupo cuya mayor dificultad es "Llevando" (en el tema Sumas y restas hasta 100) y otro cuya mayor dificultad es "Cambio sencillo" (al final del tema Dinero).

![Grupos](cuaderno/figuras/10_grupos_2d.png)

*Figura 9. Grupos de k-medias y del aglomerativo, dibujados con dos ejes que entiende una maestra: probabilidad media en números y en lectura.*

| Agrupación | Parecido con las reglas (ARI) | Parecido con la verdad oculta (ARI) | Nº de grupos |
|---|---|---|---|
| k-medias | 0,056 | **0,145** | 2 |
| Aglomerativo (Ward) | 0,010 | 0,046 | 2 |
| Reglas de la app | 1 | 0,037 | 10 |

Para medir el parecido con la verdad, definimos el grupo "verdadero" de cada alumno como la primera subhabilidad que no domina. Ninguna agrupación lo reproduce bien (todos los ARI están cerca de 0), aunque k-medias se acerca algo más. En el tamaño de una clase real (16 clases de 25 alumnos), la silueta sube a 0,21 de media, k-medias forma entre 2 y 4 grupos (3,2 de media) frente a 7,8 grupos por reglas, y el ARI con la verdad es 0,085 frente a 0,024. Con k-medias los grupos son **menos y más grandes**, que es lo que una maestra puede atender en el aula.

## 5. Discusión

**¿Por qué el aprendizaje automático no gana al modelo bayesiano?** Porque el modelo bayesiano ya incluye lo que sabemos del problema: cómo responde un alumno que domina y uno que no, y el orden de los prerrequisitos. Los clasificadores tienen que aprender todo eso de los ejemplos, y llegan al mismo sitio. El techo lo pone la información: con 2–5 preguntas por subhabilidad no se puede saber más. Las curvas de aprendizaje lo confirman: no hay sobreajuste y más datos no ayudan. En el problema sintético, en cambio, los métodos no lineales ganaban claramente a los lineales; en el real, la regresión logística queda a menos de 0,2 puntos del MLP. Un modelo simple es suficiente.

**¿Entonces para qué sirve el modelo aprendido?** Como **segunda opinión**. Los dos métodos se equivocan en casos algo distintos: el bayesiano confía en su modelo de respuesta, y el clasificador se fija en señales que ese modelo no tiene en cuenta, como el cansancio al final del test o los fallos concentrados en las preguntas difíciles. Cuando no coinciden, lo honesto es decir "aún no está claro". Eso reduce los errores del semáforo en verde y en rojo, que son los que llevan a decisiones equivocadas.

**¿Por qué no aprovechar los parámetros aprendidos?** Porque, con estos datos, empeoran lo que más nos importa. Además, en un aula no tendríamos la etiqueta real para contar. Lo hemos dejado como método preparado para cuando haya respuestas reales.

**¿Y el cluster?** El resultado más útil es negativo: no hay grupos naturales fuertes. Aun así, la maestra necesita organizar el refuerzo en pocos grupos, y k-medias lo hace mejor que las reglas (grupos más grandes, nombrados por lo que más le cuesta al centro de cada grupo, y algo más parecidos a la verdad). No lo presentamos como una mejora fuerte, sino como una forma razonable de organizar el refuerzo.

## 6. Integración en la app

La app es React + TypeScript, sin servidor y sin conexión, así que **nada de Python en la app**. El cuaderno exporta el modelo elegido a `src/core/ml/modelo.json` y la app lo ejecuta en el navegador:

- **Elección del modelo.** La regla se fijó antes de mirar el conjunto de prueba: el MLP solo si gana a la regresión logística en más de 1 punto de acierto en validación cruzada. Ganó por 0,24, así que la app usa **regresión logística**: 18 pesos y un sesgo, más el escalado de las características. Es instantánea en una tablet modesta.
- **Inferencia en TypeScript** (`src/core/ml/modelo.ts`): estandarización y una pasada hacia delante por capas densas (sirve tanto para regresión logística como para un MLP si en el futuro se elige). Un test comprueba que da lo mismo que Python en 50 ejemplos, con una tolerancia de 10⁻⁶.
- **Semáforo combinado** (`src/core/ml/segundaOpinion.ts`): se aplica a los tests de tema; se puede desactivar con una constante.
- **Grupos por k-medias** (`src/core/ml/kmedias.ts` y `grupos.ts`): k-medias++ con semilla fija (`rng.ts`), 5 reinicios, k entre 2 y 4 elegido por silueta, solo con los alumnos evaluados que tienen algo en rojo. Los alumnos sin respuestas no cuentan nunca.
- **Lo que ve la maestra no cambia de forma**: semáforo, "Mañana explica primero…" y grupos con el nombre de la subhabilidad. Ni una palabra técnica. En "Acerca" solo se añade: "RADAR combina un modelo probabilístico con un modelo aprendido a partir de datos".

En la demo de la presentación (una clase de 2.º con 20 alumnos), k-medias forma dos grupos ("Cambio sencillo", con 13 alumnos, y "Llevando", con 5), dos alumnos van bien, y la segunda opinión cambia 3 de las 180 celdas del semáforo a amarillo.

Todo está cubierto por tests automáticos (21 nuevos en `tests/core/ml.test.ts`, 1.567 en total), además de la prueba de extremo a extremo en Chrome y la auditoría de accesibilidad.

## 7. Conclusiones y limitaciones

**Conclusiones**

1. El modelo probabilístico que ya tenía RADAR **no pierde** frente a ocho clasificadores vistos en clase: mismo acierto (≈ 89 %) y mejor detección de los alumnos que no dominan (92 %).
2. **Un modelo lineal basta**: la regresión logística queda a la altura del MLP, la SVM RBF y Random Forest, y no hay sobreajuste.
3. **Dos opiniones son mejor que una**: combinar los dos métodos hace el semáforo más fiable cuando afirma algo, a cambio de algo más de amarillo. Es lo que hemos llevado a la app.
4. Los parámetros de la red bayesiana **se pueden aprender** de los datos, pero con estos datos no conviene cambiarlos.
5. Los alumnos **no forman grupos naturales marcados**; aun así, k-medias da pocos grupos útiles para el aula y se parece a la verdad algo más que las reglas.

**Limitaciones**

- **Datos simulados.** No hay alumnos reales. Los perfiles y sus porcentajes los hemos decidido nosotros, y las conclusiones dependen de ellos. El siguiente paso es un piloto en un aula.
- **Etiquetas perfectas.** Para aprender *slip* y *guess* hemos usado la verdad oculta, que en un aula no se conoce. Con datos reales habría que estimarlos sin etiquetas (por ejemplo, con el algoritmo EM) o con la valoración de la maestra.
- **Solo tests de tema.** El modelo se entrenó con tests de tema; en los repasos la app sigue usando solo el motor bayesiano.
- **Selección de preguntas fija.** Al recalcular con los parámetros aprendidos, las preguntas ya se habían elegido con los supuestos.
- **Más amarillo.** La segunda opinión deja algunos alumnos que no dominan en amarillo en vez de rojo; la maestra los ve, pero no reciben práctica automática.

## Reproducibilidad

```bash
cd CODIGO && npm run dataset       # genera ENTREGA_IA/cuaderno/datos/ (siempre igual)
python3 -m venv .venv && source .venv/bin/activate
pip install -r ENTREGA_IA/cuaderno/requirements.txt
jupyter nbconvert --to notebook --execute --inplace ENTREGA_IA/cuaderno/RADAR_IA.ipynb   # ≈ 3 min
npm test                            # incluye la comprobación TypeScript = Python
```
