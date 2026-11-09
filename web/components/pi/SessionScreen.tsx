"use client";

import { useEffect, useRef, useState } from "react";
import type { ComponentProps } from "react";

import { publicKeyB64Of } from "@/lib/crypto/ed25519";
import type { Notice, PiSession } from "@/lib/session/usePiSession";
import { ChatComposer } from "./ChatComposer";
import { ChatTranscript } from "./ChatTranscript";
import { Composer } from "./Composer";
import { QuickActions } from "./QuickActions";
import { SessionInfo } from "./SessionInfo";
import { SessionMenu } from "./SessionMenu";
import { SettingsPanel } from "./SettingsPanel";
import { Transcript } from "./Transcript";
import { SessionTitle, StatusList, WidgetList } from "./UiChrome";
import { VIEW_STYLES } from "./views";
import { titleWithUnread } from "@/lib/session/notify";
import { useNotifications } from "@/lib/session/useNotifications";

const FG = "var(--pi-fg)";
const DIM = "var(--pi-dim)";
const MUTED = "var(--pi-muted)";
const GREEN = "var(--pi-green)";
const YELLOW = "var(--pi-yellow)";
const RED = "var(--pi-red)";

const STATUS_TONE: Record<string, string> = {
  online: GREEN,
  connecting: YELLOW,
  authenticating: YELLOW,
  reconnecting: YELLOW,
  idle: MUTED,
  closed: RED,
};

/** Live session view: status rail, scrollback, composer. */
export function SessionScreen({
  session,
  onHome,
}: {
  session: PiSession;
  onHome?: () => void;
}) {
  // Notifications are scoped to this page on purpose: they exist to tell you
  // that *this* session needs you — an `ask_user` prompt, or a turn finishing —
  // while the tab is hidden. The badge is released when this view unmounts.
  const notificationLabel =
    session.projects.find(
      (p) =>
        p.epk === session.activePeer?.remote_epk && p.roomId === session.activePeer?.room_id,
    )?.name ??
    session.activePeer?.nickname ??
    session.activePeer?.session_name ??
    "pi";
  const notifications = useNotifications({
    transcript: session.transcript,
    label: notificationLabel,
    enabled: session.prefs.notifyOnFinish,
  });
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [showActions, setShowActions] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  // Follow the tail only while the reader is near it. Scrolling up releases the
  // follow and raises a "new messages" pill instead of yanking them back down
  // (the old code reset scrollTop on every entry, so reading history was
  // impossible while a turn streamed).
  const stickToBottom = useRef(true);
  const [belowCount, setBelowCount] = useState(0);
  const peer = session.activePeer;
  const entries = session.transcript.entries.length;
  const working = session.transcript.working;

  /** How close to the end still counts as "following": endpoint rounding only. */
  const NEAR_BOTTOM_PX = 48;

  function jumpToBottom() {
    const el = scrollRef.current;
    if (!el) return;
    stickToBottom.current = true;
    el.scrollTop = el.scrollHeight;
    setBelowCount(0);
  }

  // Follow the tail as the turn streams in, but only when the reader is already
  // at the end; otherwise count what arrived below and show the pill.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (stickToBottom.current) {
      el.scrollTop = el.scrollHeight;
    } else {
      setBelowCount((n) => n + 1);
    }
  }, [entries, working]);

  // The tab title has one owner: this effect. It carries the Pi's `setTitle`
  // (display control) as the base and prefixes unread activity, so a background
  // tab still announces that something happened. Guarded for SSR.
  useEffect(() => {
    if (typeof document === "undefined") return;
    const base = session.uiControl.title || "Remote Pi";
    const next = titleWithUnread(notifications.unread, base);
    document.title = next;
    // Leaving the session page releases the unread state, and the badge half of
    // that already happens on unmount — without this the title would outlive the
    // page and the two indicators would disagree. Guarded so it never clobbers a
    // title some other effect wrote in the meantime.
    return () => {
      if (document.title === next) document.title = base;
    };
  }, [session.uiControl.title, notifications.unread]);

  // The peer label is the device identity — never a session name.
  const peerLabel = peer
    ? (peer.nickname ?? peer.hostname ?? peer.remote_epk.slice(0, 12))
    : "no peer";

  return (
    // `data-view` scopes the presentation tokens in globals.css: the chat view
    // switches the page face to the sans stack (code excepted), the terminal
    // view keeps monospace everywhere.
    <div
      data-view={session.prefs.viewStyle}
      className="pi-safe-pad flex h-dvh min-w-0 flex-col gap-3"
      style={
        {
          // Chat prose size (Settings → Chat text size). Code and tool cards
          // keep their own size, so this only moves what is read at length.
          "--pi-chat-body": `${15 * session.prefs.chatScale}px`,
        } as ComponentProps<"div">["style"]
      }
    >
      {/* ── status rail ─────────────────────────────────────────────────── */}
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1 font-mono text-[12px]">
        {onHome ? (
          <button
            type="button"
            onClick={onHome}
            className="underline-offset-2 hover:underline py-1"
            style={{ color: MUTED }}
            title="Back to all projects"
          >
            ← projects
          </button>
        ) : null}
        <span style={{ color: STATUS_TONE[session.relayStatus] ?? MUTED }}>
          {session.relayStatus === "online" ? "●" : "○"} {session.relayStatus}
        </span>
        <span style={{ color: FG }}>{peerLabel}</span>
        {/* Hostname rides alongside the nickname; when it IS the label, skip it. */}
        {peer?.hostname && peer.nickname ? <span style={{ color: DIM }}>{peer.hostname}</span> : null}
        {session.model ? <span style={{ color: DIM }}>{session.model}</span> : null}
        <span style={{ color: DIM }}>room {peer?.room_id ?? "—"}</span>
        <span className="ml-auto flex items-baseline gap-3">
          {/* Presentation switch, mirroring the settings panel's radiogroup. Both
              views read the same transcript state, so this is a pure re-render —
              nothing is lost or reordered in either direction. */}
          <span
            className="flex items-baseline gap-1"
            role="radiogroup"
            aria-label="Transcript view"
          >
            {VIEW_STYLES.map((option) => {
              const selected = session.prefs.viewStyle === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => session.setPrefs({ viewStyle: option.value })}
                  title={option.hint}
                  className="underline-offset-2 hover:underline py-1"
                  style={{ color: selected ? "var(--pi-rose)" : MUTED }}
                >
                  {option.label}
                </button>
              );
            })}
          </span>
          {onHome ? (
            <button
              type="button"
              onClick={onHome}
              className="underline-offset-2 hover:underline py-1"
              style={{ color: FG }}
              title="All projects"
            >
              projects
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => {
              setShowInfo((v) => !v);
              setShowActions(false);
              setShowSettings(false);
              setShowMenu(false);
            }}
            className="underline-offset-2 hover:underline py-1"
            style={{ color: showInfo ? "var(--pi-fg)" : MUTED }}
            title="Session name, path, model and pairing details"
          >
            info
          </button>
          <button
            type="button"
            onClick={() => {
              setShowActions((v) => !v);
              setShowInfo(false);
              setShowSettings(false);
              setShowMenu(false);
            }}
            className="underline-offset-2 hover:underline py-1"
            style={{ color: showActions ? "var(--pi-fg)" : MUTED }}
            title="Compact context, new session, model and thinking level"
          >
            actions
          </button>
          <SessionMenu
            open={showMenu}
            onOpenChange={(next) => {
              setShowMenu(next);
              if (next) {
                setShowInfo(false);
                setShowActions(false);
                setShowSettings(false);
              }
            }}
            onSettings={() => setShowSettings(true)}
            onResync={session.resync}
            onReconnect={session.retry}
          />
          {working ? (
            <button
              type="button"
              onClick={() => {
                const lastAgent = [...session.transcript.entries]
                  .reverse()
                  .find((e) => e.kind === "agent");
                if (lastAgent) session.cancelTurn(lastAgent.id);
              }}
              className="underline-offset-2 hover:underline py-1"
              style={{ color: YELLOW }}
            >
              interrupt
            </button>
          ) : null}
        </span>
      </div>

      {session.relayDetail ? (
        <div className="font-mono text-[11px]" style={{ color: MUTED }}>
          {session.relayDetail}
        </div>
      ) : null}

      {/* ── ephemeral extension UI chrome ───────────────────────────────── */}
      <SessionTitle title={session.uiControl.title} />
      <StatusList statuses={session.uiControl.statuses} />
      <WidgetList widgets={session.uiControl.widgets} />

      <QuickActions
        open={showActions}
        onOpenChange={setShowActions}
        busyAction={session.busyAction}
        modelName={session.model}
        currentModel={session.currentModel}
        models={session.models}
        thinking={session.thinking}
        onCompact={session.compact}
        onNewSession={session.newSession}
        onListModels={session.listModels}
        onPickModel={(model) => {
          session.setModel(model);
          setShowActions(false);
        }}
        onPickThinking={session.setThinking}
      />

      <SessionInfo
        open={showInfo}
        onOpenChange={setShowInfo}
        info={{
          name: session.room.name ?? peer?.session_name,
          host: peer?.hostname,
          path: session.room.cwd,
          room: peer?.room_id,
          model: session.model,
          thinking: session.thinking,
          relay: session.relayUrl,
          pairedAt: peer?.paired_at,
          owner: peer?.remote_epk,
        }}
      />

      <SettingsPanel
        open={showSettings}
        onOpenChange={setShowSettings}
        relayUrl={session.relayUrl}
        onSaveRelayUrl={(url) => void session.setRelayUrl(url)}
        theme={session.prefs.theme}
        onSetTheme={(next) => session.setPrefs({ theme: next })}
        hideToolCalls={session.prefs.hideToolCalls}
        onToggleHideToolCalls={() =>
          session.setPrefs({ hideToolCalls: !session.prefs.hideToolCalls })
        }
        viewStyle={session.prefs.viewStyle}
        onSetViewStyle={(next) => session.setPrefs({ viewStyle: next })}
        chatScale={session.prefs.chatScale}
        onSetChatScale={(next) => session.setPrefs({ chatScale: next })}
        voiceNoticeAck={session.prefs.voiceNoticeAck}
        onAckVoiceNotice={() => session.setPrefs({ voiceNoticeAck: true })}
        notifyOnFinish={session.prefs.notifyOnFinish}
        notificationPermission={notifications.permission}
        onToggleNotify={() => {
          const next = !session.prefs.notifyOnFinish;
          session.setPrefs({ notifyOnFinish: next });
          // Ask for permission as part of turning it on: a toggle that silently
          // does nothing is worse than a prompt.
          if (next && notifications.permission === "default") void notifications.request();
        }}
        devicePubkey={session.identity ? publicKeyB64Of(session.identity) : undefined}
        onBuildShareLink={session.buildShareLink}
      />

      {/* ── scrollback ──────────────────────────────────────────────────── */}
      <div className="relative min-h-0 flex-1">
        <div
          ref={scrollRef}
          className="h-full overflow-y-auto overflow-x-hidden overscroll-contain pr-1"
          aria-live="polite"
          aria-label="Agent transcript"
          onScroll={() => {
            const el = scrollRef.current;
            if (!el) return;
            const nearBottom =
              el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_BOTTOM_PX;
            stickToBottom.current = nearBottom;
            if (nearBottom) setBelowCount(0);
          }}
        >
          {entries === 0 ? (
            <EmptyTranscript viewStyle={session.prefs.viewStyle} />
          ) : session.prefs.viewStyle === "chat" ? (
            <ChatTranscript
              state={session.transcript}
              onAnswer={session.answerQuestion}
              hideToolCalls={session.prefs.hideToolCalls}
            />
          ) : (
            <Transcript
              state={session.transcript}
              onAnswer={session.answerQuestion}
              hideToolCalls={session.prefs.hideToolCalls}
            />
          )}
        </div>

        {/* New messages: raised only when the reader has scrolled away from the
            tail, so following the live turn never fights someone reading back. */}
        {belowCount > 0 ? (
          <button
            type="button"
            onClick={jumpToBottom}
            className="absolute bottom-2 left-1/2 z-10 -translate-x-1/2 rounded-full border px-3 py-1 font-mono text-[11px] shadow-sm"
            style={{
              borderColor: "var(--pi-border-strong)",
              background: "var(--pi-popover)",
              color: "var(--pi-fg)",
            }}
            aria-label="Jump to the latest messages"
          >
            ↓ new messages
          </button>
        ) : null}
      </div>

      {/* ── notices ─────────────────────────────────────────────────────── */}
      {session.notices.length > 0 ? (
        <div className="flex min-w-0 flex-col gap-0.5">
          {session.notices.map((notice) => (
            <NoticeLine
              key={notice.id}
              notice={notice}
              onDismiss={() => session.dismissNotice(notice.id)}
            />
          ))}
        </div>
      ) : null}

      {/* ── composer ────────────────────────────────────────────────────── */}
      {/* The two views get the composer their surface implies. The terminal
          keeps the Codex prompt block and its hairline rule; the chat view gets
          one rounded panel that contains the field, the pickers and send — a
          rule above a bubble transcript would read as a toolbar, not a chat. */}
      <div
        className={session.prefs.viewStyle === "chat" ? "pt-1" : "border-t pt-3"}
        style={
          session.prefs.viewStyle === "chat"
            ? undefined
            : { borderColor: "var(--pi-border-soft)" }
        }
      >
        <Composer_
          viewStyle={session.prefs.viewStyle}
          disabled={session.relayStatus !== "online"}
          working={working}
          model={session.model}
          currentModel={session.currentModel}
          directory={peerLabel}
          queuedText={session.queued[0]?.text}
          editorText={session.uiControl.editorText}
          voiceNoticeAck={session.prefs.voiceNoticeAck}
          onAckVoiceNotice={() => session.setPrefs({ voiceNoticeAck: true })}
          commands={session.commands}
          onListCommands={session.listCommands}
          models={session.models}
          thinking={session.thinking}
          busyAction={session.busyAction}
          onListModels={session.listModels}
          onPickModel={session.setModel}
          onPickThinking={session.setThinking}
          onQueue={session.setQueued}
          onSend={session.sendMessage}
          onInterrupt={() => {
            const lastAgent = [...session.transcript.entries]
              .reverse()
              .find((e) => e.kind === "agent");
            if (lastAgent) session.cancelTurn(lastAgent.id);
          }}
        />
      </div>
    </div>
  );
}

/** Picks the composer for the active transcript presentation. */
function Composer_({
  viewStyle,
  ...props
}: ComponentProps<typeof ChatComposer> & { viewStyle: "terminal" | "chat" }) {
  return viewStyle === "chat" ? <ChatComposer {...props} /> : <Composer {...props} />;
}

function NoticeLine({ notice, onDismiss }: { notice: Notice; onDismiss: () => void }) {
  const tone =
    notice.tone === "error" ? RED : notice.tone === "warn" ? YELLOW : MUTED;
  return (
    <div className="flex min-w-0 items-baseline gap-2 font-mono text-[11px]">
      <span aria-hidden style={{ color: tone }}>
        ◆
      </span>
      <span className="min-w-0 break-words" style={{ color: tone }}>
        {notice.text}
      </span>
      <button type="button" onClick={onDismiss} className="shrink-0" style={{ color: DIM }}>
        dismiss
      </button>
    </div>
  );
}

/**
 * Empty-state line. The chat view greets like a messenger does (a quiet
 * headline where the conversation will be); the terminal view keeps its
 * connect/resync hint, because that is the voice of a scrollback.
 */
export function EmptyTranscript({ viewStyle }: { viewStyle: "terminal" | "chat" }) {
  if (viewStyle === "chat") {
    return (
      <div className="flex min-h-full flex-col items-center justify-center gap-1 px-4 text-center">
        <p className="text-[17px] font-semibold" style={{ color: "var(--pi-fg-strong)" }}>
          Ask pi anything
        </p>
        <p className="font-mono text-[12px]" style={{ color: MUTED }}>
          Type below, or resync to pull the Pi&apos;s recent history.
        </p>
      </div>
    );
  }
  return (
    <p className="font-mono text-[13px]" style={{ color: DIM }}>
      Connected. Nothing in this session yet — type below, or resync to pull the
      Pi&apos;s recent history.
    </p>
  );
}
