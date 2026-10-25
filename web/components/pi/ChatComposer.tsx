"use client";

/**
 * Chat composer — the ChatGPT-shaped input for the chat view.
 *
 * The terminal view keeps `Composer` on purpose: its prompt is a full-width
 * Codex block with 1ch glyph gutters, which is what a terminal looks like. A
 * chat view needs the opposite — one rounded panel that contains the message
 * field, the model/effort pickers and the send control, so the focus ring wraps
 * the whole input rather than just a text line.
 *
 * Behaviour is identical to `Composer` because both emit through the same
 * session callbacks: Enter sends (or steers mid-turn), Escape interrupts,
 * IME composition is respected, attachments are downscaled on-device, and a
 * `set_editor_text` push replaces the draft. The pickers reuse `ModelSelector`,
 * so there is one projection of `list_models` / `thinking_set`, not two.
 */

import { ArrowUp, Mic, Paperclip, Square, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { ModelSelector } from "@/components/pi/ModelSelector";
import type {
  ActionName,
  ThinkingLevel,
  WireCommand,
  WireImage,
  WireModel,
} from "@/lib/protocol/types";
import { useVoiceInput } from "@/lib/session/voice";
import { commandQueryFor, compressToWireImage, filterCommands } from "./Composer";

const MUTED = "var(--pi-muted)";
const DIM = "var(--pi-dim)";
const FG = "var(--pi-fg)";
const ROSE = "var(--pi-rose)";
const RED = "var(--pi-red)";
const YELLOW = "var(--pi-yellow)";
const CYAN = "var(--pi-cyan)";

/** Textarea grows with the draft, then scrolls — same ceiling as ChatGPT. */
const MAX_TEXTAREA_PX = 200;

export function ChatComposer({
  disabled,
  working,
  model,
  currentModel,
  directory,
  queuedText,
  editorText,
  voiceNoticeAck,
  onAckVoiceNotice,
  commands,
  onListCommands,
  models,
  thinking,
  busyAction,
  onListModels,
  onPickModel,
  onPickThinking,
  onSend,
  onInterrupt,
  onQueue,
}: {
  disabled?: boolean;
  working?: boolean;
  model?: string;
  currentModel?: WireModel;
  directory: string;
  queuedText?: string;
  editorText?: { text: string; seq: number };
  voiceNoticeAck?: boolean;
  onAckVoiceNotice?: () => void;
  commands?: WireCommand[];
  onListCommands?: () => void;
  models?: WireModel[];
  thinking?: ThinkingLevel;
  busyAction?: ActionName;
  onListModels?: () => void;
  onPickModel?: (model: WireModel) => void;
  onPickThinking?: (level: ThinkingLevel) => void;
  onSend: (text: string, images?: WireImage[]) => void;
  onInterrupt: () => void;
  onQueue: (text: string) => void;
}) {
  const [draft, setDraft] = useState("");
  const [images, setImages] = useState<WireImage[]>([]);
  const [busy, setBusy] = useState(false);
  const [attachError, setAttachError] = useState<string | null>(null);
  const [voiceNotice, setVoiceNotice] = useState(false);
  const [commandIndex, setCommandIndex] = useState(0);
  const [focused, setFocused] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const textRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (editorText) setDraft(editorText.text);
  }, [editorText?.seq]);

  // Grow to fit, then cap. `height: auto` first so the measurement includes
  // shrinking as well as growing.
  useEffect(() => {
    const el = textRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, MAX_TEXTAREA_PX)}px`;
  }, [draft]);

  const commandQuery = commandQueryFor(draft);
  const commandMatches = filterCommands(commands ?? [], commandQuery);
  const commandOpen = commandQuery !== null && commandMatches.length > 0;
  const selectedCommand = commandOpen
    ? commandMatches[Math.min(commandIndex, commandMatches.length - 1)]
    : undefined;

  function insertCommand(name: string) {
    setDraft(`/${name} `);
    setCommandIndex(0);
    textRef.current?.focus();
  }

  const voice = useVoiceInput((text) => {
    setDraft((prev) => (prev ? `${prev} ${text}` : text));
  });

  function toggleVoice() {
    if (!voiceNoticeAck) {
      setVoiceNotice(true);
      return;
    }
    if (voice.listening) voice.stop();
    else voice.start();
  }

  function ackVoiceAndStart() {
    onAckVoiceNotice?.();
    setVoiceNotice(false);
    voice.start();
  }

  const visionBlocked = !!currentModel && !currentModel.vision;
  const canSend = (draft.trim().length > 0 || images.length > 0) && !disabled;

  function submit() {
    const text = draft.trim();
    if ((!text && images.length === 0) || disabled) return;
    setDraft("");
    setImages([]);
    onSend(text, images.length ? images : undefined);
  }

  async function attach(files: FileList | null) {
    if (!files?.length || visionBlocked) return;
    setAttachError(null);
    setBusy(true);
    try {
      const [file] = Array.from(files);
      setImages([await compressToWireImage(file)]);
    } catch (err) {
      setAttachError(err instanceof Error ? err.message : "could not read that image");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div data-slot="chat-composer" className="flex min-w-0 flex-col gap-1.5">
      {images.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          {images.map((image) => (
            <span
              key={image.data.slice(0, 24)}
              className="relative flex items-center gap-2 rounded-xl border py-1 pr-2 pl-1 text-[11px]"
              style={{ borderColor: "var(--pi-border)", color: MUTED }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`data:${image.mime};base64,${image.data}`}
                alt="attachment"
                className="h-8 w-8 rounded-lg object-cover"
              />
              <span>{Math.round((image.data.length * 3) / 4 / 1024)} KB</span>
              <button
                type="button"
                onClick={() => setImages([])}
                className="cursor-pointer rounded-full p-0.5"
                style={{ color: DIM }}
                aria-label="Remove attachment"
              >
                <X aria-hidden className="h-3 w-3" />
              </button>
            </span>
          ))}
          <span className="text-[11px]" style={{ color: DIM }}>
            one image per message
          </span>
        </div>
      ) : null}

      {commandOpen ? (
        <div
          role="listbox"
          aria-label="Commands"
          className="flex max-h-44 flex-col overflow-y-auto rounded-2xl border p-1 text-[13px]"
          style={{ borderColor: "var(--pi-border)", background: "var(--pi-popover)" }}
        >
          {commandMatches.map((command) => (
            <button
              key={command.name}
              type="button"
              role="option"
              aria-selected={command === selectedCommand}
              onMouseDown={(event) => {
                event.preventDefault();
                insertCommand(command.name);
              }}
              className="flex items-baseline gap-2 rounded-xl px-2.5 py-1.5 text-left"
              style={{
                background:
                  command === selectedCommand
                    ? "color-mix(in srgb, var(--pi-fg) 8%, transparent)"
                    : "transparent",
                color: command === selectedCommand ? FG : MUTED,
              }}
            >
              <span style={{ color: ROSE }}>/{command.name}</span>
              <span className="truncate text-[12px]" style={{ color: DIM }}>
                {command.source}
                {command.description ? ` · ${command.description}` : ""}
              </span>
            </button>
          ))}
        </div>
      ) : null}

      {queuedText ? (
        <button
          type="button"
          onClick={() => {
            setDraft(queuedText);
            onQueue("");
            textRef.current?.focus();
          }}
          className="flex min-w-0 items-center gap-2 self-start rounded-full border px-3 py-1 text-[11px]"
          style={{ borderColor: "var(--pi-border)", color: YELLOW }}
          title="Pull this queued draft back into the composer"
        >
          <span className="truncate">queued: {queuedText}</span>
          <span style={{ color: DIM }}>edit</span>
        </button>
      ) : null}

      {/* One panel owns the field and everything that acts on it. The border
          brightens on focus instead of drawing a second ring inside it. */}
      <div
        data-slot="chat-composer-panel"
        data-focused={focused ? "" : undefined}
        className="flex min-w-0 flex-col rounded-[26px] border px-2.5 py-2 transition-colors"
        style={{
          borderColor: focused ? "var(--pi-border-strong)" : "var(--pi-border)",
          background: "var(--pi-surface)",
        }}
      >
        <textarea
          ref={textRef}
          rows={1}
          value={draft}
          aria-label="Message"
          disabled={disabled}
          placeholder={disabled ? "Connect a Pi to start typing…" : "Ask pi…"}
          onChange={(event) => {
            setDraft(event.target.value);
            setCommandIndex(0);
            if (event.target.value.startsWith("/") && (commands ?? []).length === 0) {
              onListCommands?.();
            }
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (commandOpen && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
              event.preventDefault();
              const delta = event.key === "ArrowDown" ? 1 : -1;
              setCommandIndex((current) => {
                const count = commandMatches.length;
                return count === 0 ? 0 : (current + delta + count) % count;
              });
              return;
            }
            if (commandOpen && (event.key === "Tab" || event.key === "Enter")) {
              event.preventDefault();
              if (selectedCommand) insertCommand(selectedCommand.name);
              return;
            }
            // Shift+Enter is a newline, matching every chat composer; plain
            // Enter sends unless an IME is composing.
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              submit();
            }
          }}
          className="max-h-[200px] min-w-0 resize-none bg-transparent px-1.5 py-1 text-[15px] leading-[1.55] outline-none placeholder:text-[var(--pi-dim)]"
          style={{ color: FG, caretColor: ROSE }}
        />

        <div className="mt-1 flex min-w-0 items-center gap-1">
          <IconButton
            label={visionBlocked ? "The current model cannot see images" : "Attach an image"}
            disabled={disabled || busy || visionBlocked}
            onClick={() => fileRef.current?.click()}
          >
            <Paperclip aria-hidden className="h-[18px] w-[18px]" />
          </IconButton>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => void attach(event.target.files)}
          />

          {voice.supported ? (
            <IconButton
              label={voice.listening ? "Stop dictation" : "Dictate a message"}
              disabled={disabled}
              active={voice.listening}
              onClick={toggleVoice}
            >
              <Mic aria-hidden className="h-[18px] w-[18px]" />
            </IconButton>
          ) : null}

          {/* Pickers sit on the field's own floor, left of the send button —
              the ChatGPT arrangement. Both are `ModelSelector`, the same
              component the terminal rail uses. */}
          {onPickModel ? (
            <div className="ml-1 flex min-w-0 items-center gap-0.5">
              <ModelSelector
                models={models ?? []}
                currentModel={currentModel}
                modelName={model}
                thinking={thinking}
                busy={busyAction === "model_set" || busyAction === "thinking_set"}
                onListModels={onListModels}
                onPickModel={onPickModel}
                onPickThinking={(level) => onPickThinking?.(level)}
                variant="chat"
              />
            </div>
          ) : (
            <span className="ml-1 truncate text-[12px]" style={{ color: MUTED }}>
              {model ?? "pi"}
            </span>
          )}

          <span className="ml-auto flex items-center gap-1">
            {working ? (
              <button
                type="button"
                onClick={() => onQueue(draft)}
                disabled={!draft.trim()}
                className="hidden cursor-pointer rounded-full px-2 py-1 text-[12px] disabled:cursor-default disabled:opacity-40 sm:block"
                style={{ color: MUTED }}
                title="Hold this draft on the Pi and send it when the current turn ends"
              >
                queue
              </button>
            ) : null}
            {working ? (
              <button
                type="button"
                onClick={onInterrupt}
                disabled={disabled}
                aria-label="Stop the running turn"
                title="Stop the running turn"
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full disabled:cursor-default disabled:opacity-40"
                style={{ background: "var(--pi-fg)", color: "var(--pi-bg)" }}
              >
                <Square aria-hidden className="h-3.5 w-3.5 fill-current" />
              </button>
            ) : (
              <button
                type="button"
                onClick={submit}
                disabled={!canSend}
                aria-label="Send message"
                title="Send message"
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition-opacity disabled:cursor-default disabled:opacity-30"
                style={{ background: "var(--pi-fg)", color: "var(--pi-bg)" }}
              >
                <ArrowUp aria-hidden className="h-[18px] w-[18px]" />
              </button>
            )}
          </span>
        </div>
      </div>

      <div className="flex min-w-0 items-center gap-2 px-1 text-[11px]" style={{ color: DIM }}>
        <span className="hidden truncate sm:inline" title={directory}>
          {directory}
        </span>
        <span className="ml-auto shrink-0">
          {working ? "enter steers · shift+enter newline" : "enter sends · shift+enter newline"}
        </span>
      </div>

      {attachError ? (
        <p className="px-1 text-[11px]" style={{ color: RED }}>
          {attachError}
        </p>
      ) : null}
      {voice.listening && voice.interim ? (
        <p className="px-1 text-[11px]" style={{ color: CYAN }}>
          {voice.interim}
        </p>
      ) : null}
      {voice.error ? (
        <p className="px-1 text-[11px]" style={{ color: RED }}>
          voice: {voice.error}
        </p>
      ) : null}
      {voiceNotice ? (
        <p
          className="flex flex-wrap items-center gap-2 px-1 text-[11px]"
          style={{ color: MUTED }}
        >
          <span>Voice uses your browser&apos;s speech service — audio may leave this device.</span>
          <button
            type="button"
            onClick={ackVoiceAndStart}
            className="cursor-pointer rounded-full px-2 py-0.5"
            style={{ color: ROSE, background: "color-mix(in srgb, var(--pi-fg) 8%, transparent)" }}
          >
            got it
          </button>
        </p>
      ) : null}
    </div>
  );
}

/** Round icon affordance on the composer's action row. */
function IconButton({
  label,
  disabled,
  active,
  onClick,
  children,
}: {
  label: string;
  disabled?: boolean;
  active?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors disabled:cursor-default disabled:opacity-40"
      style={{
        color: active ? RED : MUTED,
        background: active
          ? "color-mix(in srgb, var(--pi-red) 14%, transparent)"
          : "transparent",
      }}
    >
      {children}
    </button>
  );
}
