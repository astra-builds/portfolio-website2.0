import { forwardRef } from "react";
import type { FlowNode, Project } from "../data";

/**
 * A project's pipeline, drawn as connected nodes. With `run`, a packet travels the
 * edges and each node lights up in turn (timing comes from --step in CSS).
 */
export const SystemDiagram = forwardRef<HTMLDivElement, { project: Project; run: boolean }>(function SystemDiagram({ project, run }, ref) {
  const { flow } = project;
  return (
    <div ref={ref} className={`sd ${run ? "go" : ""}`} style={{ ["--count" as string]: flow.length }} role="list" aria-label={`How ${project.name} works`}>
      {flow.map((node, i) => (
        <Node key={node.role} node={node} i={i} last={i === flow.length - 1} />
      ))}
    </div>
  );
});

function Node({ node, i, last }: { node: FlowNode; i: number; last: boolean }) {
  const stack = Math.min(node.n ?? 1, 3);
  return (
    <>
      <div className="sd-node" role="listitem" data-node={node.role} style={{ ["--c" as string]: node.color, ["--i" as string]: i }}>
        <div className="sd-card">
          {stack > 1 && <span className="sd-stack" aria-hidden style={{ ["--s" as string]: stack - 1 }} />}
          <span className="sd-role mono">{node.role}</span>
          <b>{node.label}</b>
        </div>
        <p className="sd-does">{node.does}</p>
      </div>
      {!last && (
        <div className="sd-edge" aria-hidden style={{ ["--i" as string]: i, ["--c" as string]: node.color }}>
          <i />
        </div>
      )}
    </>
  );
}

/** Tiny static version for the hero cards: one dot per step, joined by a line. */
export function FlowGlyph({ project }: { project: Project }) {
  const n = project.flow.length;
  const gap = 56 / Math.max(1, n - 1);
  return (
    <svg className="flow-glyph" viewBox="0 0 74 74" aria-hidden>
      <rect width="74" height="74" rx="10" fill="var(--ink)" />
      <path d={`M9 ${37} H${9 + gap * (n - 1)}`} stroke="var(--paper)" strokeOpacity=".35" strokeWidth="1.5" strokeDasharray="3 3" />
      {project.flow.map((f, i) => (
        <g key={f.role}>
          {(f.n ?? 1) > 1 && <circle cx={9 + gap * i} cy={37} r="10" fill="none" stroke={f.color} strokeOpacity=".5" />}
          <circle cx={9 + gap * i} cy={37} r={i === n - 1 ? 6.5 : 5} fill={f.color} />
        </g>
      ))}
      <text x="9" y="64" fill="var(--paper)" fillOpacity=".6" fontSize="8" fontFamily="DM Mono, monospace">
        {n} steps
      </text>
    </svg>
  );
}
