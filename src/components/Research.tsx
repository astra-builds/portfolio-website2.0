import { useEffect, useMemo, useState } from "react";
import { C, RESEARCH } from "../data";
import { useInView } from "../hooks";
import { SectionHead } from "./SectionHead";

const PER_DOT = 50;
const PALETTE = [C.violet, C.blue, C.orange, C.pink, C.teal, C.lime, C.amber];

/** Counts up to `to` once `go` turns true. */
function useCount(to: number, go: boolean, ms = 1800) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!go) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setN(to);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / ms);
      setN(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, go, ms]);
  return n;
}

export function Research() {
  const dots = RESEARCH.evaluations / PER_DOT;
  const [fig, seen] = useInView<HTMLDivElement>(0.25);
  const count = useCount(RESEARCH.evaluations, seen);
  // Fixed pseudo-random order so dots land scattered, like evaluations arriving.
  const field = useMemo(
    () =>
      Array.from({ length: dots }, (_, i) => {
        const h = Math.sin(i * 12.9898) * 43758.5453;
        const r = h - Math.floor(h);
        return { d: Math.round(r * 1700), c: r > 0.9 ? PALETTE[i % PALETTE.length] : undefined };
      }),
    [dots]
  );

  return (
    <section id="research" className="band band-paper2">
      <div className="wrap section">
        <SectionHead label="(04) Research" title={["The", { em: "paper" }]} note="Published work on how AI agents should be judged: by people, on real tasks." />
        <article className="paper">
          <div className="paper-text">
            <div className="paper-venue mono">
              {RESEARCH.org} / {RESEARCH.date}
            </div>
            <h3 className="paper-title">{RESEARCH.title}</h3>
            <div className="paper-authors">
              {RESEARCH.role}, prepared for the <b>{RESEARCH.venue}</b>
            </div>
            <p className="paper-abs">{RESEARCH.abstract}</p>
            {RESEARCH.href && (
              <a className="btn btn-solid" href={RESEARCH.href} target="_blank" rel="noreferrer">
                Read the paper <span>↗</span>
              </a>
            )}
          </div>
          <figure className={`paper-fig ${seen ? "in" : ""}`} ref={fig}>
            <div className="pf-count">
              <b>{count.toLocaleString("en-US")}+</b>
              <span>human evaluations</span>
            </div>
            <div className="dotfield" aria-hidden>
              {field.map((f, i) => (
                <i key={i} style={{ ["--d" as string]: `${f.d}ms`, background: f.c }} />
              ))}
            </div>
            <figcaption className="mono">Fig. 1: each dot is {PER_DOT} human judgments</figcaption>
          </figure>
        </article>
      </div>
    </section>
  );
}
