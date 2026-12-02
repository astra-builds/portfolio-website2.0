import { useCallback, useEffect, useRef, useState } from "react";
import { GRAVE } from "../data";
import { PRICE_PER_TOKEN, getGroqKey } from "../agents/groq";
import { DEFAULT_DIALS, buildSystemPrompt, decodeShare, encodeShare, forgeLive, forgeOffline, maxTokensOf, temperatureOf, type AgentSpec, type Dials } from "../agents/forge";
import { runTurn, type Turn } from "../agents/chat";
import { demoReply } from "../agents/demoBrain";
import type { ToolName } from "../agents/tools";
import { Reveal } from "./Reveal";
import { SectionHead } from "./SectionHead";
import { Forge } from "./Forge";
import { AgentCard } from "./AgentCard";
import { AgentChat, type Msg } from "./AgentChat";
import type { SwarmTarget } from "./Work";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const reduced = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export function Lab({ onSwarm }: { onSwarm?: (targets: SwarmTarget[]) => void }) {
  const [hasKey, setHasKey] = useState(() => Boolean(getGroqKey()));
  const [spec, setSpec] = useState<AgentSpec | null>(null);
  const [dials, setDialsState] = useState<Dials>(DEFAULT_DIALS);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [forging, setForging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [shared, setShared] = useState(false);
  const [build, setBuild] = useState(0);
  const [xray, setXray] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [stats, setStats] = useState({ ms: 0, tokens: 0, cost: 0 });
  const run = useRef(0);
  const ctrl = useRef<AbortController | null>(null);
  const uid = useRef(0);
  const card = useRef<HTMLDivElement>(null);

  const stop = () => {
    run.current++;
    ctrl.current?.abort();
    setBusy(false);
  };

  const load = useCallback((s: AgentSpec, isShared = false) => {
    run.current++;
    ctrl.current?.abort();
    setBusy(false);
    setSpec(s);
    setShared(isShared);
    setMsgs([{ id: ++uid.current, who: "agent", text: s.opener, trace: [] }]);
    setBuild((b) => b + 1);
  }, []);

  // Changing a dial opens the X-ray so the visitor sees the prompt change.
  const setDials = (d: Dials) => {
    setDialsState(d);
    if (spec) setXray(true);
  };
  const toggleTool = (t: ToolName) => {
    if (!spec) return;
    setSpec({ ...spec, tools: spec.tools.includes(t) ? spec.tools.filter((x) => x !== t) : [...spec.tools, t] });
    setXray(true);
  };

  // A shared agent arrives in the URL hash: load it, then scroll here once the intro is over.
  useEffect(() => {
    const m = /^#agent=(.+)$/.exec(window.location.hash);
    const got = m && decodeShare(m[1]);
    if (!got) return;
    load(got.spec, true);
    setDialsState(got.dials);
    const html = document.documentElement;
    const go = () => setTimeout(() => document.getElementById("lab")?.scrollIntoView({ behavior: "smooth" }), 150);
    if (!html.classList.contains("intro")) return void go();
    const mo = new MutationObserver(() => {
      if (!html.classList.contains("intro")) {
        mo.disconnect();
        go();
      }
    });
    mo.observe(html, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, [load]);

  // Each new agent: the cursors fly to the card fields as they appear.
  useEffect(() => {
    if (!build || reduced() || !onSwarm) return;
    const t = setTimeout(() => {
      const els = card.current?.querySelectorAll<HTMLElement>("[data-field]");
      if (els?.length) onSwarm(Array.from(els).map((el) => ({ el, label: el.dataset.field ?? "" })));
    }, 120);
    return () => clearTimeout(t);
  }, [build, onSwarm]);

  const forge = async (description: string) => {
    const d = description.trim();
    if (!d) return;
    stop();
    setNotice(null);
    setForging(true);
    const key = getGroqKey();
    if (key) {
      const ac = new AbortController();
      ctrl.current = ac;
      try {
        const { spec: s, tokens } = await forgeLive(key, d, ac.signal);
        load(s);
        setStats((p) => ({ ms: p.ms, tokens: p.tokens + tokens, cost: (p.tokens + tokens) * PRICE_PER_TOKEN }));
      } catch (e) {
        if (ac.signal.aborted) return setForging(false);
        load(forgeOffline(d));
        setNotice(`Live build failed (${e instanceof Error ? e.message : "error"}). Showing the demo version.`);
      }
    } else {
      await sleep(450);
      load(forgeOffline(d));
    }
    setForging(false);
  };

  const send = async (raw: string) => {
    if (!spec || busy) return;
    const text = raw.trim().slice(0, 400);
    if (!text) return;
    const my = ++run.current;
    const youId = ++uid.current;
    const agentId = ++uid.current;
    const history: Turn[] = [
      ...msgs.filter((m) => m.text).map((m): Turn => ({ role: m.who === "you" ? "user" : "assistant", content: m.text })),
      { role: "user", content: text },
    ];
    const turnNo = msgs.filter((m) => m.who === "you").length;
    setMsgs((m) => [...m, { id: youId, who: "you", text, trace: [] }, { id: agentId, who: "agent", text: "", trace: [], pending: true }]);
    setBusy(true);
    setNotice(null);
    const patch = (fn: (m: Msg) => Msg) => setMsgs((list) => list.map((m) => (m.id === agentId ? fn(m) : m)));
    const t0 = performance.now();
    const key = getGroqKey();

    if (key) {
      const ac = new AbortController();
      ctrl.current = ac;
      try {
        const r = await runTurn({
          key,
          system: buildSystemPrompt(spec, dials),
          history,
          tools: spec.tools,
          temperature: temperatureOf(dials),
          maxTokens: maxTokensOf(dials),
          chaos: dials.chaos,
          signal: ac.signal,
          onTrace: (row) => run.current === my && patch((m) => ({ ...m, trace: [...m.trace, row] })),
          onToken: (tok) => run.current === my && patch((m) => ({ ...m, text: m.text + tok })),
        });
        setStats((p) => ({ ms: performance.now() - t0, tokens: p.tokens + r.tokens, cost: (p.tokens + r.tokens) * PRICE_PER_TOKEN }));
      } catch (e) {
        if (ac.signal.aborted || run.current !== my) return;
        patch((m) => ({ ...m, trace: [...m.trace, { k: "err", t: e instanceof Error ? e.message : "request failed" }] }));
      }
    } else {
      const { reply, trace } = demoReply(spec, text, turnNo, dials.chaos);
      const fast = reduced();
      for (const row of trace) {
        if (!fast) await sleep(380);
        if (run.current !== my) return;
        patch((m) => ({ ...m, trace: [...m.trace, row] }));
      }
      if (!fast) await sleep(320);
      for (let i = 0; i < reply.length; i += fast ? reply.length : 4) {
        if (run.current !== my) return;
        patch((m) => ({ ...m, text: reply.slice(0, i + 4) }));
        if (!fast) await sleep(14);
      }
      patch((m) => ({ ...m, text: reply }));
      setStats((p) => ({ ...p, ms: performance.now() - t0 }));
    }
    if (run.current !== my) return;
    patch((m) => ({ ...m, pending: false }));
    setBusy(false);
  };

  const share = async () => {
    if (!spec) return false;
    const url = `${window.location.origin}${window.location.pathname}#agent=${encodeShare(spec, dials)}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt("Copy this link to share your agent:", url);
    }
    return true;
  };

  return (
    <section id="lab" className="section wrap">
      <SectionHead
        label="(03) The lab"
        title={["Build", { em: "an agent" }]}
        note="Describe any agent in one sentence. My agents assemble it, you tune it, then you talk to it. It can look me up with a real tool."
      />

      <Reveal>
        <div className="forge">
          <Forge
            hasKey={hasKey}
            setHasKey={setHasKey}
            forging={forging}
            spec={spec}
            dials={dials}
            setDials={setDials}
            onForge={forge}
            onPreset={(p) => {
              stop();
              setNotice(null);
              load({ ...p });
            }}
            onToggleTool={toggleTool}
          />
          <div className="forge-main">
            <AgentCard ref={card} spec={spec} dials={dials} build={build} shared={shared} forging={forging} xray={xray} setXray={setXray} />
            <AgentChat spec={spec} msgs={msgs} busy={busy} live={hasKey} notice={notice} stats={stats} onSend={send} onShare={share} />
          </div>
        </div>
      </Reveal>

      <div className="grave-head">
        <div className="sec-label mono" data-inspect>
          Museum of failed agents
        </div>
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
