// The no-key "demo brain": scripted personas, but the tools are real.
import { execTools, type TraceRow } from "./chat";
import type { AgentSpec } from "./forge";

type Fact = { kind: string; title: string; first: string };

const KAMRUL = /kamrul|ujjal|\bhe\b|\bhis\b|\bhim\b|\bhire\b|hiring|project|built|build|experience|skills?|award|education|stud(y|ies)|research|paper|contact|email|cgpa|portfolio|inquest|humanjudge|grandjury|monolith|jhutlink|\bfit\b|strongest/i;
const MATH = /[\d(][\d\s+\-*/%^().×÷]*[+\-*/%^×÷][\d\s+\-*/%^().×÷]*[\d)]/;
const TIME = /\b(what time|time is it|current time|time in)\b/i;
const CITY = /\bin\s+([a-z][a-z .]*?)\s*[?.!]*$/i;

function facts(toolText: string): Fact[] {
  return toolText
    .split("\n")
    .map((l) => /^\[(\w+)\] (.*?): (.*)$/.exec(l))
    .filter((m): m is RegExpExecArray => !!m)
    .map((m) => ({ kind: m[1], title: m[2], first: m[3].split(/(?<=\.)\s/)[0].replace(/\.$/, "") }));
}

const HAIKU: Record<string, string> = {
  project: "Agents plan and judge\nInquest weighs each model's word\nquality, then ship",
  experience: "From Saint Louis charts\nto HumanJudge's open juries\nthe branch keeps growing",
  education: "Four point zero shines\ndata science, trimester three\nautumn notebooks fill",
  award: "One in a hundred\nscholarships for every term\nthe top percent stays",
  research: "Twenty thousand hands\nweigh the agents companies ship\nhumans hold the scale",
  skill: "Python, LangGraph, judge\ntools hung neatly on the belt\neach one used for real",
  contact: "Write to him by mail\nthe address waits further down\nhe answers in kind",
  overview: "An engineer builds\nagents that plan, act, recover\nin Dhaka's warm light",
  certification: "Oracle, DataCamp\nsmall green ticks on a long road\nSQL, then agents",
};

const POEMS = [
  "Your question drifts by\nlike a leaf on the river\nI let it float on",
  "Seventeen sounds, friend\nare all this demo brain has\nadd a key for more",
  "Morning code compiles\nthe kettle hums in Dhaka\nask me something else",
];

function aboutKamrul(spec: AgentSpec, fs: Fact[], ok: boolean): string {
  if (!ok) return "The lookup failed twice, so I won't guess about Kamrul. Try asking again.";
  const [a, b, c] = fs;
  const line = (f?: Fact) => (f ? `${f.title}: ${f.first}` : "");
  switch (spec.preset) {
    case "tutor":
      return `Great question! Here's a model answer: "${line(a)}."${b ? ` And: "${line(b)}."` : ""} Language note: we ask "What has he built?" or "What did he build?", never "What he built?". Now you: which part interests you most?`;
    case "critic":
      return `Fine, here's the deck. ${[a, b, c].filter(Boolean).map((f) => line(f)).join(". ")}. Promising, but early. What would you ask him in the first five minutes?`;
    case "dm":
      return `A librarian opens a ledger titled "Kamrul" and reads aloud: "${line(a)}."${b ? ` Then: "${line(b)}."` : ""} 1) Read further 2) Close the ledger and explore`;
    case "recruiter":
      return `On record:\n${[a, b, c].filter(Boolean).map((f) => `• ${line(f)} (source: ${f!.kind})`).join("\n")}\nAnything not listed here isn't on record.`;
    case "haiku":
      return HAIKU[a?.kind ?? "overview"] ?? HAIKU.overview;
    case "debate":
      return `You'd expect me to disagree, but the record is hard to argue with: ${line(a)}${b ? `; ${line(b)}` : ""}. Fine, my counter: impressive early, but the real test is shipping at scale. What would convince you?`;
    default:
      return `As your ${spec.role}, here's what I found: ${[a, b].filter(Boolean).map((f) => line(f)).join("; ")}. Ask me more!`;
  }
}

const SCRIPTS: Record<string, { re: RegExp; say: string }[]> = {
  tutor: [
    { re: /yesterday.*\b(i|we|they|he|she) (go|eat|see|buy|have)\b|\b(i|we|they) (go|eat|see|buy) .*yesterday/i, say: "Nice start! One fix: with 'yesterday' we need the past tense, so 'I went to the market', not 'I go'. What did you buy there?" },
    { re: /\b(since|for)\b.*\?|difference/i, say: "Use 'for' with a length of time (for three years) and 'since' with a starting point (since 2023). Try one sentence with each!" },
    { re: /^(hi|hello|hey)\b/i, say: "Hello! Write me two or three sentences about anything, and I'll polish one thing at a time." },
  ],
  critic: [
    { re: /\b(app|platform|saas|marketplace|tool)\b/i, say: "Everyone has an app. Who's the first customer, and what do they pay today to solve this without you?" },
    { re: /\b(tam|market|billion|million)\b/i, say: "Top-down TAM is a vanity number. Bottom-up: how many customers can you reach in year one, times what price?" },
  ],
  dm: [
    { re: /^\s*1\b|door|north/i, say: "The door opens onto a hall of humming terminals, each running a different agent. One is stuck thanking another, forever. 1) Break the loop 2) Sneak past" },
    { re: /^\s*2\b|ladder|climb|sneak/i, say: "You climb into an attic of dusty prompts. A chest is labelled 'system'. Something inside is ticking. 1) Open the chest 2) Climb back down" },
    { re: /book|read|chest|loop/i, say: "The words rearrange themselves: 'Every loop needs an exit condition.' A hidden door slides open. 1) Step through 2) Read it again" },
  ],
  debate: [
    { re: /replace/i, say: "Agents won't replace programmers. They replace the boring third of programming and create a mountain of review work. Who checks the agent's code at 2 a.m.?" },
    { re: /pineapple/i, say: "Pineapple on pizza is a hostage situation: the sweetness takes the cheese captive. Name one topping it improves." },
  ],
};

const FALLBACK: Record<string, string[]> = {
  tutor: [
    "Lovely! It's clear and correct. One polish: choose a more precise verb than 'get' or 'do' next time. What else happened today?",
    "Good effort! Watch your articles: 'a' before consonant sounds, 'an' before vowel sounds. Write one more sentence?",
  ],
  critic: ["Interesting. Now give me one number that proves people want it.", "Who's your competitor, and why do they lose to you?"],
  dm: ["The candles flicker; the library waits for a clearer command. 1) Open the door 2) Climb the ladder"],
  recruiter: [],
  haiku: POEMS,
  debate: [
    "I'll take the other side. Your claim quietly assumes things stay the same. What happens to it if they don't?",
    "Strong claim. The opposite view's best argument is the one nobody states: what does your position cost, and who pays it?",
  ],
};

/** A scripted reply plus the trace of any (real) tool calls it made. */
export function demoReply(spec: AgentSpec, text: string, turn: number, chaos: boolean): { reply: string; trace: TraceRow[] } {
  const trace: TraceRow[] = [];
  const push = (r: TraceRow) => trace.push(r);
  const state = { armed: chaos, failed: new Set<string>() };
  const call = (name: string, args: Record<string, string>) => {
    const c = [{ name, args: JSON.stringify(args) }];
    let out = execTools(c, state, push)[0];
    if (!out.ok) out = execTools(c, state, push)[0];
    return out;
  };
  const has = (t: string) => spec.tools.includes(t as never);

  const math = text.match(MATH);
  if (math && has("calculator")) {
    const out = call("calculator", { expression: math[0] });
    const v = out.ok ? out.text : "I couldn't work that out";
    const wrap: Record<string, string> = {
      tutor: `The answer is ${v}. Say it aloud as a full sentence: "The result is ${v}."`,
      critic: `${v}. Now put that next to your churn and tell me it still looks good.`,
      dm: `The runes rearrange themselves: ${v}. 1) Trust the runes 2) Count again`,
      haiku: `Numbers fall like rain\nthey settle, still, into one\n${v}`,
      debate: `${v}. Even arithmetic has another side, but I'll allow it.`,
    };
    return { reply: wrap[spec.preset] ?? `${v}.`, trace };
  }

  if (TIME.test(text) && has("clock")) {
    const out = call("clock", { city: (CITY.exec(text)?.[1] ?? "Dhaka").trim() });
    const t = out.ok ? out.text.split(" (")[0] : "I couldn't find that city";
    return { reply: spec.preset === "haiku" ? `The clock hands agree\n${t}\nthe hour moves on` : `It's ${t}.`, trace };
  }

  if (has("about_kamrul") && (KAMRUL.test(text) || spec.preset === "recruiter")) {
    const out = call("about_kamrul", { query: text });
    return { reply: aboutKamrul(spec, facts(out.text), out.ok), trace };
  }
  if (!has("about_kamrul") && KAMRUL.test(text)) {
    return { reply: "My about_kamrul tool is switched off, so I can't look him up. Turn it on in the tools list.", trace };
  }

  const scripted = (SCRIPTS[spec.preset] ?? []).find((s) => s.re.test(text));
  if (scripted) return { reply: scripted.say, trace };

  const pool = FALLBACK[spec.preset];
  if (pool?.length) return { reply: pool[turn % pool.length], trace };
  return {
    reply: `As your ${spec.role}, I'd love to dig into that, but my demo brain only knows a few tricks. Add a Groq key and I'll really think about it. Meanwhile, ask me about Kamrul, some maths, or the time somewhere.`,
    trace,
  };
}
