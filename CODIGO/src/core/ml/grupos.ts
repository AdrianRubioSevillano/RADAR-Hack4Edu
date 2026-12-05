// Grupos de refuerzo por k-medias. Solo entran los alumnos evaluados con alguna
// subhabilidad en rojo; los evaluados sin rojos "van bien" y los que no tienen
// respuestas no cuentan nunca. Cada grupo se nombra por la subhabilidad que más le
// cuesta: la de menor probabilidad media en el centro del grupo.
import type { EstadoAlumno, GrupoAlumnos } from "../recomendacion.ts";
import { agruparPorSilueta, type Punto } from "./kmedias.ts";

// Se puede desactivar: con false, los grupos son los de las reglas (recomendacion.ts).
export const GRUPOS_POR_CLUSTER = true;
// Máximo de grupos: más no se pueden atender en un aula.
export const MAXIMO_GRUPOS = 4;
// Una subhabilidad que el alumno no ha hecho cuenta como "no se sabe".
const SIN_DATO = 0.5;

export interface GruposCluster {
  readonly grupos: readonly GrupoAlumnos[];
  readonly sinRojos: readonly string[];
}

export function gruposPorCluster(alumnos: readonly EstadoAlumno[], semilla: number, maximo: number = MAXIMO_GRUPOS): GruposCluster {
  const evaluados = alumnos.filter((a) => a.respuestas > 0);
  const conRojo = evaluados.filter((a) => a.subhabilidades.some((s) => s.color === "rojo"));
  const sinRojos = evaluados.filter((a) => !conRojo.includes(a)).map((a) => a.alumnoId);
  if (conRojo.length === 0) return { grupos: [], sinRojos };

  const orden = new Map<string, number>();
  for (const a of conRojo) for (const s of a.subhabilidades) orden.set(s.subhabilidad, s.orden);
  const subs = [...orden.keys()].sort((x, y) => (orden.get(x) ?? 0) - (orden.get(y) ?? 0) || x.localeCompare(y));
  const puntos: Punto[] = conRojo.map((a) => {
    const p = new Map(a.subhabilidades.map((s) => [s.subhabilidad, s.p]));
    return subs.map((s) => p.get(s) ?? SIN_DATO);
  });

  const { etiquetas, centros } = agruparPorSilueta(puntos, maximo, semilla);
  const porNombre = new Map<string, string[]>();
  centros.forEach((centro, g) => {
    const miembros = conRojo.filter((_, i) => etiquetas[i] === g).map((a) => a.alumnoId);
    if (miembros.length === 0) return;
    // La que más cuesta; si empatan, la anterior en el temario (subs ya está ordenado).
    const indice = centro.reduce((m, v, i) => (v < (centro[m] ?? Infinity) ? i : m), 0);
    const nombre = subs[indice] as string;
    porNombre.set(nombre, [...(porNombre.get(nombre) ?? []), ...miembros]);
  });
  const grupos = [...porNombre.entries()]
    .sort(([a, x], [b, y]) => y.length - x.length || (orden.get(a) ?? 0) - (orden.get(b) ?? 0))
    .map(([subhabilidad, ids]) => ({ subhabilidad, alumnos: ids }));
  return { grupos, sinRojos };
}
