"use client";

import { createPortal } from "react-dom";
import type { Lang } from "@/lib/task-types";
import { PAPERWORK_SHELL, SAMPLE_INFO, W4_COPY, W4_STATUS_OPTIONS, YOUR_W4_COPY } from "@/lib/tasks/onboarding-paperwork/content";

const COPY = {
  en: { step: "Step", personal: "Personal information", address: "Address", credits: "Dependent and other credits", sign: "Signature", omitted: "Steps 2 and 4 are not part of this practice copy." },
  es: { step: "Paso", personal: "Información personal", address: "Dirección", credits: "Créditos por dependientes y otros créditos", sign: "Firma", omitted: "Los Pasos 2 y 4 no forman parte de esta copia de práctica." },
};

export type PrintedW4 = { name: string; address: string; status: string | null; dependents: string; signature: string; date: string };

/**
 * The learner's finished practice W-4, for paper. It mounts into <body> only
 * once the form is submitted; globals.css then prints it alone (the rule
 * applies only while it is on the page, so other pages print as before).
 */
export default function W4Printout({ lang, form }: { lang: Lang; form: PrintedW4 }) {
  if (typeof document === "undefined") return null;
  const c = COPY[lang];
  const w = W4_COPY[lang];
  const y = YOUR_W4_COPY[lang];
  const s = PAPERWORK_SHELL[lang];
  const row = (label: string, value: string, extra = "") => (
    <div className="grid grid-cols-[200px_1fr] gap-3 border-b border-black/40 py-2">
      <span className="font-semibold">{label}</span>
      <span className={extra}>{value}</span>
    </div>
  );
  return createPortal(
    <div id="w4-printout" lang={lang} className="hidden bg-white p-10 font-sans text-[13px] text-black">
      <p className="m-0 border-2 border-black px-3 py-1 text-center text-[15px] font-bold tracking-[0.12em]">{y.printStamp}</p>
      <h1 className="mt-4 mb-1 text-[26px] font-bold">W-4 · {w.title}</h1>
      <p className="mt-0 mb-4">{w.blurb}</p>
      <h2 className="mt-4 mb-1 text-[15px] font-bold">{c.step} 1 · {c.personal}</h2>
      {row(w.nameLabel, form.name)}
      {row(c.address, form.address)}
      {row(y.ssnLabel, SAMPLE_INFO.ssn, "font-mono")}
      {row(w.statusLabel, W4_STATUS_OPTIONS.find((o) => o.key === form.status)?.label[lang] ?? "")}
      <p className="my-3 text-[12px] italic">{c.omitted}</p>
      <h2 className="mt-4 mb-1 text-[15px] font-bold">{c.step} 3 · {c.credits}</h2>
      {row(w.dependentsLabel, form.dependents)}
      <h2 className="mt-4 mb-1 text-[15px] font-bold">{c.step} 5 · {c.sign}</h2>
      {row(s.signShort, form.signature, "font-serif italic")}
      {row(s.dateLabel, form.date)}
      <p className="mt-6 text-[12px]">{y.ssnNote}</p>
    </div>,
    document.body,
  );
}
