import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { caracteristicas, NOMBRES_CARACTERISTICAS } from "../../src/core/ml/caracteristicas.ts";
import { gruposPorCluster } from "../../src/core/ml/grupos.ts";
import { agruparPorSilueta, kMedias, silueta, type Punto } from "../../src/core/ml/kmedias.ts";
import { dominaSegunModelo, MODELO, probabilidadModelo, validarModelo } from "../../src/core/ml/modelo.ts";
import { colorCombinado } from "../../src/core/ml/segundaOpinion.ts";
import type { EstadoAlumno } from "../../src/core/recomendacion.ts";
import { flujo } from "../../src/core/rng.ts";
import { resultado } from "../../src/core/test.ts";
import type { Color } from "../../src/core/tipos.ts";
import { testPorId } from "../../src/content/tests.ts";
import { anadirAlumno, alternarAsignacion, claseVacia, cuadriculaDe, empezarTest, preguntaActual, recomendacionDe, registrarRespuesta, type Clase } from "../../src/services/clase.ts";
import { crearDemo } from "../../src/services/demo.ts";
import { simularAlumno } from "../../scripts/simulacion.ts";

interface Ejemplo {
  readonly alumno: string;
  readonly test: string;
  readonly habilidad: number;
  readonly x: readonly number[];
  readonly p: number;
}

const FIXTURE = JSON.parse(readFileSync("tests/core/ml_fixture.json", "utf8")) as Ejemplo[];

describe("modelo aprendido", () => {
  it("el fixture trae 50 ejemplos", () => {
    expect(FIXTURE).toHaveLength(50);
  });

  it("la inferencia en TypeScript da lo mismo que Python (tolerancia 1e-6)", () => {
    for (const e of FIXTURE) expect(Math.abs(probabilidadModelo(MODELO, e.x) - e.p)).toBeLessThan(1e-6);
  });

  it("las características del modelo salen de la función compartida, sin repetir y en su orden", () => {
    const todas: readonly string[] = NOMBRES_CARACTERISTICAS;
    expect(MODELO.caracteristicas.length).toBeGreaterThan(0);
    expect(MODELO.caracteristicas.every((c) => todas.includes(c))).toBe(true);
    expect(MODELO.media).toHaveLength(MODELO.caracteristicas.length);
    expect(() => validarModelo({ ...MODELO, caracteristicas: ["otra"] })).toThrow();
    expect(() => validarModelo({ ...MODELO, caracteristicas: [] })).toThrow();
    expect(() => validarModelo({ ...MODELO, capas: [] })).toThrow();
  });

  it("acepta un modelo con solo una parte de las características y usa las correctas", () => {
    const todas: readonly string[] = NOMBRES_CARACTERISTICAS;
    const soloRatio = validarModelo({ tipo: "logistica", caracteristicas: ["ratio"], media: [0.5], escala: [0.2],
      capas: [{ pesos: [[10]], sesgos: [0], activacion: "logistica" }], umbral: 0.5 });
    const x = todas.map(() => 0);
    x[todas.indexOf("ratio")] = 0.5;
    expect(probabilidadModelo(soloRatio, x)).toBeCloseTo(0.5, 12);
    x[todas.indexOf("ratio")] = 0.9;
    expect(probabilidadModelo(soloRatio, x)).toBeGreaterThan(0.99);
    expect(() => validarModelo({ ...soloRatio, caracteristicas: ["ratio", "k"] })).toThrow(); // fuera de orden
  });

  it("las características se calculan igual que en el dataset (se vuelve a simular al alumno)", () => {
    for (const e of FIXTURE.slice(0, 12)) {
      const alumno = simularAlumno(Number(e.alumno.slice(1)));
      const sim = alumno.tests.find((t) => t.test.id === e.test);
      if (sim === undefined) throw new Error(`no encuentro ${e.test}`);
      const x = caracteristicas(sim.estado, e.habilidad);
      x.forEach((v, i) => expect(v).toBeCloseTo(e.x[i] as number, 8));
    }
  });

  it("las respuestas guardan la dificultad, y sin ella cuentan como media", () => {
    const sim = simularAlumno(0).tests[0];
    if (sim === undefined) throw new Error("sin test");
    expect(sim.estado.respuestas.every((r) => r.dificultad !== undefined)).toBe(true);
    const viejo = { ...sim.estado, respuestas: sim.estado.respuestas.map(({ itemId, requiere, acierto }) => ({ itemId, requiere, acierto })) };
    const x = caracteristicas(viejo, 0);
    const i = (n: (typeof NOMBRES_CARACTERISTICAS)[number]): number => x[NOMBRES_CARACTERISTICAS.indexOf(n)] as number;
    expect(i("aciertos_d2") + i("fallos_d2")).toBe(i("n_respuestas"));
  });
});

describe("semáforo combinado (segunda opinión)", () => {
  const casos: readonly [Color, boolean, Color][] = [
    ["verde", true, "verde"],
    ["verde", false, "amarillo"],
    ["rojo", false, "rojo"],
    ["rojo", true, "amarillo"],
    ["amarillo", true, "amarillo"],
    ["amarillo", false, "amarillo"],
  ];
  it.each(casos)("bayes %s y modelo domina=%s → %s", (bayes, domina, esperado) => {
    expect(colorCombinado(bayes, domina)).toBe(esperado);
  });

  it("desactivada, manda el motor bayesiano", () => {
    for (const [bayes, domina] of casos) expect(colorCombinado(bayes, domina, false)).toBe(bayes);
  });

  it("nunca convierte nada en rojo ni en verde", () => {
    for (const [bayes, domina, esperado] of casos) if (esperado !== bayes) expect(esperado).toBe("amarillo");
  });

  it("la cuadrícula del profesor usa el color combinado en los tests de tema", () => {
    const demo = crearDemo();
    const { grupos, filas } = cuadriculaDe(demo);
    const columnas = grupos.flatMap((g) => g.columnas);
    let cambiadas = 0;
    for (const fila of filas) {
      columnas.forEach((col, j) => {
        const intento = demo.intentos[fila.alumno.id]?.[col.testId];
        if (intento === undefined) return expect(fila.celdas[j]).toBeNull();
        const bayes = resultado(intento.estado)[col.habilidad]?.color as Color;
        const esperado = colorCombinado(bayes, dominaSegunModelo(intento.estado, col.habilidad));
        expect(fila.celdas[j]).toBe(esperado);
        if (esperado !== bayes) cambiadas += 1;
      });
    }
    // En la demo la segunda opinión cambia alguna celda: la regla se nota de verdad.
    expect(cambiadas).toBeGreaterThan(0);
  });
});

describe("k-medias", () => {
  const rng = flujo(7, "puntos");
  const nube = (cx: number, cy: number): Punto[] => Array.from({ length: 10 }, () => [cx + (rng() - 0.5) * 0.2, cy + (rng() - 0.5) * 0.2]);
  const puntos = [...nube(0, 0), ...nube(1, 1)];

  it("es determinista con la misma semilla", () => {
    expect(kMedias(puntos, 3, 42)).toEqual(kMedias(puntos, 3, 42));
    expect(agruparPorSilueta(puntos, 4, 9)).toEqual(agruparPorSilueta(puntos, 4, 9));
  });

  it("separa dos nubes claras y la silueta elige k = 2", () => {
    const r = agruparPorSilueta(puntos, 4, 1);
    expect(r.k).toBe(2);
    expect(new Set(r.etiquetas.slice(0, 10)).size).toBe(1);
    expect(new Set(r.etiquetas.slice(10)).size).toBe(1);
    expect(r.etiquetas[0]).not.toBe(r.etiquetas[10]);
    expect(silueta(puntos, r.etiquetas)).toBeGreaterThan(0.8);
  });

  it("silueta en [−1, 1] y 0 con un solo grupo", () => {
    expect(silueta(puntos, puntos.map(() => 0))).toBe(0);
    const s = silueta(puntos, puntos.map((_, i) => i % 2));
    expect(s).toBeGreaterThanOrEqual(-1);
    expect(s).toBeLessThanOrEqual(1);
  });
});

describe("grupos por k-medias", () => {
  const sub = (id: string, orden: number, p: number): EstadoAlumno["subhabilidades"][number] => ({ subhabilidad: id, orden, p, color: p <= 0.3 ? "rojo" : p >= 0.7 ? "verde" : "amarillo" });
  const alumno = (id: string, pa: number, pb: number, pc: number, respuestas = 10): EstadoAlumno => ({
    alumnoId: id,
    respuestas,
    subhabilidades: [sub("X-a", 0, pa), sub("X-b", 1, pb), sub("X-c", 2, pc)],
  });
  // Caso construido a mano: tres alumnos flojos en b, tres flojos en c, dos que van bien
  // y uno sin respuestas (con probabilidades bajas que no deben contar).
  const clase = [
    alumno("b1", 0.95, 0.05, 0.6),
    alumno("b2", 0.9, 0.1, 0.55),
    alumno("b3", 0.92, 0.08, 0.65),
    alumno("c1", 0.95, 0.9, 0.05),
    alumno("c2", 0.9, 0.95, 0.1),
    alumno("c3", 0.93, 0.92, 0.08),
    alumno("bien1", 0.95, 0.9, 0.9),
    alumno("bien2", 0.9, 0.95, 0.85),
    alumno("nada", 0.01, 0.01, 0.01, 0),
  ];

  it("forma un grupo por cada necesidad, nombrado por lo que más le cuesta", () => {
    const { grupos, sinRojos } = gruposPorCluster(clase, 3);
    expect(grupos.map((g) => g.subhabilidad).sort()).toEqual(["X-b", "X-c"]);
    expect([...(grupos.find((g) => g.subhabilidad === "X-b")?.alumnos ?? [])].sort()).toEqual(["b1", "b2", "b3"]);
    expect([...(grupos.find((g) => g.subhabilidad === "X-c")?.alumnos ?? [])].sort()).toEqual(["c1", "c2", "c3"]);
    expect(sinRojos).toEqual(["bien1", "bien2"]);
  });

  it("un alumno sin respuestas nunca cuenta", () => {
    const { grupos, sinRojos } = gruposPorCluster(clase, 3);
    expect([...grupos.flatMap((g) => g.alumnos), ...sinRojos]).not.toContain("nada");
    expect(gruposPorCluster([alumno("nada", 0, 0, 0, 0)], 3)).toEqual({ grupos: [], sinRojos: [] });
  });

  it("como mucho 4 grupos, y deterministas", () => {
    const muchos = Array.from({ length: 30 }, (_, i) => alumno(`a${i}`, (i % 5) / 5, ((i * 3) % 7) / 7, ((i * 2) % 9) / 9));
    const r = gruposPorCluster(muchos, 11);
    expect(r.grupos.length).toBeLessThanOrEqual(4);
    expect(gruposPorCluster(muchos, 11)).toEqual(r);
  });

  it("en la app, los alumnos sin respuestas no aparecen en ningún grupo", () => {
    const TEST = "NUM2-T3";
    let c: Clase = alternarAsignacion(["Ana", "Luis", "Rosa"].reduce((x, n) => anadirAlumno(x, n), claseVacia(1, 2)), TEST);
    const [ana, luis, rosa] = c.alumnos.map((a) => a.id) as [string, string, string];
    for (const [id, falla] of [[ana, "NUM2-T3-c"], [luis, null]] as const) {
      c = empezarTest(c, id, TEST);
      for (let p = preguntaActual(c, id, TEST); p !== null; p = preguntaActual(c, id, TEST)) c = registrarRespuesta(c, id, TEST, p, p.subhabilidad !== falla);
    }
    const r = recomendacionDe(c);
    expect(r.grupos.flatMap((g) => g.alumnos)).toEqual([ana]);
    expect(r.grupos[0]?.subhabilidad).toBe("NUM2-T3-c");
    expect(r.sinRojos).toEqual([luis]);
    expect(r.sinRespuestas).toEqual([rosa]);
    expect(testPorId(TEST)?.tipo).toBe("tema");
  });
});
