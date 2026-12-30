// Alumnos simulados que hacen tests de tema con el motor real y las preguntas reales.
// Cada alumno tiene una verdad oculta (qué subhabilidades domina) que el motor no ve.
// Lo usan scripts/dataset.ts y los tests de tests/core/ml.test.ts.
import { bancoDeTest, itemDe } from "../src/content/bancos.ts";
import { SUBHABILIDADES } from "../src/content/temario.ts";
import { testPorId, TESTS, type DefinicionTest } from "../src/content/tests.ts";
import type { Pregunta } from "../src/content/tipos.ts";
import { caracteristicas } from "../src/core/ml/caracteristicas.ts";
import { recomendar, type EstadoAlumno } from "../src/core/recomendacion.ts";
import { derivarSemilla, flujo, type Rng } from "../src/core/rng.ts";
import { iniciarTest, responder, resultado, siguienteItem, type EstadoTest } from "../src/core/test.ts";
import type { Color } from "../src/core/tipos.ts";

export const SEMILLA_DATASET = 4242;

// Perfiles de alumno. A propósito, varios no siguen el modelo DINA que usa el motor,
// para que el problema no sea trivial. SUPUESTO de simulación: pesos inventados.
export type Perfil = "orden" | "sin_orden" | "parcial" | "cansancio" | "azar";

export const PERFILES: readonly { readonly id: Perfil; readonly peso: number; readonly descripcion: string }[] = [
  { id: "orden", peso: 0.35, descripcion: "Respeta los prerrequisitos: domina las primeras m subhabilidades (m al azar). Responde según DINA." },
  { id: "sin_orden", peso: 0.2, descripcion: "Domina cada subhabilidad al 50 % sin respetar el orden. Responde según DINA." },
  { id: "parcial", peso: 0.25, descripcion: "Dominio parcial: un nivel continuo en [0, 1]. Acierta las fáciles antes que las difíciles. Domina si el nivel ≥ 0,5." },
  { id: "cansancio", peso: 0.15, descripcion: "Como «orden», pero desde la 7.ª pregunta se cansa: falla más aunque sepa y apenas intenta adivinar." },
  { id: "azar", peso: 0.05, descripcion: "Contesta al azar sin leer: su respuesta no depende de lo que sabe. Es ruido que ningún método puede explicar." },
];

// Parámetros REALES de la simulación. Son distintos de los SUPUESTOS del motor
// (slip 0,08/0,12/0,16 y guess 0,05 en respuesta abierta), como pasaría en un aula de
// verdad: así se puede comprobar si se aprenden de los datos. SUPUESTO de simulación.
export const SLIP_REAL: Readonly<Record<1 | 2 | 3, number>> = { 1: 0.1, 2: 0.15, 3: 0.22 };
export const GUESS_ABIERTA_REAL = 0.08;
const UMBRAL_PARCIAL: Readonly<Record<1 | 2 | 3, number>> = { 1: 0.3, 2: 0.5, 3: 0.7 };
const PREGUNTA_CANSANCIO = 6; // índice desde el que se cansa (7.ª pregunta)
const SLIP_EXTRA_CANSANCIO = 0.35;

// ---------- Escenarios de simulación ----------
// Un escenario fija cómo son los alumnos simulados. El BASE es el del dataset principal;
// los demás sirven para comprobar si las conclusiones aguantan cuando los alumnos cambian.
// Todos son SUPUESTOS de simulación.
export interface Escenario {
  readonly id: string;
  readonly descripcion: string;
  readonly pesos: Readonly<Record<Perfil, number>>; // proporción de cada perfil (suman 1)
  readonly slip: Readonly<Record<1 | 2 | 3, number>>; // descuido real por dificultad
  readonly guessAbierta: number; // acierto por suerte real al escribir el número
  readonly sesgoNivel: number; // 1 = nivel uniforme; > 1 = más alumnos con poco nivel
  readonly pDominaSinOrden: number; // probabilidad de dominar cada subhabilidad en «sin_orden» y «azar»
  readonly preguntas: number | null; // null = las del test (10); un número = test más corto
}

export const ESCENARIO_BASE: Escenario = {
  id: "base",
  descripcion: "El del dataset principal: mezcla de los cinco perfiles.",
  pesos: Object.fromEntries(PERFILES.map((p) => [p.id, p.peso])) as Record<Perfil, number>,
  slip: SLIP_REAL,
  guessAbierta: GUESS_ABIERTA_REAL,
  sesgoNivel: 1,
  pDominaSinOrden: 0.5,
  preguntas: null,
};

const conPesos = (orden: number, sinOrden: number, parcial: number, cansancio: number, azar: number): Record<Perfil, number> =>
  ({ orden, sin_orden: sinOrden, parcial, cansancio, azar });

export const ESCENARIOS: readonly Escenario[] = [
  ESCENARIO_BASE,
  { ...ESCENARIO_BASE, id: "como_el_modelo", descripcion: "Todos los alumnos responden como supone la app: respetan el orden y se despistan lo que el motor cree.",
    pesos: conPesos(1, 0, 0, 0, 0), slip: { 1: 0.08, 2: 0.12, 3: 0.16 }, guessAbierta: 0.05 },
  { ...ESCENARIO_BASE, id: "mas_despistes", descripcion: "Alumnos mucho más despistados y que adivinan más que en el escenario base.",
    slip: { 1: 0.15, 2: 0.22, 3: 0.3 }, guessAbierta: 0.12 },
  { ...ESCENARIO_BASE, id: "sin_prerrequisitos", descripcion: "Nadie respeta el orden del temario: cada subhabilidad se domina o no por separado.",
    pesos: conPesos(0, 1, 0, 0, 0) },
  { ...ESCENARIO_BASE, id: "mucho_ruido", descripcion: "Muchos más alumnos que se cansan o contestan al azar.",
    pesos: conPesos(0.2, 0.1, 0.2, 0.3, 0.2) },
  { ...ESCENARIO_BASE, id: "nivel_bajo", descripcion: "Una clase con menos nivel: la mayoría domina pocas subhabilidades.",
    sesgoNivel: 2, pDominaSinOrden: 0.25 },
  { ...ESCENARIO_BASE, id: "test_corto", descripcion: "Tests de 6 preguntas en lugar de 10 (por ejemplo, la primera parte del test dividido del perfil de TDAH).",
    preguntas: 6 },
];

export interface Verdad {
  readonly domina: readonly boolean[];
  readonly nivel: readonly number[]; // solo cuenta en «parcial»
}

function elegirPerfil(rng: Rng, escenario: Escenario = ESCENARIO_BASE): Perfil {
  let u = rng();
  for (const p of PERFILES) {
    const peso = escenario.pesos[p.id];
    if (u < peso) return p.id;
    u -= peso;
  }
  return "orden";
}

// Con sesgoNivel = 1 se usa el número al azar tal cual (el escenario base no cambia).
const nivelAzar = (u: number, escenario: Escenario): number => (escenario.sesgoNivel === 1 ? u : u ** escenario.sesgoNivel);

export function verdadOculta(perfil: Perfil, k: number, rng: Rng, escenario: Escenario = ESCENARIO_BASE): Verdad {
  if (perfil === "orden" || perfil === "cansancio") {
    const m = Math.floor(nivelAzar(rng(), escenario) * (k + 1));
    return { domina: Array.from({ length: k }, (_, h) => h < m), nivel: Array.from({ length: k }, (_, h) => (h < m ? 1 : 0)) };
  }
  if (perfil === "parcial") {
    const nivel = Array.from({ length: k }, () => nivelAzar(rng(), escenario));
    return { domina: nivel.map((n) => n >= 0.5), nivel };
  }
  const domina = Array.from({ length: k }, () => rng() < escenario.pDominaSinOrden);
  return { domina, nivel: domina.map((d) => (d ? 1 : 0)) };
}

const sigmoide = (x: number): number => 1 / (1 + Math.exp(-x));

// Probabilidad real de acertar esta pregunta, según el perfil.
export function probabilidadAcierto(perfil: Perfil, verdad: Verdad, habilidad: number, p: Pregunta, indice: number,
                                   escenario: Escenario = ESCENARIO_BASE): number {
  const guess = p.formato === "numero" ? escenario.guessAbierta : p.guess;
  const slip = escenario.slip[p.dificultad];
  const domina = verdad.domina[habilidad] ?? false;
  switch (perfil) {
    case "azar":
      return guess;
    case "parcial":
      return guess + (1 - slip - guess) * sigmoide(12 * ((verdad.nivel[habilidad] ?? 0) - UMBRAL_PARCIAL[p.dificultad]));
    case "cansancio":
      if (indice >= PREGUNTA_CANSANCIO) return domina ? 1 - Math.min(0.9, slip + SLIP_EXTRA_CANSANCIO) : guess / 2;
      return domina ? 1 - slip : guess;
    default:
      return domina ? 1 - slip : guess;
  }
}

export interface RespuestaSimulada {
  readonly orden: number;
  readonly habilidad: number;
  readonly subhabilidad: string;
  readonly dificultad: 1 | 2 | 3;
  readonly formato: string;
  readonly guessSupuesto: number;
  readonly slipSupuesto: number;
  readonly acierto: boolean;
}

export interface TestSimulado {
  readonly test: DefinicionTest;
  readonly estado: EstadoTest;
  readonly verdad: Verdad;
  readonly respuestas: readonly RespuestaSimulada[];
}

// Igual que la app (services/clase.ts): banco con semilla, siguienteItem y responder.
export function simularTest(test: DefinicionTest, perfil: Perfil, semilla: number,
                            escenario: Escenario = ESCENARIO_BASE): TestSimulado {
  const rng = flujo(semilla, "respuestas");
  const verdad = verdadOculta(perfil, test.habilidades.length, flujo(semilla, "verdad"), escenario);
  const items = bancoDeTest(test, semilla).map((p) => itemDe(test, p));
  let estado = iniciarTest({ k: test.habilidades.length, totalPreguntas: escenario.preguntas ?? test.preguntas });
  const respuestas: RespuestaSimulada[] = [];
  for (let item = siguienteItem(estado, items); item !== null; item = siguienteItem(estado, items)) {
    const habilidad = item.requiere[0] ?? 0;
    const acierto = rng() < probabilidadAcierto(perfil, verdad, habilidad, item.pregunta, estado.respuestas.length, escenario);
    respuestas.push({
      orden: estado.respuestas.length,
      habilidad,
      subhabilidad: item.pregunta.subhabilidad,
      dificultad: item.pregunta.dificultad,
      formato: item.pregunta.formato,
      guessSupuesto: item.guess,
      slipSupuesto: item.slip,
      acierto,
    });
    estado = responder(estado, item, acierto);
  }
  return { test, estado, verdad, respuestas };
}

// ---------- Dataset principal: tests de tema al azar ----------
export const TESTS_TEMA = TESTS.filter((t) => t.tipo === "tema");
export const TESTS_POR_ALUMNO = 2;
export const PROPORCION_PRUEBA = 0.2;

export interface FilaSubhabilidad {
  readonly alumno: string;
  readonly perfil: Perfil;
  readonly conjunto: "entrenamiento" | "prueba";
  readonly test: string;
  readonly habilidad: number;
  readonly subhabilidad: string;
  readonly caracteristicas: readonly number[];
  readonly pBayes: number;
  readonly colorBayes: Color;
  readonly domina: boolean;
}

export interface AlumnoSimulado {
  readonly id: string;
  readonly perfil: Perfil;
  readonly conjunto: "entrenamiento" | "prueba";
  readonly tests: readonly TestSimulado[];
}

export function simularAlumno(indice: number, semilla: number = SEMILLA_DATASET,
                              escenario: Escenario = ESCENARIO_BASE): AlumnoSimulado {
  const id = `S${String(indice).padStart(5, "0")}`;
  const rng = flujo(semilla, `alumno/${id}`);
  const perfil = elegirPerfil(rng, escenario);
  const conjunto = rng() < PROPORCION_PRUEBA ? "prueba" : "entrenamiento";
  const elegidos = new Set<number>();
  while (elegidos.size < TESTS_POR_ALUMNO) elegidos.add(Math.floor(rng() * TESTS_TEMA.length));
  const tests = [...elegidos].map((t, j) =>
    simularTest(TESTS_TEMA[t] as DefinicionTest, perfil, derivarSemilla(semilla, `alumno/${id}/test/${j}`), escenario));
  return { id, perfil, conjunto, tests };
}

export function filasDe(alumno: AlumnoSimulado): readonly FilaSubhabilidad[] {
  return alumno.tests.flatMap(({ test, estado, verdad }) =>
    resultado(estado).map((r) => ({
      alumno: alumno.id,
      perfil: alumno.perfil,
      conjunto: alumno.conjunto,
      test: test.id,
      habilidad: r.habilidad,
      subhabilidad: test.habilidades[r.habilidad]?.id ?? "",
      caracteristicas: caracteristicas(estado, r.habilidad),
      pBayes: r.p,
      colorBayes: r.color,
      domina: verdad.domina[r.habilidad] ?? false,
    })),
  );
}

// ---------- Una "clase" grande con los tests de la demo, para el cluster ----------
export const TESTS_CLASE = ["NUM2-T3", "NUM2-T2", "LEE2-T1"] as const;
const ORDEN_SUB = new Map(SUBHABILIDADES.map((s, i) => [s.id, i]));

export interface AlumnoClase {
  readonly id: string;
  readonly perfil: Perfil;
  readonly subhabilidades: readonly { readonly id: string; readonly p: number; readonly color: Color; readonly domina: boolean }[];
}

export function simularAlumnoClase(indice: number, semilla: number = SEMILLA_DATASET): AlumnoClase {
  const id = `C${String(indice).padStart(4, "0")}`;
  const perfil = elegirPerfil(flujo(semilla, `clase/${id}`));
  const subhabilidades = TESTS_CLASE.flatMap((testId) => {
    const test = testPorId(testId) as DefinicionTest;
    const sim = simularTest(test, perfil, derivarSemilla(semilla, `clase/${id}/${testId}`));
    return resultado(sim.estado).map((r) => ({ id: test.habilidades[r.habilidad]?.id ?? "", p: r.p, color: r.color, domina: sim.verdad.domina[r.habilidad] ?? false }));
  }).sort((a, b) => (ORDEN_SUB.get(a.id) ?? 0) - (ORDEN_SUB.get(b.id) ?? 0)); // orden del temario
  return { id, perfil, subhabilidades };
}

// Grupo que haría la app por reglas (core/recomendacion.ts) con el semáforo bayesiano.
export function grupoPorReglas(alumnos: readonly AlumnoClase[]): ReadonlyMap<string, string> {
  const estados: EstadoAlumno[] = alumnos.map((a) => ({
    alumnoId: a.id,
    respuestas: 1,
    subhabilidades: a.subhabilidades.map((s) => ({ subhabilidad: s.id, orden: ORDEN_SUB.get(s.id) ?? 0, p: s.p, color: s.color })),
  }));
  const r = recomendar(estados);
  const grupo = new Map<string, string>();
  for (const g of r.grupos) for (const a of g.alumnos) grupo.set(a, g.subhabilidad);
  for (const a of r.sinRojos) grupo.set(a, "van_bien");
  return grupo;
}
