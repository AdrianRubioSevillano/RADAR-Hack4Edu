# RADAR

RADAR detecta qué parte de cada tema le cuesta a cada alumno de primaria y le da ejercicios para esa parte. Funciona sin internet y se adapta a alumnos con dislexia, TDAH, baja visión o discapacidad auditiva.

Proyecto del Hack4Edu 2026 (ProFuturo) y trabajo final de Inteligencia Artificial (4.º Ingeniería Informática, UPSA).

Equipo: Adrián Rubio Sevillano, Luis Herrero Insúa y Pablo Hernández Martín.

## Qué hay en cada carpeta

```text
RADAR-Hack4Edu/
├── ENTREGA_IA/                 ← todo lo que se entrega en la asignatura de IA
│   ├── 1_Anteproyecto.md
│   ├── 2_Memoria.md            (texto de la memoria)
│   ├── 2_Memoria.pdf           (la memoria lista para entregar, 13 páginas)
│   ├── 3_Uso_de_IA.md          (declaración de uso de IA; tiene huecos para rellenar)
│   ├── 4_Guion_presentacion.md (defensa de 5 minutos)
│   └── cuaderno/
│       ├── RADAR_IA.ipynb      (cuaderno Jupyter que se entrega)
│       ├── requirements.txt
│       ├── datos/              (alumnos simulados que usa el cuaderno)
│       ├── figuras/            (gráficas para la memoria)
│       └── resultados/         (tablas con las cifras)
│
└── CODIGO/                     ← la app RADAR
    ├── README.md               (cómo ejecutarla)
    ├── CLAUDE.md               (especificación para Claude Code)
    ├── src/                    (código de la app; el aprendizaje automático está en src/core/ml/)
    ├── tests/
    ├── scripts/
    ├── public/
    └── docs/                   (temario, guion de la demo del hackatón, capturas y muestras de preguntas)
```

## Arrancar la app

```bash
cd CODIGO
npm install
npm run dev
```

Más comandos en [CODIGO/README.md](CODIGO/README.md). Para Claude Code, ábrelo dentro de la carpeta `CODIGO`.

La versión anterior (v1, ESO) sigue guardada en la etiqueta git `v1-eso`.
