import type { CSSProperties, ReactNode } from "react";
import type { SkillTag } from "@/lib/lessons/skills";

/**
 * A tiny drawing of the real screen each topic practices: an inbox, a
 * spreadsheet with one cell picked, the top of a W-4. One palette: navy
 * lines, grey filler, and gold on the one thing that matters.
 */
const NAVY = "#14294d";
const GREY = "#c4c9ce";
const RULE = "#dadce0";
const GOLD = "#f5c542";
const GOLD_TINT = "#fdf3d4";

const bar = (width: number | string, color = GREY, height = 4): CSSProperties => ({ height, width, background: color, borderRadius: 2, flex: "none" });
const dot = (size: number, color: string): CSSProperties => ({ width: size, height: size, borderRadius: "50%", background: color, flex: "none" });

function Frame({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <div
      aria-hidden
      className="flex h-[68px] w-[96px] shrink-0 flex-col overflow-hidden rounded-md bg-white"
      style={{ border: `1.5px solid ${NAVY}`, ...style }}
    >
      {children}
    </div>
  );
}

const SCREENS: Record<SkillTag, () => ReactNode> = {
  accounts: () => (
    <Frame style={{ padding: "10px 9px", gap: 6 }}>
      <span style={bar(40, NAVY, 5)} />
      <span className="flex items-center gap-[3px] rounded-[3px] pl-1" style={{ height: 14, border: `1.5px solid ${GREY}` }}>
        {[0, 1, 2, 3].map((i) => <span key={i} style={dot(4, NAVY)} />)}
      </span>
      <span style={{ ...bar(44, GOLD, 12), borderRadius: 3 }} />
    </Frame>
  ),
  email: () => (
    <Frame>
      <span className="flex items-center gap-[5px] px-2 py-[7px]" style={{ background: GOLD_TINT, borderBottom: "1px solid #e6dcc7" }}>
        <span style={dot(7, GOLD)} />
        <span style={{ ...bar("100%", NAVY, 5), flex: 1 }} />
      </span>
      <span className="flex items-center gap-[5px] px-2 py-[7px]" style={{ borderBottom: "1px solid #eef0f2" }}>
        <span style={{ width: 7, flex: "none" }} />
        <span style={{ ...bar("100%", GREY, 5), flex: 1 }} />
      </span>
      <span className="flex items-center gap-[5px] px-2 py-[7px]">
        <span style={{ width: 7, flex: "none" }} />
        <span style={bar(50, GREY, 5)} />
      </span>
    </Frame>
  ),
  files: () => (
    <Frame style={{ padding: 8, gap: 5 }}>
      <span className="flex items-center gap-[5px]">
        <span style={{ width: 12, height: 9, border: `1.5px solid ${NAVY}`, borderRadius: 2, flex: "none" }} />
        <span style={bar(40)} />
      </span>
      <span className="-mx-[3px] flex items-center gap-[5px] rounded-[3px] px-[3px] py-0.5" style={{ background: GOLD_TINT }}>
        <span style={{ width: 10, height: 12, border: `1.5px solid ${NAVY}`, borderRadius: 1, flex: "none" }} />
        <span style={bar(50, NAVY, 5)} />
      </span>
      <span className="flex items-center gap-[5px]">
        <span style={{ width: 10, height: 12, border: `1.5px solid ${GREY}`, borderRadius: 1, flex: "none" }} />
        <span style={bar(34)} />
      </span>
    </Frame>
  ),
  forms: () => (
    <Frame style={{ padding: "8px 9px", gap: 5 }}>
      <span className="flex items-center justify-between">
        <span className="text-[10px] leading-none font-extrabold" style={{ color: NAVY }}>W-4</span>
        <span style={bar(36)} />
      </span>
      <span style={{ height: 1.5, background: NAVY }} />
      <span className="flex gap-1">
        <span className="flex-1 rounded-sm" style={{ height: 10, border: `1.5px solid ${GREY}` }} />
        <span className="flex-1 rounded-sm" style={{ height: 10, border: `1.5px solid ${GREY}` }} />
      </span>
      <span style={{ height: 10, width: 60, borderBottom: `2px solid ${GOLD}` }} />
    </Frame>
  ),
  spreadsheets: () => (
    <Frame style={{ display: "grid", gridTemplateColumns: "14px repeat(3, minmax(0, 1fr))", gridTemplateRows: "repeat(4, minmax(0, 1fr))" }}>
      {Array.from({ length: 16 }, (_, i) => {
        const row = Math.floor(i / 4);
        const col = i % 4;
        const picked = row === 2 && col === 2;
        return (
          <span
            key={i}
            style={{
              background: picked ? GOLD_TINT : row === 0 || col === 0 ? "#eef0f2" : undefined,
              border: picked ? `2px solid ${NAVY}` : undefined,
              borderRight: picked || col === 3 ? undefined : `1px solid ${RULE}`,
              borderBottom: picked || row === 3 ? undefined : `1px solid ${RULE}`,
            }}
          />
        );
      })}
    </Frame>
  ),
  documents: () => (
    <Frame style={{ padding: "9px 12px", gap: 5 }}>
      <span style={bar(44, NAVY, 6)} />
      <span style={bar("100%")} />
      <span style={bar("100%")} />
      <span style={bar(50, GOLD)} />
      <span style={bar(40)} />
    </Frame>
  ),
  scheduling: () => (
    <Frame>
      <span style={{ height: 12, background: NAVY, flex: "none" }} />
      <span className="grid flex-1 grid-cols-5">
        {[null, { top: 8, h: 14, c: "#dfe6f1" }, { top: 20, h: 20, c: GOLD }, null, { top: 4, h: 12, c: "#dfe6f1" }].map((block, i) => (
          <span key={i} className="relative" style={{ borderRight: i < 4 ? "1px solid #eef0f2" : undefined }}>
            {block && <span className="absolute right-0.5 left-0.5 rounded-sm" style={{ top: block.top, height: block.h, background: block.c }} />}
          </span>
        ))}
      </span>
    </Frame>
  ),
  "calls-meetings": () => (
    <Frame style={{ padding: 6, gap: 4, background: "#eef0f2" }}>
      <span className="grid flex-1 grid-cols-2 gap-1">
        <span className="flex items-center justify-center rounded-[3px] bg-white"><span style={dot(14, GREY)} /></span>
        <span className="flex items-center justify-center rounded-[3px] bg-white" style={{ outline: `2px solid ${GOLD}`, outlineOffset: -2 }}><span style={dot(14, NAVY)} /></span>
      </span>
      <span className="flex justify-center gap-1.5">
        <span style={dot(8, NAVY)} />
        <span style={dot(8, NAVY)} />
        <span style={{ ...bar(16, GOLD, 8), borderRadius: 4 }} />
      </span>
    </Frame>
  ),
  "job-search": () => (
    <Frame style={{ padding: 9, gap: 5 }}>
      <span className="text-[9px] leading-none font-extrabold tracking-[0.04em]" style={{ color: NAVY }}>NOW HIRING</span>
      <span style={bar("100%")} />
      <span style={bar(52)} />
      <span className="self-start rounded-[3px] px-1.5 py-[3px] text-[8px] leading-none font-extrabold" style={{ background: GOLD, color: NAVY }}>APPLY</span>
    </Frame>
  ),
  "workplace-systems": () => (
    <Frame>
      <span className="flex items-center gap-[3px] px-1.5 py-[5px]" style={{ background: "#eef0f2", borderBottom: `1px solid ${RULE}` }}>
        <span style={dot(4, "#9aa0a6")} />
        <span style={dot(4, "#9aa0a6")} />
        <span className="ml-1 flex-1 rounded-[3px] bg-white" style={{ height: 6 }} />
      </span>
      <span className="flex flex-1">
        <span style={{ width: 22, background: NAVY }} />
        <span className="flex flex-1 flex-col gap-1 p-1.5">
          <span style={bar(36, NAVY, 5)} />
          <span style={bar(30, GOLD, 12)} />
        </span>
      </span>
    </Frame>
  ),
};

export function TopicScreen({ skill }: { skill: SkillTag }) {
  return SCREENS[skill]();
}
