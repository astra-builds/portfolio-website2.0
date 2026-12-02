import { useEffect, useRef, useState } from "react";
import { PROJECTS } from "../data";
import { useInView } from "../hooks";
import { SectionHead } from "./SectionHead";
import { SystemDiagram } from "./SystemDiagram";

export type SwarmTarget = { el: HTMLElement; label: string };

const reduced = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export function Work({ open, setOpen, onRun }: { open: number; setOpen: (i: number) => void; onRun?: (targets: SwarmTarget[]) => void }) {
  const idx = Math.min(Math.max(0, open), PROJECTS.length - 1);
  const p = PROJECTS[idx];
  const diagram = useRef<HTMLDivElement>(null);
  const [stageRef, seen] = useInView<HTMLDivElement>(0.3);
  const [runId, setRunId] = useState(0);

  // Each time a pipeline starts, the agent cursors fly in and work its nodes.
  useEffect(() => {
    if (!seen || reduced() || !onRun) return;
    const t = setTimeout(() => {
      const cards = diagram.current?.querySelectorAll<HTMLElement>(".sd-card");
      if (cards?.length) onRun(Array.from(cards).map((el, i) => ({ el, label: p.flow[i].role })));
    }, 180);
    return () => clearTimeout(t);
  }, [seen, idx, runId, onRun, p]);

  const pick = (i: number) => {
    if (i === idx) setRunId((r) => r + 1);
    else setOpen(i);
    const stage = stageRef.current;
    if (stage && window.innerWidth < 860) stage.scrollIntoView({ block: "start", behavior: reduced() ? "auto" : "smooth" });
  };

  return (
    <section id="work" className="section wrap">
      <SectionHead
        label="(01) Selected work"
        title={["Case", { em: "files" }]}
        note="Six systems I've built or helped build. Pick one and watch its pipeline run, step by step."
      />
      <div className="work">
        <div className="work-index" aria-label="Projects">
          {PROJECTS.map((q, i) => (
            <button key={q.id} className={`wi ${i === idx ? "on" : ""}`} aria-pressed={i === idx} onClick={() => pick(i)} style={{ ["--pc" as string]: q.color }}>
              <span className="wi-n mono">0{i + 1}</span>
              <span className="wi-name">{q.name}</span>
              <span className="wi-kind mono">{q.kind}</span>
            </button>
          ))}
        </div>

        <div className="work-stage" ref={stageRef} style={{ ["--pc" as string]: p.color }} aria-live="polite">
          <div className="ws-top mono">
            <span>
              {p.role} / {p.year}
            </span>
            <button className="ws-replay" onClick={() => setRunId((r) => r + 1)}>
              ↻ Run again
            </button>
          </div>
          <h3 className="ws-name">{p.name}</h3>
          <p className="ws-blurb">{p.blurb}</p>
          <SystemDiagram key={`${p.id}-${runId}`} ref={diagram} project={p} run={seen} />
          <div className="ws-foot">
            <p className="ws-long">{p.long}</p>
            <div className="ws-side">
              <div className="chips">
                {p.stack.map((s) => (
                  <span key={s} className="chip mono">
                    {s}
                  </span>
                ))}
              </div>
              {p.links?.map((l) => (
                <a key={l.href} href={l.href} className="link-pill" target="_blank" rel="noreferrer">
                  {l.label} <span>↗</span>
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
