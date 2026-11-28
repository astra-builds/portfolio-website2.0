import { useCallback, useEffect, useRef, useState } from "react";
import type { Scenario, Step } from "../data";
import { getGroqKey, streamAgentTrace } from "../agents/groq";

const GLYPH: Record<Step["k"], string> = { plan: "◇", tool: "▸", think: "…", err: "", retry: "", ok: "✓" };

export type Line = { id: number; step: Step };

export function TraceLines({ lines, max = 7 }: { lines: Line[]; max?: number }) {
  const shown = lines.slice(-max);
  return (
    <div className="trace-lines">
      {shown.map((l) => (
        <div key={l.id} className={`tl tl-${l.step.k}`}>
          <span className="tl-g">{GLYPH[l.step.k]}</span>
          <span>{l.step.t}</span>
        </div>
      ))}
    </div>
  );
}

/** Runs a scenario step by step; resolves when done. Cancelable via the returned token ref. */
export function useRunner() {
  const [lines, setLines] = useState<Line[]>([]);
  const [running, setRunning] = useState(false);
  const [stats, setStats] = useState({ ms: 0, cost: 0, tokens: 0 });
  const token = useRef(0);
  const uid = useRef(0);
  const ctrl = useRef<AbortController | null>(null);

  const run = useCallback(async (sc: Scenario, chaos: boolean) => {
    ctrl.current?.abort();
    const my = ++token.current;
    setLines([]);
    setStats({ ms: 0, cost: 0, tokens: 0 });
    setRunning(true);
    const steps = [...sc.steps];
    if (chaos) steps.splice(2, 0, ...sc.fail);
    steps.push({ k: "ok", t: sc.summary, ms: 400 });
    let ms = 0,
      tokens = 0;
    for (const s of steps) {
      await new Promise((r) => setTimeout(r, s.ms));
      if (token.current !== my) return;
      ms += s.ms * 4.7;
      tokens += s.k === "think" || s.k === "plan" ? 640 : s.k === "tool" ? 210 : 90;
      setLines((p) => [...p, { id: ++uid.current, step: s }]);
      setStats({ ms, tokens, cost: tokens * 0.0000034 });
    }
    setRunning(false);
  }, []);

  /** Real run against Groq. Returns false if no key is stored. */
  const runLive = useCallback(async (goal: string, chaos: boolean) => {
    const key = getGroqKey();
    if (!key) return false;
    ctrl.current?.abort();
    const ac = new AbortController();
    ctrl.current = ac;
    const my = ++token.current;
    setLines([]);
    setStats({ ms: 0, cost: 0, tokens: 0 });
    setRunning(true);
    const t0 = performance.now();
    let chars = 0;
    let sawOk = false;
    const push = (step: Step, tokens: number, cost: number) => {
      setLines((p) => [...p, { id: ++uid.current, step }]);
      setStats({ ms: performance.now() - t0, tokens, cost });
    };
    try {
      const res = await streamAgentTrace({
        key,
        goal,
        chaos,
        signal: ac.signal,
        onStep: (k, t) => {
          if (token.current !== my) return;
          if (k === "ok") sawOk = true;
          chars += t.length;
          const est = 60 + Math.round(chars / 4);
          push({ k, t, ms: 0 }, est, est * 0.0000007);
        },
      });
      if (token.current !== my) return true;
      setStats({ ms: performance.now() - t0, tokens: res.tokens, cost: res.cost });
      if (!sawOk) push({ k: "ok", t: "run complete", ms: 0 }, res.tokens, res.cost);
      setRunning(false);
    } catch (err) {
      if (ac.signal.aborted || token.current !== my) return true;
      const msg = err instanceof Error ? err.message : "unknown error";
      push({ k: "err", t: `✗ ${msg}`, ms: 0 }, 0, 0);
      setRunning(false);
    }
    return true;
  }, []);

  const cancel = useCallback(() => {
    token.current++;
    ctrl.current?.abort();
    setRunning(false);
  }, []);

  return { lines, running, stats, run, runLive, cancel, setLines };
}

/** The always-on little trace in the hero. */
export function HeroTrace({ scenarios }: { scenarios: Scenario[] }) {
  const { lines, run, stats } = useRunner();
  const idx = useRef(0);
  const host = useRef<HTMLDivElement>(null);
  const active = useRef(true);

  useEffect(() => {
    let alive = true;
    const observer = new IntersectionObserver(([entry]) => {
      active.current = entry.isIntersecting;
    }, { threshold: 0.05 });
    if (host.current) observer.observe(host.current);
    (async () => {
      while (alive) {
        if (!active.current) {
          await new Promise((r) => setTimeout(r, 900));
          continue;
        }
        const sc = scenarios[idx.current % scenarios.length];
        await run(sc, idx.current % 2 === 0);
        await new Promise((r) => setTimeout(r, 2600));
        idx.current++;
      }
    })();
    return () => {
      alive = false;
      observer.disconnect();
    };
  }, [run, scenarios]);

  const sc = scenarios[idx.current % scenarios.length];
  return (
    <div ref={host} className="hero-trace-live">
      <div className="trace-head">
        <span>
          <i className="dot-live" /> agent.trace
        </span>
        <span>
          {(stats.ms / 1000).toFixed(1)}s · ${stats.cost.toFixed(3)}
        </span>
      </div>
      <div className="trace-goal">
        <span style={{ opacity: 0.5 }}>goal</span> “{sc.goal}”
      </div>
      <TraceLines lines={lines} max={5} />
    </div>
  );
}
