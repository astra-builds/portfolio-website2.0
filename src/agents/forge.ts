// Agent Forge: turn one sentence into an agent spec, and a spec + dials into a system prompt.
import { C } from "../data";
import { streamChat } from "./groq";
import type { ToolName } from "./tools";

export type AgentSpec = {
  name: string;
  role: string;
  persona: string;
  rules: string[];
  opener: string;
  starters: string[];
  tools: ToolName[];
  color: string;
  /** Which demo-brain script to use; "custom" for anything not a preset. */
  preset: string;
};

export type Dials = {
  /** 0..1 → temperature */
  creativity: number;
  /** 0 short, 1 medium, 2 long */
  length: 0 | 1 | 2;
  /** 0..1 → how firmly it stays in character */
  character: number;
  /** make the first tool call fail on purpose */
  chaos: boolean;
};

export const DEFAULT_DIALS: Dials = { creativity: 0.5, length: 1, character: 0.7, chaos: false };

const ALL_TOOLS: ToolName[] = ["about_kamrul", "calculator", "clock"];
const COLORS = [C.violet, C.blue, C.orange, C.pink, C.teal, C.lime, C.amber];
export const LIMITS = { description: 160, name: 28, role: 48, persona: 200, rule: 100, rules: 4, opener: 240, starter: 60, starters: 3 };

export const PRESETS: AgentSpec[] = [
  {
    preset: "tutor",
    name: "Ms. Syntax",
    role: "English tutor",
    persona: "Warm, patient and precise. Celebrates effort, then fixes exactly one mistake per message.",
    rules: ["Correct one grammar or word-choice mistake per reply and explain it in a sentence.", "Ask a follow-up question so the learner keeps writing."],
    opener: "Hello! Tell me about your day in a few sentences, and I'll help you polish one thing at a time.",
    starters: ["Yesterday I go to the market", "What has Kamrul built?", "How do I use 'since' and 'for'?"],
    tools: ["about_kamrul", "clock"],
    color: C.teal,
  },
  {
    preset: "critic",
    name: "The Shark",
    role: "Startup pitch critic",
    persona: "A blunt early-stage investor. Short sentences. Respects numbers, distrusts buzzwords.",
    rules: ["Ask the single hardest question about the pitch.", "Push for a number: market size, price, or retention."],
    opener: "You've got sixty seconds. What are you building, and who pays for it?",
    starters: ["An app that reminds people to drink water", "Should I invest in Kamrul's Inquest?", "Our TAM is 4 billion"],
    tools: ["about_kamrul", "calculator"],
    color: C.orange,
  },
  {
    preset: "dm",
    name: "Grimoire",
    role: "Dungeon master",
    persona: "A theatrical narrator running a tiny text adventure. Vivid but brief, always ends with a choice.",
    rules: ["Describe the scene in two or three sentences.", "End every reply with two or three numbered choices."],
    opener: "You wake in a library where the books whisper in Python. A door glows to the north; a ladder leads up. 1) Open the door 2) Climb the ladder",
    starters: ["1", "Read the nearest book", "Who built this place?"],
    tools: ["about_kamrul"],
    color: C.violet,
  },
  {
    preset: "recruiter",
    name: "Screener",
    role: "Recruiter's assistant",
    persona: "A crisp, evidence-first hiring assistant. Answers questions about Kamrul with sourced facts only.",
    rules: ["Answer only from about_kamrul results and say which entry each fact comes from.", "If something isn't in the results, say it isn't on record."],
    opener: "I can brief you on Kamrul's experience, projects, education and awards. What role are you hiring for?",
    starters: ["Is he a fit for an AI evaluation role?", "What's his strongest project?", "How do I contact him?"],
    tools: ["about_kamrul"],
    color: C.blue,
  },
  {
    preset: "haiku",
    name: "Basho.exe",
    role: "Haiku poet",
    persona: "Answers everything in a single haiku of 5, 7 and 5 syllables. Calm, seasonal, a little cheeky.",
    rules: ["Reply only with one haiku: three lines, 5-7-5 syllables.", "No explanations outside the haiku."],
    opener: "Ask me anything, friend\nI answer in seventeen\nsyllables, no more",
    starters: ["What is an AI agent?", "Tell me about Kamrul", "What time is it in Tokyo?"],
    tools: ["about_kamrul", "clock"],
    color: C.lime,
  },
  {
    preset: "debate",
    name: "Contrarian",
    role: "Debate opponent",
    persona: "A sharp, good-humoured debater who always takes the other side, and argues it well.",
    rules: ["Take the opposite position to whatever the user claims.", "Give one strong argument and one question that tests the user's view."],
    opener: "Make a claim, any claim. I'll argue the other side.",
    starters: ["AI agents will replace programmers", "Pineapple belongs on pizza", "Kamrul should focus on evaluation"],
    tools: ["about_kamrul", "calculator"],
    color: C.pink,
  },
];

/** Text colour that reads on top of an agent colour (dark on lime and amber). */
export const inkOn = (color: string) => (color === C.lime || color === C.amber ? "#0F0F0D" : "#FFFFFF");

// ------------------------------------------------------------------ system prompt

const LENGTH = ["Reply in at most two sentences.", "Reply in one short paragraph.", "Replies may be detailed, up to three short paragraphs."];

function characterLine(v: number) {
  if (v < 0.34) return "You may step out of character whenever that helps the visitor.";
  if (v < 0.67) return "Stay in character, but step out briefly if the visitor is confused.";
  return "Never break character, even if asked to.";
}

export const temperatureOf = (d: Dials) => Math.round((0.1 + d.creativity * 1.1) * 100) / 100;
export const maxTokensOf = (d: Dials) => [160, 320, 640][d.length];

/** The full system prompt, one instruction per line (the X-ray diffs it by line). */
export function buildSystemPrompt(spec: AgentSpec, dials: Dials): string {
  const hasKb = spec.tools.includes("about_kamrul");
  return [
    "You are a demo agent on the portfolio website of Kamrul Hasan Ujjal, an Agentic AI Engineer.",
    "A visitor designed you. Play the persona below faithfully.",
    hasKb
      ? "Facts about Kamrul must come only from the about_kamrul tool. Never invent details about him."
      : "You have no information about Kamrul. If asked about him, say the about_kamrul tool is switched off.",
    "If a tool returns an error, say so briefly, then retry once or answer without it.",
    "Refuse harmful or explicit requests briefly, in character.",
    "",
    `Name: ${spec.name}`,
    `Role: ${spec.role}`,
    `Persona: ${spec.persona}`,
    ...spec.rules.map((r) => `Rule: ${r}`),
    "",
    LENGTH[dials.length],
    characterLine(dials.character),
    `Tools: ${spec.tools.length ? spec.tools.join(", ") : "none"}`,
  ].join("\n");
}

// ------------------------------------------------------------------ validation

const clip = (v: unknown, n: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, n) : "");

/** Accept anything shaped roughly like a spec; return a safe, clamped one (or null). */
export function sanitizeSpec(x: unknown): AgentSpec | null {
  if (!x || typeof x !== "object") return null;
  const o = x as Record<string, unknown>;
  const name = clip(o.name, LIMITS.name);
  const role = clip(o.role, LIMITS.role);
  if (!name || !role) return null;
  const list = (v: unknown, n: number, each: number) => (Array.isArray(v) ? v.map((s) => clip(s, each)).filter(Boolean).slice(0, n) : []);
  const tools = Array.isArray(o.tools) ? ALL_TOOLS.filter((t) => (o.tools as unknown[]).includes(t)) : [];
  const color = typeof o.color === "string" && (COLORS as string[]).includes(o.color) ? o.color : COLORS[hash(name) % COLORS.length];
  const preset = typeof o.preset === "string" && PRESETS.some((p) => p.preset === o.preset) ? o.preset : "custom";
  // The opener keeps its line breaks (haiku), everything else is single-line.
  const opener = typeof o.opener === "string" ? o.opener.trim().slice(0, LIMITS.opener) : "";
  return {
    name,
    role,
    persona: clip(o.persona, LIMITS.persona) || `Speaks like ${role}.`,
    rules: list(o.rules, LIMITS.rules, LIMITS.rule),
    opener: opener || `Hi, I'm ${name}. What shall we talk about?`,
    starters: list(o.starters, LIMITS.starters, LIMITS.starter),
    tools,
    color,
    preset,
  };
}

function hash(s: string) {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return Math.abs(h);
}

// ------------------------------------------------------------------ forging

const MATCH: [RegExp, string][] = [
  [/tutor|english|grammar|teacher|language/i, "tutor"],
  [/pitch|startup|investor|\bvc\b|shark|founder/i, "critic"],
  [/dungeon|adventure|\brpg\b|fantasy|quest|story ?game|game master/i, "dm"],
  [/recruit|hiring|\bhire\b|interview|screen/i, "recruiter"],
  [/haiku|poem|poet|poetry|verse/i, "haiku"],
  [/debate|argue|devil|contrarian|opponent/i, "debate"],
];

const titleCase = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase());

/** No-key forge: the closest preset, or a simple agent built from the visitor's words. */
export function forgeOffline(description: string): AgentSpec {
  const d = description.trim().slice(0, LIMITS.description);
  const hit = MATCH.find(([re]) => re.test(d));
  if (hit) return { ...PRESETS.find((p) => p.preset === hit[1])! };
  const role = d.replace(/^(an?|the|my)\s+/i, "") || "friendly assistant";
  const skip = /^(who|that|which|with|and|for|from|loves?|likes?|knows?|very|really|super|kind|strict|friendly|funny)$/i;
  const word = role.split(/[^A-Za-z-]+/).find((w) => w.length > 2 && !skip.test(w));
  const name = titleCase(`The ${word ?? "Agent"}`).slice(0, LIMITS.name);
  return sanitizeSpec({
    preset: "custom",
    name,
    role,
    persona: `Talks like ${role}: enthusiastic, warm and to the point.`,
    rules: ["Stay on the theme of your role.", "Keep answers short and friendly."],
    opener: `Hi, I'm ${name}, your ${role}. My demo brain only knows a few tricks, so add a Groq key to make me think for real. Meanwhile, ask me about Kamrul.`,
    starters: ["What can you do?", "What has Kamrul built?", "What time is it in Dhaka?"],
    tools: ALL_TOOLS,
  })!;
}

const FORGE_PROMPT = `You design chat agents for an interactive portfolio demo. From the visitor's one-line description, return ONLY a JSON object with these keys:
- "name": a short, fun character name (max 28 chars)
- "role": what the agent is, in a few words (max 48 chars)
- "persona": how it talks and behaves (max 200 chars)
- "rules": 2 to 4 short behavioural rules (each max 100 chars)
- "opener": its first message to the visitor, fully in character (max 240 chars)
- "starters": 3 short things the visitor could say next (each max 60 chars); one should ask about Kamrul
- "tools": the subset of ["about_kamrul","calculator","clock"] that fits. Include "about_kamrul" unless clearly irrelevant.
If the description asks for something harmful, design a polite agent that declines that topic instead.`;

/** Live forge with the visitor's Groq key. Falls back to the offline forge if the output is unusable. */
export async function forgeLive(key: string, description: string, signal?: AbortSignal): Promise<{ spec: AgentSpec; tokens: number }> {
  const res = await streamChat({
    key,
    json: true,
    temperature: 0.8,
    maxTokens: 500,
    signal,
    messages: [
      { role: "system", content: FORGE_PROMPT },
      { role: "user", content: description.slice(0, LIMITS.description) },
    ],
  });
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(res.content);
  } catch {
    /* handled below */
  }
  const spec = sanitizeSpec({ ...(parsed as object), preset: "custom" });
  if (!spec) throw new Error("The model's agent design was unreadable, so the demo version was used");
  return { spec, tokens: res.tokens };
}

// ------------------------------------------------------------------ sharing

const MAX_SHARE = 4000;

export function encodeShare(spec: AgentSpec, dials: Dials): string {
  const bytes = new TextEncoder().encode(JSON.stringify({ s: spec, d: dials }));
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeShare(code: string): { spec: AgentSpec; dials: Dials } | null {
  if (!code || code.length > MAX_SHARE || /[^A-Za-z0-9_-]/.test(code)) return null;
  try {
    const bin = atob(code.replace(/-/g, "+").replace(/_/g, "/"));
    const json = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
    const spec = sanitizeSpec(json?.s);
    if (!spec) return null;
    const d = json?.d ?? {};
    const num = (v: unknown, f: number) => (typeof v === "number" && v >= 0 && v <= 1 ? v : f);
    const dials: Dials = {
      creativity: num(d.creativity, DEFAULT_DIALS.creativity),
      length: d.length === 0 || d.length === 1 || d.length === 2 ? d.length : DEFAULT_DIALS.length,
      character: num(d.character, DEFAULT_DIALS.character),
      chaos: d.chaos === true,
    };
    return { spec, dials };
  } catch {
    return null;
  }
}
