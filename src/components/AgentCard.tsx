import { forwardRef, useEffect, useRef, useState } from "react";
import { buildSystemPrompt, inkOn, maxTokensOf, temperatureOf, type AgentSpec, type Dials } from "../agents/forge";

type Props = { spec: AgentSpec | null; dials: Dials; build: number; shared: boolean; forging: boolean; xray: boolean; setXray: (v: boolean) => void };

/** The agent's spec card. Fields carry data-field so the cursors can fly to them. */
export const AgentCard = forwardRef<HTMLDivElement, Props>(function AgentCard({ spec, dials, build, shared, forging, xray, setXray }, ref) {
  if (!spec) {
    return (
      <div ref={ref} className={`acard empty ${forging ? "busy" : ""}`}>
        <p>{forging ? "Agents are designing it…" : "No agent yet. Describe one, or pick an example."}</p>
      </div>
    );
  }
  return (
    <div ref={ref} key={build} className="acard fresh" style={{ ["--c" as string]: spec.color, ["--ci" as string]: inkOn(spec.color) }}>
      {shared && <div className="acard-shared mono">Shared with you. Read it before you chat.</div>}
      <div className="acard-top" data-field="name" style={{ ["--fi" as string]: 0 }}>
        <b>{spec.name}</b>
        <span>{spec.role}</span>
      </div>
      <dl className="acard-fields">
        <div data-field="persona" style={{ ["--fi" as string]: 1 }}>
          <dt className="mono">persona</dt>
          <dd>{spec.persona}</dd>
        </div>
        <div data-field="rules" style={{ ["--fi" as string]: 2 }}>
          <dt className="mono">rules</dt>
          <dd>
            <ul>
              {spec.rules.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </dd>
        </div>
        <div data-field="tools" style={{ ["--fi" as string]: 3 }}>
          <dt className="mono">tools</dt>
          <dd className="acard-tools">{spec.tools.length ? spec.tools.map((t) => <code key={t}>{t}</code>) : <em>none</em>}</dd>
        </div>
      </dl>
      <XRay spec={spec} dials={dials} build={build} open={xray} setOpen={setXray} />
    </div>
  );
});

/** The live system prompt. Lines that a change just added are highlighted. */
function XRay({ spec, dials, build, open, setOpen }: { spec: AgentSpec; dials: Dials; build: number; open: boolean; setOpen: (v: boolean) => void }) {
  const text = buildSystemPrompt(spec, dials);
  const lines = text.split("\n");
  const prev = useRef({ text, build });
  const [fresh, setFresh] = useState<Set<string>>(new Set());

  useEffect(() => {
    const before = prev.current;
    prev.current = { text, build };
    if (before.build !== build || before.text === text) return;
    const old = new Set(before.text.split("\n"));
    setFresh(new Set(text.split("\n").filter((l) => l && !old.has(l))));
    const t = setTimeout(() => setFresh(new Set()), 2200);
    return () => clearTimeout(t);
  }, [text, build]);

  return (
    <div className={`xray ${open ? "open" : ""}`} data-field="x-ray" style={{ ["--fi" as string]: 4 }}>
      <button className="xray-head" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span>{open ? "▾" : "▸"} X-ray: what the model actually receives</span>
        <span className="mono">
          temp {temperatureOf(dials)} / max {maxTokensOf(dials)}
        </span>
      </button>
      {open && (
        <pre className="xray-body">
          {lines.map((l, i) => (
            <span key={i} className={fresh.has(l) ? "new" : ""}>
              {l || " "}
              {"\n"}
            </span>
          ))}
        </pre>
      )}
    </div>
  );
}
