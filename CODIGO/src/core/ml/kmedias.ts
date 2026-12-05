// k-medias con semilla (inicio k-medias++) y coeficiente de silueta para elegir k.
// Funciones puras: con la misma semilla, siempre los mismos grupos.
import { flujo, type Rng } from "../rng.ts";

export type Punto = readonly number[];

export interface ResultadoKMedias {
  readonly k: number;
  readonly etiquetas: readonly number[];
  readonly centros: readonly Punto[];
  readonly inercia: number;
}

const ITERACIONES = 100;
const REINICIOS = 5;

function distancia2(a: Punto, b: Punto): number {
  return a.reduce((s, v, i) => s + (v - (b[i] ?? 0)) ** 2, 0);
}

function masCercano(p: Punto, centros: readonly Punto[]): number {
  let mejor = 0;
  for (let c = 1; c < centros.length; c += 1) if (distancia2(p, centros[c] as Punto) < distancia2(p, centros[mejor] as Punto)) mejor = c;
  return mejor;
}

// k-medias++: el primer centro al azar y cada siguiente con probabilidad proporcional a
// la distancia al cuadrado al centro más cercano.
function iniciar(puntos: readonly Punto[], k: number, rng: Rng): Punto[] {
  const centros: Punto[] = [puntos[Math.floor(rng() * puntos.length)] as Punto];
  while (centros.length < k) {
    const d = puntos.map((p) => distancia2(p, centros[masCercano(p, centros)] as Punto));
    const total = d.reduce((s, x) => s + x, 0);
    if (total === 0) {
      centros.push(puntos[centros.length % puntos.length] as Punto);
      continue;
    }
    let u = rng() * total;
    let elegido = puntos.length - 1;
    for (let i = 0; i < d.length; i += 1) {
      u -= d[i] as number;
      if (u < 0) {
        elegido = i;
        break;
      }
    }
    centros.push(puntos[elegido] as Punto);
  }
  return centros;
}

function lloyd(puntos: readonly Punto[], k: number, rng: Rng): ResultadoKMedias {
  let centros = iniciar(puntos, k, rng);
  let etiquetas = puntos.map((p) => masCercano(p, centros));
  for (let it = 0; it < ITERACIONES; it += 1) {
    // Un grupo que se queda vacío conserva su centro anterior.
    centros = centros.map((c, j) => {
      const miembros = puntos.filter((_, i) => etiquetas[i] === j);
      return miembros.length === 0 ? c : c.map((_, d) => miembros.reduce((s, p) => s + (p[d] ?? 0), 0) / miembros.length);
    });
    const nuevas = puntos.map((p) => masCercano(p, centros));
    if (nuevas.every((e, i) => e === etiquetas[i])) break;
    etiquetas = nuevas;
  }
  const inercia = puntos.reduce((s, p, i) => s + distancia2(p, centros[etiquetas[i] as number] as Punto), 0);
  return { k, etiquetas, centros, inercia };
}

export function kMedias(puntos: readonly Punto[], k: number, semilla: number): ResultadoKMedias {
  if (!Number.isInteger(k) || k < 1 || k > puntos.length) throw new RangeError(`k inválido: ${String(k)}`);
  let mejor: ResultadoKMedias | null = null;
  for (let r = 0; r < REINICIOS; r += 1) {
    const intento = lloyd(puntos, k, flujo(semilla, `kmedias/${k}/${r}`));
    if (mejor === null || intento.inercia < mejor.inercia - 1e-12) mejor = intento;
  }
  return mejor as ResultadoKMedias;
}

// Silueta media: (b − a) / max(a, b) por punto; 0 para los puntos solos en su grupo.
export function silueta(puntos: readonly Punto[], etiquetas: readonly number[]): number {
  const grupos = [...new Set(etiquetas)];
  if (grupos.length < 2) return 0;
  const dist = (i: number, j: number): number => Math.sqrt(distancia2(puntos[i] as Punto, puntos[j] as Punto));
  const s = puntos.map((_, i) => {
    const media = (g: number): number => {
      const otros = etiquetas.flatMap((e, j) => (e === g && j !== i ? [dist(i, j)] : []));
      return otros.length === 0 ? 0 : otros.reduce((a, b) => a + b, 0) / otros.length;
    };
    const propio = etiquetas[i] as number;
    if (etiquetas.filter((e) => e === propio).length === 1) return 0;
    const a = media(propio);
    const b = Math.min(...grupos.filter((g) => g !== propio).map(media));
    const m = Math.max(a, b);
    return m === 0 ? 0 : (b - a) / m;
  });
  return s.reduce((a, b) => a + b, 0) / s.length;
}

// Elige k entre 2 y kMax por la mayor silueta (si empatan, el k menor). Con menos de
// 3 puntos no hay nada que agrupar: un solo grupo. Necesita al menos un punto.
export function agruparPorSilueta(puntos: readonly Punto[], kMax: number, semilla: number): ResultadoKMedias {
  if (puntos.length < 3) return kMedias(puntos, 1, semilla);
  let mejor: { r: ResultadoKMedias; s: number } | null = null;
  for (let k = 2; k <= Math.min(kMax, puntos.length - 1); k += 1) {
    const r = kMedias(puntos, k, semilla);
    const s = silueta(puntos, r.etiquetas);
    if (mejor === null || s > mejor.s + 1e-12) mejor = { r, s };
  }
  return (mejor as { r: ResultadoKMedias }).r;
}
