// Escenarios de simulación para probar la robustez del módulo de IA (scripts/simulacion.ts).
import { describe, expect, it } from "vitest";
import { ESCENARIO_BASE, ESCENARIOS, PERFILES, simularAlumno } from "../../scripts/simulacion.ts";

const escenario = (id: string) => {
  const e = ESCENARIOS.find((x) => x.id === id);
  if (e === undefined) throw new Error(`falta el escenario ${id}`);
  return e;
};

describe("escenarios de simulación", () => {
  it("el escenario base es exactamente el del dataset principal", () => {
    for (let i = 0; i < 20; i += 1) {
      const porDefecto = simularAlumno(i);
      const conBase = simularAlumno(i, undefined, ESCENARIO_BASE);
      expect(conBase.perfil).toBe(porDefecto.perfil);
      expect(conBase.tests.map((t) => t.respuestas.map((r) => r.acierto))).toEqual(porDefecto.tests.map((t) => t.respuestas.map((r) => r.acierto)));
    }
  });

  it("los pesos de los perfiles suman 1 y los identificadores no se repiten", () => {
    for (const e of ESCENARIOS) {
      const suma = PERFILES.reduce((s, p) => s + e.pesos[p.id], 0);
      expect(suma).toBeCloseTo(1, 12);
    }
    expect(new Set(ESCENARIOS.map((e) => e.id)).size).toBe(ESCENARIOS.length);
  });

  it("«como_el_modelo» solo tiene alumnos que respetan el orden", () => {
    for (let i = 0; i < 50; i += 1) expect(simularAlumno(i, 7777, escenario("como_el_modelo")).perfil).toBe("orden");
  });

  it("«test_corto» hace tests de 6 preguntas", () => {
    for (let i = 0; i < 10; i += 1) {
      for (const t of simularAlumno(i, 7777, escenario("test_corto")).tests) expect(t.respuestas.length).toBe(6);
    }
  });

  it("«nivel_bajo» da menos subhabilidades dominadas que el base", () => {
    const proporcion = (id: string) => {
      const verdades = Array.from({ length: 300 }, (_, i) => simularAlumno(i, 7777, escenario(id))).flatMap((a) => a.tests.flatMap((t) => t.verdad.domina));
      return verdades.filter(Boolean).length / verdades.length;
    };
    expect(proporcion("nivel_bajo")).toBeLessThan(proporcion("base") - 0.1);
  });
});
