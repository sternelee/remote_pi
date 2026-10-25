"use client";

/**
 * Chat transcript — the conversational presentation of the same timeline.
 *
 * `Transcript.tsx` renders the session the way the terminal shows it (⏺ / ⎿ /
 * ❯ glyphs, full-width prompt rows, plain scrollback). This renders the very
 * same `TimelineEntry[]` as a messenger: right-aligned user bubbles, left-aligned
 * assistant bubbles, tool calls as compact cards, events as centered dividers.
 *
 * It is a presentation choice, not a second code path through the protocol —
 * both views are fed by `lib/session/transcript.ts`, so switching never loses or
 * reorders anything, and a `question` prompt works identically in both.
 */

import { ClaudeDiff } from "@/components/brainless/claude/claude-diff";
import { Markdown } from "./Markdown";
import { QuestionPrompt } from "./QuestionPrompt";
import type { TimelineEntry, TranscriptState } from "@/lib/session/transcript";
import type { QuestionAnswer } from "@/lib/session/usePiSession";
import { useState } from "react";
import type { ReactNode } from "react";

const FG = "var(--pi-fg)";
const DIM = "var(--pi-dim)";
const MUTED = "var(--pi-muted)";
const RED = "var(--pi-red)";
const GREEN = "var(--pi-green)";
const YELLOW = "var(--pi-yellow)";
const CYAN = "var(--pi-cyan)";
const ROSE = "var(--pi-rose)";

export function ChatTranscript({
  state,
  onAnswer,
  hideToolCalls,
}: {
  state: TranscriptState;
  onAnswer: (answer: QuestionAnswer) => void;
  /** Render only prose turns, mirroring the app's "hide tool calls" setting. */
  hideToolCalls?: boolean;
}) {
  const entries = hideToolCalls
    ? state.entries.filter((entry) => entry.kind !== "tool" && entry.kind !== "diff")
    : state.entries;

  return (
    <div className="flex min-w-0 flex-col gap-3">
      {entries.map((entry) => (
        <Bubble key={entryKey(entry)} entry={entry} onAnswer={onAnswer} />
      ))}
      {state.working ? <Typing /> : null}
    </div>
  );
}

function entryKey(entry: TimelineEntry): string {
  switch (entry.kind) {
    case "user":
      return `u-${entry.id}`;
    case "agent":
      return `a-${entry.id}`;
    case "thinking":
      return `h-${entry.id}`;
    case "custom":
      return `p-${entry.id}`;
    case "tool":
      return `t-${entry.id}`;
    case "diff":
      return `d-${entry.id}`;
    case "compaction":
      return `c-${entry.id}`;
    case "error":
      return `e-${entry.id}`;
    case "event":
      return `v-${entry.id}`;
    case "question":
      return `q-${entry.id}`;
  }
}

/* ── bubbles ─────────────────────────────────────────────────────────────── */

/** The shared bubble shell: surface, radius and the tail side. */
function Bubble({
  entry,
  onAnswer,
}: {
  entry: TimelineEntry;
  onAnswer: (answer: QuestionAnswer) => void;
}) {
  switch (entry.kind) {
    case "user":
      return <UserBubble entry={entry} />;

    case "agent":
      return (
        <Turn>
          <div className="break-words" style={{ color: FG }}>
            <Markdown streaming={entry.streaming}>
              {entry.text || (entry.streaming ? "" : " ")}
            </Markdown>
          </div>
          {entry.cancelled ? (
            <Meta text="cancelled — interrupted" tone={DIM} />
          ) : entry.usage ? (
            <Meta
              text={`${entry.usage.input_tokens} in · ${entry.usage.output_tokens} out`}
              tone={DIM}
            />
          ) : null}
        </Turn>
      );

    case "thinking":
      return (
        <Turn subtle>
          <details>
            <summary
              className="cursor-pointer select-none text-[12px]"
              style={{ color: "var(--pi-think-muted)" }}
            >
              {entry.streaming ? "thinking…" : "thought process"}
            </summary>
            <div
              className="mt-1.5 whitespace-pre-wrap break-words border-l-2 pl-2.5 text-[12px] leading-[1.6]"
              style={{ borderColor: "var(--pi-border)", color: "var(--pi-think-muted)" }}
            >
              {entry.text}
            </div>
          </details>
        </Turn>
      );

    case "custom":
      if (!entry.display) return null;
      return (
        <Turn subtle>
          <div className="flex flex-col gap-1">
            <span className="text-[11px]" style={{ color: ROSE }}>
              {entry.customType || "plugin"}
            </span>
            {entry.text ? (
              <div className="whitespace-pre-wrap break-words text-[13px]" style={{ color: FG }}>
                {entry.text}
              </div>
            ) : null}
            {entry.details !== undefined ? (
              <details className="text-[11px]">
                <summary className="cursor-pointer select-none" style={{ color: DIM }}>
                  details
                </summary>
                <pre
                  className="mt-1 overflow-x-auto whitespace-pre-wrap break-words"
                  style={{ color: DIM }}
                >
                  {JSON.stringify(entry.details, null, 2)}
                </pre>
              </details>
            ) : null}
          </div>
        </Turn>
      );

    case "tool":
      return <ToolCard entry={entry} />;

    case "diff":
      return (
        <Turn subtle>
          <ClaudeDiff file={entry.file} summary={entry.summary} lines={entry.lines} />
        </Turn>
      );

    case "compaction":
      return (
        <Divider>
          <span style={{ color: MUTED }}>context compacted</span>
          <span style={{ color: DIM }}> · {entry.tokensBefore} tokens</span>
        </Divider>
      );

    case "error":
      return (
        <Turn tone={RED}>
          <div className="text-[13px]" style={{ color: RED }}>
            <span className="font-mono" style={{ fontWeight: 600 }}>
              {entry.code}
            </span>
            {entry.message ? (
              <span className="break-words" style={{ color: MUTED }}>
                {" — "}
                {entry.message}
              </span>
            ) : null}
          </div>
        </Turn>
      );

    case "event":
      return (
        <Divider>
          <span style={{ color: MUTED }}>{entry.label}</span>
          {entry.detail ? <span style={{ color: DIM }}> · {entry.detail}</span> : null}
        </Divider>
      );

    case "question":
      if (entry.answered) {
        return (
          <Divider>
            <span style={{ color: MUTED }}>{entry.title}</span>
            <span style={{ color: DIM }}>
              {" · "}
              {entry.cancelled
                ? "cancelled"
                : entry.mode === "elaborate"
                  ? "asked to elaborate"
                  : "answered"}
            </span>
            <span className="break-words" style={{ color: DIM }}>
              {" — "}
              {entry.answered}
            </span>
          </Divider>
        );
      }
      // The prompt keeps its terminal fieldset box in both views: it is a
      // decision surface, and the box is what makes it read as modal.
      return (
        <div className="min-w-0">
          <QuestionPrompt
            requestId={entry.id}
            flowId={entry.flowId}
            title={entry.title}
            body={entry.body}
            questions={entry.questions}
            onAnswer={onAnswer}
          />
        </div>
      );
  }
}

function UserBubble({ entry }: { entry: Extract<TimelineEntry, { kind: "user" }> }) {
  return (
    <div className="flex min-w-0 flex-col items-end gap-1">
      <div
        className="max-w-[85%] min-w-0 px-3.5 py-2.5 text-[15px] leading-[1.55] break-words"
        style={{
          background: "var(--pi-user-bg)",
          color: "var(--pi-user-fg)",
          borderRadius: "14px 14px 3px 14px",
        }}
      >
        {entry.text}
        {entry.status === "pending" ? (
          <span style={{ color: MUTED }}> · sending…</span>
        ) : null}
        {entry.status === "failed" ? <span style={{ color: RED }}> · not delivered</span> : null}
        {entry.steering ? (
          <span style={{ color: entry.steerConsumed ? CYAN : YELLOW }}>
            {" "}
            {entry.steerConsumed ? "· steered" : "· steering…"}
          </span>
        ) : null}
      </div>
      {entry.images?.length ? (
        <div className="flex max-w-[85%] flex-wrap justify-end gap-2">
          {entry.images.map((image, index) => {
            const src = `data:${image.mime};base64,${image.data}`;
            return (
              <a
                key={`${entry.id}-img-${index}`}
                href={src}
                target="_blank"
                rel="noreferrer"
                title="Open attachment"
                className="block overflow-hidden border"
                style={{ borderColor: "var(--pi-border)", borderRadius: 10 }}
              >
                <img
                  src={src}
                  alt={`attachment ${index + 1}`}
                  className="block max-h-32 max-w-[12rem] object-contain"
                />
              </a>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

/** One assistant-side surface. `subtle` drops the shell for secondary rows. */
function Turn({
  subtle,
  tone,
  children,
}: {
  subtle?: boolean;
  tone?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-0 justify-start">
      <div
        className={
          subtle
            ? "max-w-[92%] min-w-0 px-1 py-0.5 text-[13px] leading-[1.55]"
            : "max-w-[92%] min-w-0 px-3.5 py-2.5 text-[15px] leading-[1.55]"
        }
        style={{
          background: subtle ? "transparent" : "var(--pi-surface)",
          border: subtle ? "none" : `1px solid ${tone ?? "var(--pi-border)"}`,
          borderRadius: "14px 14px 14px 3px",
        }}
      >
        {children}
      </div>
    </div>
  );
}

function Meta({ text, tone }: { text: string; tone: string }) {
  return (
    <div className="mt-1 font-mono text-[11px]" style={{ color: tone }}>
      {text}
    </div>
  );
}

/* ── tool card ───────────────────────────────────────────────────────────── */

const TOOL_TONE: Record<"success" | "error" | "pending", string> = {
  success: GREEN,
  error: RED,
  pending: YELLOW,
};

function ToolCard({ entry }: { entry: Extract<TimelineEntry, { kind: "tool" }> }) {
  const [open, setOpen] = useState(entry.status === "error");
  const expandable = Boolean(entry.output && entry.output.trim());

  return (
    <div className="flex min-w-0 justify-start">
      <div
        className="w-full max-w-[92%] min-w-0 overflow-hidden font-mono text-[12px]"
        style={{
          background: "var(--pi-surface)",
          border: "1px solid var(--pi-border)",
          borderRadius: 12,
        }}
      >
        <button
          type="button"
          onClick={() => expandable && setOpen((v) => !v)}
          aria-expanded={expandable ? open : undefined}
          className="flex w-full min-w-0 items-baseline gap-2 px-2.5 py-1.5 text-left"
          style={{ cursor: expandable ? "pointer" : "default" }}
        >
          <span aria-hidden className="shrink-0" style={{ color: TOOL_TONE[entry.status] }}>
            ●
          </span>
          <span className="shrink-0" style={{ color: FG }}>
            {entry.tool}
          </span>
          {entry.arg ? (
            <span
              className="min-w-0 truncate"
              style={{ color: CYAN, fontFamily: "var(--font-mono)" }}
              title={entry.arg}
            >
              {entry.arg}
            </span>
          ) : null}
          <span className="ml-auto shrink-0 pl-2" style={{ color: DIM }}>
            {entry.status === "pending" ? "running" : expandable ? (open ? "hide" : "show") : ""}
          </span>
        </button>
        {open && expandable ? (
          <pre
            className="max-h-64 overflow-auto border-t px-2.5 py-1.5 whitespace-pre-wrap break-words"
            style={{
              borderColor: "var(--pi-border-soft)",
              background: "var(--pi-popover)",
              color: entry.status === "error" ? RED : MUTED,
              fontFamily: "var(--font-mono)",
            }}
          >
            {entry.output}
          </pre>
        ) : null}
      </div>
    </div>
  );
}

/* ── small pieces ────────────────────────────────────────────────────────── */

function Divider({ children }: { children: ReactNode }) {
  return (
    <div
      className="flex min-w-0 flex-wrap items-baseline justify-center gap-x-1 py-0.5 text-center text-[11px]"
      style={{ color: DIM }}
    >
      {children}
    </div>
  );
}

/**
 * The three-dot "agent is working" pill. Motion lives in `globals.css` under
 * `.pi-chat-dots` so the reduced-motion rule can switch it off.
 */
function Typing() {
  return (
    <div className="flex min-w-0 justify-start" role="status" aria-label="pi is working">
      <div
        className="px-3 py-2"
        style={{
          background: "var(--pi-surface)",
          border: "1px solid var(--pi-border)",
          borderRadius: "14px 14px 14px 3px",
        }}
      >
        <span className="pi-chat-dots" aria-hidden>
          <span />
          <span />
          <span />
        </span>
      </div>
    </div>
  );
}
