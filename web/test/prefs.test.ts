/**
 * Preference hydration/mapping — the pure half of the settings store.
 *
 * The store itself needs IndexedDB (absent under Node), so these cover the
 * helpers that translate persisted `Settings` to/from the camelCase `prefs`
 * object the session exposes.
 */

import { describe, expect, it } from "vitest";

import { prefsFrom, settingsPatchForPrefs } from "../lib/storage/store";

describe("preferences", () => {
  it("defaults to visible tool calls, an unacknowledged voice notice, system theme, no notifications and the terminal view", () => {
    expect(prefsFrom(undefined)).toEqual({
      hideToolCalls: false,
      voiceNoticeAck: false,
      theme: "system",
      notifyOnFinish: false,
      viewStyle: "terminal",
      chatScale: 1,
    });
    expect(prefsFrom({})).toEqual({
      hideToolCalls: false,
      voiceNoticeAck: false,
      theme: "system",
      notifyOnFinish: false,
      viewStyle: "terminal",
      chatScale: 1,
    });
  });

  it("hydrates from stored settings", () => {
    expect(
      prefsFrom({
        hide_tool_calls: true,
        voice_notice_ack: true,
        theme: "light",
        notify_on_finish: true,
        view_style: "chat",
        chat_scale: 1.15,
      }),
    ).toEqual({
      hideToolCalls: true,
      voiceNoticeAck: true,
      theme: "light",
      notifyOnFinish: true,
      viewStyle: "chat",
      chatScale: 1.15,
    });
  });

  it("maps a patch to the persisted settings field names", () => {
    expect(settingsPatchForPrefs({ hideToolCalls: true })).toEqual({ hide_tool_calls: true });
    expect(settingsPatchForPrefs({ voiceNoticeAck: false })).toEqual({ voice_notice_ack: false });
    expect(settingsPatchForPrefs({ theme: "dark" })).toEqual({ theme: "dark" });
    expect(settingsPatchForPrefs({ notifyOnFinish: true })).toEqual({ notify_on_finish: true });
    expect(settingsPatchForPrefs({ viewStyle: "chat" })).toEqual({ view_style: "chat" });
    expect(settingsPatchForPrefs({ chatScale: 1.15 })).toEqual({ chat_scale: 1.15 });
    expect(settingsPatchForPrefs({})).toEqual({});
  });
});
