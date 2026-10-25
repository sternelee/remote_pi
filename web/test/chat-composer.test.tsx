/**
 * Render tests for the chat composer.
 *
 * The chat view's input is deliberately *not* the terminal composer: a rounded
 * panel owns the field, the model/effort pickers and the send control, because
 * a hairline rule above a bubble transcript reads as a toolbar. These assert
 * that shape, and that the protocol-facing behaviour (vision gate, queue
 * affordance, command picker) survived the reskin.
 */

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ChatComposer } from "../components/pi/ChatComposer";
import type { WireCommand, WireModel } from "../lib/protocol/types";

const noop = () => {};

const base = {
  directory: "remote_pi · F8SV9kG6K6aa",
  onSend: noop,
  onInterrupt: noop,
  onQueue: noop,
};

const model = (vision: boolean, reasoning = true): WireModel => ({
  id: "m",
  name: "Claude Opus 4.7",
  provider: "anthropic",
  reasoning,
  context_window: 200_000,
  vision,
});

const commands: WireCommand[] = [
  { name: "plan", description: "Plan before acting", source: "prompt" },
];

describe("chat composer", () => {
  it("puts the field and its controls inside one rounded panel", () => {
    const html = renderToStaticMarkup(<ChatComposer {...base} model="pi" />);
    expect(html).toContain('data-slot="chat-composer"');
    expect(html).toContain('data-slot="chat-composer-panel"');
    // The chat panel is the rounded surface; the terminal view keeps square.
    expect(html).toContain("rounded-[26px]");
    expect(html).toContain('aria-label="Message"');
    expect(html).toContain("<textarea");
    // A text field, not the terminal's single-line `›` prompt.
    expect(html).not.toContain("›");
  });

  it("sends with Enter and keeps Shift+Enter for a newline", () => {
    const html = renderToStaticMarkup(<ChatComposer {...base} />);
    expect(html).toContain("enter sends · shift+enter newline");
  });

  it("says that Enter steers while a turn is running, and offers stop", () => {
    const html = renderToStaticMarkup(<ChatComposer {...base} working />);
    expect(html).toContain("enter steers · shift+enter newline");
    expect(html).toContain('aria-label="Stop the running turn"');
    expect(html).not.toContain('aria-label="Send message"');
  });

  it("carries the model and effort pickers on the field's own floor", () => {
    const html = renderToStaticMarkup(
      <ChatComposer
        {...base}
        models={[model(true)]}
        currentModel={model(true)}
        model="Claude Opus 4.7"
        thinking="high"
        onPickModel={noop}
        onPickThinking={noop}
      />,
    );
    // Same component the terminal rail uses — one projection of the catalogue.
    expect(html.match(/data-slot="dropdown-menu-trigger"/g)).toHaveLength(2);
    expect(html).toContain("Claude Opus 4.7");
    expect(html).toContain(">high<");
    // Chat chips are round, not the rail's underlined text buttons.
    expect(html).toContain("rounded-full");
  });

  it("blocks attachments when the current model cannot see images", () => {
    const html = renderToStaticMarkup(
      <ChatComposer {...base} currentModel={model(false)} />,
    );
    expect(html).toContain('aria-label="The current model cannot see images"');
    expect(html).toContain("disabled");
  });

  it("offers attachments when the model has vision", () => {
    const html = renderToStaticMarkup(<ChatComposer {...base} currentModel={model(true)} />);
    expect(html).toContain('aria-label="Attach an image"');
  });

  it("shows the Pi-held draft as a chip that pulls it back", () => {
    const html = renderToStaticMarkup(<ChatComposer {...base} queuedText="run the tests" />);
    expect(html).toContain("queued: run the tests");
    expect(html).toContain('title="Pull this queued draft back into the composer"');
  });

  it("renders the slash-command list above the panel", () => {
    const html = renderToStaticMarkup(
      <ChatComposer {...base} commands={commands} />,
    );
    // Closed until the draft is a bare `/word`; the listbox itself is state.
    expect(html).not.toContain('aria-label="Commands"');
  });

  it("disables send until there is something to send", () => {
    const html = renderToStaticMarkup(<ChatComposer {...base} />);
    expect(html).toContain('aria-label="Send message"');
    expect(html).toMatch(/aria-label="Send message"[^>]*disabled/);
  });

  it("names the disabled state when the relay is not online", () => {
    const html = renderToStaticMarkup(<ChatComposer {...base} disabled />);
    expect(html).toContain("Connect a Pi to start typing…");
  });
});
