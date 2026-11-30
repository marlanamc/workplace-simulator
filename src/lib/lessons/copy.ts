import type { Localized } from "@/lib/task-types";

/** Words the lesson frame adds around a game task. Everything else is the task's own copy. */
export const LESSON_COPY = {
  why: { en: "Why this matters", es: "Por qué es importante" },
  kicker: { en: "Lesson", es: "Lección" },
  guest: { en: "Student", es: "Estudiante" },
  doneLine: { en: "You did it. Lesson complete.", es: "Lo lograste. Terminaste la lección." },
  checkLine: { en: "One more step: answer the questions on the screen.", es: "Un paso más: contesta las preguntas en la pantalla." },
  checkHint: { en: "They are not a test. You can skip them.", es: "No son un examen. Puedes saltarlas." },
  practiceAgain: { en: "Practice again", es: "Practicar otra vez" },
  backToLessons: { en: "Back to lessons", es: "Volver a las lecciones" },
  library: { en: "Lessons", es: "Lecciones" },
  libraryIntro: {
    en: "Short practice with real computer tasks. Each lesson runs on its own, on the same practice computer as the game.",
    es: "Práctica corta con tareas reales de computadora. Cada lección funciona sola, en la misma computadora de práctica del juego.",
  },
  openTask: { en: "Open the task", es: "Abrir la tarea" },
  start: { en: "Start lesson", es: "Empezar la lección" },
  minutes: { en: "{n} min", es: "{n} min" },
  guided: { en: "Guided", es: "Con guía" },
  independent: { en: "On my own", es: "Por mi cuenta" },
  supportLabel: { en: "Help level", es: "Nivel de ayuda" },
  // No arrow and no "next"-sounding word: this changes how much the card
  // says, and must never read as the way to the next step.
  fewerHints: { en: "I don't need hints", es: "No necesito pistas" },
  moreHints: { en: "Show me the steps again", es: "Muéstrame los pasos otra vez" },
  leave: { en: "Lessons", es: "Lecciones" },
  leaveLabel: { en: "Leave this lesson and go back to the lessons", es: "Salir de esta lección y volver a las lecciones" },
  askTeacher: { en: "Stuck? Ask your teacher.", es: "¿No sabes qué hacer? Pregúntale a tu maestro o maestra." },
  signInToSave: { en: "Have a class code? Sign in", es: "¿Tienes un código de clase? Inicia sesión" },
  savedHere: {
    en: "This computer remembers it.",
    es: "Esta computadora lo recuerda.",
  },
  saving: { en: "Saving…", es: "Guardando…" },
  savedAccount: { en: "Saved. Your teacher can see it.", es: "Guardado. Tu maestro lo puede ver." },
  notSaved: {
    en: "It did not save yet. Try again, or tell your teacher.",
    es: "Todavía no se guardó. Vuelve a intentar o avísale a tu maestro.",
  },
  tryAgain: { en: "Try saving again", es: "Intentar guardar otra vez" },
  introNeed: { en: "Today", es: "Hoy" },
  introAtWork: { en: "People do this at work in:", es: "Esto también se hace en:" },
  introCardTitle: { en: "Your info card", es: "Tu tarjeta de información" },
  /** A lesson played as a pretend person: the card holds their facts, not the learner's. `{name}` is their first name. */
  introCardTitlePersona: { en: "{name}'s info card", es: "La tarjeta de información de {name}" },
  introCard: {
    en: "These details are in the Job Card while you work. Look for Info card when you need them.",
    es: "Estos datos están en la tarjeta de trabajo mientras practicas. Busca Tarjeta de información cuando los necesites.",
  },
  /** A lesson with reference facts: they sit on the Job Card under Key information. */
  introCardFacts: {
    en: "While you work, the Job Card shows the key details under Key information.",
    es: "Mientras practicas, la tarjeta de trabajo muestra los datos importantes en Información clave.",
  },
  introStart: { en: "I'm ready", es: "Empezar" },
  // "Your info" read as facts about the real learner ("No college degree").
  // The card holds the pretend person's facts, so it is named as a card.
  infoTitle: { en: "Info card", es: "Tarjeta de información" },
  infoOpen: { en: "Info card", es: "Tarjeta de información" },
  infoClose: { en: "Close", es: "Cerrar" },
  // The post-task comprehension check: a few recall questions, ungraded.
  checkKicker: { en: "Quick check", es: "Repaso rápido" },
  checkTitle: { en: "Check what you learned", es: "Repasa lo que aprendiste" },
  checkCorrect: { en: "That's right.", es: "Correcto." },
  checkIncorrect: { en: "Not quite. Try again.", es: "No es así. Intenta de nuevo." },
  checkNext: { en: "Next question", es: "Siguiente pregunta" },
  checkFinish: { en: "Done", es: "Listo" },
  checkSkip: { en: "Skip this check", es: "Saltar este repaso" },
} satisfies Record<string, Localized>;

/** `{current}` and `{total}` are filled in: "Question 1 of 4". */
export const CHECK_PROGRESS: Localized = { en: "Question {current} of {total}", es: "Pregunta {current} de {total}" };

/** How the Job Card sends a learner to the info card. Its copy always says it this way. */
export const MENTIONS_INFO_CARD = /info card|tarjeta de información/i;

/** Teacher-facing words: the preview bar and the guide. Never shown to a student. */
export const TEACHER_COPY = {
  preview: { en: "Teacher preview", es: "Vista del docente" },
  previewNote: { en: "Nothing is saved in preview.", es: "En la vista previa no se guarda nada." },
  guide: { en: "Teacher guide", es: "Guía para el docente" },
  hideGuide: { en: "Hide guide", es: "Ocultar guía" },
  copyLink: { en: "Copy student link", es: "Copiar enlace para estudiantes" },
  copied: { en: "Link copied", es: "Enlace copiado" },
  copyThis: { en: "Copy this link", es: "Copia este enlace" },
  previewLink: { en: "Teacher preview and guide", es: "Vista del docente y guía" },
  forWhom: { en: "Who it's for", es: "Para quién es" },
  before: { en: "Before this lesson", es: "Antes de esta lección" },
  gotIt: { en: "They've got it when they…", es: "Lo lograron cuando…" },
  skills: { en: "Skills practiced", es: "Habilidades que practican" },
  prepare: { en: "Before class", es: "Antes de la clase" },
  stickingPoints: { en: "Where students get stuck", es: "Dónde se atascan" },
  followUp: { en: "Questions for after", es: "Preguntas para después" },
  atWork: { en: "Where learners will see this at work", es: "Dónde lo van a ver en el trabajo" },
  finishedEarly: { en: "Finished early?", es: "¿Terminaron antes?" },
  supportTip: {
    en: "Choose support by computer experience, not English level. New computer users start with Guided.",
    es: "Elige el apoyo según la experiencia con computadoras, no el nivel de inglés. Quienes usan poco la computadora empiezan con Con guía.",
  },
} satisfies Record<string, Localized>;

/** The lesson library page (/lessons). `{n}`, `{d}`, `{q}` and `{topic}` are filled in. */
export const LIBRARY_COPY = {
  ask: { en: "What do you want to practice?", es: "¿Qué quieres practicar?" },
  search: { en: "Search lessons", es: "Buscar lecciones" },
  searchHint: { en: "Type a word, like email", es: "Escribe una palabra, como correo" },
  searchButton: { en: "Search", es: "Buscar" },
  brand: { en: "Real-Life Workplace Simulator", es: "Simulador laboral de la vida real" },
  chooseTopic: { en: "Practice one skill", es: "Practica una habilidad" },
  startWith: { en: "Start with these lessons", es: "Empieza con estas lecciones" },
  startWithNote: { en: "Go in this order, or choose any one. You can stop and come back.", es: "Sigue este orden o elige cualquiera. Puedes parar y volver después." },
  moreTracks: { en: "More tracks", es: "Más temas de práctica" },
  signIn: { en: "Sign in", es: "Iniciar sesión" },
  signedInAs: { en: "Signed in: {name}", es: "Sesión de {name}" },
  signOut: { en: "Sign out", es: "Cerrar sesión" },
  toStory: { en: "Go to Workplace Story", es: "Ir a la Historia laboral" },
  back: { en: "All topics", es: "Todos los temas" },
  listen: { en: "Listen", es: "Escuchar" },
  otherLang: { en: "Español", es: "English" },
  start: { en: "Start", es: "Empezar" },
  again: { en: "Do again", es: "Otra vez" },
  done: { en: "Done", es: "Hecha" },
  minutes: { en: "{n} minutes", es: "{n} minutos" },
  oneLesson: { en: "1 lesson", es: "1 lección" },
  lessons: { en: "{n} lessons", es: "{n} lecciones" },
  progress: { en: "{d} of {n} done", es: "{d} de {n} hechas" },
  show: { en: "Show:", es: "Mostrar:" },
  all: { en: "All", es: "Todas" },
  notDone: { en: "Not done yet", es: "Sin hacer" },
  allDoneTopic: { en: "✓ You did every lesson in this topic.", es: "✓ Hiciste todas las lecciones de este tema." },
  oneResult: { en: "1 lesson for “{q}”", es: "1 lección para “{q}”" },
  results: { en: "{n} lessons for “{q}”", es: "{n} lecciones para “{q}”" },
  oneResultIn: { en: "1 lesson for “{q}” in {topic}", es: "1 lección para “{q}” en {topic}" },
  resultsIn: { en: "{n} lessons for “{q}” in {topic}", es: "{n} lecciones para “{q}” en {topic}" },
  empty: {
    en: "No lessons match. Try a different word, or choose a topic.",
    es: "Ninguna lección coincide. Prueba otra palabra o elige un tema.",
  },
  seeTopics: { en: "See all topics", es: "Ver todos los temas" },
  forTeachers: { en: "For teachers", es: "Para docentes" },
  hideTeacher: { en: "Hide teacher links", es: "Ocultar enlaces del docente" },
  footer: {
    en: "Lessons give you sample details to use. Never type a real Social Security number. This computer remembers which lessons you finish.",
    es: "Las lecciones te dan datos de muestra. Nunca escribas un número de Seguro Social real. Esta computadora recuerda qué lecciones terminas.",
  },
} satisfies Record<string, Localized>;

/** The students' home (one next lesson) and browse page (every lesson by situation). */
export const HOME_COPY = {
  allLessons: { en: "All lessons", es: "Todas las lecciones" },
  home: { en: "Home", es: "Inicio" },
  first: { en: "Here is your first lesson.", es: "Esta es tu primera lección." },
  next: { en: "Welcome back. Here is your next lesson.", es: "Hola de nuevo. Esta es tu próxima lección." },
  allDone: { en: "You did all {n} lessons.", es: "Hiciste las {n} lecciones." },
  allDoneNote: {
    en: "Do any lesson again to practice more. Your advisor can help you choose.",
    es: "Haz cualquier lección otra vez para practicar más. Tu asesor te puede ayudar a elegir.",
  },
  startLesson: { en: "Start lesson", es: "Empezar la lección" },
  aboutMinutes: { en: "About {n} minutes. You can stop and come back.", es: "Unos {n} minutos. Puedes parar y volver después." },
  position: { en: "Lesson {i} of {n}", es: "Lección {i} de {n}" },
  somethingElse: { en: "Something else happening at work?", es: "¿Pasa otra cosa en el trabajo?" },
  seeAll: { en: "See all {n} lessons", es: "Ver las {n} lecciones" },
  yourLessons: { en: "Your lessons", es: "Tus lecciones" },
  browseTitle: { en: "What is happening at work?", es: "¿Qué está pasando en el trabajo?" },
  browseNote: {
    en: "Choose the one that sounds like you. Each lesson is practice. Nothing is real.",
    es: "Elige lo que se parece a lo que te pasa. Cada lección es práctica. Nada es real.",
  },
  upNext: { en: "Up next", es: "La próxima" },
  practice: { en: "Practice this", es: "Practicar esto" },
} satisfies Record<string, Localized>;

export const fill = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (m, k: string) => (k in values ? String(values[k]) : m));

/** Library audience controls. Student view is the normal public library. */
export const LIBRARY_VIEW_COPY = {
  teacher: { en: "Teacher view", es: "Vista del docente" },
  explanation: { en: "Plan lessons, choose practice examples, and prepare materials. Student view keeps just the lesson choices.", es: "Planifica lecciones, elige ejemplos y prepara materiales. La vista del estudiante muestra solo las opciones de lecciones." },
  previewStudent: { en: "Preview student view", es: "Ver como estudiante" },
  collectionNote: { en: "Teaching sequence, classroom and home examples, and printable observation sheets for eight lessons already in this library.", es: "Secuencia docente, ejemplos para clase y casa, y hojas de observación para ocho lecciones de esta biblioteca." },
  sequence: { en: "Teaching sequence and home practice", es: "Secuencia docente y práctica en casa" },
};
