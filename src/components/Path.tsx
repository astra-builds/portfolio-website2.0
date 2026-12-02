import { EXPERIENCE } from "../data";
import { Reveal } from "./Reveal";
import { SectionHead } from "./SectionHead";

// The branch (lane 1) runs from its newest commit down to its oldest, then forks off main.
const B0 = EXPERIENCE.findIndex((c) => c.lane === 1);
const B1 = EXPERIENCE.length - 1 - [...EXPERIENCE].reverse().findIndex((c) => c.lane === 1);

function Graph({ i }: { i: number }) {
  const c = EXPERIENCE[i];
  const first = i === 0;
  const last = i === EXPERIENCE.length - 1;
  const inBranch = B0 >= 0 && i >= B0 && i <= B1;
  return (
    <div className="graph" aria-hidden>
      <i className="gline" style={{ top: first ? 30 : 0, ...(last ? { height: 30 } : { bottom: 0 }) }} />
      {inBranch && i !== B1 && <i className="gline side" style={{ top: i === B0 ? 30 : 0, bottom: 0 }} />}
      {inBranch && i === B1 && (
        <>
          {B0 !== B1 && <i className="gline side" style={{ top: 0, height: 30 }} />}
          <svg className="gbranch" viewBox="0 0 100 100" preserveAspectRatio="none">
            <path d="M65 0 C65 55, 22.5 45, 22.5 100" fill="none" vectorEffect="non-scaling-stroke" />
          </svg>
        </>
      )}
      <i className={`gdot ${c.lane ? "side" : ""} ${first ? "head" : ""} ${i === B0 ? "bhead" : ""}`} style={{ top: 30 }} />
    </div>
  );
}

export function Path() {
  return (
    <section id="path" className="section wrap">
      <SectionHead
        label="(05) Experience"
        title={["git", { em: "log --graph" }]}
        note="Roles, research, and internships. The violet branch is HumanJudge, where three roles run side by side."
      />
      <div className="commits">
        {EXPERIENCE.map((c, i) => (
          <Reveal key={c.hash} delay={60}>
            <div className={`commit ${c.lane ? "side" : ""}`}>
              <Graph i={i} />
              <div className="commit-body" data-inspect>
                <div className="commit-top mono">
                  <span className="hash">{c.hash}</span>
                  {c.ref && <span className="ref">{c.ref}</span>}
                  <span className="when">{c.when}</span>
                </div>
                <h3>{c.msg}</h3>
                <div className="where">@ {c.where}</div>
                {c.points.length > 0 && (
                  <ul>
                    {c.points.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
