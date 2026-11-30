import type { ReactNode } from "react";
import type { TaskKey } from "@/lib/desktop-content";
import type { Lang, Localized } from "@/lib/task-types";
import { SKILL_LOOK, type SkillTag } from "@/lib/lessons/skills";
import { TopicScreen } from "./TopicScreen";

/** The words inside the drawings. Decorative, but still on screen, so both languages. */
const PREVIEW_COPY = {
  messages: { en: "Messages", es: "Mensajes" },
  code: { en: "Your code: 482 913", es: "Tu código: 482 913" },
  from: { en: "From:", es: "De:" },
  urgent: { en: "URGENT: confirm your bank info today", es: "URGENTE: confirma tus datos bancarios hoy" },
  clickHere: { en: "Click here", es: "Haz clic aquí" },
  manager: { en: "Manager", es: "Gerente" },
  saturday: { en: "Can you come in at 10 on Saturday?", es: "¿Puedes venir a las 10 el sábado?" },
  reply: { en: "Reply", es: "Responder" },
  toShiftManager: { en: "To: Shift manager", es: "Para: Gerente de turno" },
  cantCome: { en: "I can't come in today", es: "Hoy no puedo ir" },
  w4: { en: "Form W-4", es: "Formulario W-4" },
  signHere: { en: "Sign here", es: "Firma aquí" },
} satisfies Record<string, Localized>;

type Drawing = { tint: string; draw: (lang: Lang) => ReactNode };

const card = "w-[230px] rounded-[10px] bg-white";

/**
 * A small drawing of the screen each lesson opens on, so a learner can
 * recognize the situation before reading. A lesson without one shows its
 * topic's screen instead.
 */
const DRAWINGS: Partial<Record<TaskKey, Drawing>> = {
  "account-recovery": {
    tint: "#fdf1cc",
    draw: (lang) => (
      <div className="box-border h-[140px] w-[130px] self-end rounded-t-[18px] bg-harbor-navy px-2.5 pt-3">
        <div className="box-border flex h-full flex-col gap-1.5 rounded-t-[10px] bg-white p-2.5">
          <span className="text-[11px] font-bold text-harbor-muted">{PREVIEW_COPY.messages[lang]}</span>
          <span className="self-start rounded-[10px] bg-[#dfe4ee] px-2 py-1.5 text-xs font-bold">{PREVIEW_COPY.code[lang]}</span>
        </div>
      </div>
    ),
  },
  "phishing-check": {
    tint: "#fbe3df",
    draw: (lang) => (
      <div className={`${card} overflow-hidden shadow-[0_0_0_2px_#e6b5ae]`}>
        <div className="border-b border-[#f0d2cd] px-3 py-2 text-xs text-harbor-muted">
          {PREVIEW_COPY.from[lang]} payro11-team@mail.biz
        </div>
        <div className="px-3 py-2.5 text-sm font-extrabold text-[#8e1f19]">{PREVIEW_COPY.urgent[lang]}</div>
        <div className="px-3 pb-3">
          <span className="inline-block rounded-md bg-harbor-ring-red px-2.5 py-1 text-xs font-bold text-white">{PREVIEW_COPY.clickHere[lang]}</span>
        </div>
      </div>
    ),
  },
  "mail-reply": {
    tint: "#dde9f8",
    draw: (lang) => (
      <div className={`${card} box-border flex flex-col gap-2 p-3 shadow-[0_0_0_2px_#b9cde8]`}>
        <span className="text-xs text-harbor-muted">
          {PREVIEW_COPY.from[lang]} {PREVIEW_COPY.manager[lang]}
        </span>
        <span className="text-sm font-extrabold">{PREVIEW_COPY.saturday[lang]}</span>
        <span className="self-start rounded-md bg-[#1f5fae] px-3 py-1 text-xs font-bold text-white">{PREVIEW_COPY.reply[lang]}</span>
      </div>
    ),
  },
  "call-out-sick": {
    tint: "#d6efec",
    draw: (lang) => (
      <div className={`${card} box-border flex flex-col gap-1.5 p-3 shadow-[0_0_0_2px_#a9d6d1]`}>
        <span className="text-xs text-harbor-muted">{PREVIEW_COPY.toShiftManager[lang]}</span>
        <span className="text-sm font-extrabold">{PREVIEW_COPY.cantCome[lang]}</span>
        <span className="h-2 w-[90%] rounded bg-harbor-sand" />
        <span className="h-2 w-[70%] rounded bg-harbor-sand" />
      </div>
    ),
  },
  "w4-form": {
    tint: "#fce5d4",
    draw: (lang) => (
      <div className="box-border flex h-[145px] w-[180px] flex-col gap-[7px] self-end rounded-t-md bg-white p-3 shadow-[0_0_0_2px_#ecc3a6]">
        <span className="text-[15px] font-extrabold">{PREVIEW_COPY.w4[lang]}</span>
        <span className="h-3.5 rounded-[3px] shadow-[inset_0_0_0_1.5px_var(--harbor-sand-strong)]" />
        <span className="h-3.5 rounded-[3px] shadow-[inset_0_0_0_1.5px_var(--harbor-sand-strong)]" />
        <span className="h-3.5 w-3/5 rounded-[3px] shadow-[inset_0_0_0_1.5px_var(--harbor-sand-strong)]" />
        <span className="text-[11px] font-bold text-[#8f3c0c]">{PREVIEW_COPY.signHere[lang]} ______</span>
      </div>
    ),
  },
};

/** The drawing on its tint, filling the box it is put in. Decorative: the card's words say the same. */
export function LessonPreview({ lessonKey, skill, lang, className = "" }: { lessonKey: string; skill?: SkillTag; lang: Lang; className?: string }) {
  const drawing = DRAWINGS[lessonKey as TaskKey];
  const tint = drawing?.tint ?? (skill ? SKILL_LOOK[skill].colors.tint : "var(--harbor-sand-panel)");
  return (
    <div aria-hidden className={`flex items-center justify-center overflow-hidden ${className}`} style={{ background: tint }}>
      {drawing ? drawing.draw(lang) : skill ? <TopicScreen skill={skill} /> : null}
    </div>
  );
}
