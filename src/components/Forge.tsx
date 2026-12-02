import { useState } from "react";
import { GROQ_KEYS_URL, clearGroqKey, getGroqModel, resolveModel, setGroqKey } from "../agents/groq";
import { LIMITS, PRESETS, maxTokensOf, temperatureOf, type AgentSpec, type Dials } from "../agents/forge";
import { TOOL_INFO, type ToolName } from "../agents/tools";

const LENGTHS = ["short", "medium", "long"];
const charLabel = (v: number) => (v < 0.34 ? "loose" : v < 0.67 ? "balanced" : "strict");

export function Forge(props: {
  hasKey: boolean;
  setHasKey: (v: boolean) => void;
  forging: boolean;
  spec: AgentSpec | null;
  dials: Dials;
  setDials: (d: Dials) => void;
  onForge: (description: string) => void;
  onPreset: (p: AgentSpec) => void;
  onToggleTool: (t: ToolName) => void;
}) {
  const { hasKey, setHasKey, forging, spec, dials, setDials, onForge, onPreset, onToggleTool } = props;
  const [desc, setDesc] = useState("");
  const [keyInput, setKeyInput] = useState("");

  const [keyErr, setKeyErr] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [model, setModel] = useState(getGroqModel());

  // Check the key right away by asking Groq which models it can use.
  const saveKey = async () => {
    const k = keyInput.trim();
    if (!k) return;
    setChecking(true);
    setKeyErr(null);
    try {
      setGroqKey(k);
      setModel(await resolveModel(k, true));
      setKeyInput("");
      setHasKey(true);
    } catch (e) {
      clearGroqKey();
      setKeyErr(e instanceof Error ? e.message : "That key didn't work");
    }
    setChecking(false);
  };

  return (
    <div className="forge-ctl">
      <div className="fstep">1. Describe it</div>
      <form
        className="fdesc"
        onSubmit={(e) => {
          e.preventDefault();
          onForge(desc);
        }}
      >
        <label htmlFor="agent-desc" className="fq">
          What should your agent be?
        </label>
        <div className="fdesc-row">
          <input
            id="agent-desc"
            value={desc}
            maxLength={LIMITS.description}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="a strict but kind English tutor"
            autoComplete="off"
          />
          <button className="forge-go" disabled={forging || !desc.trim()}>
            {forging ? "Building…" : "Build"}
          </button>
        </div>
      </form>
      <div className="presets" aria-label="Example agents">
        {PRESETS.map((p) => (
          <button key={p.preset} className={`preset ${spec?.preset === p.preset ? "on" : ""}`} style={{ ["--c" as string]: p.color }} onClick={() => onPreset(p)} disabled={forging}>
            {p.role}
          </button>
        ))}
      </div>

      <div className="fstep">2. Tune it</div>
      <div className="dials">
        <label className="dial">
          <span>
            Creativity <em className="mono">temperature {temperatureOf(dials)}</em>
          </span>
          <input type="range" min={0} max={1} step={0.05} value={dials.creativity} onChange={(e) => setDials({ ...dials, creativity: +e.target.value })} />
        </label>
        <label className="dial">
          <span>
            Reply length <em className="mono">{LENGTHS[dials.length]}, max {maxTokensOf(dials)} tokens</em>
          </span>
          <input type="range" min={0} max={2} step={1} value={dials.length} onChange={(e) => setDials({ ...dials, length: +e.target.value as Dials["length"] })} />
        </label>
        <label className="dial">
          <span>
            Stays in character <em className="mono">{charLabel(dials.character)}</em>
          </span>
          <input type="range" min={0} max={1} step={0.05} value={dials.character} onChange={(e) => setDials({ ...dials, character: +e.target.value })} />
        </label>
      </div>
      <div className="ftools" aria-label="Tools">
        {(Object.keys(TOOL_INFO) as ToolName[]).map((t) => {
          const on = !!spec?.tools.includes(t);
          return (
            <button key={t} className={`ftool ${on ? "on" : ""}`} aria-pressed={on} disabled={!spec} onClick={() => onToggleTool(t)}>
              <b className="mono">{on ? "☑" : "☐"} {TOOL_INFO[t].label}</b>
              <span>{TOOL_INFO[t].blurb}</span>
            </button>
          );
        })}
      </div>
      <button className={`switch ${dials.chaos ? "on" : ""}`} onClick={() => setDials({ ...dials, chaos: !dials.chaos })} role="switch" aria-checked={dials.chaos}>
        <span className="knob" />
        <span>Break a tool on purpose</span>
      </button>

      <div className="fstep">3. Give it a real brain</div>
      <div className={`keybox ${hasKey ? "on" : "off"}`} id="groq-key">
        {hasKey ? (
          <>
            <div className="key-row">
              <span className="key-dot" aria-hidden />
              <span className="key-state">Live · {model ?? "Groq"}</span>
              <button
                className="key-clear"
                onClick={() => {
                  clearGroqKey();
                  setHasKey(false);
                }}
              >
                forget key
              </button>
            </div>
            <p className="key-note">Your key stays in this browser and calls Groq directly. Share links never include it.</p>
          </>
        ) : (
          <>
            <div className="key-row">
              <input
                className="key-input"
                type="password"
                placeholder="gsk_… paste a Groq API key"
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && saveKey()}
                autoComplete="off"
                spellCheck={false}
                aria-label="Groq API key"
              />
              <button className="key-save" onClick={saveKey} disabled={!keyInput.trim() || checking}>
                {checking ? "checking…" : "use"}
              </button>
            </div>
            {keyErr && <p className="key-err">{keyErr}</p>}
            <p className="key-note">
              <b>Right now your agent is reading from a script.</b> Its replies are pre-written; only the tools run for real. Paste a free key from{" "}
              <a href={GROQ_KEYS_URL} target="_blank" rel="noreferrer">
                console.groq.com/keys
              </a>{" "}
              and it thinks for itself. The key stays in this browser.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
