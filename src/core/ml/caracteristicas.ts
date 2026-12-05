// Características de una habilidad dentro de un test, calculadas solo con lo que la app
// ve: las respuestas registradas. Es la ÚNICA función de características: la usan el
// script que genera los datos de entrenamiento (scripts/dataset.ts) y la app, para que
// el modelo reciba exactamente lo mismo en los dos sitios.
import { dificultadObjetivo, type EstadoTest, type RespuestaRegistrada } from "../test.ts";

export const NOMBRES_CARACTERISTICAS = [
  "k", // habilidades del test
  "posicion", // índice de la habilidad en el orden del tema (0 = la primera)
  "es_primera",
  "n_respuestas",
  "aciertos",
  "ratio", // aciertos suavizados: (aciertos + 1) / (n + 2)
  "aciertos_d1",
  "fallos_d1",
  "aciertos_d2",
  "fallos_d2",
  "aciertos_d3",
  "fallos_d3",
  "ratio_anterior", // de la habilidad anterior en el orden; 1 si es la primera
  "ratio_resto", // del resto del test
  "posicion_media", // dónde cayeron sus preguntas en el test (0 = al principio, 1 = al final)
  "ultima_acierto", // 0,5 si no hay respuestas
  "nivel_escalera", // dificultad a la que había llegado (1–3)
  "ratio_final_test", // aciertos del último tercio del test: señal de cansancio
] as const;

export type NombreCaracteristica = (typeof NOMBRES_CARACTERISTICAS)[number];

// Respuestas guardadas antes de registrar la dificultad: se tratan como de dificultad media.
const DIFICULTAD_DESCONOCIDA = 2;

function suavizado(respuestas: readonly RespuestaRegistrada[]): number {
  return (respuestas.filter((r) => r.acierto).length + 1) / (respuestas.length + 2);
}

export function caracteristicas(estado: EstadoTest, habilidad: number): readonly number[] {
  const todas = estado.respuestas;
  const propias = todas.filter((r) => r.requiere.includes(habilidad));
  const resto = todas.filter((r) => !r.requiere.includes(habilidad));
  const anteriores = todas.filter((r) => r.requiere.includes(habilidad - 1));
  const porDificultad = (d: 1 | 2 | 3, acierto: boolean): number =>
    propias.filter((r) => (r.dificultad ?? DIFICULTAD_DESCONOCIDA) === d && r.acierto === acierto).length;

  const ultimoIndice = Math.max(1, estado.totalPreguntas - 1);
  const posiciones = todas.flatMap((r, i) => (r.requiere.includes(habilidad) ? [i / ultimoIndice] : []));
  const ultima = propias[propias.length - 1];
  const tercio = Math.max(1, Math.round(todas.length / 3));

  const valores: Record<NombreCaracteristica, number> = {
    k: estado.k,
    posicion: habilidad,
    es_primera: habilidad === 0 ? 1 : 0,
    n_respuestas: propias.length,
    aciertos: propias.filter((r) => r.acierto).length,
    ratio: suavizado(propias),
    aciertos_d1: porDificultad(1, true),
    fallos_d1: porDificultad(1, false),
    aciertos_d2: porDificultad(2, true),
    fallos_d2: porDificultad(2, false),
    aciertos_d3: porDificultad(3, true),
    fallos_d3: porDificultad(3, false),
    ratio_anterior: habilidad === 0 ? 1 : suavizado(anteriores),
    ratio_resto: suavizado(resto),
    posicion_media: posiciones.length === 0 ? 0.5 : posiciones.reduce((s, x) => s + x, 0) / posiciones.length,
    ultima_acierto: ultima === undefined ? 0.5 : ultima.acierto ? 1 : 0,
    nivel_escalera: dificultadObjetivo(estado, habilidad),
    ratio_final_test: suavizado(todas.slice(-tercio)),
  };
  return NOMBRES_CARACTERISTICAS.map((n) => valores[n]);
}
