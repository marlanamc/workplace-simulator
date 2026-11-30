import type { Lang, Lesson, Localized } from "@/lib/task-types";
import type { TaskKey } from "@/lib/desktop-content";
import { readCount } from "@/lib/grading-jobs";

/**
 * "New-Hire Paperwork" — the last step of the getting-hired arc, before day one
 * at HQ. Three real forms the learner fills in: the W-4 (tax withholding), the
 * I-9 Section 1 (work authorization), and a direct-deposit form. Objective — the
 * app checks the format (a status is chosen, the routing number is 9 digits, the
 * form is signed and dated). No teacher review; no submission saved.
 */

export const PAPERWORK_TASK_ORDER: TaskKey[] = ["w4-form", "i9-section1", "direct-deposit"];

export const PAPERWORK_SHELL: Record<Lang, {
  needRequired: string;
  needSignature: string;
  needRouting: string;
  sentKicker: string;
  tryAgain: string;
  backToDesk: string;
  lessonKicker: string;
  tipLabel: string;
  gotIt: string;
  requiredLabel: string;
  signLabel: string;
  dateLabel: string;
  datePlaceholder: string;
  /** An empty signature box must not look signed: no name as a grey placeholder. */
  signPlaceholder: string;
  signShort: string;
}> = {
  en: {
    needRequired: "Fill in every box marked required before you submit.",
    needSignature: "Sign with the employee's full name, the same name at the top of the form.",
    needRouting: "A routing number is exactly 9 digits. Check it again.",
    sentKicker: "Form submitted",
    tryAgain: "Do it again",
    backToDesk: "Back to desktop",
    lessonKicker: "2-minute lesson",
    tipLabel: "Tip",
    gotIt: "Got it. Back to my task",
    requiredLabel: "Required",
    signLabel: "Signature (type the employee's full name)",
    dateLabel: "Date",
    datePlaceholder: "MM/DD/YYYY",
    signPlaceholder: "Type the full name",
    signShort: "Signature",
  },
  es: {
    needRequired: "Llena cada casilla marcada como obligatoria antes de enviar.",
    needSignature: "Firma con el nombre completo del empleado, el mismo nombre que está arriba del formulario.",
    needRouting: "Un número de ruta tiene exactamente 9 dígitos. Revísalo otra vez.",
    sentKicker: "Formulario enviado",
    tryAgain: "Hacerlo otra vez",
    backToDesk: "Volver al escritorio",
    lessonKicker: "Lección de 2 minutos",
    tipLabel: "Consejo",
    gotIt: "Entendido. Volver a mi tarea",
    requiredLabel: "Obligatorio",
    signLabel: "Firma (escribe el nombre completo del empleado)",
    dateLabel: "Fecha",
    datePlaceholder: "MM/DD/AAAA",
    signPlaceholder: "Escribe el nombre completo",
    signShort: "Firma",
  },
};

/* ---------------- W-4 ---------------- */

export const W4_COPY: Record<Lang, {
  formName: string;
  title: string;
  blurb: string;
  nameLabel: string;
  statusLabel: string;
  dependentsLabel: string;
  dependentsHint: string;
  dependentsShort: string;
  submit: string;
  doneTitle: string;
  doneBody: string;
}> = {
  en: {
    formName: "Form W-4",
    title: "Employee's Withholding Certificate",
    blurb: "This form tells payroll how much tax to hold back from each paycheck.",
    nameLabel: "Employee name",
    statusLabel: "Filing status",
    dependentsLabel: "Total dependent and other credits ($)",
    dependentsHint: "If none, enter 0.",
    dependentsShort: "Credits ($)",
    submit: "Submit W-4",
    doneTitle: "W-4 submitted.",
    doneBody: "Payroll now knows Robin's filing status.",
  },
  es: {
    formName: "Formulario W-4",
    title: "Certificado de Retenciones del Empleado",
    blurb: "Este formulario le dice a nómina cuánto impuesto retener de cada cheque.",
    nameLabel: "Nombre del empleado",
    statusLabel: "Estado civil para impuestos",
    dependentsLabel: "Total de créditos por dependientes y otros créditos ($)",
    dependentsHint: "Si no hay, escribe 0.",
    dependentsShort: "Créditos ($)",
    submit: "Enviar W-4",
    doneTitle: "W-4 enviado.",
    doneBody: "Nómina ya conoce el estado civil para impuestos de Robin.",
  },
};

export const W4_STATUS_OPTIONS: { key: string; label: Localized }[] = [
  { key: "single", label: { en: "Single, or married filing separately", es: "Soltero/a, o casado/a declarando por separado" } },
  { key: "joint", label: { en: "Married filing jointly", es: "Casado/a declarando en conjunto" } },
  { key: "hoh", label: { en: "Head of household", es: "Cabeza de familia" } },
];

/* ---------------- I-9 Section 1 ---------------- */

export const I9_COPY: Record<Lang, {
  formName: string;
  title: string;
  blurb: string;
  nameLabel: string;
  dobLabel: string;
  addressLabel: string;
  statusLabel: string;
  submit: string;
  doneTitle: string;
  doneBody: string;
}> = {
  en: {
    formName: "Form I-9, Section 1",
    title: "Employment Eligibility Verification",
    blurb: "Everyone hired in the U.S. fills this out. It says you're allowed to work here. You'll show ID documents on your first day.",
    nameLabel: "Full legal name",
    dobLabel: "Date of birth",
    addressLabel: "Home address",
    statusLabel: "I attest that I am:",
    submit: "Submit I-9",
    doneTitle: "I-9 submitted.",
    doneBody: "Bring your ID documents on your first day. Next: direct deposit.",
  },
  es: {
    formName: "Formulario I-9, Sección 1",
    title: "Verificación de Elegibilidad de Empleo",
    blurb: "Todos los que son contratados en EE. UU. llenan esto. Dice que tienes permiso para trabajar aquí. Mostrarás documentos de identidad en tu primer día.",
    nameLabel: "Nombre legal completo",
    dobLabel: "Fecha de nacimiento",
    addressLabel: "Domicilio",
    statusLabel: "Declaro que soy:",
    submit: "Enviar I-9",
    doneTitle: "I-9 enviado.",
    doneBody: "Trae tus documentos de identidad tu primer día. Sigue: depósito directo.",
  },
};

export const I9_STATUS_OPTIONS: { key: string; label: Localized }[] = [
  { key: "citizen", label: { en: "A citizen of the United States", es: "Ciudadano/a de los Estados Unidos" } },
  { key: "national", label: { en: "A noncitizen national of the United States", es: "Nacional no ciudadano/a de los Estados Unidos" } },
  { key: "lpr", label: { en: "A lawful permanent resident", es: "Residente permanente legal" } },
  { key: "authorized", label: { en: "A noncitizen authorized to work", es: "No ciudadano/a autorizado/a para trabajar" } },
];

/* ---------------- Direct deposit ---------------- */

export const DEPOSIT_COPY: Record<Lang, {
  formName: string;
  title: string;
  blurb: string;
  bankLabel: string;
  routingLabel: string;
  routingHint: string;
  accountLabel: string;
  accountTypeLabel: string;
  submit: string;
  doneTitle: string;
  doneBody: string;
}> = {
  en: {
    formName: "Direct Deposit Authorization",
    title: "Send my pay to my bank",
    blurb: "Direct deposit puts your pay straight into your account on payday. No check to cash.",
    bankLabel: "Bank name",
    routingLabel: "Routing number",
    routingHint: "9 digits. It's the first number on the bottom of a check, on the left.",
    accountLabel: "Account number",
    accountTypeLabel: "Account type",
    submit: "Submit direct deposit",
    doneTitle: "Direct deposit set up.",
    doneBody: "You entered Robin's practice bank details. These forms do not change any real bank account. Your first day at HQ is next.",
  },
  es: {
    formName: "Autorización de Depósito Directo",
    title: "Enviar mi pago a mi banco",
    blurb: "El depósito directo pone tu pago directo en tu cuenta el día de pago. Sin cheque que cobrar.",
    bankLabel: "Nombre del banco",
    routingLabel: "Número de ruta",
    routingHint: "9 dígitos. Es el primer número abajo de un cheque, a la izquierda.",
    accountLabel: "Número de cuenta",
    accountTypeLabel: "Tipo de cuenta",
    submit: "Enviar depósito directo",
    doneTitle: "Depósito directo configurado.",
    doneBody: "Ingresaste los datos bancarios de práctica de Robin. Estos formularios no cambian ninguna cuenta real. Sigue tu primer día en la oficina central.",
  },
};

export const ACCOUNT_TYPE_OPTIONS: { key: string; label: Localized }[] = [
  { key: "checking", label: { en: "Checking", es: "Corriente" } },
  { key: "savings", label: { en: "Savings", es: "Ahorros" } },
];

/* ---------------- graders ---------------- */

export function signatureMatches(signature: string, displayName: string): boolean {
  // Punctuation at either end ("Robin Avery.") is not part of the name.
  const norm = (s: string) => s.trim().replace(/^[.,;:!]+|[.,;:!]+$/g, "").trim().toLowerCase().replace(/\s+/g, " ");
  return norm(signature).length > 0 && norm(signature) === norm(displayName);
}

export function dateLooksFilled(date: string): boolean {
  return date.trim().length >= 6;
}

export function routingIsValid(routing: string): boolean {
  return /^\d{9}$/.test(routing.trim());
}

/* ---------------- lessons ---------------- */

export const LESSONS: Record<string, Record<Lang, Lesson>> = {
  "w4-form": {
    en: {
      t: "What is a W-4?",
      s: [
        "It tells your job how much tax to hold back from each paycheck.",
        "Filing status (single, married, head of household) is the main choice. Choose the one for the person on the form.",
        "Step 3 is the total dollar amount of dependent and other credits. Robin has none, so this practice total is $0.",
        "In this practice, the person is Robin Avery. Read Robin's facts and decide for Robin, not for you.",
      ],
      tip: "On your own W-4 at a real job, you choose what is true for you. You can change it later.",
    },
    es: {
      t: "¿Qué es un W-4?",
      s: [
        "Le dice a tu trabajo cuánto impuesto retener de cada cheque.",
        "El estado civil para impuestos (soltero, casado, cabeza de familia) es la decisión principal. Elige el de la persona del formulario.",
        "El Paso 3 es el monto total en dólares de créditos por dependientes y otros créditos. Robin no tiene ninguno, así que el total de práctica es $0.",
        "En esta práctica, la persona es Robin Avery. Lee los datos de Robin y decide por Robin, no por ti.",
      ],
      tip: "En tu propio W-4 en un trabajo real, eliges lo que es verdad para ti. Lo puedes cambiar después.",
    },
  },
  "i9-section1": {
    en: {
      t: "What is an I-9?",
      s: [
        "It's how you show you're allowed to work in the United States. Everyone who gets hired fills it out.",
        "Section 1 is the part you fill in yourself: your name, birth date, address, and your work-authorization status.",
        "On your first day you'll bring ID documents (like a passport, or a driver's license plus a Social Security card) so HR can check them.",
      ],
      tip: "Fill it in exactly as your ID reads: same name, same spelling.",
    },
    es: {
      t: "¿Qué es un I-9?",
      s: [
        "Es cómo muestras que tienes permiso para trabajar en los Estados Unidos. Todos los que son contratados lo llenan.",
        "La Sección 1 es la parte que llenas tú: tu nombre, fecha de nacimiento, domicilio y tu estado de autorización de trabajo.",
        "Tu primer día traerás documentos de identidad (como un pasaporte, o una licencia de conducir más una tarjeta de Seguro Social) para que RR. HH. los revise.",
      ],
      tip: "Llénalo exactamente como dice tu identificación: mismo nombre, misma ortografía.",
    },
  },
  "direct-deposit": {
    en: {
      t: "Setting up direct deposit",
      s: [
        "Direct deposit sends your pay straight to your bank account on payday. No check to cash, no trip to the bank.",
        "You need two numbers from your bank: the routing number (9 digits, same for everyone at that bank) and your account number.",
        "On a paper check, the routing number is the first group of 9 digits along the bottom, on the left. Your bank's app shows both numbers too.",
      ],
      tip: "Double-check the account number digit by digit. A wrong one sends your pay nowhere.",
    },
    es: {
      t: "Configurar el depósito directo",
      s: [
        "El depósito directo envía tu pago directo a tu cuenta bancaria el día de pago. Sin cheque que cobrar, sin ir al banco.",
        "Necesitas dos números de tu banco: el número de ruta (9 dígitos, igual para todos en ese banco) y tu número de cuenta.",
        "En un cheque de papel, el número de ruta es el primer grupo de 9 dígitos abajo, a la izquierda. La app de tu banco también muestra ambos números.",
      ],
      tip: "Revisa el número de cuenta dígito por dígito. Uno equivocado manda tu pago a ningún lado.",
    },
  },
};

export const RIGHT_NOW_LABEL: Localized = { en: "Right now", es: "Ahora mismo" };
export const RIGHT_NOW_STEPS: Localized[] = [
  { en: "Complete the required fields using the practice profile. Then submit the form.", es: "Completa los campos obligatorios con el perfil de práctica. Después envía el formulario." },
];

export const PRACTICE_PROFILE = {
  name: 'Robin Avery', dob: '04/12/1990', address: '123 Practice Lane', date: '10/01/2026',
  status: 'single', dependents: '0', workStatus: 'citizen', bank: 'Practice Bank', routing: '000000000', account: '1234567890', accountType: 'checking',
};
export const PRACTICE_REFERENCE: Localized = {
 en: 'Fictional applicant: Robin Avery. Born 04/12/1990. Address: 123 Practice Lane. Form date: 10/01/2026. Single; no dependents or other credits; Step 3 total $0. U.S. citizen. Practice Bank; routing 000000000; account 1234567890; checking. These are simplified practice forms, not real submissions.',
 es: 'Persona ficticia: Robin Avery. Fecha de nacimiento: 04/12/1990 (mes/día/año). Dirección: 123 Practice Lane. Fecha del formulario: 10/01/2026. No está casado/a; sin dependientes ni otros créditos; total del Paso 3 $0. Ciudadanía de EE. UU. Practice Bank; ruta 000000000; cuenta 1234567890; cuenta corriente. Son formularios simplificados de práctica, no trámites reales.',
};
/**
 * Two month/day/year dates are the same day however they are written:
 * 10/1/2026, 10/01/2026, 10-01-2026, 10.01.26.
 */
export function sameDate(typed: string, expected: string): boolean {
  const parts = (v: string) => {
    const m = v.trim().match(/^(\d{1,2})\s*[/.-]\s*(\d{1,2})\s*[/.-]\s*(\d{2}|\d{4})$/);
    if (!m) return null;
    const year = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
    return `${Number(m[1])}/${Number(m[2])}/${year}`;
  };
  const a = parts(typed);
  return a !== null && a === parts(expected);
}

const DAY_MS = 24 * 60 * 60 * 1000;
const usDate = (ms: number) => {
  const d = new Date(ms);
  return `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`;
};

/**
 * The date by a signature is the day you sign. Today passes (a day either
 * way, for time zones and lessons that cross midnight), and so does the
 * practice form date, for anyone who copies it from the facts.
 */
export function isSigningDate(typed: string, now: number): boolean {
  if (sameDate(typed, PRACTICE_PROFILE.date)) return true;
  return [now - DAY_MS, now, now + DAY_MS].some((ms) => sameDate(typed, usDate(ms)));
}

/** Today written day first (29/11/2026), the usual mix-up for learners from outside the U.S. */
export function isDayFirstToday(typed: string, now: number): boolean {
  const m = typed.trim().match(/^(\d{1,2})\s*[/.-]\s*(\d{1,2})\s*[/.-]\s*(\d{2}|\d{4})$/);
  if (!m || m[1] === m[2]) return false;
  return isSigningDate(`${m[2]}/${m[1]}/${m[3]}`, now) && !isSigningDate(typed, now);
}

/** Step 3 is a dollar amount on the 2026 W-4, not a dependent count.
 * Keep the legacy field key for saved practice data. */
export function readW4CreditAmount(value: string): number | null {
  let text = value.trim().replace(/^\$\s*/, '');
  // Thousands separators ("2,200", "$4,400.00"), which a learner's own Step 3
  // amount can have. A comma with one or two digits after it is a decimal ("0,00").
  if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(text)) text = text.replace(/,/g, '');
  if (/^\d+(?:[.,]\d{1,2})?$/.test(text)) return Number(text.replace(',', '.'));
  return readCount(text) === 0 ? 0 : null;
}

type PracticeKey = keyof typeof PRACTICE_PROFILE;

function fieldMatches(key: PracticeKey, value: string): boolean {
  if (key === "date" || key === "dob") return sameDate(value, PRACTICE_PROFILE[key]);
  if (key === "dependents") return readW4CreditAmount(value) === Number(PRACTICE_PROFILE.dependents);
  return value.trim().toLowerCase().replace(/\s+/g, " ") === PRACTICE_PROFILE[key].toLowerCase();
}

export function practiceFieldsMatch(values: Partial<typeof PRACTICE_PROFILE>): boolean {
  return Object.entries(values).every(([key, value]) => fieldMatches(key as PracticeKey, String(value)));
}

/** The first field that does not match Robin's facts, so a correction can name it. */
export function firstMismatch(values: Partial<typeof PRACTICE_PROFILE>): PracticeKey | null {
  const hit = Object.entries(values).find(([key, value]) => !fieldMatches(key as PracticeKey, String(value)));
  return hit ? (hit[0] as PracticeKey) : null;
}

/** What to say when a W-4 box does not match Robin's facts. */
export const W4_FIELD_HINT: Partial<Record<PracticeKey, Localized>> = {
  status: {
    en: "Robin is not married and has no children. Choose \"Single, or married filing separately\".",
    es: "Robin no está casado/a y no tiene hijos. Elige \"Soltero/a, o casado/a declarando por separado\".",
  },
  dependents: {
    en: "Check Step 3. Robin has no dependents or other credits, so the credit amount is $0.",
    es: "Revisa el Paso 3. Robin no tiene dependientes ni otros créditos, así que el monto es $0.",
  },
  date: {
    en: "Check the Date box. Write today's date, month first: month/day/year.",
    es: "Revisa la casilla Fecha. Escribe la fecha de hoy, con el mes primero: mes/día/año.",
  },
};

export const W4_DATE_DAY_FIRST: Localized = {
  en: "Check the Date box. In the U.S., the month comes first: month/day/year. Switch the first two numbers.",
  es: "Revisa la casilla Fecha. En EE. UU. el mes va primero: mes/día/año. Cambia de lugar los dos primeros números.",
};

/**
 * A wrong filing status is corrected the moment it is chosen, at the field,
 * and says why that option does not fit Robin, so the learner decides again
 * from the facts rather than being handed the answer.
 */
export const W4_STATUS_WRONG: Record<string, Localized> = {
  joint: {
    en: "Married filing jointly is for a married couple. Robin is not married. Read Robin's facts and choose again.",
    es: "Casado/a declarando en conjunto es para una pareja casada. Robin no está casado/a. Lee los datos de Robin y elige otra vez.",
  },
  hoh: {
    en: "Head of household is for someone who pays for a home for a child or another family member. Robin has no children. Choose again.",
    es: "Cabeza de familia es para quien paga una casa para un hijo u otro familiar. Robin no tiene hijos. Elige otra vez.",
  },
};

export type W4Field = "status" | "dependents" | "signature" | "date";

/** Each empty box, named, so the correction says where to look. */
export const W4_EMPTY_HINT: Record<W4Field, Localized> = {
  status: {
    en: "Step 1: choose Robin's filing status.",
    es: "Paso 1: elige el estado civil de Robin.",
  },
  dependents: {
    en: "Step 3: enter Robin's dependent and other credits in dollars. Robin's total is $0.",
    es: "Paso 3: escribe los créditos de Robin en dólares. El total de Robin es $0.",
  },
  signature: {
    en: "Step 5: the Signature box is empty. Type Robin's full name there.",
    es: "Paso 5: la casilla Firma está vacía. Escribe ahí el nombre completo de Robin.",
  },
  date: {
    en: "Step 5: the Date box is empty. Type today's date, month first: month/day/year.",
    es: "Paso 5: la casilla Fecha está vacía. Escribe la fecha de hoy, con el mes primero: mes/día/año.",
  },
};

export const W4_NOT_A_COUNT: Localized = {
  en: "Step 3 needs a dollar amount, such as 0 or $0.00.",
  es: "El Paso 3 necesita un monto en dólares, como 0 o $0.00.",
};

export const W4_SIGNATURE_HINT: Localized = {
  en: "Check the Signature box. Sign with Robin's full name, the same name at the top of the form: Robin Avery.",
  es: "Revisa la casilla Firma. Firma con el nombre completo de Robin, el mismo que está arriba del formulario: Robin Avery.",
};

export interface W4Values {
  status: string | null;
  dependents: string;
  signature: string;
  date: string;
}

/**
 * The first problem on the W-4, top to bottom: an empty box before a wrong
 * one in the same step, and every message names its box.
 */
export function w4Problem(v: W4Values, now: number): { field: W4Field; hint: Localized } | null {
  if (!v.status) return { field: "status", hint: W4_EMPTY_HINT.status };
  if (v.status !== PRACTICE_PROFILE.status) return { field: "status", hint: W4_STATUS_WRONG[v.status] ?? W4_FIELD_HINT.status! };
  if (!v.dependents.trim()) return { field: "dependents", hint: W4_EMPTY_HINT.dependents };
  if (readW4CreditAmount(v.dependents) === null) return { field: "dependents", hint: W4_NOT_A_COUNT };
  if (!fieldMatches("dependents", v.dependents)) return { field: "dependents", hint: W4_FIELD_HINT.dependents! };
  if (!v.signature.trim()) return { field: "signature", hint: W4_EMPTY_HINT.signature };
  if (!signatureMatches(v.signature, PRACTICE_PROFILE.name)) return { field: "signature", hint: W4_SIGNATURE_HINT };
  if (!v.date.trim()) return { field: "date", hint: W4_EMPTY_HINT.date };
  if (!isSigningDate(v.date, now)) return { field: "date", hint: isDayFirstToday(v.date, now) ? W4_DATE_DAY_FIRST : W4_FIELD_HINT.date! };
  return null;
}

/** Where the card is: it moves on only when a box is right, not just filled. */
export function w4StepIndex(v: W4Values, now: number): number {
  const problem = w4Problem(v, now);
  if (!problem) return 2;
  return problem.field === "status" ? 0 : problem.field === "dependents" ? 1 : 2;
}

export const REFERENCE_HINT: Localized = {
  en: "Compare the form with Robin's facts.",
  es: "Compara el formulario con los datos de Robin.",
};

/** The W-4's own steps, so the card moves as the form fills. */
export const W4_STEPS: Localized[] = [
  {
    en: "Read Robin's facts. Choose the filing status that fits Robin.",
    es: "Lee los datos de Robin. Elige el estado civil que corresponde a Robin.",
  },
  {
    en: "Enter Robin's total credits in Step 3. This box is a dollar amount, not a count of people.",
    es: "Escribe el total de créditos de Robin en el Paso 3. Esta casilla es un monto en dólares, no un número de personas.",
  },
  {
    en: "Sign with Robin's full name. Write today's date. Then click Submit W-4.",
    es: "Firma con el nombre completo de Robin. Escribe la fecha de hoy. Después haz clic en Enviar W-4.",
  },
];

/* ---------------- W-4 lesson: your own form ---------------- */
/*
 * In a lesson the W-4 is the learner's own (readiness plan D3): their name,
 * their address or the sample one, and always the sample Social Security
 * number. Filing status is explained, never graded: only the learner knows
 * what is true for them. Robin's form stays as the optional practice case.
 */

/** Sample details a lesson always offers. Never a real person's. */
export const SAMPLE_INFO = {
  ssn: "000-00-0000",
  address: "123 Practice Lane, Boston, MA 02118",
} as const;

export const YOUR_W4_COPY: Record<Lang, {
  ssnLabel: string; ssnNote: string; useSample: string; statusNote: string;
  statusHelp: Record<string, string>; dependentsHint: string;
  doneBody: string; print: string; practiceCase: string; printStamp: string;
}> = {
  en: {
    ssnLabel: "Social Security number",
    ssnNote: "Practice number. Never type your real Social Security number in a practice lesson.",
    useSample: "Use the sample address",
    statusNote: "Not sure? Ask HR or a free tax help site (VITA) before you sign. You can change your W-4 later.",
    statusHelp: {
      single: "For people who are not married, or who are married but file taxes apart from their spouse.",
      joint: "For married couples who file one tax return together.",
      hoh: "For people who are not married and pay more than half the cost of a home for a child or another relative who lives with them.",
    },
    dependentsHint: "If no children or other people depend on you, write 0. If someone does, HR or a tax helper can help you work out this amount.",
    doneBody: "Your practice W-4 is done. Print it to keep, or to show your teacher.",
    print: "Print my W-4",
    practiceCase: "Try a practice case: Robin's W-4",
    printStamp: "PRACTICE · NOT FOR FILING",
  },
  es: {
    ssnLabel: "Número de Seguro Social",
    ssnNote: "Número de práctica. Nunca escribas tu número de Seguro Social real en una lección de práctica.",
    useSample: "Usar la dirección de ejemplo",
    statusNote: "¿Tienes dudas? Pregunta en Recursos Humanos o en un sitio gratuito de ayuda con impuestos (VITA) antes de firmar. Puedes cambiar tu W-4 después.",
    statusHelp: {
      single: "Para personas que no están casadas, o que están casadas pero declaran impuestos aparte de su pareja.",
      joint: "Para parejas casadas que declaran juntas en una sola declaración.",
      hoh: "Para personas no casadas que pagan más de la mitad de los gastos de una casa para un hijo u otro familiar que vive con ellas.",
    },
    dependentsHint: "Si ningún hijo ni otra persona depende de ti, escribe 0. Si alguien depende de ti, Recursos Humanos o alguien que ayude con impuestos te puede ayudar a calcular este monto.",
    doneBody: "Tu W-4 de práctica está listo. Imprímelo para guardarlo o para mostrárselo a tu maestro o maestra.",
    print: "Imprimir mi W-4",
    practiceCase: "Probar un caso de práctica: el W-4 de Robin",
    printStamp: "PRÁCTICA · NO VÁLIDO PARA TRÁMITES",
  },
};

/** The Job Card's steps for your own form. */
export const YOUR_W4_STEPS: Localized[] = [
  { en: "Type your name. Then type your address, or click Use the sample address.", es: "Escribe tu nombre. Después escribe tu dirección, o haz clic en Usar la dirección de ejemplo." },
  { en: "Read the filing status choices. Choose the one that is true for you.", es: "Lee las opciones de estado civil. Elige la que es verdad para ti." },
  { en: "Write your Step 3 amount in dollars. If no one depends on you, write 0.", es: "Escribe tu monto del Paso 3 en dólares. Si nadie depende de ti, escribe 0." },
  { en: "Sign with the same name you typed at the top. Write today's date. Then click Submit W-4.", es: "Firma con el mismo nombre que escribiste arriba. Escribe la fecha de hoy. Después haz clic en Enviar W-4." },
];

export type YourW4Field = "name" | "address" | "status" | "dependents" | "signature" | "date";

const YOUR_W4_HINT: Record<"name" | "address" | "status" | "dependents" | "signature" | "signatureMismatch", Localized> = {
  name: { en: "Step 1: type your name in the Employee name box.", es: "Paso 1: escribe tu nombre en la casilla Nombre del empleado." },
  address: { en: "Step 1: type your address, or click Use the sample address.", es: "Paso 1: escribe tu dirección, o haz clic en Usar la dirección de ejemplo." },
  status: { en: "Step 1: choose a filing status. Read the choices and pick the one that is true for you.", es: "Paso 1: elige un estado civil. Lee las opciones y elige la que es verdad para ti." },
  dependents: { en: "Step 3: write a dollar amount. If no one depends on you, write 0.", es: "Paso 3: escribe un monto en dólares. Si nadie depende de ti, escribe 0." },
  signature: { en: "Step 5: the Signature box is empty. Type your full name, the same as at the top.", es: "Paso 5: la casilla Firma está vacía. Escribe tu nombre completo, igual que arriba." },
  signatureMismatch: { en: "Check the Signature box. Sign with the same name you typed at the top of the form.", es: "Revisa la casilla Firma. Firma con el mismo nombre que escribiste arriba en el formulario." },
};

/** Today, a day either way. Your own form is signed today, not on a practice date. */
export function isToday(typed: string, now: number): boolean {
  return [now - DAY_MS, now, now + DAY_MS].some((ms) => sameDate(typed, usDate(ms)));
}

export interface YourW4Values {
  name: string;
  address: string;
  status: string | null;
  dependents: string;
  signature: string;
  date: string;
}

/** The first problem on your own W-4, top to bottom. Filing status only has to be chosen. */
export function yourW4Problem(v: YourW4Values, now: number): { field: YourW4Field; hint: Localized } | null {
  if (!v.name.trim()) return { field: "name", hint: YOUR_W4_HINT.name };
  if (!v.address.trim()) return { field: "address", hint: YOUR_W4_HINT.address };
  if (!v.status) return { field: "status", hint: YOUR_W4_HINT.status };
  if (!v.dependents.trim()) return { field: "dependents", hint: YOUR_W4_HINT.dependents };
  if (readW4CreditAmount(v.dependents) === null) return { field: "dependents", hint: W4_NOT_A_COUNT };
  if (!v.signature.trim()) return { field: "signature", hint: YOUR_W4_HINT.signature };
  if (!signatureMatches(v.signature, v.name)) return { field: "signature", hint: YOUR_W4_HINT.signatureMismatch };
  if (!v.date.trim()) return { field: "date", hint: W4_EMPTY_HINT.date };
  if (!isToday(v.date, now)) return { field: "date", hint: isDayFirstToday(v.date, now) ? W4_DATE_DAY_FIRST : W4_FIELD_HINT.date! };
  return null;
}

/** Which of YOUR_W4_STEPS the card is on. */
export function yourW4StepIndex(v: YourW4Values, now: number): number {
  const problem = yourW4Problem(v, now);
  if (!problem) return 3;
  return problem.field === "name" || problem.field === "address" ? 0 : problem.field === "status" ? 1 : problem.field === "dependents" ? 2 : 3;
}
