"use client";

/**
 * Model selector — the shadcn AI-Elements pattern, wired to pi's protocol.
 *
 * shadcn builds this from Dropdown Menu + Input Group: the composer is an
 * `InputGroup`, and the model and effort pickers are dropdown triggers living on
 * its bottom rail, so both read as part of the input instead of a toolbar above
 * it. Model rows are a `DropdownMenuRadioGroup` (one choice, closes on pick),
 * grouped by provider.
 *
 * pi's protocol makes this a thin projection of existing state: the catalogue is
 * `list_models`, the current model is the room meta's model, thinking levels are
 * the six the extension advertises, and choosing one sends `model_set` /
 * `thinking_set`. Nothing here invents a second source of truth.
 */

import { ChevronDown } from "lucide-react";
import { useMemo, useState } from "react";

import { cn } from "@/lib/utils";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { InputGroupButton } from "@/components/ui/input-group";
import type { ThinkingLevel, WireModel } from "@/lib/protocol/types";

const MUTED = "var(--pi-muted)";
const DIM = "var(--pi-dim)";
const FG = "var(--pi-fg)";

/** The six levels the extension advertises, in escalation order. */
export const THINKING_LEVELS: ThinkingLevel[] = [
  "off",
  "minimal",
  "low",
  "medium",
  "high",
  "xhigh",
];

const THINKING_LABELS: Record<ThinkingLevel, string> = {
  off: "off",
  minimal: "min",
  low: "low",
  medium: "medium",
  high: "high",
  xhigh: "extra high",
};

/** Distinct providers in catalogue order — the grouping of the model menu. */
export function groupModelsByProvider(
  models: WireModel[],
): { provider: string; models: WireModel[] }[] {
  const groups: { provider: string; models: WireModel[] }[] = [];
  for (const model of models) {
    const provider = model.provider || "other";
    const group = groups.find((candidate) => candidate.provider === provider);
    if (group) group.models.push(model);
    else groups.push({ provider, models: [model] });
  }
  return groups;
}

/** `reasoning · vision · Nk ctx` — the row's capability subtitle. */
function modelMeta(model: WireModel): string {
  const parts: string[] = [];
  if (model.reasoning) parts.push("reasoning");
  if (model.vision) parts.push("vision");
  if (model.context_window) parts.push(`${Math.round(model.context_window / 1000)}k ctx`);
  return parts.join(" · ");
}

export function ModelSelector({
  models,
  currentModel,
  modelName,
  thinking,
  busy,
  variant = "rail",
  onListModels,
  onPickModel,
  onPickThinking,
}: {
  models: WireModel[];
  currentModel?: WireModel;
  /** Display name when the catalogue has not answered yet. */
  modelName?: string;
  thinking?: ThinkingLevel;
  busy?: boolean;
  /**
   * `rail` is the terminal composer's control rail; `chat` is the rounded
   * chip row inside the chat composer's panel, where the pickers read as
   * labels on the input rather than as toolbar buttons.
   */
  variant?: "rail" | "chat";
  onListModels?: () => void;
  onPickModel: (model: WireModel) => void;
  onPickThinking: (level: ThinkingLevel) => void;
}) {
  const [open, setOpen] = useState<"model" | "effort" | null>(null);
  const groups = useMemo(() => groupModelsByProvider(models), [models]);

  // A text-only model has no thinking surface, so the effort menu is disabled
  // rather than silently accepting a level the Pi would ignore.
  const reasoningOff = currentModel ? !currentModel.reasoning : false;

  const modelLabel = currentModel?.name ?? modelName ?? "model";
  const chat = variant === "chat";
  const triggerClass = chat
    ? "h-8 max-w-[9.5rem] items-center rounded-full px-2 text-[12.5px] hover:bg-[color-mix(in_srgb,var(--pi-fg)_8%,transparent)]"
    : undefined;

  return (
    <>
      <DropdownMenu
        open={open === "model"}
        onOpenChange={(next) => {
          setOpen(next ? "model" : null);
          // Opening an empty catalogue asks the Pi for one; the reply fills it.
          if (next && models.length === 0) onListModels?.();
        }}
      >
        <DropdownMenuTrigger asChild>
          <InputGroupButton
            size="sm"
            disabled={busy}
            title="Model this session is using"
            className={triggerClass}
            style={{ color: MUTED }}
          >
            <span className="min-w-0 truncate" style={{ color: chat ? MUTED : FG }}>
              {modelLabel}
            </span>
            <ChevronDown aria-hidden className="h-3 w-3 shrink-0 opacity-70" />
          </InputGroupButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="min-w-[16rem]">
          {models.length === 0 ? (
            <DropdownMenuItem disabled>asking the Pi for its catalogue…</DropdownMenuItem>
          ) : (
            groups.map((group, index) => (
              <DropdownMenuGroup key={group.provider}>
                {index > 0 ? <DropdownMenuSeparator /> : null}
                <DropdownMenuLabel>{group.provider}</DropdownMenuLabel>
                <DropdownMenuRadioGroup
                  value={currentModel?.id ?? ""}
                  onValueChange={(id) => {
                    const picked = models.find((candidate) => candidate.id === id);
                    if (picked) onPickModel(picked);
                  }}
                >
                  {group.models.map((model) => {
                    const meta = modelMeta(model);
                    return (
                      <DropdownMenuRadioItem
                        key={model.id}
                        value={model.id}
                      >
                        <span className="min-w-0 truncate" style={{ color: FG }}>
                          {model.name}
                        </span>
                        {meta ? (
                          <span className="ml-auto shrink-0 pl-3 text-[11px]" style={{ color: DIM }}>
                            {meta}
                          </span>
                        ) : null}
                      </DropdownMenuRadioItem>
                    );
                  })}
                </DropdownMenuRadioGroup>
              </DropdownMenuGroup>
            ))
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <DropdownMenu
        open={open === "effort"}
        onOpenChange={(next) => setOpen(next ? "effort" : null)}
      >
        <DropdownMenuTrigger asChild>
          <InputGroupButton
            size="sm"
            disabled={busy || reasoningOff || models.length === 0}
            title={
              reasoningOff
                ? "This model has no thinking surface"
                : "Reasoning effort for the next turns"
            }
            className={triggerClass}
            style={{ color: MUTED }}
          >
            <span className="min-w-0 truncate" style={{ color: chat ? MUTED : FG }}>
              {thinking ? THINKING_LABELS[thinking] : "effort"}
            </span>
            <ChevronDown aria-hidden className="h-3 w-3 shrink-0 opacity-70" />
          </InputGroupButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="min-w-[10rem]">
          <DropdownMenuLabel>reasoning effort</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={thinking ?? ""}
            onValueChange={(level) => onPickThinking(level as ThinkingLevel)}
          >
            {THINKING_LEVELS.map((level) => (
              <DropdownMenuRadioItem key={level} value={level}>
                {THINKING_LABELS[level]}
                {level === "off" ? (
                  <DropdownMenuShortcut>fastest</DropdownMenuShortcut>
                ) : null}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
