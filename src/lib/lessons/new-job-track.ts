import type { TaskKey } from "@/lib/desktop-content";
import type { Localized } from "@/lib/task-types";

export type TrackStep = {
  label: Localized;
  /** The lesson behind this step. Steps without one are still being built and show as "Coming soon". */
  taskKey?: TaskKey;
};

/**
 * The featured track on the lessons home page: the first day of a new job.
 * Steps are added one at a time as each lesson is built (see the reset plan).
 */
export const NEW_JOB_TRACK = {
  eyebrow: { en: "Start here", es: "Empieza aquí" },
  title: { en: "Starting a New Job", es: "Empezar un trabajo nuevo" },
  summary: {
    en: "You got the job. Now fill out your new-hire forms, the way you will on your first day.",
    es: "Conseguiste el trabajo. Ahora llena tus formularios de empleado nuevo, como lo harás el primer día.",
  },
  start: { en: "Start", es: "Empezar" },
  continue: { en: "Continue", es: "Continuar" },
  again: { en: "Do it again", es: "Hacerlo otra vez" },
  done: { en: "Done", es: "Hecho" },
  soon: { en: "Coming soon", es: "Muy pronto" },
  steps: [
    { label: { en: "Read the welcome email", es: "Leer el correo de bienvenida" } },
    { label: { en: "Fill in your new-hire information", es: "Llenar tu información de empleado nuevo" } },
    { label: { en: "Fill out a W-4 tax form", es: "Llenar el formulario de impuestos W-4" }, taskKey: "w4-form" },
    { label: { en: "Set up direct deposit", es: "Configurar el depósito directo" } },
    { label: { en: "Print your forms", es: "Imprimir tus formularios" } },
  ] satisfies TrackStep[] as TrackStep[],
} satisfies Record<string, Localized | TrackStep[]>;

/** The first step that has a lesson, where the Start button goes. */
export const firstReadyStep = () => NEW_JOB_TRACK.steps.find((s) => s.taskKey);

/**
 * The track leads the library home only once enough of it is built. Until
 * then a card that is mostly "Coming soon" advertises what is not ready, so
 * the home shows the ready lessons instead (readiness plan, pilot home).
 */
export const NEW_JOB_TRACK_MIN_READY = 3;
export const newJobTrackReady = () => NEW_JOB_TRACK.steps.filter((s) => s.taskKey).length >= NEW_JOB_TRACK_MIN_READY;

