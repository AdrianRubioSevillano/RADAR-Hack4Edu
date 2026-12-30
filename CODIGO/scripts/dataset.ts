// Genera los datos de entrenamiento del módulo de IA en ../ENTREGA_IA/cuaderno/datos/.
// Uso: npm run dataset. Con la misma semilla, los CSV salen idénticos byte a byte.
import { mkdirSync, writeFileSync } from "node:fs";
import { NOMBRES_CARACTERISTICAS } from "../src/core/ml/caracteristicas.ts";
import { ESCENARIOS, filasDe, grupoPorReglas, PERFILES, SEMILLA_DATASET, simularAlumno, simularAlumnoClase, TESTS_CLASE, type AlumnoSimulado } from "./simulacion.ts";

export const ALUMNOS = 4000;
export const ALUMNOS_CLASE = 400;
export const ALUMNOS_ESCENARIO = 1000;
export const SEMILLA_ESCENARIOS = 7777; // alumnos distintos de los del dataset principal
const DIR = "../ENTREGA_IA/cuaderno/datos";

// Números con 10 cifras significativas: suficiente y estable entre plataformas.
const num = (x: number): string => (Number.isInteger(x) ? String(x) : Number(x.toPrecision(10)).toString());
const csv = (filas: readonly (readonly (string | number)[])[]): string => filas.map((f) => f.map((v) => (typeof v === "number" ? num(v) : v)).join(",")).join("\n") + "\n";

mkdirSync(DIR, { recursive: true });
const inicio = Date.now();
const alumnos: AlumnoSimulado[] = [];
for (let i = 0; i < ALUMNOS; i += 1) alumnos.push(simularAlumno(i, SEMILLA_DATASET));

const cabecera = ["alumno", "perfil", "test", "habilidad", "subhabilidad", ...NOMBRES_CARACTERISTICAS, "p_bayes", "color_bayes", "domina"];
for (const conjunto of ["entrenamiento", "prueba"] as const) {
  const filas = alumnos
    .filter((a) => a.conjunto === conjunto)
    .flatMap(filasDe)
    .map((f) => [f.alumno, f.perfil, f.test, f.habilidad, f.subhabilidad, ...f.caracteristicas, f.pBayes, f.colorBayes, f.domina ? 1 : 0]);
  writeFileSync(`${DIR}/subhabilidades_${conjunto}.csv`, csv([cabecera, ...filas]));
  console.log(`${conjunto}: ${filas.length} filas`);
}

// Una fila por respuesta, para aprender slip y guess (red bayesiana).
const respuestas = alumnos.flatMap((a) =>
  a.tests.flatMap(({ test, verdad, respuestas: rs }) =>
    rs.map((r) => [a.id, a.perfil, a.conjunto, test.id, test.habilidades.length, r.orden, r.habilidad, r.subhabilidad, r.dificultad, r.formato, r.guessSupuesto, r.slipSupuesto, r.acierto ? 1 : 0, verdad.domina[r.habilidad] ? 1 : 0]),
  ),
);
writeFileSync(`${DIR}/respuestas.csv`, csv([["alumno", "perfil", "conjunto", "test", "k", "orden", "habilidad", "subhabilidad", "dificultad", "formato", "guess_supuesto", "slip_supuesto", "acierto", "domina"], ...respuestas]));
console.log(`respuestas: ${respuestas.length} filas`);

// Clase grande con los 3 tests de la demo: perfil de probabilidades por alumno, para el cluster.
const clase = Array.from({ length: ALUMNOS_CLASE }, (_, i) => simularAlumnoClase(i, SEMILLA_DATASET));
const subs = clase[0]?.subhabilidades.map((s) => s.id) ?? [];
const reglas = grupoPorReglas(clase);
writeFileSync(
  `${DIR}/clase_perfiles.csv`,
  csv([
    ["alumno", "perfil", ...subs.map((s) => `p_${s}`), ...subs.map((s) => `color_${s}`), ...subs.map((s) => `domina_${s}`), "grupo_reglas"],
    ...clase.map((a) => [a.id, a.perfil, ...a.subhabilidades.map((s) => s.p), ...a.subhabilidades.map((s) => s.color), ...a.subhabilidades.map((s) => (s.domina ? 1 : 0)), reglas.get(a.id) ?? "van_bien"]),
  ]),
);
console.log(`clase (${TESTS_CLASE.join(", ")}): ${clase.length} alumnos, ${subs.length} subhabilidades`);

// Otros escenarios de simulación, para probar la robustez: alumnos nuevos (otra semilla),
// todos para evaluar. El modelo se entrena solo con el dataset principal.
const filasEscenarios = ESCENARIOS.flatMap((escenario) =>
  Array.from({ length: ALUMNOS_ESCENARIO }, (_, i) => simularAlumno(i, SEMILLA_ESCENARIOS, escenario))
    .flatMap(filasDe)
    .map((f) => [escenario.id, f.alumno, f.perfil, f.test, f.habilidad, f.subhabilidad, ...f.caracteristicas, f.pBayes, f.colorBayes, f.domina ? 1 : 0]),
);
writeFileSync(`${DIR}/escenarios.csv`, csv([["escenario", ...cabecera], ...filasEscenarios]));
console.log(`escenarios: ${ESCENARIOS.map((e) => e.id).join(", ")} (${ALUMNOS_ESCENARIO} alumnos cada uno, ${filasEscenarios.length} filas)`);

const porPerfil = PERFILES.map((p) => `${p.id} ${alumnos.filter((a) => a.perfil === p.id).length}`).join(" · ");
console.log(`alumnos: ${ALUMNOS} (${porPerfil}) en ${((Date.now() - inicio) / 1000).toFixed(1)} s`);
