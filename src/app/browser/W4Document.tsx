"use client";

import { useLesson } from "@/lib/lesson-context";
import type { ReactNode } from "react";
import type { Lang } from "@/lib/task-types";
import { PAPERWORK_SHELL, PRACTICE_PROFILE, SAMPLE_INFO, W4_COPY, W4_STATUS_OPTIONS, YOUR_W4_COPY } from "@/lib/tasks/onboarding-paperwork/content";

const COPY = {
  en: {
    viewer: "Payroll documents", practice: "SIMPLIFIED PRACTICE COPY", page: "Page 1 of 1",
    personal: "Personal information", dependents: "Dependent and other credits", sign: "Signature",
    step: "Step", address: "Address", reference: "Robin's facts",
    details: "Robin Avery · Not married · No dependents or other credits · Step 3 total $0 · Form date: 10/01/2026",
    omitted: "Steps 2 and 4 · Multiple jobs and other adjustments are not included in this practice copy.",
    note: "Practice version • Fictional information • Not for filing",
    noteOwn: "Practice version • Sample Social Security number • Not for filing",
    simplified: "Step 3 records a dollar amount. This practice example has no credits; calculations for other situations are omitted.",
  },
  es: {
    viewer: "Documentos de nómina", practice: "COPIA SIMPLIFICADA DE PRÁCTICA", page: "Página 1 de 1",
    personal: "Información personal", dependents: "Créditos por dependientes y otros créditos", sign: "Firma",
    step: "Paso", address: "Dirección", reference: "Datos de Robin",
    details: "Robin Avery · No está casado/a · Sin dependientes ni otros créditos · Total del Paso 3 $0 · Fecha del formulario: 10/01/2026 (1 de octubre)",
    omitted: "Pasos 2 y 4 · Los empleos múltiples y otros ajustes no se incluyen en esta copia de práctica.",
    note: "Versión de práctica • Datos ficticios • No válida para trámites",
    noteOwn: "Versión de práctica • Número de Seguro Social de ejemplo • No válida para trámites",
    simplified: "El Paso 3 registra un monto en dólares. Este ejemplo no tiene créditos; se omiten los cálculos para otras situaciones.",
  },
};

export function W4DocumentShell({ lang, children }: { lang: Lang; children: ReactNode }) {
  return (
    <div className="flex h-full min-h-0 flex-col bg-[#e5e7e9] text-[#202124]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#c7cace] bg-[#f8f9fa] px-5 py-3 text-[13px]">
        <span className="font-medium">{COPY[lang].viewer} / W-4</span>
        <span className="text-[#5f6368]">{COPY[lang].page}</span>
      </div>
      {children}
    </div>
  );
}

const fieldClass = "mt-2 min-h-11 w-full min-w-0 border-0 border-b border-[#555] bg-[#edf4fc] px-2 py-2 font-mono text-[16px] text-[#162d4a] outline-none transition-colors focus:bg-[#e0edfc] focus:ring-2 focus:ring-inset focus:ring-[#245b94]";

function Section({ number, title, lang, children }: { number: number; title: string; lang: Lang; children: ReactNode }) {
  return (
    <section className="grid border-t-2 border-[#222] sm:grid-cols-[128px_1fr]">
      <h2 className="px-4 py-4 text-[14px] font-bold sm:border-r sm:border-[#222]">
        <span className="block text-[12px] font-normal">{COPY[lang].step} {number}</span>
        {title}
      </h2>
      <div className="min-w-0 px-4 pb-5 sm:pt-4">{children}</div>
    </section>
  );
}

/** The learner's own form (lesson): their name and address, the sample SSN. Absent in Story and the practice case. */
export type OwnFields = { name: string; onName: (value: string) => void; address: string; onAddress: (value: string) => void };

export default function W4Document({ lang, own, status, onStatus, dependents, onDependents, onDependentsBlur, signature, onSignature, date, onDate, onDateBlur, onSubmit }: {
  lang: Lang; own?: OwnFields; status: string | null; onStatus: (value: string) => void;
  dependents: string; onDependents: (value: string) => void; onDependentsBlur?: () => void;
  signature: string; onSignature: (value: string) => void;
  date: string; onDate: (value: string) => void; onDateBlur?: () => void; onSubmit: () => void;
}) {
  const lesson = useLesson();
  const c = COPY[lang];
  const w = W4_COPY[lang];
  const s = PAPERWORK_SHELL[lang];
  const y = YOUR_W4_COPY[lang];
  return (
    <>
      {/* Stays in view while the learner scrolls to the signature and date,
          the two boxes that have to match it. */}
      {!lesson && <aside className="sticky top-0 z-10 border-l-4 border-[#245b94] bg-[#eef3fa] px-4 py-2 text-[14px] leading-relaxed shadow-sm">
        <h2 className="font-semibold">{c.reference}</h2>
        <p>{c.details}</p>
      </aside>}
      <form noValidate autoComplete="off" onSubmit={(event) => { event.preventDefault(); onSubmit(); }} className="mt-2">
        <article className="border border-[#b8bcc1] bg-white p-4 text-[13px] text-[#171717] shadow-[0_3px_12px_#00000012] sm:p-7" aria-label={w.formName}>
          <div className="mb-3 flex flex-wrap justify-between gap-2 text-[10px] font-semibold tracking-[0.12em]">
            <span>{c.practice}</span><span>2026</span>
          </div>
          <header className="grid gap-3 border-t-4 border-[#222] py-3 sm:grid-cols-[128px_1fr]">
            <div className="text-[34px] font-bold leading-none tracking-tight">W-4</div>
            <div><h1 className="text-[21px] font-bold leading-tight">{w.title}</h1><p className="mt-2 text-[12px] leading-relaxed">{w.blurb}</p></div>
          </header>
          <Section number={1} title={c.personal} lang={lang}>
            {/* Side by side, so the filing status starts on the first screen. */}
            {own ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">{w.nameLabel} <span className="text-[11px]">({s.requiredLabel})</span>
                  <input data-showme="w4-name" autoComplete="off" value={own.name} onChange={(e) => own.onName(e.target.value)} className={fieldClass} />
                </label>
                <div>
                  <label className="block">{c.address} <span className="text-[11px]">({s.requiredLabel})</span>
                    <input data-showme="w4-address" autoComplete="off" value={own.address} onChange={(e) => own.onAddress(e.target.value)} className={fieldClass} />
                  </label>
                  <button type="button" data-testid="w4-use-sample-address" onClick={() => own.onAddress(SAMPLE_INFO.address)} className="mt-2 min-h-10 rounded border border-[#245b94] px-3 text-[13px] font-medium text-[#245b94] hover:bg-[#eef3fa]">
                    {y.useSample}
                  </button>
                </div>
                <div className="sm:col-span-2">
                  <label className="block">{y.ssnLabel}
                    <input data-testid="w4-ssn" value={SAMPLE_INFO.ssn} readOnly aria-describedby="w4-ssn-note" className={`${fieldClass} max-w-48 bg-[#f5f5f3]`} />
                  </label>
                  <p id="w4-ssn-note" className="mt-1 text-[12px] font-medium text-[#8a1c1c]">{y.ssnNote}</p>
                </div>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">{w.nameLabel}<input className={`${fieldClass} bg-[#f5f5f3]`} value={PRACTICE_PROFILE.name} readOnly /></label>
                <div className="border-b border-[#777] pb-2"><span className="block">{c.address}</span><p className="mt-2 px-2 py-2 font-mono text-[15px]">{PRACTICE_PROFILE.address}</p></div>
              </div>
            )}
            <fieldset data-showme="w4-status" className="mt-3">
              <legend className="mb-1 font-semibold">{w.statusLabel} <span className="text-[11px] font-normal">({s.requiredLabel})</span></legend>
              {W4_STATUS_OPTIONS.map((option) => (
                <label key={option.key} className={`flex min-h-10 cursor-pointer gap-3 py-1.5 leading-snug ${own ? "items-start" : "items-center"}`}>
                  <input type="radio" name="w4-status" value={option.key} checked={status === option.key} onChange={() => onStatus(option.key)} required className={`h-4 w-4 shrink-0 accent-[#245b94] ${own ? "mt-0.5" : ""}`} />
                  <span>
                    {option.label[lang]}
                    {/* Your own form: what each choice means, since nothing grades it. */}
                    {own && <span className="block text-[12px] text-[#4a4a4a]">{y.statusHelp[option.key]}</span>}
                  </span>
                </label>
              ))}
              {own && <p className="mt-2 text-[12px] leading-relaxed text-[#4a4a4a]">{y.statusNote}</p>}
            </fieldset>
          </Section>
          <Section number={3} title={c.dependents} lang={lang}>
            <label className="flex flex-wrap items-end justify-between gap-3"> <span className="max-w-[320px]">{w.dependentsLabel} <span className="text-[11px]">({s.requiredLabel})</span></span>
              <input data-showme="w4-dependents" aria-label={w.dependentsLabel} required value={dependents} onChange={(e) => onDependents(e.target.value)} onBlur={onDependentsBlur} className={`${fieldClass} max-w-28 text-right`} />
            </label>
            <p className="mt-3 text-[11px] leading-relaxed text-[#555]">{own ? y.dependentsHint : c.simplified}</p>
          </Section>
          <p className="border-t border-[#777] px-4 py-3 text-[11px] leading-relaxed text-[#555]">{c.omitted}</p>
          <Section number={5} title={c.sign} lang={lang}>
            <div className="grid gap-4 sm:grid-cols-[1fr_150px]">
              <label>{s.signLabel} <span className="text-[11px]">({s.requiredLabel})</span><input data-showme="w4-sign" required value={signature} onChange={(e) => onSignature(e.target.value)} placeholder={s.signPlaceholder} className={`${fieldClass} font-serif italic placeholder:font-sans placeholder:not-italic placeholder:text-[14px] placeholder:text-[#6b7280]`} /></label>
              <label>{s.dateLabel} <span className="text-[11px]">({s.requiredLabel})</span><input data-showme="w4-date" required value={date} onChange={(e) => onDate(e.target.value)} onBlur={onDateBlur} placeholder={s.datePlaceholder} className={fieldClass} /></label>
            </div>
          </Section>
          <footer className="flex flex-wrap justify-between gap-2 border-t-2 border-[#222] pt-3 text-[10px]"><span>{own ? c.noteOwn : c.note}</span><span>{w.formName} (2026)</span></footer>
        </article>
        <div className="mt-4 flex justify-end"><button type="submit" data-showme="w4-submit" className="min-h-11 rounded bg-[#245b94] px-6 py-2 text-[14px] font-medium text-white transition-colors hover:bg-[#194675] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#245b94]">{w.submit}</button></div>
      </form>
    </>
  );
}
