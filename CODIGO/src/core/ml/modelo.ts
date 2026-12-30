// Modelo aprendido a partir de datos (ENTREGA_IA/cuaderno/RADAR_IA.ipynb, apartados 9 a 11): estandarización
// de las características que usa el modelo y una red densa (una sola capa logística = regresión
// logística; varias capas = MLP). Puede usar todas las características o solo las que eligió
// la selección de variables. Se ejecuta en el navegador, sin red ni Python.
import datos from "./modelo.json" with { type: "json" };
import { MotorError } from "../tipos.ts";
import type { EstadoTest } from "../test.ts";
import { caracteristicas, NOMBRES_CARACTERISTICAS } from "./caracteristicas.ts";

export type Activacion = "relu" | "logistica" | "identidad";

export interface Capa {
  readonly pesos: readonly (readonly number[])[]; // [entrada][salida], como coefs_ de scikit-learn
  readonly sesgos: readonly number[];
  readonly activacion: Activacion;
}

export interface Modelo {
  readonly tipo: "logistica" | "mlp";
  readonly caracteristicas: readonly string[]; // las que usa, en el orden de NOMBRES_CARACTERISTICAS
  readonly media: readonly number[];
  readonly escala: readonly number[];
  readonly capas: readonly Capa[];
  readonly umbral: number;
}

const esNumeros = (x: unknown): x is number[] => Array.isArray(x) && x.every((v) => typeof v === "number" && Number.isFinite(v));

// Comprueba la forma del JSON: si alguien lo regenera mal, la app falla al arrancar los
// tests, no en el aula.
export function validarModelo(d: unknown): Modelo {
  const m = d as Partial<Record<keyof Modelo, unknown>>;
  const falla = (motivo: string): never => {
    throw new MotorError("MODELO_INVALIDO", motivo);
  };
  if (m.tipo !== "logistica" && m.tipo !== "mlp") falla("tipo desconocido");
  const nombres = m.caracteristicas;
  const todas: readonly string[] = NOMBRES_CARACTERISTICAS;
  if (!Array.isArray(nombres) || nombres.length === 0) falla("sin características");
  const posiciones = (nombres as unknown[]).map((c) => (typeof c === "string" ? todas.indexOf(c) : -1));
  if (posiciones.some((i) => i < 0)) falla("hay características que no existen en src/core/ml/caracteristicas.ts");
  if (posiciones.some((i, j) => j > 0 && i <= (posiciones[j - 1] ?? -1))) falla("características repetidas o fuera de orden");
  const n = posiciones.length;
  if (!esNumeros(m.media) || m.media.length !== n || !esNumeros(m.escala) || m.escala.length !== n || m.escala.some((e) => e <= 0)) falla("escalado inválido");
  if (typeof m.umbral !== "number" || m.umbral <= 0 || m.umbral >= 1) falla("umbral inválido");
  if (!Array.isArray(m.capas) || m.capas.length === 0) falla("sin capas");
  let entrada: number = n;
  for (const c of m.capas as Capa[]) {
    if (!Array.isArray(c.pesos) || c.pesos.length !== entrada || !c.pesos.every(esNumeros)) falla("pesos con forma inválida");
    const salida = c.sesgos.length;
    if (!esNumeros(c.sesgos) || c.pesos.some((fila) => fila.length !== salida)) falla("sesgos con forma inválida");
    if (!["relu", "logistica", "identidad"].includes(c.activacion)) falla("activación desconocida");
    entrada = salida;
  }
  if (entrada !== 1) falla("la última capa debe tener una salida");
  return m as Modelo;
}

const logistica = (z: number): number => (z >= 0 ? 1 / (1 + Math.exp(-z)) : Math.exp(z) / (1 + Math.exp(z)));

function activar(z: number, a: Activacion): number {
  if (a === "relu") return Math.max(0, z);
  return a === "logistica" ? logistica(z) : z;
}

// Las características que usa el modelo, sacadas del vector completo de caracteristicas().
export function seleccionar(modelo: Modelo, xCompleto: readonly number[]): readonly number[] {
  const todas: readonly string[] = NOMBRES_CARACTERISTICAS;
  return modelo.caracteristicas.map((c) => xCompleto[todas.indexOf(c)] ?? 0);
}

// Probabilidad de que el alumno domine, según el modelo aprendido. Recibe las 18 características.
export function probabilidadModelo(modelo: Modelo, xCompleto: readonly number[]): number {
  const x = seleccionar(modelo, xCompleto);
  let capa: readonly number[] = x.map((v, i) => (v - (modelo.media[i] ?? 0)) / (modelo.escala[i] ?? 1));
  for (const { pesos, sesgos, activacion } of modelo.capas) {
    capa = sesgos.map((b, j) => activar(capa.reduce((s, v, i) => s + v * (pesos[i]?.[j] ?? 0), b), activacion));
  }
  return capa[0] ?? 0.5;
}

export const MODELO: Modelo = validarModelo(datos);

export function dominaSegunModelo(estado: EstadoTest, habilidad: number, modelo: Modelo = MODELO): boolean {
  return probabilidadModelo(modelo, caracteristicas(estado, habilidad)) >= modelo.umbral;
}
