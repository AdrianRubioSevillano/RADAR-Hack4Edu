// Semáforo combinado: el color sale del motor bayesiano y el modelo aprendido da una
// segunda opinión. Si no están de acuerdo, la subhabilidad queda en "Aún no está claro".
// El docente sigue viendo solo el semáforo.
import type { Color } from "../tipos.ts";

// Se puede desactivar: con false, el semáforo es el del motor bayesiano tal cual.
export const SEGUNDA_OPINION = true;

export function colorCombinado(colorBayes: Color, dominaModelo: boolean, activa: boolean = SEGUNDA_OPINION): Color {
  if (!activa) return colorBayes;
  if (colorBayes === "verde" && !dominaModelo) return "amarillo";
  if (colorBayes === "rojo" && dominaModelo) return "amarillo";
  return colorBayes;
}
