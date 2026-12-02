// All site content lives here. Components only render it.

/** The seven agent colours from the intro (src/agents/engine.ts), reused as the site's palette. */
export const C = {
  violet: "#7C3AED",
  blue: "#2F5BFF",
  orange: "#FF4D2E",
  pink: "#FF2E93",
  teal: "#00A896",
  lime: "#7DC400",
  amber: "#FFA400",
} as const;

// ------------------------------------------------------------------ projects

/** One step in a project's pipeline. `n` > 1 draws a stack (e.g. many jurors). */
export type FlowNode = { role: string; label: string; does: string; color: string; n?: number };

export type Project = {
  id: string;
  name: string;
  role: string;
  year: string;
  kind: string;
  blurb: string;
  long: string;
  stack: string[];
  color: string;
  flow: FlowNode[];
  links?: { label: string; href: string }[];
};

export const PROJECTS: Project[] = [
  {
    id: "inquest",
    name: "Inquest",
    role: "Founder & developer",
    year: "2026 — now",
    kind: "Evaluation layer for LLM apps",
    blurb: "Measure model quality before it reaches users.",
    long: "An evaluation layer that helps developers measure, compare, and assess model quality before release. An LLM-as-a-Judge framework turns subjective outputs into structured metrics, and regression detection flags quality changes caused by model updates, prompt edits, or configuration changes.",
    stack: ["LLM-as-a-Judge", "Next.js 16", "React 19", "TypeScript", "Tailwind CSS 4"],
    color: C.orange,
    flow: [
      { role: "collect", label: "Model outputs", does: "responses gathered per dataset and experiment", color: C.blue },
      { role: "judge", label: "LLM judge", does: "scores each output against a rubric", color: C.violet, n: 3 },
      { role: "measure", label: "Metrics", does: "subjective quality becomes comparable numbers", color: C.teal },
      { role: "guard", label: "Regression alert", does: "flags drops after a model or prompt change", color: C.orange },
    ],
  },
  {
    id: "monolith",
    name: "MONOLITH",
    role: "Builder",
    year: "Current",
    kind: "Autonomous orchestration engine",
    blurb: "Natural language in. Adaptive execution out.",
    long: "A personal orchestration engine that turns natural-language intent into structured plans, constraint-aware schedules, and adaptive execution timelines. It combines deterministic scheduling, AI-driven reasoning, and local-first intelligence in an intentionally brutalist interface.",
    stack: ["Python", "LLM reasoning", "Deterministic scheduling", "Local-first"],
    color: C.violet,
    flow: [
      { role: "listen", label: "Intent", does: "a goal written in plain language", color: C.blue },
      { role: "plan", label: "Planner", does: "breaks the goal into structured tasks", color: C.violet },
      { role: "schedule", label: "Scheduler", does: "fits tasks around real constraints", color: C.amber },
      { role: "adapt", label: "Timeline", does: "re-plans when the day changes", color: C.teal },
    ],
  },
  {
    id: "jhutlink",
    name: "Jhutlink",
    role: "Builder",
    year: "Current",
    kind: "AI-native B2B SaaS",
    blurb: "Textile waste, routed to its next useful life.",
    long: "An AI-native B2B platform connecting textile waste generators directly with recyclers, manufacturers, and entrepreneurs, so discovery and collaboration across the textile reuse ecosystem stop depending on middlemen.",
    stack: ["AI-native SaaS", "Matching", "Marketplace", "Sustainability"],
    color: C.blue,
    flow: [
      { role: "list", label: "Waste generator", does: "factories post leftover textile", color: C.amber },
      { role: "match", label: "AI matcher", does: "pairs material with the right buyer", color: C.violet },
      { role: "route", label: "Recyclers & makers", does: "recyclers, manufacturers, entrepreneurs", color: C.teal, n: 3 },
    ],
  },
  {
    id: "grandjury",
    name: "GrandJury",
    role: "Contributor",
    year: "2026",
    kind: "Open-source human evaluation",
    blurb: "Pluralistic human evaluation for AI in production.",
    long: "Contributed to an open-source, pluralistic human evaluation framework for assessing AI systems in production. Built integration tutorials showing GrandJury inside Python scripts, Streamlit, and FastAPI applications.",
    stack: ["Python", "FastAPI", "Streamlit", "Human evaluation", "Open source"],
    color: C.lime,
    flow: [
      { role: "ship", label: "AI app", does: "a production model answers real users", color: C.blue },
      { role: "review", label: "Human jurors", does: "many people judge the same output", color: C.pink, n: 3 },
      { role: "verdict", label: "Pluralistic score", does: "disagreement kept, not averaged away", color: C.lime },
    ],
  },
  {
    id: "research-crew",
    name: "AI Research Crew",
    role: "Builder",
    year: "Project",
    kind: "Multi-agent research system",
    blurb: "A crew of agents that researches and writes the report.",
    long: "A multi-agent system for automated research, information gathering, and report generation. Built with CrewAI so each agent owns one focused role and hands its work to the next.",
    stack: ["CrewAI", "Python", "Multi-agent", "Report generation"],
    color: C.teal,
    flow: [
      { role: "ask", label: "Question", does: "a research brief", color: C.blue },
      { role: "research", label: "Researcher", does: "gathers sources", color: C.violet },
      { role: "analyse", label: "Analyst", does: "keeps what holds up", color: C.amber },
      { role: "write", label: "Writer", does: "drafts the report", color: C.teal },
    ],
  },
  {
    id: "luxury-travel",
    name: "Luxury Travel Consultant",
    role: "Builder",
    year: "Project",
    kind: "Conversational AI assistant",
    blurb: "Personalized luxury travel, planned in conversation.",
    long: "An AI travel assistant that gives personalized luxury travel recommendations and planning support, taking a traveler from a first idea to a considered itinerary through conversation.",
    stack: ["LLM application", "Recommendations", "Conversation design"],
    color: C.pink,
    flow: [
      { role: "chat", label: "Traveler", does: "describes the trip they want", color: C.blue },
      { role: "advise", label: "Concierge LLM", does: "asks, suggests, and narrows down", color: C.pink },
      { role: "deliver", label: "Itinerary", does: "a plan the traveler can book", color: C.amber },
    ],
  },
];

/** Smaller builds, used as evidence for skills. */
export const SIDE_PROJECTS = [
  { id: "persona-posts", name: "Persona LinkedIn Post Generator" },
  { id: "miyu", name: "Miyu-san, anime AI assistant" },
  { id: "expression2meme", name: "Expression2Meme" },
  { id: "interview", name: "AI Interview Tool" },
  { id: "salah", name: "Productivity app with Salah tracker" },
  { id: "eda", name: "Opportunity EDA report" },
  { id: "layoffs", name: "Layoff data cleaning (SQL)" },
  { id: "portfolio", name: "This portfolio" },
];

// ------------------------------------------------------------------ experience

/** lane 1 = the HumanJudge branch in the git graph. */
export type Commit = {
  hash: string;
  ref?: string;
  msg: string;
  where: string;
  when: string;
  lane: 0 | 1;
  points: string[];
};

export const EXPERIENCE: Commit[] = [
  {
    hash: "inquest",
    ref: "HEAD → main",
    msg: "Founder & Developer",
    where: "Inquest",
    when: "Nov 2026 — now",
    lane: 0,
    points: [
      "Building an evaluation layer that helps developers measure, compare, and assess LLM quality before it reaches users.",
      "Designed an LLM-as-a-Judge framework that turns subjective model outputs into structured metrics across datasets and experiments.",
      "Developing regression detection for quality changes caused by model updates, prompt edits, or configuration changes.",
      "Building a type-safe foundation with Next.js 16, React 19, TypeScript, and Tailwind CSS 4, with its own brand identity.",
    ],
  },
  {
    hash: "olympia",
    ref: "humanjudge",
    msg: "Product Developer, Olympia",
    where: "HumanJudge",
    when: "Oct 2026 — now",
    lane: 1,
    points: [],
  },
  {
    hash: "uiu-dsc",
    msg: "Executive, IT Wing",
    where: "UIU Data Science Club",
    when: "Aug 2026 — now",
    lane: 0,
    points: [],
  },
  {
    hash: "scri",
    msg: "Research Intern",
    where: "Scientific and Critical Research Institute",
    when: "Aug 2026 — Oct 2026",
    lane: 0,
    points: ["Assigned to the Academia-Industry Innovation Centre (AIIC)."],
  },
  {
    hash: "flyrank",
    msg: "Backend AI Engineer Intern",
    where: "FlyRank AI",
    when: "Jul 2026 — Oct 2026",
    lane: 0,
    points: [],
  },
  {
    hash: "devrel",
    msg: "Developer Advocate",
    where: "HumanJudge",
    when: "Jun 2026 — now",
    lane: 1,
    points: [
      "Co-authored “Benchmarks for the AI Agents Companies Actually Ship”, prepared for the Berkeley RDI Agentic AI Summit 2026.",
      "Wrote technical documentation and developer resources supporting platform adoption and demos.",
      "Tested end-to-end onboarding and integration pipelines and turned the issues found into actionable fixes.",
      "Built integration tutorials for GrandJury with Python scripts, Streamlit, and FastAPI apps.",
    ],
  },
  {
    hash: "evaluator",
    msg: "AI Evaluator & Research Contributor",
    where: "HumanJudge",
    when: "May 2026 — now",
    lane: 1,
    points: [
      "Member of the R&D community researching human evaluation infrastructure for AI systems and agents.",
      "Works in the Developer Workflow stream: integrations, evaluation workflows, and developer tooling.",
      "Earned AI Expert Reviewer status and a letter of recommendation from the co-founder.",
    ],
  },
  {
    hash: "slu",
    msg: "Data Visualization Associate Intern",
    where: "Saint Louis University",
    when: "Jul 2025 — Sep 2025",
    lane: 0,
    points: [
      "Led the team, coordinating tasks and keeping the analysis projects on track.",
      "Turned large, messy applicant and campaign datasets into visuals that show key trends at a glance.",
      "Built an interactive dashboard for leadership to track key metrics in real time.",
      "Analyzed cohorts, applicant trends, and campaigns to surface performance patterns.",
    ],
  },
];

// ------------------------------------------------------------------ research

export const RESEARCH = {
  id: "benchmarks",
  title: "Benchmarks for the AI Agents Companies Actually Ship",
  org: "HumanJudge",
  date: "Aug 2, 2026",
  venue: "Berkeley RDI Agentic AI Summit 2026",
  role: "Co-author",
  evaluations: 20000,
  abstract:
    "A human-in-the-loop benchmark comparing foundation LLMs with vertical AI agents on the commercial tasks companies actually deploy them for. Instead of synthetic test sets, the study rests on more than 20,000 human evaluations of real task outputs.",
  href: undefined as string | undefined,
};

// ------------------------------------------------------------------ education

export const EDUCATION = [
  {
    id: "acc",
    stage: "Foundation",
    school: "Adamjee Cantonment College",
    degree: "Higher Secondary Certificate, Science",
    when: "Completed Oct 2024",
    score: "5.00",
    scoreOf: "GPA, 90.15%",
    notes: ["Section Representative, ACC Eco Amica Club", "Member, ACC Photography Club"],
  },
  {
    id: "uiu",
    stage: "Degree",
    school: "United International University",
    degree: "B.Sc. in Data Science",
    when: "Aug 2025 — Dec 2029",
    score: "4.00",
    scoreOf: "CGPA out of 4.00",
    notes: ["Currently in the 3rd trimester", "UIU Data Science Club: R&D Wing member, IT Wing executive"],
    span: { from: "2025-08-01", to: "2029-12-31" },
  },
  {
    id: "udacity",
    stage: "Specialization",
    school: "Udacity × Amazon Web Services",
    degree: "AWS AI Programmer Nanodegree",
    when: "Aug 2026 — now",
    score: "100%",
    scoreOf: "scholarship, funded by AWS",
    notes: ["Earned by ranking in the top 4,500 of up to 100,000 learners in the AWS AI Practitioner Challenge"],
  },
];

export const CERTS = [
  { id: "oci", name: "OCI 2025 AI Foundations Associate", issuer: "Oracle", when: "", credential: undefined as string | undefined },
  { id: "sql", name: "Intermediate SQL", issuer: "DataCamp", when: "Nov 2025", credential: "ISQL0010460066333" },
  { id: "agents-track", name: "AI Agents skill track", issuer: "DataCamp", when: "", credential: undefined as string | undefined },
];

// ------------------------------------------------------------------ awards

/** `beat` is the share of the field ranked below; only set when the field size is known. */
export const AWARDS = [
  {
    id: "uiu-merit",
    rank: "Top 1%",
    title: "100% merit scholarship",
    issuer: "United International University",
    when: "Every trimester",
    field: "Data Science department",
    beat: 99,
    detail: "Full merit-based tuition scholarship for ranking in the top 1% of the department, renewed every trimester so far.",
  },
  {
    id: "aws",
    rank: "Top 4.5%",
    title: "AWS AI Programmer Nanodegree scholarship",
    issuer: "Amazon Web Services × Udacity",
    when: "Aug 2026",
    field: "4,500 of up to 100,000",
    beat: 95.5,
    detail: "Ranked among the top 4,500 of up to 100,000 participants in the AWS AI Practitioner Challenge. Earned a fully funded AWS AI Programmer Nanodegree and a 3-month AWS Skill Builder subscription.",
  },
  {
    id: "gemma",
    rank: "5th",
    title: "Build with Gemma @ Bangladesh 2026",
    issuer: "Google Developer Groups",
    when: "Jul 2026",
    field: "offline segment, team Kala Bhuna",
    beat: undefined as number | undefined,
    detail: "Placed 5th in the offline segment with team Kala Bhuna, designing and building an AI-powered solution under hackathon time pressure.",
  },
  {
    id: "lor",
    rank: "Expert",
    title: "AI Expert Reviewer status",
    issuer: "HumanJudge",
    when: "2026",
    field: "with a letter of recommendation from the co-founder",
    beat: undefined as number | undefined,
    detail: "Earned AI Expert Reviewer status for evaluation work and received a letter of recommendation from HumanJudge's co-founder.",
  },
];

// ------------------------------------------------------------------ skills

export type Skill = { name: string; usedIn: string[] };
export type SkillGroup = { id: string; name: string; color: string; ink: string; tools: Skill[] };

/** `usedIn` holds ids from PROJECTS, SIDE_PROJECTS, EXPERIENCE, CERTS, AWARDS, EDUCATION or RESEARCH. */
export const SKILLS: SkillGroup[] = [
  {
    id: "agents",
    name: "Agents",
    color: C.violet,
    ink: "#fff",
    tools: [
      { name: "CrewAI", usedIn: ["research-crew", "agents-track"] },
      { name: "LangGraph", usedIn: ["agents-track"] },
      { name: "LangChain", usedIn: ["agents-track"] },
      { name: "Multi-agent design", usedIn: ["research-crew", "monolith"] },
      { name: "Planning & scheduling", usedIn: ["monolith"] },
    ],
  },
  {
    id: "llm",
    name: "LLM apps",
    color: C.blue,
    ink: "#fff",
    tools: [
      { name: "Python", usedIn: ["monolith", "research-crew", "grandjury", "devrel", "flyrank"] },
      { name: "FastAPI", usedIn: ["grandjury", "devrel"] },
      { name: "Streamlit", usedIn: ["grandjury", "devrel"] },
      { name: "Gemma", usedIn: ["gemma"] },
      { name: "Groq / Llama", usedIn: ["portfolio"] },
      { name: "Conversational AI", usedIn: ["luxury-travel", "miyu", "interview", "persona-posts"] },
    ],
  },
  {
    id: "eval",
    name: "Evaluation",
    color: C.orange,
    ink: "#fff",
    tools: [
      { name: "LLM-as-a-Judge", usedIn: ["inquest"] },
      { name: "Regression detection", usedIn: ["inquest"] },
      { name: "Human evaluation", usedIn: ["benchmarks", "grandjury", "evaluator", "lor"] },
      { name: "Benchmarking", usedIn: ["benchmarks"] },
    ],
  },
  {
    id: "automation",
    name: "Automation",
    color: C.teal,
    ink: "#fff",
    tools: [
      { name: "n8n", usedIn: [] },
      { name: "Integrations", usedIn: ["devrel", "evaluator"] },
      { name: "Backend AI", usedIn: ["flyrank"] },
    ],
  },
  {
    id: "data",
    name: "Data",
    color: C.amber,
    ink: "#0F0F0D",
    tools: [
      { name: "SQL", usedIn: ["sql", "layoffs"] },
      { name: "Data visualization", usedIn: ["slu"] },
      { name: "Dashboards", usedIn: ["slu"] },
      { name: "EDA", usedIn: ["eda", "slu"] },
      { name: "Computer vision", usedIn: ["expression2meme"] },
    ],
  },
  {
    id: "product",
    name: "Product",
    color: C.pink,
    ink: "#fff",
    tools: [
      { name: "Next.js", usedIn: ["inquest"] },
      { name: "React & TypeScript", usedIn: ["inquest", "portfolio"] },
      { name: "Tailwind CSS", usedIn: ["inquest", "portfolio"] },
      { name: "AWS", usedIn: ["udacity", "aws"] },
      { name: "Oracle Cloud AI", usedIn: ["oci"] },
      { name: "Technical writing", usedIn: ["devrel", "benchmarks"] },
    ],
  },
];

export type EvidenceKind = "case file" | "build" | "role" | "paper" | "certificate" | "award" | "program";
export type Evidence = { id: string; label: string; kind: EvidenceKind; project?: number };

/** Everything a skill can point at, keyed by id. */
export const EVIDENCE: Record<string, Evidence> = Object.fromEntries(
  [
    ...PROJECTS.map((p, i): Evidence => ({ id: p.id, label: p.name, kind: "case file", project: i })),
    ...SIDE_PROJECTS.map((p): Evidence => ({ id: p.id, label: p.name, kind: "build" })),
    ...EXPERIENCE.map((c): Evidence => ({ id: c.hash, label: `${c.msg}, ${c.where}`, kind: "role" })),
    ...CERTS.map((c): Evidence => ({ id: c.id, label: `${c.name}, ${c.issuer}`, kind: "certificate" })),
    ...AWARDS.map((a): Evidence => ({ id: a.id, label: a.title, kind: "award" })),
    ...EDUCATION.map((e): Evidence => ({ id: e.id, label: e.degree, kind: "program" })),
    { id: RESEARCH.id, label: RESEARCH.title, kind: "paper" } as Evidence,
  ].map((e) => [e.id, e])
);

/** Flat list for the hero ticker. */
export const STACK = SKILLS.flatMap((g) => g.tools.map((t) => t.name));

// ------------------------------------------------------------------ lab & manifesto
export const GRAVE = [
  {
    name: "The Over-Eager Intern",
    born: "Mar 2024",
    died: "4 min later",
    epitaph: "Booked 41 meetings before anyone could say ‘calendar’.",
    lesson: "Rate-limit side effects, not tokens.",
  },
  {
    name: "Infinite Polite Loop",
    born: "Aug 2024",
    died: "turn 3,214",
    epitaph: "Two agents thanked each other until the budget ran out.",
    lesson: "Every loop needs an exit condition.",
  },
  {
    name: "The Cache Poet",
    born: "Jan 2025",
    died: "10/10 on a haiku",
    epitaph: "A judge that rated everything 10 because the prompt said ‘be generous’.",
    lesson: "Calibrate your judges against humans.",
  },
  {
    name: "Ghost in the Browser",
    born: "Jun 2025",
    died: "cookie banner #9",
    epitaph: "Clicked the same pop-up forever. It was the one that created it.",
    lesson: "Agents need a sense of déjà vu.",
  },
];


export const PRINCIPLES = [
  { n: "01", t: "Autonomy is a dial, not a switch.", d: "Start at 20%. Earn the rest with evidence." },
  { n: "02", t: "Every tool call is a liability.", d: "Give agents fewer, sharper tools — and a budget." },
  { n: "03", t: "Judge the trajectory, not the answer.", d: "A right answer by a wrong path is a bug waiting." },
  { n: "04", t: "Boring infra beats clever prompts.", d: "Retries, traces and timeouts win quietly." },
];


export type Step = { k: "plan" | "tool" | "think" | "err" | "retry" | "ok"; t: string; ms: number };
export type Scenario = {
  id: string;
  label: string;
  goal: string;
  steps: Step[];
  fail: Step[];
  summary: string;
};

export const SCENARIOS: Scenario[] = [
  {
    id: "invoices",
    label: "Reconcile invoices",
    goal: "Reconcile Q3 invoices against the bank feed",
    steps: [
      { k: "plan", t: "plan → [fetch, match, flag, report]", ms: 500 },
      { k: "tool", t: "sql.query(invoices, q3) · 1,284 rows", ms: 650 },
      { k: "tool", t: "bank.feed(since=jul-01) · 1,301 rows", ms: 650 },
      { k: "think", t: "17 unmatched. fuzzy-match on ref + amount", ms: 600 },
      { k: "tool", t: "match.fuzzy(threshold=.92) · 14 resolved", ms: 650 },
      { k: "tool", t: "flag.human(3 items) → finance@", ms: 550 },
    ],
    fail: [
      { k: "err", t: "✗ bank.feed timeout (30s)", ms: 700 },
      { k: "retry", t: "↻ fallback: bank.csv_export, backoff 2s", ms: 600 },
    ],
    summary: "3 items escalated, 1,298 matched",
  },
  {
    id: "flaky",
    label: "Fix a flaky test",
    goal: "Find out why checkout.spec fails 1 in 12 runs",
    steps: [
      { k: "plan", t: "plan → [reproduce, bisect, hypothesise, patch]", ms: 500 },
      { k: "tool", t: "ci.history(checkout.spec, n=200) · 17 fails", ms: 650 },
      { k: "tool", t: "sandbox.run(--repeat 60) · reproduced ×5", ms: 700 },
      { k: "think", t: "all fails share a clock-skew window at :59s", ms: 600 },
      { k: "tool", t: "git.bisect → 3c1f9aa (new debounce)", ms: 650 },
      { k: "tool", t: "patch.apply(fake timers) · 60/60 green", ms: 600 },
    ],
    fail: [
      { k: "err", t: "✗ sandbox.run OOM-killed", ms: 700 },
      { k: "retry", t: "↻ resize 2→4GB, rerun with --shard 3", ms: 600 },
    ],
    summary: "root cause found, PR #482 opened",
  },
  {
    id: "launch",
    label: "Research competitors",
    goal: "Map the competitive landscape for a voice-agent startup",
    steps: [
      { k: "plan", t: "plan → [discover, read, verify, synthesise]", ms: 500 },
      { k: "tool", t: "search.web('voice agents clinics') · 38 hits", ms: 650 },
      { k: "tool", t: "browser.read × 12 pages (parallel)", ms: 700 },
      { k: "think", t: "3 claims conflict. spawn skeptic agent", ms: 600 },
      { k: "tool", t: "skeptic.verify · 2 sourced, 1 discarded", ms: 650 },
      { k: "tool", t: "memo.write(2 pages, 9 citations)", ms: 600 },
    ],
    fail: [
      { k: "err", t: "✗ browser.read 403 on competitor.io", ms: 700 },
      { k: "retry", t: "↻ switch to cached snapshot + archive.org", ms: 600 },
    ],
    summary: "memo ready · 9 citations · 1 claim dropped",
  },
];

export const HERO_LOOP: Scenario[] = SCENARIOS;
