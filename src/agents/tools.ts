// Tools the Lab agent can really call. They run in the visitor's browser.
import { AWARDS, CERTS, EDUCATION, EXPERIENCE, PROJECTS, RESEARCH, SIDE_PROJECTS, SKILLS } from "../data";
import type { ToolSchema } from "./groq";

export type ToolName = "about_kamrul" | "calculator" | "clock";

export const TOOL_INFO: Record<ToolName, { label: string; blurb: string }> = {
  about_kamrul: { label: "about_kamrul", blurb: "searches this portfolio" },
  calculator: { label: "calculator", blurb: "does exact arithmetic" },
  clock: { label: "clock", blurb: "tells the time in a city" },
};

export const TOOL_SCHEMAS: Record<ToolName, ToolSchema> = {
  about_kamrul: {
    type: "function",
    function: {
      name: "about_kamrul",
      description:
        "Search Kamrul Hasan Ujjal's portfolio: projects, experience, education, awards, certifications, research, skills, and contact details. Use it for ANY question about Kamrul.",
      parameters: { type: "object", properties: { query: { type: "string", description: "what to look up, e.g. 'projects' or 'evaluation experience'" } }, required: ["query"] },
    },
  },
  calculator: {
    type: "function",
    function: {
      name: "calculator",
      description: "Evaluate an arithmetic expression exactly. Supports + - * / % ^ and parentheses.",
      parameters: { type: "object", properties: { expression: { type: "string" } }, required: ["expression"] },
    },
  },
  clock: {
    type: "function",
    function: {
      name: "clock",
      description: "Current local time in a city (e.g. Dhaka, London, Tokyo, New York).",
      parameters: { type: "object", properties: { city: { type: "string" } }, required: ["city"] },
    },
  },
};

// ------------------------------------------------------------------ about_kamrul

type Doc = { kind: string; title: string; text: string };

const DOCS: Doc[] = [
  {
    kind: "overview",
    title: "Kamrul Hasan Ujjal",
    text: "Agentic AI Engineer based in Dhaka, Bangladesh. Builds LLM applications, multi-agent systems, AI evaluation tooling and automation with Python, LangGraph, LangChain, CrewAI and n8n. Founder of Inquest; works with HumanJudge on AI evaluation; B.Sc. Data Science student at UIU with a 4.00 CGPA.",
  },
  {
    kind: "contact",
    title: "Contact",
    text: "Email kamrul.hasan82747@gmail.com. GitHub github.com/astra-builds. LinkedIn linkedin.com/in/kamrul-hasan-ujjal-467b0736a. Open to agentic AI, LLM evaluation, LLM applications, automation and research collaborations. Hire, reach, email.",
  },
  ...PROJECTS.map((p) => ({ kind: "project", title: p.name, text: `${p.kind}. ${p.role}. ${p.long} Stack: ${p.stack.join(", ")}.` })),
  { kind: "project", title: "Smaller builds", text: SIDE_PROJECTS.map((p) => p.name).join("; ") + "." },
  ...EXPERIENCE.map((c) => ({ kind: "experience", title: `${c.msg}, ${c.where}`, text: `${c.when}. ${c.points.join(" ")}` })),
  ...EDUCATION.map((e) => ({ kind: "education", title: `${e.degree}, ${e.school}`, text: `${e.when}. ${e.score} ${e.scoreOf}. ${e.notes.join(". ")}.` })),
  ...AWARDS.map((a) => ({ kind: "award", title: a.title, text: `${a.rank}, ${a.issuer}, ${a.when}. ${a.detail}` })),
  { kind: "certification", title: "Certifications", text: CERTS.map((c) => `${c.name} (${c.issuer}${c.when ? `, ${c.when}` : ""})`).join("; ") + "." },
  { kind: "research", title: RESEARCH.title, text: `${RESEARCH.role}, ${RESEARCH.org}, ${RESEARCH.date}, prepared for the ${RESEARCH.venue}. ${RESEARCH.abstract}` },
  ...SKILLS.map((g) => ({ kind: "skill", title: `Skills: ${g.name}`, text: g.tools.map((t) => t.name).join(", ") + "." })),
];

/** Words that point at a whole category rather than a specific fact. */
const INTENTS: [RegExp, string][] = [
  [/\b(project|projects|built|build|builds|portfolio|made|work)\b/, "project"],
  [/\b(job|jobs|experience|role|roles|intern|internship|career|worked|company)\b/, "experience"],
  [/\b(study|studies|education|degree|university|college|school|cgpa|gpa|grade)\b/, "education"],
  [/\b(award|awards|achievement|achievements|scholarship|hackathon|won|prize|rank)\b/, "award"],
  [/\b(cert|certs|certificate|certificates|certification|certifications|certified)\b/, "certification"],
  [/\b(research|paper|publication|published|benchmark)\b/, "research"],
  [/\b(skill|skills|stack|tool|tools|tech|technologies|language|languages)\b/, "skill"],
  [/\b(contact|email|mail|hire|reach|linkedin|github)\b/, "contact"],
];

const STOP = new Set(["the", "and", "for", "what", "which", "has", "have", "does", "did", "his", "him", "about", "tell", "kamrul", "ujjal", "hasan", "with", "are", "was", "who", "how", "any", "all", "can", "you", "your", "me", "some"]);

export function searchPortfolio(query: string, limit = 4): Doc[] {
  const q = query.toLowerCase();
  const kinds = new Set(INTENTS.filter(([re]) => re.test(q)).map(([, k]) => k));
  // Words that only signal a category ("built", "awards") shouldn't also count as keyword hits.
  const words = q.split(/[^a-z0-9+.#-]+/).filter((w) => w.length > 1 && !STOP.has(w) && !INTENTS.some(([re]) => re.test(w)));
  const scored = DOCS.map((d, i) => {
    const title = d.title.toLowerCase();
    const text = d.text.toLowerCase();
    let s = kinds.has(d.kind) ? 3 : 0;
    for (const w of words) {
      if (title.includes(w)) s += 4;
      if (text.includes(w)) s += 1.5;
    }
    return { d, s, i };
  }).filter((x) => x.s > 0);
  if (!scored.length) return [DOCS[0], ...DOCS.filter((d) => d.kind === "project").slice(0, limit - 1)];
  return scored
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .slice(0, limit)
    .map((x) => x.d);
}

// ------------------------------------------------------------------ calculator

/** Recursive-descent arithmetic. Throws on anything that isn't math. */
export function calculate(expr: string): number {
  const src = expr.replace(/\s+/g, "").replace(/×/g, "*").replace(/÷/g, "/");
  if (!src || /[^0-9+\-*/%^().]/.test(src)) throw new Error("only numbers and + - * / % ^ ( ) are allowed");
  let i = 0;
  const peek = () => src[i];
  const num = (): number => {
    if (peek() === "(") {
      i++;
      const v = add();
      if (src[i++] !== ")") throw new Error("missing )");
      return v;
    }
    if (peek() === "-") {
      i++;
      return -num();
    }
    const m = /^\d*\.?\d+/.exec(src.slice(i));
    if (!m) throw new Error(`unexpected "${peek() ?? "end"}"`);
    i += m[0].length;
    return parseFloat(m[0]);
  };
  const pow = (): number => {
    const b = num();
    if (peek() === "^") {
      i++;
      return Math.pow(b, pow());
    }
    return b;
  };
  const mul = (): number => {
    let v = pow();
    while (peek() === "*" || peek() === "/" || peek() === "%") {
      const op = src[i++];
      const r = pow();
      v = op === "*" ? v * r : op === "/" ? v / r : v % r;
    }
    return v;
  };
  const add = (): number => {
    let v = mul();
    while (peek() === "+" || peek() === "-") {
      const op = src[i++];
      const r = mul();
      v = op === "+" ? v + r : v - r;
    }
    return v;
  };
  const v = add();
  if (i !== src.length) throw new Error(`unexpected "${src[i]}"`);
  if (!Number.isFinite(v)) throw new Error("result is not a finite number");
  return Math.round(v * 1e10) / 1e10;
}

// ------------------------------------------------------------------ clock

const ZONES: Record<string, string> = {
  dhaka: "Asia/Dhaka", london: "Europe/London", "new york": "America/New_York", nyc: "America/New_York",
  "san francisco": "America/Los_Angeles", "los angeles": "America/Los_Angeles", tokyo: "Asia/Tokyo",
  berlin: "Europe/Berlin", paris: "Europe/Paris", dubai: "Asia/Dubai", singapore: "Asia/Singapore",
  sydney: "Australia/Sydney", toronto: "America/Toronto", delhi: "Asia/Kolkata", mumbai: "Asia/Kolkata",
  "st. louis": "America/Chicago", "saint louis": "America/Chicago", chicago: "America/Chicago",
};

export function cityTime(city: string, now = new Date()): string {
  const key = city.trim().toLowerCase();
  const tz = ZONES[key] ?? (city.includes("/") ? city.trim() : undefined);
  if (!tz) throw new Error(`unknown city "${city}"`);
  const t = new Intl.DateTimeFormat("en-GB", { timeZone: tz, weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).format(now);
  return `${t} in ${city.trim()} (${tz})`;
}

// ------------------------------------------------------------------ dispatch

export type ToolOutcome = { ok: boolean; text: string; summary: string };

/** Run a tool by name with JSON-string arguments (as models send them). */
export function runTool(name: string, rawArgs: string): ToolOutcome {
  let args: Record<string, string> = {};
  try {
    args = rawArgs ? JSON.parse(rawArgs) : {};
  } catch {
    return { ok: false, text: "error: arguments were not valid JSON", summary: "bad arguments" };
  }
  try {
    if (name === "about_kamrul") {
      const hits = searchPortfolio(String(args.query ?? ""));
      return { ok: true, text: hits.map((h) => `[${h.kind}] ${h.title}: ${h.text}`).join("\n"), summary: `${hits.length} hits` };
    }
    if (name === "calculator") {
      const v = calculate(String(args.expression ?? ""));
      return { ok: true, text: String(v), summary: `= ${v}` };
    }
    if (name === "clock") {
      const t = cityTime(String(args.city ?? ""));
      return { ok: true, text: t, summary: t.split(" (")[0] };
    }
    return { ok: false, text: `error: no tool named ${name}`, summary: "unknown tool" };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "failed";
    return { ok: false, text: `error: ${msg}`, summary: msg };
  }
}
