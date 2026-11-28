import { useState } from "react";
import { GRAVE, SCENARIOS } from "../data";
import { GROQ_KEYS_URL, GROQ_MODEL, clearGroqKey, getGroqKey, setGroqKey } from "../agents/groq";
import { MaskTitle, Reveal } from "./Reveal";
import { TraceLines, useRunner } from "./Trace";

export function Lab() {
  const [sid, setSid] = useState(SCENARIOS[0].id);
  const [chaos, setChaos] = useState(true);
  const [hasKey, setHasKey] = useState(() => Boolean(getGroqKey()));
  const [keyInput, setKeyInput] = useState("");
  const { lines, running, stats, run, runLive, cancel } = useRunner();
  const sc = SCENARIOS.find((s) => s.id === sid)!;

  const saveKey = () => {
    const key = keyInput.trim();
    if (!key) return;
    setGroqKey(key);
    setKeyInput("");
    setHasKey(true);
  };

  const forgetKey = () => {
    clearGroqKey();
    setHasKey(false);
  };

  const start = () => {
    if (hasKey) runLive(sc.goal, chaos);
    else run(sc, chaos);
  };

  return (
    <section id="lab" className="section wrap">
      <div className="sec-head">
        <div>
          <div className="sec-label mono" data-inspect>(03) The lab</div>
          <MaskTitle lines={["Poke", { em: "the agent" }]} />
        </div>
        <p className="sec-note" data-inspect>
          A tiny agent with a real model behind it. Add a Groq key to run it live, pick a goal, sabotage a tool if
          you're feeling mean, and watch how it plans, fails, and recovers.
        </p>
      </div>

      <Reveal>
        <div className="play">
          <div className="play-ctl">
            <div className="mono play-lbl">1 — pick a goal</div>
            <div className="goals">
              {SCENARIOS.map((s) => (
                <button key={s.id} className={`goal ${s.id === sid ? "on" : ""}`} onClick={() => { setSid(s.id); cancel(); }}>
                  {s.label}
                </button>
              ))}
            </div>
            <div className="mono play-lbl">2 — set the mood</div>
            <button className={`switch ${chaos ? "on" : ""}`} onClick={() => setChaos((c) => !c)} role="switch" aria-checked={chaos}>
              <span className="knob" />
              <span>Break a tool on purpose</span>
            </button>

            <div className="mono play-lbl">3 — connect a model</div>
            <div className={`keybox ${hasKey ? "on" : ""}`}>
              {hasKey ? (
                <>
                  <div className="key-row">
                    <span className="key-dot" aria-hidden />
                    <span className="key-state">Groq · {GROQ_MODEL}</span>
                    <button className="key-clear" onClick={forgetKey}>forget</button>
                  </div>
                  <p className="key-note">Live mode on. Your key stays in this browser and calls Groq directly.</p>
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
                    <button className="key-save" onClick={saveKey} disabled={!keyInput.trim()}>use</button>
                  </div>
                  <p className="key-note">
                    Free key from <a href={GROQ_KEYS_URL} target="_blank" rel="noreferrer">console.groq.com/keys</a>.
                    Stored only in your browser — no key ships with this site.
                  </p>
                </>
              )}
            </div>

            <button className="run" onClick={start} disabled={running}>
              {running
                ? "agent is thinking…"
                : lines.length
                  ? "Run it again ↻"
                  : hasKey
                    ? "Run the live agent ▸"
                    : "Run the demo agent ▸"}
            </button>
            <div className="meters mono">
              <div>
                <b>{(stats.ms / 1000).toFixed(1)}s</b>time
              </div>
              <div>
                <b>{stats.tokens.toLocaleString()}</b>tokens
              </div>
              <div>
                <b>${stats.cost > 0 && stats.cost < 0.01 ? stats.cost.toFixed(4) : stats.cost.toFixed(3)}</b>cost
              </div>
            </div>
          </div>
          <div className="play-out">
            <div className="trace-head">
              <span>
                <i className={`dot-live ${running ? "" : "idle"}`} /> sandbox / {sc.id}
              </span>
              <span>{running ? (hasKey ? "live · groq" : "running") : lines.length ? "finished" : "idle"}</span>
            </div>
            <div className="trace-goal">
              <span style={{ opacity: 0.5 }}>goal</span> “{sc.goal}”
            </div>
            {lines.length === 0 && (
              <div className="play-empty mono">
                ▸ {hasKey ? "press run — the real model plans, calls tools and recovers." : "press run for the offline demo, or add a Groq key for a live run."}
              </div>
            )}
            <TraceLines lines={lines} max={10} />
          </div>
        </div>
      </Reveal>

      <div className="grave-head">
        <div className="sec-label mono" data-inspect>Museum of failed agents</div>
        <p data-inspect>Everything I know about reliability, I learned from these. Flowers welcome.</p>
      </div>
      <div className="grave">
        {GRAVE.map((g, i) => (
          <Reveal key={g.name} delay={i * 100}>
            <div className="stone" data-inspect>
              <div className="stone-top mono">R.I.P.</div>
              <h4>{g.name}</h4>
              <div className="stone-years mono">
                {g.born} — {g.died}
              </div>
              <p>“{g.epitaph}”</p>
              <div className="stone-lesson">
                <span className="mono">lesson</span>
                {g.lesson}
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
