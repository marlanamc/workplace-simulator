"use client";

import { draftNullableText } from "@/lib/task-draft";
import { useState } from "react";
import { useProgress } from "@/lib/progress-context";
import {
  MAKE_COPY_COPY,
  HINTS,
  LESSONS,
  RIGHT_NOW_STEPS,
  RIGHT_NOW_LABEL,
} from "@/lib/tasks/make-a-copy/content";
import { COPY_NAME, STATUS_ROWS, normalizeCopyName } from "@/lib/tasks/status-sheet";
import { useNudge } from "@/lib/use-nudge";
import HelpDrawer from "@/components/task/HelpDrawer";
import NudgeToast from "@/components/task/NudgeToast";
import { TAB_ICONS, TASK_ICONS } from "@/lib/icons";
import TaskDoneCard from "@/components/task/TaskDoneCard";
import TaskDoneActions from "@/components/task/TaskDoneActions";
import RightNowBar from "@/components/task/RightNowBar";
import ShowMeHighlight from "@/components/task/ShowMeHighlight";
import { useShowMe, SHOW_ME_POINTER } from "@/lib/use-show-me";
import { useTaskDraft } from "@/lib/use-task-draft";
import { MessageSquarePlus } from "lucide-react";
import {
  COMMENT_COPY,
  COMMENT_CORRECTIONS,
  COMMENT_STEPS,
  HEADING_AFTER,
  HEADING_BEFORE,
  HEADING_CELL,
  RENATA_REPLY,
  commentProblem,
} from "@/lib/tasks/make-a-copy/comment";

type View = "home" | "template" | "copy" | "done";

export default function MakeACopyTask() {
  const { markComplete, completedTaskKeys, lang } = useProgress();
  const [view, setView] = useState<View>(completedTaskKeys.includes("make-a-copy") ? "done" : "home");
  const [fileOpen, setFileOpen] = useState(false);
  const [dialog, setDialog] = useState(false);
  const [copyName, setCopyName] = useState("Copy of Weekly Status Template");
  const [typed, setTyped] = useState("");
  const [help, setHelp] = useState(false);
  const { nudge, say, dismiss } = useNudge();
  const showMe = useShowMe();
  const c = MAKE_COPY_COPY[lang];
  // Day 12's comment (Wave 4): ask Renata about her template's date instead of editing it.
  const [commented, setCommented] = useTaskDraft<string | null>("make-a-copy", "comment", null, draftNullableText);
  const [cell, setCell] = useState<string | null>(null);
  const [commentOpen, setCommentOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const cc = COMMENT_COPY[lang];
  const heading = commented ? HEADING_AFTER : HEADING_BEFORE;

  const openComment = () => {
    showMe.clear();
    if (commented) return;
    setCommentOpen(true);
  };

  const postComment = () => {
    const problem = commentProblem(cell, draft);
    if (problem) return say(COMMENT_CORRECTIONS[problem][lang]);
    setCommented(draft.trim());
    setCommentOpen(false);
    setDraft("");
  };

  const tryCopy = () => {
    if (normalizeCopyName(copyName) !== COPY_NAME) return say(HINTS.name[lang]);
    setDialog(false);
    setFileOpen(false);
    setView("copy");
  };

  const tryTypeOnTemplate = () => say(HINTS.typeTemplate[lang]);

  const onTyped = (value: string) => {
    setTyped(value);
    if (value.trim()) {
      setView("done");
      markComplete("make-a-copy", "make_a_copy_view_only");
    }
  };

  const restart = () => {
    setView("home");
    setFileOpen(false);
    setDialog(false);
    setCopyName("Copy of Weekly Status Template");
    setTyped("");
    setCommented(null);
    setCell(null);
    setCommentOpen(false);
    setDraft("");
  };

  const notYet = () =>
    say(lang === "en" ? "Open the Weekly Status Template Renata shared." : "Abre la Plantilla de estado semanal que compartió Renata.");

  const sheetName = view === "copy" ? COPY_NAME : view === "template" ? c.templateName : c.appName;

  return (
    <div className="relative flex h-full min-h-0 flex-col bg-white text-[14px] text-[#202124]" style={{ fontFamily: "Arial, Helvetica, sans-serif" }}>
      <div className="flex items-center gap-3 border-b border-[#e0e0e0] px-4 py-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-[#0f9d58] text-white">
          {(() => {
            const Icon = TAB_ICONS.spreadsheet;
            return <Icon size={18} strokeWidth={2.25} />;
          })()}
        </span>
        <span className="min-w-0 flex-1 truncate text-[18px] text-[#3c4043]">{sheetName}</span>
        {view !== "done" && (
          <RightNowBar
            icon={TASK_ICONS["make-a-copy"]}
            stepIndex={view === "home" ? 0 : view === "copy" ? 3 : dialog ? 2 : 1}
            steps={RIGHT_NOW_STEPS}
            instruction={view === "template" && !commented ? COMMENT_STEPS[commentOpen ? "write" : "select"] : undefined}
            goal={view === "template" && !commented ? COMMENT_STEPS[commentOpen ? "write" : "select"] : dialog ? { en: MAKE_COPY_COPY.en.nameHint, es: MAKE_COPY_COPY.es.nameHint } : undefined}
            lang={lang}
            rightNowLabel={RIGHT_NOW_LABEL}
            onShowMe={view === "home" ? () => showMe.toggleFor("open-file") : view === "template" && !commented ? () => showMe.toggleFor(cell === HEADING_CELL ? "comment-button" : "heading-cell") : undefined}
            showMeActive={showMe.targetId === (view === "home" ? "open-file" : cell === HEADING_CELL ? "comment-button" : "heading-cell")}
            onHelp={() => setHelp(true)}
          />
        )}
        <ShowMeHighlight targetId={showMe.targetId} label={SHOW_ME_POINTER[lang]} onDismiss={showMe.clear} />

        {(view === "template" || view === "copy") && (
          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${view === "template" ? "bg-[#fef7e0] text-[#b06000]" : "bg-[#e6f4ea] text-[#137333]"}`}>
            {view === "template" ? c.viewOnly : lang === "en" ? "Can edit" : "Puede editar"}
          </span>
        )}
      </div>

      {(view === "template" || view === "copy") && (
        <div className="relative flex items-center gap-1 border-b border-[#e0e0e0] px-2 py-1 text-[13px] text-[#3c4043]">
          <button
            onClick={() => setFileOpen((v) => !v)}
            className={`rounded px-2 py-1 cursor-pointer ${fileOpen ? "bg-[#e8f0fe] text-[#1967d2]" : "hover:bg-[#f1f3f4]"}`}
          >
            {c.fileMenu}
          </button>
          {["Edit", "View", "Insert"].map((m) => (
            <span key={m} className="rounded px-2 py-1 text-[#5f6368]">{m}</span>
          ))}
          {view === "template" && (
            <button
              type="button"
              data-testid="comment-button"
              data-showme="comment-button"
              data-card-avoid
              onClick={openComment}
              className="ml-2 inline-flex items-center gap-1 rounded px-2 py-1 hover:bg-[#f1f3f4] cursor-pointer"
            >
              <MessageSquarePlus size={16} aria-hidden /> {cc.comment}
            </button>
          )}
          {fileOpen && (
            <div className="absolute left-2 top-full z-20 w-[220px] rounded-lg border border-[#dadce0] bg-white py-1 shadow-lg">
              <button onClick={() => { setFileOpen(false); if (!commented) { say(COMMENT_STEPS.select[lang]); return; } setDialog(true); }} className="flex h-9 w-full items-center px-3 text-left hover:bg-[#f1f3f4] cursor-pointer">
                {c.makeCopy}
              </button>
              <button onClick={() => { setFileOpen(false); say(HINTS.share[lang]); }} className="flex h-9 w-full items-center px-3 text-left hover:bg-[#f1f3f4] cursor-pointer">
                {c.share}
              </button>
              <button onClick={() => { setFileOpen(false); say(HINTS.download[lang]); }} className="flex h-9 w-full items-center px-3 text-left hover:bg-[#f1f3f4] cursor-pointer">
                {c.download}
              </button>
            </div>
          )}
        </div>
      )}

      {view === "home" && (
        <div className="min-h-0 flex-1 overflow-auto p-6">
          <div className="mx-auto max-w-[760px]">
            <h3 className="mb-3 text-[14px] font-medium text-[#3c4043]">{c.startNewHeading}</h3>
            <div className="mb-8 flex flex-wrap gap-4">
              {[c.blankLabel, c.templateBudget, c.templateSchedule].map((label) => (
                <button key={label} onClick={notYet} className="flex flex-col items-center gap-2 cursor-pointer">
                  <span className="flex h-[92px] w-[72px] items-center justify-center rounded border border-border bg-white text-[26px] text-[#0f9d58] shadow-sm">+</span>
                  <span className="text-[12px] text-[#3c4043]">{label}</span>
                </button>
              ))}
            </div>
            <h3 className="mb-3 text-[14px] font-medium text-[#3c4043]">{c.recentHeading}</h3>
            <button
              onClick={() => setView("template")}
              data-showme="open-file"
              className="flex w-full items-center gap-3 rounded-xl border border-border bg-white p-4 text-left hover:bg-surface-muted cursor-pointer"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-[#0f9d58] text-white">
                {(() => {
                  const Icon = TAB_ICONS.spreadsheet;
                  return <Icon size={18} strokeWidth={2.25} />;
                })()}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-medium">{c.templateName}</span>
                <span className="block text-[12px] text-text-tertiary">{c.openedLabel}</span>
              </span>
            </button>
          </div>
        </div>
      )}

      {(view === "template" || view === "copy") && (
        <div className="min-h-0 flex-1 overflow-auto p-4">
          <div className="inline-block border border-[#c0c0c0] text-[13px]">
            <div className="flex">
              <div className="h-6 w-8 border-b border-r border-[#c0c0c0] bg-[#f8f9fa]" />
              {["A", "B", "C"].map((col) => (
                <div key={col} className="flex h-6 w-[140px] items-center justify-center border-b border-r border-[#c0c0c0] bg-[#f8f9fa] text-[12px] text-[#5f6368]">
                  {col}
                </div>
              ))}
            </div>
            <div className="flex">
              <div className="flex h-7 w-8 items-center justify-center border-b border-r border-[#c0c0c0] bg-[#f8f9fa] text-[12px] text-[#5f6368]">1</div>
              <div className="flex h-7 w-[140px] items-center border-b border-r border-[#c0c0c0] bg-[#f8f9fa] px-1.5 font-medium">{lang === "en" ? "Day" : "Día"}</div>
              <div className="flex h-7 w-[140px] items-center border-b border-r border-[#c0c0c0] bg-[#f8f9fa] px-1.5 font-medium">{lang === "en" ? "Tickets" : "Pedidos"}</div>
              <button
                type="button"
                data-testid="heading-cell"
                data-showme="heading-cell"
                aria-label={`${HEADING_CELL}: ${heading}`}
                onClick={() => { showMe.clear(); setCell(HEADING_CELL); }}
                className="relative flex h-7 w-[140px] items-center border-b border-r border-[#c0c0c0] px-1.5 text-left font-medium cursor-pointer"
                style={{ boxShadow: cell === HEADING_CELL && view === "template" ? "inset 0 0 0 2px #1a73e8" : undefined }}
              >
                {heading}
                {commented && <span aria-hidden className="absolute right-0 top-0 h-0 w-0 border-l-[8px] border-t-[8px] border-l-transparent border-t-[#f9ab00]" />}
              </button>
            </div>
            {STATUS_ROWS.map((row, i) => (
              <div key={row.key} className="flex">
                <div className="flex h-7 w-8 items-center justify-center border-b border-r border-[#c0c0c0] bg-[#f8f9fa] text-[12px] text-[#5f6368]">{i + 2}</div>
                <div className="flex h-7 w-[140px] items-center border-b border-r border-[#c0c0c0] px-1.5">{lang === "en" ? row.day : row.dayEs}</div>
                {view === "copy" && i === 0 ? (
                  <input
                    value={typed}
                    onChange={(e) => onTyped(e.target.value)}
                    placeholder={String(row.value)}
                    className="h-7 w-[140px] border-b border-r border-[#c0c0c0] px-1.5 outline-none"
                  />
                ) : (
                  <button
                    onClick={view === "template" ? () => { setCell(`B${i + 2}`); if (!commentOpen) tryTypeOnTemplate(); } : undefined}
                    className="flex h-7 w-[140px] items-center border-b border-r border-[#c0c0c0] px-1.5 text-left cursor-pointer"
                    style={{ boxShadow: cell === `B${i + 2}` && view === "template" ? "inset 0 0 0 2px #1a73e8" : undefined }}
                  >
                    {row.value}
                  </button>
                )}
                <div className="h-7 w-[140px] border-b border-r border-[#c0c0c0]" />
              </div>
            ))}
          </div>
          {view === "template" && (commentOpen || commented) && (
            <div data-testid="comment-thread" className="mt-4 max-w-[340px] rounded-xl border border-[#dadce0] bg-white p-3 shadow-sm">
              {commented ? (
                <>
                  <p className="text-[12px] font-medium">{cc.you} · {HEADING_CELL}</p>
                  <p className="mt-0.5 text-[13px]">{commented}</p>
                  <p className="mt-3 text-[12px] font-medium">Renata Silva</p>
                  <p className="mt-0.5 text-[13px]">{RENATA_REPLY[lang]}</p>
                  <p role="status" className="mt-2 text-[12px] text-[#137333]">{cc.resolvedNote}</p>
                </>
              ) : (
                <>
                  <p className="mb-1 text-[12px] text-[#5f6368]">{cell ?? "—"}</p>
                  <textarea
                    autoFocus
                    data-testid="comment-input"
                    aria-label={cc.placeholder}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={cc.placeholder}
                    rows={3}
                    className="w-full resize-none rounded border border-[#747775] px-2 py-1.5 text-[13px] outline-none focus:border-[#0b57d0]"
                  />
                  <div className="mt-2 flex justify-end gap-2">
                    <button type="button" onClick={() => { setCommentOpen(false); setDraft(""); }} className="h-9 rounded-full px-3 text-[13px] font-medium text-[#0b57d0] cursor-pointer">
                      {cc.cancel}
                    </button>
                    <button type="button" data-testid="comment-post" data-card-avoid onClick={postComment} className="h-9 rounded-full bg-[#0b57d0] px-4 text-[13px] font-medium text-white cursor-pointer">
                      {cc.comment}
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {dialog && (
        <div className="absolute inset-0 z-30 flex items-start justify-center bg-black/32 pt-16">
          <div className="w-[min(100%-2rem,420px)] rounded-3xl bg-white p-6 shadow-[0_4px_8px_3px_rgba(60,64,67,.15)]">
            <h2 className="mb-4 text-[22px] font-normal">{c.copyTitle}</h2>
            <label htmlFor="copy-file-name" className="mb-1 block text-[12px] text-[#5f6368]">{c.nameLabel}</label>
            <input
              autoFocus
              id="copy-file-name"
              value={copyName}
              onChange={(e) => setCopyName(e.target.value)}
              className="w-full rounded border border-[#747775] px-3 py-2 text-[14px] outline-none focus:border-2 focus:border-[#0b57d0]"
            />
            <div className="mt-6 flex justify-end gap-2">
              <button onClick={() => setDialog(false)} className="h-10 rounded-full px-4 text-[14px] font-medium text-[#0b57d0] cursor-pointer">
                {c.cancel}
              </button>
              <button onClick={tryCopy} className="h-10 rounded-full bg-[#0b57d0] px-6 text-[14px] font-medium text-white cursor-pointer">
                {c.makeCopyCta}
              </button>
            </div>
          </div>
        </div>
      )}

      {view === "done" && (
        <div className="absolute inset-0 overflow-y-auto bg-surface-muted p-6">
          <div className="mx-auto flex max-w-[640px] flex-col gap-5">
            <TaskDoneCard
              kicker={c.typedKicker}
              title={c.doneTitle}
              body={c.doneBody}
              badgeNumber="10"
              badgeName={c.badgeName}
              badgeWhere={c.badgeWhere}
            />
            <TaskDoneActions taskKey="make-a-copy" kicker={c.typedKicker} tryAgainLabel={c.tryAgain} backToDeskLabel={c.backToDesk} onTryAgain={restart} />
          </div>
        </div>
      )}

      <HelpDrawer
        open={help}
        onClose={() => setHelp(false)}
        kicker={c.lessonKicker}
        lesson={LESSONS[lang][view === "copy" || view === "done" ? 1 : 0]}
        tipLabel={c.tipLabel}
        gotItLabel={c.gotIt}
      />
      <NudgeToast text={nudge} onDismiss={dismiss} />
    </div>
  );
}
