import { useEffect, useState } from "react";
import { EVIDENCE, SKILLS, type Evidence, type SkillGroup, type Skill } from "../data";
import { SectionHead } from "./SectionHead";

const CURSOR = "M3 2.5v17.2l4.6-4.2 3.2 7.4 3.1-1.4-3.2-7.2h6.3L3 2.5Z";

type Row = { id: number; k: "plan" | "tool" | "think" | "ok"; t: string; ev?: Evidence };

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");

function plural(n: number, word: string) {
  return `${n} ${word}${n === 1 ? "" : word.endsWith("s") ? "" : "s"}`;
}

/** The trace printed when a tool is "called": where it was actually used. */
export function callTrace(group: SkillGroup, tool: Skill): Row[] {
  const ev = tool.usedIn.map((id) => EVIDENCE[id]).filter(Boolean);
  const rows: Row[] = [{ id: 0, k: "plan", t: `${slug(group.name)}.${slug(tool.name)}()` }];
  if (!ev.length) rows.push({ id: 1, k: "think", t: "part of my everyday stack. Ask me about it." });
  ev.forEach((e, i) => rows.push({ id: i + 1, k: "tool", t: e.label, ev: e }));
  if (ev.length) {
    const counts = new Map<string, number>();
    ev.forEach((e) => counts.set(e.kind, (counts.get(e.kind) ?? 0) + 1));
    rows.push({ id: 99, k: "ok", t: [...counts].map(([k, n]) => plural(n, k)).join(", ") });
  }
  return rows;
}

const reduced = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export function Toolbelt({ onOpenProject }: { onOpenProject: (i: number) => void }) {
  const [sel, setSel] = useState({ g: 0, t: 0 });
  const [shown, setShown] = useState(0);
  const group = SKILLS[sel.g];
  const tool = group.tools[sel.t];
  const rows = callTrace(group, tool);

  // Print the trace one line at a time.
  useEffect(() => {
    if (reduced()) {
      setShown(rows.length);
      return;
    }
    setShown(0);
    let n = 0;
    const id = setInterval(() => {
      n++;
      setShown(n);
      if (n >= rows.length) clearInterval(id);
    }, 130);
    return () => clearInterval(id);
  }, [sel.g, sel.t, rows.length]);

  const openCase = (e: Evidence) => {
    if (e.project === undefined) return;
    onOpenProject(e.project);
    document.getElementById("work")?.scrollIntoView({ behavior: reduced() ? "auto" : "smooth" });
  };

  return (
    <section id="skills" className="band band-ink">
      <div className="wrap section">
        <SectionHead
          label="(02) Skills"
          title={["Tool", { em: "belt" }]}
          note="Every tool here is linked to where I actually used it. Point at one to call it."
        />
        <div className="belt">
          <div className="registry">
            {SKILLS.map((g, gi) => (
              <div key={g.id} className={`reg-row ${gi === sel.g ? "on" : ""}`} style={{ ["--c" as string]: g.color, ["--ci" as string]: g.ink }}>
                <div className="reg-tag">
                  <svg width="20" height="24" viewBox="0 0 22 26" fill="none" aria-hidden>
                    <path d={CURSOR} fill={g.color} stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
                  </svg>
                  <span>{g.name}</span>
                </div>
                <div className="reg-tools">
                  {g.tools.map((t, ti) => {
                    const on = gi === sel.g && ti === sel.t;
                    const pick = () => setSel({ g: gi, t: ti });
                    return (
                      <button key={t.name} className={`tool ${on ? "on" : ""}`} aria-pressed={on} onMouseEnter={pick} onFocus={pick} onClick={pick}>
                        {t.name}
                        {t.usedIn.length > 0 && <sup>{t.usedIn.length}</sup>}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="calllog" style={{ ["--c" as string]: group.color }} aria-live="polite">
            <div className="trace-head">
              <span>
                <i className="dot-live" /> tool call
              </span>
              <span>{group.name}</span>
            </div>
            <div className="cl-tool">{tool.name}</div>
            <div className="cl-lines">
              {rows.slice(0, shown).map((r) => (
                <div key={`${sel.g}-${sel.t}-${r.id}`} className={`tl tl-${r.k}`}>
                  <span className="tl-g">{r.k === "plan" ? "◇" : r.k === "tool" ? "▸" : r.k === "ok" ? "✓" : "…"}</span>
                  {r.ev ? (
                    <span>
                      <em className="cl-kind">{r.ev.kind}</em>{" "}
                      {r.ev.project !== undefined ? (
                        <button className="cl-link" onClick={() => openCase(r.ev!)}>
                          {r.t} ↗
                        </button>
                      ) : (
                        r.t
                      )}
                    </span>
                  ) : (
                    <span>{r.k === "plan" ? `call ${r.t}` : r.t}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
