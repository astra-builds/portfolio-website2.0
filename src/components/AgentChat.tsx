import { useEffect, useRef, useState } from "react";
import { inkOn, type AgentSpec } from "../agents/forge";
import type { TraceRow } from "../agents/chat";

export type Msg = { id: number; who: "agent" | "you"; text: string; trace: TraceRow[]; pending?: boolean };

const GLYPH: Record<TraceRow["k"], string> = { plan: "◇", tool: "▸", ok: "✓", err: "✗", retry: "↻" };

export function AgentChat(props: {
  spec: AgentSpec | null;
  msgs: Msg[];
  busy: boolean;
  live: boolean;
  notice: string | null;
  stats: { ms: number; tokens: number; cost: number };
  onSend: (text: string) => void;
  onShare: () => Promise<boolean>;
}) {
  const { spec, msgs, busy, live, notice, stats, onSend, onShare } = props;
  const [text, setText] = useState("");
  const [copied, setCopied] = useState(false);
  const log = useRef<HTMLDivElement>(null);

  // Keep the newest message in view inside the chat, without scrolling the page.
  useEffect(() => {
    const el = log.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [msgs]);

  const send = (t: string) => {
    if (!t.trim() || busy || !spec) return;
    onSend(t);
    setText("");
  };

  const share = async () => {
    if (await onShare()) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="achat" style={{ ["--c" as string]: spec?.color ?? "#FF4D2E", ["--ci" as string]: inkOn(spec?.color ?? "") }}>
      <div className="trace-head">
        <span>
          <i className={`dot-live ${busy ? "" : "idle"}`} /> {spec ? `chat / ${spec.name}` : "chat"}
        </span>
        <span>{live ? "live model" : "scripted demo"}</span>
      </div>
      {!live && (
        <button
          className="script-banner"
          onClick={() => {
            const box = document.getElementById("groq-key");
            box?.scrollIntoView({ behavior: "smooth", block: "center" });
            box?.querySelector("input")?.focus({ preventScroll: true });
          }}
        >
          <b>You're watching a script.</b> These replies are pre-written. Add a free Groq key to give this agent a real brain <span>→</span>
        </button>
      )}

      <div className="alog" ref={log} aria-live="polite">
        {!spec && <p className="alog-empty">Your agent will introduce itself here.</p>}
        {msgs.map((m) => (
          <div key={m.id} className={`amsg ${m.who}`}>
            {m.trace.length > 0 && (
              <div className="atrace mono">
                {m.trace.map((r, i) => (
                  <div key={i} className={`tl tl-${r.k}`}>
                    <span className="tl-g">{GLYPH[r.k]}</span>
                    <span>{r.t}</span>
                  </div>
                ))}
              </div>
            )}
            {(m.text || m.pending) && (
              <p className={m.pending ? "typing" : ""}>
                {m.text}
                {m.pending && <i className="caret" aria-hidden />}
              </p>
            )}
            {!live && m.who === "agent" && m.text && !m.pending && (
              <span className="scripted mono">scripted reply</span>
            )}
          </div>
        ))}
        {notice && <p className="alog-note mono">{notice}</p>}
      </div>

      {spec && msgs.length <= 1 && spec.starters.length > 0 && (
        <div className="starters">
          {spec.starters.map((s) => (
            <button key={s} onClick={() => send(s)} disabled={busy}>
              {s}
            </button>
          ))}
        </div>
      )}

      <form
        className="asend"
        onSubmit={(e) => {
          e.preventDefault();
          send(text);
        }}
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={400}
          placeholder={spec ? `Message ${spec.name}…` : "Build an agent first"}
          disabled={!spec}
          aria-label="Message your agent"
        />
        <button disabled={!spec || busy || !text.trim()}>Send</button>
      </form>

      <div className="afoot mono">
        <span>{(stats.ms / 1000).toFixed(1)}s last reply</span>
        <span>{stats.tokens.toLocaleString()} tokens</span>
        <span>${stats.cost < 0.01 ? stats.cost.toFixed(4) : stats.cost.toFixed(3)}</span>
        <button className="ashare" onClick={share} disabled={!spec}>
          {copied ? "Link copied ✓" : "Share this agent ↗"}
        </button>
      </div>
    </div>
  );
}
