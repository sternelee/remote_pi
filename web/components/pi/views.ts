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
