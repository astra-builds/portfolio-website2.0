import { CERTS, EDUCATION } from "../data";
import { Reveal } from "./Reveal";
import { SectionHead } from "./SectionHead";

/** Share of a date span already behind us, 0..1. */
export function spanProgress(from: string, to: string, now = new Date()) {
  const a = new Date(from).getTime();
  const b = new Date(to).getTime();
  return Math.min(1, Math.max(0, (now.getTime() - a) / (b - a)));
}

export function Education() {
  return (
    <section id="education" className="section wrap">
      <SectionHead
        label="(07) Education"
        title={["Training", { em: "run" }]}
        note="How the model was trained so far: a science foundation, a data science degree, and an AWS-funded specialization."
      />
      <ol className="stages">
        {EDUCATION.map((e, i) => {
          const p = e.span ? spanProgress(e.span.from, e.span.to) : undefined;
          return (
            <Reveal as="li" key={e.id} delay={i * 110} className="stage">
              <div className="stage-head">
                <span className="stage-n">{e.stage}</span>
                <span className="mono">{e.when}</span>
              </div>
              <div className="stage-score">
                <b>{e.score}</b>
                <span className="mono">{e.scoreOf}</span>
              </div>
              <h3>{e.degree}</h3>
              <div className="stage-school">{e.school}</div>
              {p !== undefined && (
                <div className="stage-bar" role="img" aria-label={`${Math.round(p * 100)}% of the degree completed`}>
                  <i style={{ width: `${p * 100}%` }} />
                  <span className="mono">
                    {Math.round(p * 100)}% complete
                  </span>
                </div>
              )}
              <ul>
                {e.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </Reveal>
          );
        })}
      </ol>

      <div className="ckpts">
        <div className="ckpts-label">Certifications</div>
        <div className="ckpts-row">
          {CERTS.map((c, i) => (
            <Reveal key={c.id} delay={i * 90} className="ckpt">
              <span className="ckpt-tick" aria-hidden>
                ✓
              </span>
              <div>
                <b>{c.name}</b>
                <span className="mono">
                  {c.issuer}
                  {c.when && ` / ${c.when}`}
                </span>
                {c.credential && <span className="mono ckpt-id">ID {c.credential}</span>}
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
