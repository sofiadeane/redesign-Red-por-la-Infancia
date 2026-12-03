/**
 * Las cinco etapas del proceso y su estado.
 * El estado del hero y las tarjetas de acceso al proceso se calculan desde acá:
 * al cerrar una etapa, alcanza con cambiar su `state`.
 */

/** done = completa · current = en curso · next = próximamente */
export const stages = [
  {
    id: "empathize",
    num: "01",
    name: "Empathize",
    state: "done",
    color: "var(--pink)",
    items: [
      "Auditoría de 21 problemas",
      "12 meses de Analytics",
      "Entrevista con la directora",
      "9 personas y sus mapas",
    ],
  },
  {
    id: "define",
    num: "02",
    name: "Define",
    state: "done",
    color: "var(--purple)",
    items: ["10 problem statements", "Hipótesis medibles", "Propuesta de valor única"],
  },
  {
    id: "ideate",
    num: "03",
    name: "Ideate",
    state: "done",
    color: "var(--yellow)",
    items: ["Goal statement", "Competitive audit de 18 organizaciones", "Implicancias de diseño"],
  },
  {
    id: "prototype",
    num: "04",
    name: "Prototype",
    state: "current",
    color: "var(--mint)",
    /** Todavía no tiene sección propia: lleva al bloque "Lo que viene". */
    anchor: "lo-que-viene",
    items: [
      "Cierre de entrevistas y datos",
      "Redacción de contenidos validados",
      "Wireframes y proof of concept lo-fi",
    ],
  },
  {
    id: "test",
    num: "05",
    name: "Test",
    state: "next",
    color: "var(--blue)",
    items: ["Tests de usabilidad", "Iteración"],
  },
];

export const STATE_LABELS = { done: "Completa", current: "En curso", next: "Próximamente" };

/**
 * Las pantallas esperan a los contenidos: cada texto se valida con expertos, lleva citas
 * y se evalúa por el valor que aporta antes de diseñarse.
 */
export const paused = false;
