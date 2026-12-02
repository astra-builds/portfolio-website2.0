import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { EVIDENCE, PROJECTS, SKILLS } from "./data";
import { SystemDiagram } from "./components/SystemDiagram";
import { callTrace } from "./components/Toolbelt";
import { spanProgress } from "./components/Education";
import { Contact } from "./components/Contact";

describe("content data", () => {
  it("every skill points at evidence that exists", () => {
    for (const g of SKILLS) for (const t of g.tools) for (const id of t.usedIn) expect(EVIDENCE[id], `${t.name} → ${id}`).toBeDefined();
  });

  it("every project has a pipeline of at least three steps", () => {
    for (const p of PROJECTS) expect(p.flow.length).toBeGreaterThanOrEqual(3);
  });
});

describe("SystemDiagram", () => {
  it("renders one node per pipeline step", () => {
    const p = PROJECTS[0];
    const { container } = render(<SystemDiagram project={p} run={false} />);
    expect(container.querySelectorAll(".sd-node")).toHaveLength(p.flow.length);
    expect(container.querySelectorAll(".sd-edge")).toHaveLength(p.flow.length - 1);
    expect(screen.getByText(p.flow[1].label)).toBeTruthy();
  });
});

describe("Toolbelt call trace", () => {
  it("lists where a tool was used and sums it up", () => {
    const g = SKILLS.find((s) => s.id === "eval")!;
    const t = g.tools.find((x) => x.name === "Human evaluation")!;
    const rows = callTrace(g, t);
    expect(rows[0].k).toBe("plan");
    expect(rows.filter((r) => r.k === "tool")).toHaveLength(t.usedIn.length);
    expect(rows.at(-1)?.t).toMatch(/paper/);
  });

  it("says so when a tool has no linked evidence", () => {
    const g = SKILLS.find((s) => s.id === "automation")!;
    const rows = callTrace(g, g.tools.find((x) => x.name === "n8n")!);
    expect(rows.map((r) => r.k)).toEqual(["plan", "think"]);
  });
});

describe("spanProgress", () => {
  it("clamps to 0..1", () => {
    expect(spanProgress("2025-01-01", "2026-01-01", new Date("2024-06-01"))).toBe(0);
    expect(spanProgress("2025-01-01", "2026-01-01", new Date("2027-06-01"))).toBe(1);
    expect(spanProgress("2025-01-01", "2027-01-01", new Date("2026-01-01"))).toBeCloseTo(0.5, 2);
  });
});

describe("Contact", () => {
  it("shows the new email address", () => {
    render(<Contact onGather={() => {}} built="" />);
    expect(screen.getByText("kamrul.hasan82747@gmail.com")).toBeTruthy();
    expect(screen.queryByText(/mintora/)).toBeNull();
  });
});
