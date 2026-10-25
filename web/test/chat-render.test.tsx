/**
 * Render tests for the chat view.
 *
 * The chat view is a second presentation of the *same* `TimelineEntry[]` the
 * terminal view renders. These assert on the bubble geometry (tail side), the
 * things that must survive the switch (a question prompt, an image attachment,
 * steering state), and — via `hideToolCalls` — that the two views agree on
 * which entries exist.
 */

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ChatTranscript } from "../components/pi/ChatTranscript";
import { Transcript } from "../components/pi/Transcript";
import {
  addLocalUserMessage,
  applyMessage,
  emptyTranscript,
  failStalePending,
  markAnswered,
} from "../lib/session/transcript";
import type { ServerMessage } from "../lib/protocol/types";
import { fixture } from "./fixtures";

const noop = () => {};

function render(messages: ServerMessage[], hideToolCalls?: boolean): string {
  const state = messages.reduce(applyMessage, emptyTranscript);
  return renderToStaticMarkup(
    <ChatTranscript state={state} onAnswer={noop} hideToolCalls={hideToolCalls} />,
  );
}

describe("chat rendering", () => {
  it("renders a user turn as a right-aligned bubble with the user tail", () => {
    const html = render([fixture<ServerMessage>("user_input")]);
    expect(html).toContain("listar arquivos modificados");
    expect(html).toContain("items-end");
    // Asymmetric radius: flat corner on the speaker's side.
    expect(html).toContain("14px 14px 3px 14px");
    // The terminal prompt glyph belongs to the other view only.
    expect(html).not.toContain("❯");
  });

  it("renders an assistant turn as a left-aligned bubble with the agent tail", () => {
    const html = render([
      { type: "agent_chunk", in_reply_to: "t1", delta: "Modified " },
      { type: "agent_chunk", in_reply_to: "t1", delta: "3 files." },
      { type: "agent_done", in_reply_to: "t1" },
    ]);
    expect(html).toContain("Modified 3 files.");
    expect(html).toContain("justify-start");
    expect(html).toContain("14px 14px 14px 3px");
  });

  it("keeps tool cards and code monospace while the prose takes the chat face", () => {
    // The chat scope swaps the page font to the sans stack; code and tool
    // cards opt back out with `font-mono`, because a proportional font makes a
    // command harder to read rather than friendlier.
    const html = render([
      { type: "user_message", id: "u1", text: "run it" },
      {
        type: "tool_request",
        tool_call_id: "tc_mono",
        tool: "Bash",
        args: { command: "ls" },
      },
      { type: "tool_result", tool_call_id: "tc_mono", result: "a b c" },
      { type: "agent_message", in_reply_to: "t1", text: "Done." },
    ]);
    expect(html).toContain("font-mono text-[12px]");
    expect(html).not.toContain("❯");
  });

  it("renders a tool call as a collapsible card instead of the ⏺/⎿ grammar", () => {
    const html = render([
      {
        type: "tool_request",
        tool_call_id: "tc_c1",
        tool: "Bash",
        args: { command: "git status -s" },
      },
      { type: "tool_result", tool_call_id: "tc_c1", result: " M src/index.ts" },
    ]);
    expect(html).toContain("Bash");
    expect(html).toContain("git status -s");
    expect(html).toContain("<button");
    expect(html).toContain("aria-expanded");
    expect(html).not.toContain("⎿");
  });

  it("opens an errored tool card by default so the failure is visible", () => {
    const html = render([
      {
        type: "tool_request",
        tool_call_id: "tc_c2",
        tool: "Bash",
        args: { command: "sleep 99" },
      },
      { type: "tool_result", tool_call_id: "tc_c2", error: "command timed out after 60s" },
    ]);
    expect(html).toContain("command timed out after 60s");
    expect(html).toContain("var(--pi-red)");
  });

  it("keeps an interactive prompt answerable — same radiogroup as the terminal view", () => {
    const messages: ServerMessage[] = [
      {
        type: "extension_ui_request",
        id: "q_chat",
        method: "select",
        title: "Which environment?",
        options: ["staging", "prod"],
      },
    ];
    const chat = render(messages);
    const terminal = (() => {
      const state = messages.reduce(applyMessage, emptyTranscript);
      return renderToStaticMarkup(<Transcript state={state} onAnswer={noop} />);
    })();

    for (const html of [chat, terminal]) {
      expect(html).toContain("radiogroup");
      expect(html).toContain("staging");
      expect(html).toContain("prod");
    }
    // And answering it is the same call from either view.
    expect(chat).toContain('role="radiogroup"');
  });

  it("collapses an answered prompt to a centered divider", () => {
    const asked = applyMessage(emptyTranscript, {
      type: "extension_ui_request",
      id: "q_done",
      method: "select",
      title: "Which environment?",
      options: ["staging", "prod"],
    });
    // `markAnswered` is the local-only resolve the session layer calls on submit;
    // the wire has no echo for it.
    const html = renderToStaticMarkup(
      <ChatTranscript state={markAnswered(asked, "q_done", "staging")} onAnswer={noop} />,
    );
    expect(html).toContain("Which environment?");
    expect(html).toContain("answered");
    expect(html).not.toContain('role="radiogroup"');
  });

  it("renders an attachment beside the user bubble", () => {
    // Only the `user_message` echo carries images; `user_input` never does.
    const html = render([
      {
        type: "user_message",
        id: "u_img",
        text: "what is this?",
        images: [{ mime: "image/jpeg", data: "AAAA" }],
      },
    ]);
    expect(html).toContain("data:image/jpeg;base64,AAAA");
    expect(html).toContain("attachment 1");
  });

  it("marks a pending message as sending and a failed one as not delivered", () => {
    const pendingState = addLocalUserMessage(emptyTranscript, "u_pending", "still there?");
    const pending = renderToStaticMarkup(
      <ChatTranscript state={pendingState} onAnswer={noop} />,
    );
    expect(pending).toContain("sending…");

    const sentAt = (pendingState.entries[0] as { sentAt: number }).sentAt;
    const failed = renderToStaticMarkup(
      <ChatTranscript
        state={failStalePending(pendingState, sentAt + 60_000, 20_000)}
        onAnswer={noop}
      />,
    );
    expect(failed).toContain("not delivered");
  });

  it("hides tool traffic when hideToolCalls is on, prose untouched", () => {
    const messages: ServerMessage[] = [
      { type: "user_message", id: "u1", text: "run it" },
      {
        type: "tool_request",
        tool_call_id: "tc_h1",
        tool: "Bash",
        args: { command: "ls" },
      },
      { type: "tool_result", tool_call_id: "tc_h1", result: "a b c" },
      { type: "agent_message", in_reply_to: "t1", text: "Done." },
    ];
    const visible = render(messages);
    const hidden = render(messages, true);

    expect(visible).toContain("Bash");
    expect(hidden).not.toContain("Bash");
    // The prose turns survive the filter.
    expect(hidden).toContain("run it");
    expect(hidden).toContain("Done.");
  });

  it("renders the working indicator only while the agent is busy", () => {
    const busy = applyMessage(emptyTranscript, {
      type: "agent_chunk",
      in_reply_to: "t2",
      delta: "thinking about it",
    });
    expect(renderToStaticMarkup(<ChatTranscript state={busy} onAnswer={noop} />)).toContain(
      "pi-chat-dots",
    );
    expect(renderToStaticMarkup(<ChatTranscript state={emptyTranscript} onAnswer={noop} />))
      .not.toContain("pi-chat-dots");
  });
});
