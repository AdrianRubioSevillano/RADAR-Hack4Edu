# INTELIGENCIA ARTIFICIAL

*RADAR – Aprendizaje automático para detectar qué le cuesta a cada alumno de primaria*

**Adrián Rubio Sevillano · Luis Herrero Insúa · Pablo Hernández Martín**
4º Ingeniería Informática – 2026

---

### ▪ ¿Por qué hemos elegido este proyecto?

En noviembre participamos en el Hack4Edu 2026, el hackatón de la UPSA con ProFuturo, con una app llamada **RADAR**. Cuando el profesor nos dijo que el proyecto del hackatón podía servir como trabajo de la asignatura siempre que incluyese métodos vistos en clase, lo tuvimos claro: era la oportunidad de aplicar lo que habíamos aprendido a un problema real que ya conocíamos a fondo, en vez de empezar un trabajo desde cero.

Además, el problema nos parece importante. En muchas escuelas de Latinoamérica, África y Asia, una sola maestra atiende a 40 alumnos o más, con tablets sencillas y muchas veces sin internet. Sabe qué tema está dando, pero no tiene tiempo de averiguar **qué parte concreta** de ese tema le cuesta a cada alumno. Si un niño no entiende "llevar" en las sumas, repetir el tema entero no le sirve: necesita practicar justo eso.

### ▪ Descripción general de RADAR

Cada tema de primaria se divide en 2 o 3 **subhabilidades** ordenadas. Por ejemplo, en el tema "Dinero": contar monedas → pagar una cantidad → cambio sencillo. El alumno hace un test de 10 preguntas que se adapta a sus respuestas, y la app decide para cada subhabilidad si la domina o no.

![Pantalla Mi clase de la maestra](capturas/mi_clase.png)

*Figura 1. Pantalla "Mi clase" de la maestra: la recomendación del día y los grupos de alumnos para trabajar.*

| Concepto | Detalle | Relevancia en este trabajo |
|---|---|---|
| Qué ve la maestra | Un semáforo por alumno: 🟢 lo domina, 🟡 aún no está claro, 🔴 necesita refuerzo | Es la decisión que queremos mejorar |
| Recomendación | "Mañana explica primero: …" y grupos de alumnos | Los grupos los hacemos ahora con cluster |
| Motor original | Red bayesiana (modelo DINA) con inferencia exacta | Es el método con el que nos comparamos |
| Dónde funciona | En el navegador de una tablet, sin internet | Obliga a usar modelos ligeros, sin Python en la app |
| Contenido | 6 cursos, 90 temas, 221 subhabilidades | Da mucha variedad a los datos |

Hasta ahora la decisión la tomaba solo la red bayesiana. Para este trabajo nos hemos hecho **tres preguntas**, todas con técnicas de la asignatura:

1. **Clasificación:** ¿un clasificador aprendido a partir de datos detecta igual de bien, o mejor, qué subhabilidad no domina el alumno?
2. **Redes bayesianas:** ¿se pueden aprender de los datos los parámetros del modelo, que ahora están puestos a mano?
3. **Cluster:** ¿agrupar a los alumnos con algoritmos de cluster da grupos de refuerzo útiles para la maestra?

Para nosotros lo más importante no es solo acertar, sino **no dejar escapar a un alumno que necesita refuerzo**. Por eso, además del acierto, medimos la **sensibilidad para "no domina"**: de los alumnos que no dominan una subhabilidad, qué porcentaje detecta cada método.

### ▪ Los datos

- **Por qué simulamos:** la app todavía no se ha probado en un aula, así que no tenemos respuestas de alumnos reales. Además, para saber si un método acierta necesitamos conocer la **verdad** (si el alumno domina de verdad la subhabilidad), y eso en un aula no se sabe. Por eso generamos los datos con la propia app: un script hace que alumnos simulados respondan a los tests usando el **motor real** de RADAR y las **preguntas reales** del banco.

- **Los alumnos simulados:** simulamos **4.000 alumnos** que hacen 2 tests de tema cada uno. Cada alumno tiene una verdad oculta (qué subhabilidades domina), que es lo que queremos predecir. Investigando esto nos dimos cuenta de que, si todos respondieran exactamente como supone la red bayesiana, esta ganaría siempre por construcción. Para que la comparación fuera justa, mezclamos perfiles que el modelo no describe del todo:

| Perfil | % | Cómo se comporta |
|---|---|---|
| Ordenado | 35 | Domina las primeras subhabilidades del tema, en orden. Responde como supone el modelo |
| Sin orden | 20 | Domina cada subhabilidad al azar, sin respetar el orden |
| Parcial | 25 | Tiene un nivel intermedio: acierta antes las fáciles que las difíciles |
| Cansado | 15 | Como el ordenado, pero desde la 7.ª pregunta falla más aunque sepa |
| Al azar | 5 | Contesta sin leer: ruido que ningún método puede explicar |

Además, los alumnos simulados se despistan y aciertan por suerte con unas probabilidades **distintas** de las que supone la app, como pasaría en un aula de verdad.

- **Características:** cada ejemplo es una subhabilidad de un alumno en un test. Usando solo sus respuestas calculamos **18 características**: cuántas preguntas ha tenido de esa subhabilidad, cuántas ha acertado en cada dificultad (fácil, media y difícil), si acertó la última, cómo le fue en la subhabilidad anterior (la que se necesita para esta), cómo le fue en el resto del test y en el último tercio (para detectar cansancio), etc. Estas características se calculan con **la misma función** en el script de datos y en la app, para que el modelo reciba en el aula exactamente lo mismo con lo que se entrenó.

- **Separación:** separamos los datos **por alumno**, para que el mismo alumno nunca esté a la vez en entrenamiento y en prueba. Quedan **15.899 ejemplos** de 3.250 alumnos para entrenar y **3.704** de 750 alumnos para la prueba, con las dos clases equilibradas (alrededor del 50 % cada una).

Un detalle que condiciona todo el trabajo: con un test de 10 preguntas y 2 o 3 subhabilidades, cada subhabilidad recibe solo **entre 2 y 5 preguntas**. Es muy poca información: un alumno que domina puede fallar una por despiste, y uno que no domina puede acertar por suerte.


### ▪ Cómo hemos trabajado

Hemos seguido la misma forma de trabajar que en las prácticas de la asignatura: primero probar las técnicas con **datos sintéticos sencillos**, en los que se puede dibujar lo que hace cada una, y después aplicarlas al **problema real** comparándolas entre sí. Todo está en el cuaderno Jupyter `RADAR_IA.ipynb`, hecho con **numpy, pandas, matplotlib y scikit-learn**. Usamos semillas fijas, así que si se vuelve a ejecutar salen exactamente las mismas cifras.

Las técnicas que hemos usado, y el tema de la asignatura del que vienen:

| Técnica | Tema de clase | Cómo funciona, en una frase |
|---|---|---|
| LDA de Fisher | Modelos lineales | Busca la dirección que mejor separa las dos clases |
| Regresión logística | Modelos lineales | Suma ponderada de las características que da una probabilidad |
| SVM lineal y SVM RBF | Modelos lineales / kernels | La frontera con mayor margen; con kernel RBF puede ser curva |
| KNN | Aprendizaje automático | Decide según los *k* ejemplos más parecidos |
| Naive Bayes | Redes bayesianas | Regla de Bayes suponiendo características independientes |
| Perceptrón multicapa | Redes neuronales | Red con una capa oculta entrenada con *backpropagation* |
| Random Forest | Redes neuronales (cuaderno de clase) | Muchos árboles de decisión que votan |
| Red bayesiana (DINA) | Razonamiento probabilístico | Inferencia exacta y aprendizaje de parámetros |
| k-medias, jerárquico y mixturas | Algoritmos de cluster | Agrupan alumnos parecidos sin conocer la respuesta |

Para elegir los ajustes de cada técnica (por ejemplo, la *k* de KNN o el número de neuronas del MLP) usamos **validación cruzada de 5 particiones**, agrupando por alumno. El conjunto de prueba solo se usa al final.

### ▪ Experimento previo con datos sintéticos

Como en las prácticas, empezamos con un problema de dos dimensiones donde se puede dibujar la frontera de cada método: una clase en el centro y la otra a los dos lados.

![Fronteras de decisión en el problema sintético](cuaderno/figuras/03_sinteticos_fronteras.png)

*Figura 2. Fronteras de decisión de cada método. Los puntos son el conjunto de prueba.*

- **Métodos lineales** (LDA, regresión logística, SVM lineal): trazan una recta y no pueden rodear a una clase que está a ambos lados de la otra. Se quedan en un **71–72 %** de acierto.
- **Métodos no lineales** (SVM RBF, KNN, Naive Bayes, MLP): llegan al **83–86 %**.
- **Random Forest**: es un ejemplo claro de sobreajuste, con un 93 % en entrenamiento y un 82 % en prueba.

Esto nos resultó útil para entender después por qué, en el problema real, un modelo lineal es suficiente.

### ▪ Clasificación en el problema real

| Método | Acierto | Detecta "no domina" | No dominan y se escapan |
|---|---|---|---|
| Perceptrón multicapa | **0,894** | 0,907 | 171 |
| **Red bayesiana (motor original)** | 0,894 | **0,921** | **146** |
| Random Forest | 0,894 | 0,908 | 170 |
| SVM RBF | 0,893 | 0,904 | 178 |
| Regresión logística | 0,893 | 0,901 | 183 |
| SVM lineal | 0,889 | 0,900 | 185 |
| KNN (k = 15) | 0,888 | 0,892 | 199 |
| LDA de Fisher | 0,887 | 0,902 | 181 |
| Naive Bayes | 0,882 | 0,889 | 204 |

*Tabla 1. Resultados en el conjunto de prueba: 3.704 subhabilidades de 750 alumnos que el entrenamiento no ha visto.*

![Comparación de métodos](cuaderno/figuras/05_comparacion_metodos.png)

*Figura 3. Acierto y detección de "no domina" de todos los métodos.*

El resultado nos sorprendió: **los ocho clasificadores quedan en una franja de poco más de un punto (88–89 %) y la red bayesiana original está arriba del todo**. En lo que más nos importa, detectar a los que no dominan, la red bayesiana es la mejor: detecta el 92,1 % y se le escapan 146 casos, frente a 170–204 de los clasificadores.

### ▪ Sesgo y varianza

![Curvas de aprendizaje](cuaderno/figuras/06_curvas_aprendizaje.png)

*Figura 4. Curvas de aprendizaje del perceptrón multicapa y de la regresión logística.*

- **Curvas de aprendizaje:** con todos los datos, el error de entrenamiento y el de validación son prácticamente iguales (en torno al 12 %). Es decir, los modelos **no sobreajustan**, y tener más alumnos simulados no mejoraría el resultado.
- **Curvas de complejidad:** en KNN se ve la forma típica de clase. Con *k* = 1 el error de entrenamiento baja al 7 % pero el de validación sube al 18 % (varianza), y con *k* grande los dos se juntan. En el perceptrón, añadir neuronas apenas cambia nada.

El error que queda, alrededor del 12 %, viene sobre todo del **propio problema**: con 2–5 preguntas por subhabilidad, alumnos que contestan al azar y otros con un nivel justo en el límite, ningún método puede acertar siempre.

### ▪ El semáforo con una segunda opinión

Viendo que ningún clasificador ganaba a la red bayesiana, decidimos **no sustituirla, sino darle una segunda opinión**. El color sale de la red bayesiana como siempre, pero si el clasificador no está de acuerdo (uno dice "domina" y el otro "no domina"), la subhabilidad pasa a 🟡 "Aún no está claro".

| Semáforo | Amarillo | Acierto cuando decide | No dominan y salen en verde | Dominan y salen en rojo |
|---|---|---|---|---|
| Solo red bayesiana | 5,0 % | 0,908 | 119 | 204 |
| Con segunda opinión (regresión logística) | 8,1 % | **0,920** | **105** | **166** |

*Tabla 2. Semáforo en el conjunto de prueba.*

Con la segunda opinión, el semáforo **se equivoca menos cuando afirma algo**: acierta el 92,0 % frente al 90,8 %. Además, se escapan en verde menos alumnos que no dominan (105 frente a 119). El precio es unos 3 puntos más de amarillo: algunos alumnos que no dominan pasan de rojo a amarillo y no reciben práctica automática hasta que se aclare. Nos parece un buen equilibrio para la maestra.

### ▪ Aprendizaje de los parámetros de la red bayesiana

La red bayesiana tiene dos parámetros que estaban puestos a mano: la probabilidad de **fallar sabiendo** (*slip*) y la de **acertar por suerte** (*guess*). Con los datos etiquetados los estimamos por **máxima verosimilitud**, contando cuántas veces fallan los que dominan y cuántas aciertan los que no dominan.

| Dificultad | *slip* aprendido | *slip* puesto a mano |
|---|---|---|
| Fácil | 0,192 | 0,08 |
| Media | 0,216 | 0,12 |
| Difícil | 0,302 | 0,16 |

Los parámetros aprendidos salen **más altos** que los puestos a mano. No es un error: el conteo mezcla a todos los alumnos, y los cansados fallan aunque sepan, los de nivel parcial fallan las difíciles, y los que contestan al azar aciertan poco.

Después repetimos la inferencia con los parámetros aprendidos. El acierto global es el mismo (0,893 frente a 0,894), pero **se escapan más alumnos que no dominan** (141 en verde frente a 119). Por eso **no los hemos cambiado en la app**: el método funciona, pero tiene sentido aplicarlo cuando haya respuestas de alumnos reales.

### ▪ Cluster de alumnos

Para los grupos de refuerzo probamos **k-medias**, **cluster jerárquico aglomerativo** y **mixturas gaussianas**, con 400 alumnos simulados que hacen los 3 tests de la demo. Cada alumno se representa por su probabilidad de dominar cada subhabilidad, y el número de grupos se elige con el **método del codo** y el **coeficiente de silueta**.

![Grupos de alumnos](cuaderno/figuras/10_grupos_2d.png)

*Figura 5. Grupos de k-medias y del aglomerativo, dibujados con la probabilidad media en números y en lectura.*

- **Lo que salió:** la silueta es baja con todos los métodos (0,16–0,17 con k-medias). Es decir, **los alumnos no forman grupos naturales bien separados**: cada uno tiene su propia combinación de dificultades.
- **Lo que elegimos:** aun así, la maestra necesita organizar el refuerzo en pocos grupos. k-medias forma entre 2 y 4 grupos por clase, mientras que las reglas que tenía la app formaban casi 8 de media. Con k-medias los grupos son **menos y más grandes**, que es lo que una maestra puede atender en el aula.

### ▪ Uso dentro de la app

Uno de nuestros objetivos era que el trabajo no se quedara en el cuaderno, sino que **se usara de verdad en RADAR**. Como la app funciona en el navegador y sin internet, no podemos usar Python dentro de ella.

- **Qué modelo elegimos:** antes de mirar el conjunto de prueba fijamos una regla: usar el perceptrón solo si ganaba a la regresión logística en más de 1 punto en validación cruzada. Ganó solo por 0,24 puntos, así que la app usa la **regresión logística**: 18 pesos y un sesgo, que se calculan al instante en una tablet sencilla.
- **Cómo lo llevamos a la app:**
    1. El cuaderno guarda los pesos del modelo en un archivo `modelo.json`.
    2. La app lo lee y hace el mismo cálculo en TypeScript.
    3. Un test automático comprueba que la app da **exactamente lo mismo que Python** en 50 ejemplos.
- **Qué cambia para la maestra:** el semáforo incluye la segunda opinión y los grupos de "Mi clase" se hacen con k-medias. La pantalla sigue igual de sencilla, sin ninguna palabra técnica. En la clase de la demo, k-medias forma dos grupos ("Cambio sencillo", con 13 alumnos, y "Llevando", con 5), y la segunda opinión cambia 3 de las 180 casillas del semáforo.

![Ficha de un alumno en la app](capturas/detalle_alumno.png)

*Figura 6. Ficha de una alumna en la app: el semáforo de cada subhabilidad y los ejercicios que tiene para practicar.*



### ▪ Conclusiones

1. La red bayesiana que ya tenía RADAR **no pierde** frente a ocho clasificadores de la asignatura: mismo acierto (≈ 89 %) y mejor detección de los alumnos que no dominan (92 %).
2. **Un modelo lineal es suficiente:** la regresión logística queda a la altura del perceptrón, la SVM RBF y Random Forest, y no hay sobreajuste.
3. **Dos opiniones son mejor que una:** combinar los dos métodos hace el semáforo más fiable cuando afirma algo. Es lo que hemos llevado a la app.
4. Los parámetros de la red bayesiana **se pueden aprender** de los datos, pero con estos datos no conviene cambiarlos.
5. Los alumnos **no forman grupos naturales claros**, pero k-medias da pocos grupos, que es lo que se puede atender en el aula.

Lo que más nos ha enseñado este trabajo es que **un modelo más complejo no siempre es mejor**: cuando ya se conoce bien cómo funciona el problema, como pasa con la red bayesiana, el aprendizaje automático sirve más para complementarla que para sustituirla.

### ▪ Limitaciones

- **Datos simulados:** no hay alumnos reales, y los perfiles y sus porcentajes los hemos decidido nosotros. Las conclusiones dependen de ellos. El siguiente paso sería probar la app en un aula.
- **Etiquetas perfectas:** para aprender los parámetros hemos usado la verdad oculta, que en un aula no se conoce.
- **Solo tests de tema:** el modelo se entrenó con tests de un tema; en los tests de repaso la app sigue usando solo la red bayesiana.
- **Más amarillo:** la segunda opinión deja a algunos alumnos que no dominan en amarillo en vez de en rojo.

**Adrián Rubio Sevillano · Luis Herrero Insúa · Pablo Hernández Martín**
