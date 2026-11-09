"use client";

import { useState } from "react";

import { isValidRelayUrl } from "@/lib/pairing/qr";
import type { ThemeMode } from "@/lib/theme";
import type { ViewStyle } from "@/lib/storage/store";
import { VIEW_STYLES, CHAT_SCALES } from "./views";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/**
 * Settings surface, opened from the status rail.
 *
 * Deliberately a dialog rather than a route: the app has no settings page in
 * the web client, and everything here is a small, rarely-touched toggle.
 * Presentational (props in, callbacks out) so it can be render-tested without a
 * live session.
 */

const FG = "var(--pi-fg)";
const MUTED = "var(--pi-muted)";
const DIM = "var(--pi-dim)";
const ROSE = "var(--pi-rose)";
const RED = "var(--pi-red)";

const THEMES: { value: ThemeMode; label: string }[] = [
  { value: "system", label: "system" },
  { value: "light", label: "light" },
  { value: "dark", label: "dark" },
];

function shorten(value: string, chars = 20): string {
  return value.length > chars ? `${value.slice(0, chars)}…` : value;
}

export function SettingsPanel({
  open,
  onOpenChange,
  relayUrl,
  onSaveRelayUrl,
  theme,
  onSetTheme,
  viewStyle,
  onSetViewStyle,
  chatScale,
  onSetChatScale,
  hideToolCalls,
  onToggleHideToolCalls,
  notifyOnFinish,
  onToggleNotify,
  notificationPermission,
  voiceNoticeAck,
  onAckVoiceNotice,
  devicePubkey,
  onBuildShareLink,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  relayUrl: string;
  onSaveRelayUrl: (url: string) => void;
  theme: ThemeMode;
  onSetTheme: (theme: ThemeMode) => void;
  viewStyle: ViewStyle;
  onSetViewStyle: (style: ViewStyle) => void;
  chatScale: number;
  onSetChatScale: (scale: number) => void;
  hideToolCalls: boolean;
  onToggleHideToolCalls: () => void;
  notifyOnFinish: boolean;
  onToggleNotify: () => void;
  notificationPermission: NotificationPermission | "unsupported";
  voiceNoticeAck: boolean;
  onAckVoiceNotice: () => void;
  devicePubkey?: string;
  /** Builds the `#/share=…` link for this device, or undefined pre-boot. */
  onBuildShareLink?: () => string | undefined;
}) {
  const [draft, setDraft] = useState(relayUrl);
  const [error, setError] = useState<string | null>(null);
  const [shareLink, setShareLink] = useState<string | null>(null);
  const [shareCopied, setShareCopied] = useState(false);

  function saveRelay() {
    const next = draft.trim();
    if (!isValidRelayUrl(next)) {
      setError("Enter an http(s) or ws(s) relay URL.");
      return;
    }
    setError(null);
    onSaveRelayUrl(next);
  }

  async function share() {
    setShareCopied(false);
    const link = onBuildShareLink?.();
    setShareLink(link ?? null);
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setShareCopied(true);
    } catch {
      // Clipboard can be denied (e.g. a non-secure context); the link stays
      // on screen below for a manual long-press copy.
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md font-mono text-[13px]">
        <DialogHeader>
          <DialogTitle className="font-mono text-[13px]" style={{ color: FG }}>
            Settings
          </DialogTitle>
          <DialogDescription className="sr-only">
            Relay URL, transcript preferences and device key.
          </DialogDescription>
        </DialogHeader>

        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            <span style={{ color: MUTED }}>Appearance</span>
            <div className="flex items-baseline gap-2" role="radiogroup" aria-label="Theme">
              {THEMES.map((option) => {
                const selected = option.value === theme;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => onSetTheme(option.value)}
                    className="border px-2 py-0.5 text-[11px]"
                    style={{ borderColor: selected ? ROSE : DIM, color: selected ? FG : MUTED }}
                  >
                    {selected ? "❯ " : ""}
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <span style={{ color: MUTED }}>Transcript</span>
            <div className="flex items-baseline gap-2" role="radiogroup" aria-label="Transcript view">
              {VIEW_STYLES.map((option) => {
                const selected = option.value === viewStyle;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => onSetViewStyle(option.value)}
                    title={option.hint}
                    className="border px-2 py-0.5 text-[11px]"
                    style={{ borderColor: selected ? ROSE : DIM, color: selected ? FG : MUTED }}
                  >
                    {selected ? "❯ " : ""}
                    {option.label}
                  </button>
                );
              })}
            </div>
            <span className="text-[11px] break-words" style={{ color: DIM }}>
              Both views show the same transcript — only the presentation changes, and
              a prompt stays answerable in either.
            </span>
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <span style={{ color: MUTED }}>Chat text size</span>
            <div className="flex flex-wrap items-baseline gap-2" role="radiogroup" aria-label="Chat text size">
              {CHAT_SCALES.map((option) => {
                const selected = option.value === chatScale;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => onSetChatScale(option.value)}
                    className="border px-2 py-0.5 text-[11px]"
                    style={{ borderColor: selected ? ROSE : DIM, color: selected ? FG : MUTED }}
                  >
                    {selected ? "❯ " : ""}
                    {option.label}
                  </button>
                );
              })}
            </div>
            <span className="text-[11px] break-words" style={{ color: DIM }}>
              Scales the chat prose only; code and tool cards keep their size.
            </span>
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <span style={{ color: MUTED }}>Relay</span>
            <div className="flex min-w-0 items-baseline gap-2">
              <input
                aria-label="Relay URL"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    saveRelay();
                  }
                }}
                className="term-input min-w-0 flex-1 border px-2 py-0.5 text-[12px]"
                style={{ borderColor: DIM, color: FG }}
              />
              <button
                type="button"
                onClick={saveRelay}
                className="shrink-0 underline-offset-2 hover:underline"
                style={{ color: ROSE }}
              >
                save
              </button>
            </div>
            {error ? (
              <span className="text-[11px]" style={{ color: RED }}>
                {error}
              </span>
            ) : null}
          </div>

          <button
            type="button"
            onClick={onToggleHideToolCalls}
            aria-pressed={hideToolCalls}
            className="w-fit text-left underline-offset-2 hover:underline"
            style={{ color: FG }}
            title="Collapse tool calls and diffs out of the scrollback"
          >
            hide tool calls: {hideToolCalls ? "on" : "off"}
          </button>

          <div className="flex min-w-0 flex-col gap-1">
            <span style={{ color: MUTED }}>Notifications</span>
            <span className="text-[11px] break-words" style={{ color: DIM }}>
              A browser notification when a turn finishes or the Pi asks something while this
              tab is in the background. Only works while the page is open — there is no push
              server behind it.
            </span>
            <button
              type="button"
              onClick={onToggleNotify}
              aria-pressed={notifyOnFinish}
              disabled={notificationPermission === "unsupported"}
              className="w-fit text-left underline-offset-2 hover:underline disabled:no-underline disabled:opacity-60"
              style={{ color: FG }}
            >
              notify on finish: {notifyOnFinish ? "on" : "off"}
            </button>
            {notificationPermission === "denied" ? (
              <span className="text-[11px] break-words" style={{ color: RED }}>
                Blocked by the browser. Allow notifications for this site in your browser
                settings, then reload.
              </span>
            ) : null}
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <span style={{ color: MUTED }}>Voice</span>
            <span className="text-[11px] break-words" style={{ color: DIM }}>
              Voice input uses your browser&apos;s speech service — audio may leave this device.
            </span>
            <button
              type="button"
              onClick={onAckVoiceNotice}
              disabled={voiceNoticeAck}
              className="w-fit text-left underline-offset-2 hover:underline disabled:no-underline disabled:opacity-60"
              style={{ color: voiceNoticeAck ? DIM : FG }}
            >
              {voiceNoticeAck ? "noted" : "got it"}
            </button>
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <span style={{ color: MUTED }}>Device key</span>
            <span className="break-words select-all text-[11px]" style={{ color: DIM }}>
              {devicePubkey ? shorten(devicePubkey) : "—"}
            </span>
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <span style={{ color: MUTED }}>Share access</span>
            <span className="text-[11px] break-words" style={{ color: DIM }}>
              Copy a link that installs this device&apos;s identity — its key and pairings — on
              another phone, so it can use the same sessions. The secret lives in the URL
              fragment and never reaches the server, but anyone who gets the link becomes this
              device.
            </span>
            <button
              type="button"
              onClick={() => void share()}
              className="w-fit text-left underline-offset-2 hover:underline"
              style={{ color: FG }}
            >
              share this device
            </button>
            {shareLink && !shareCopied ? (
              <span
                className="break-all select-all text-[11px]"
                style={{ color: DIM }}
                title="Long-press to copy if the clipboard was denied"
              >
                {shareLink}
              </span>
            ) : null}
            {shareCopied ? (
              <span className="text-[11px]" style={{ color: ROSE }}>
                link copied — paste it in a browser on the other phone
              </span>
            ) : null}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
