import { useState } from "react";
import { AWARDS } from "../data";
import { useInView } from "../hooks";
import { SectionHead } from "./SectionHead";

export function Awards() {
  const [open, setOpen] = useState<string | null>(null);
  const [ref, seen] = useInView<HTMLOListElement>(0.2);
  return (
    <section id="awards" className="band band-ink">
      <div className="wrap section">
        <SectionHead
          label="(06) Awards"
          title={["Leader", { em: "board" }]}
          note="Ranked like an eval: where I placed, and against how many."
        />
        <ol className={`board ${seen ? "in" : ""}`} ref={ref}>
          {AWARDS.map((a, i) => {
            const isOpen = open === a.id;
            return (
              <li key={a.id} className={`brow ${isOpen ? "open" : ""}`} style={{ ["--i" as string]: i }}>
                <button className="brow-head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : a.id)}>
                  <span className="brow-rank">{a.rank}</span>
                  <span className="brow-main">
                    <b>{a.title}</b>
                    <span className="mono">
                      {a.issuer} / {a.when}
                    </span>
                  </span>
                  <span className="brow-field">
                    {a.beat !== undefined && (
                      <span className="brow-bar" role="img" aria-label={`ahead of ${a.beat}% of the field`}>
                        <i style={{ width: `${a.beat}%` }} />
                      </span>
                    )}
                    <span className="mono">{a.field}</span>
                  </span>
                  <span className="brow-plus" aria-hidden>
                    {isOpen ? "−" : "+"}
                  </span>
                </button>
                <div className="brow-body">
                  <div>
                    <p>{a.detail}</p>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
