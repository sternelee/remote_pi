"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * CodexPrompt — Codex CLI's input composer.
 *
 * The input sits on a full-width gray surface (Codex `user_message_bg`: white
 * blended at 12% over the terminal background — `var(--pi-input-bg)` on `--term-bg`
 * `var(--pi-term-bg)`). No top/bottom rules. One blank row of that surface pads above
 * and below the `›` line; the status row sits outside it.
 */
export type CodexMode = "default" | "plan";

const MODEL = "var(--pi-codex-model)"; // 38;2;246;226;183
const CWD = "var(--pi-codex-cwd)"; // 38;2;171;223;167
const PLAN = "var(--pi-purple)"; // 38;5;5 → tokyo magenta (not hot pink)
const DIM = "var(--pi-codex-dim)";
const FG = "var(--pi-term-fg)";
/** Codex `user_message_bg` for `--term-bg` var(--pi-term-bg) (white @ 12%). */
const INPUT_BG = "var(--pi-input-bg)";

export function CodexPrompt({
  value,
  defaultValue = "",
  onChange,
  onKeyDown,
  placeholder = "Use /skills to list available skills",
  mode = "default",
  model = "gpt-5.6-sol low",
  directory = "~/dev/brainless",
  showFooter = true,
  className,
  inputClassName,
}: {
  value?: string;
  defaultValue?: string;
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
  onKeyDown?: React.KeyboardEventHandler<HTMLInputElement>;
  placeholder?: string;
  mode?: CodexMode;
  model?: string;
  directory?: string;
  /**
   * Render the `model · directory` line beneath the prompt.
   *
   * pi's composer passes `false` and shows the same two facts on its input
   * group's control rail instead, so they are not stated twice.
   */
  showFooter?: boolean;
  className?: string;
  inputClassName?: string;
}) {
  const controlled = value !== undefined;
  const displayModel =
    mode === "plan" && model.includes(" low")
      ? model.replace(" low", " medium")
      : model;

  return (
    <div className={cn("min-w-0 font-mono text-[13px] leading-[1.6]", className)}>
      <div
        className="min-w-0 py-[1lh] pr-[1ch]"
        style={{ background: INPUT_BG, color: FG }}
      >
        <div className="flex min-w-0 items-center">
          <span aria-hidden className="inline-block w-[2ch] shrink-0 font-bold">
            ›
          </span>
          <input
            type="text"
            aria-label="Prompt"
            placeholder={placeholder}
            onKeyDown={onKeyDown}
            {...(controlled
              ? { value, onChange }
              : { defaultValue, onChange })}
            className={cn(
              "term-input min-w-0 flex-1 bg-transparent outline-none placeholder:text-[var(--pi-codex-dim)]",
              inputClassName,
            )}
            style={
              {
                color: FG,
                caretColor: FG,
                caretShape: "block",
              } as React.CSSProperties
            }
          />
        </div>
      </div>

      {showFooter ? (
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 pl-[2ch] text-[12px]">
          <span className="min-w-0 break-words">
            <span style={{ color: MODEL }}>{displayModel}</span>
            <span style={{ color: DIM }}> · </span>
            <span style={{ color: CWD }}>{directory}</span>
          </span>
          {mode === "plan" ? (
            <span className="ml-auto" style={{ color: PLAN }}>
              Plan mode (shift+tab to cycle)
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
