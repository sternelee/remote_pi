import type { ViewStyle } from "@/lib/storage/store";

/**
 * The transcript presentations, in switch order.
 *
 * Both the session header and the settings panel render this list, so the two
 * switches can never drift apart (labels, order, or hints). Which view is
 * active lives in `Settings.view_style`.
 */
export const VIEW_STYLES: { value: ViewStyle; label: string; hint: string }[] = [
  { value: "terminal", label: "terminal", hint: "the agent's own scrollback" },
  { value: "chat", label: "chat", hint: "messenger bubbles" },
];

/**
 * Chat prose scale, mirroring ovis's Settings → Chat font size. Only the prose
 * (bubbles, answers) scales; code, tool cards and paths keep their size, so a
 * command never becomes hard to read.
 */
export const CHAT_SCALES: { value: number; label: string }[] = [
  { value: 0.9, label: "small" },
  { value: 1, label: "default" },
  { value: 1.15, label: "large" },
  { value: 1.3, label: "x-large" },
];
