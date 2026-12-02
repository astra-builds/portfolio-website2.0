import { afterEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_DIALS, PRESETS, buildSystemPrompt, decodeShare, encodeShare, forgeOffline, sanitizeSpec } from "./forge";
import { calculate, cityTime, runTool, searchPortfolio } from "./tools";
import { demoReply } from "./demoBrain";
import { runTurn, type TraceRow } from "./chat";

const tutor = PRESETS.find((p) => p.preset === "tutor")!;

describe("buildSystemPrompt", () => {
  it("always carries the guardrails and the persona", () => {
    const p = buildSystemPrompt(tutor, DEFAULT_DIALS);
    expect(p).toMatch(/only from the about_kamrul tool/);
    expect(p).toContain(`Name: ${tutor.name}`);
  });

  it("changes with the dials and tools", () => {
    const short = buildSystemPrompt(tutor, { ...DEFAULT_DIALS, length: 0, character: 0 });
    const long = buildSystemPrompt(tutor, { ...DEFAULT_DIALS, length: 2, character: 1 });
    expect(short).toMatch(/at most two sentences/);
    expect(long).toMatch(/Never break character/);
    expect(buildSystemPrompt({ ...tutor, tools: [] }, DEFAULT_DIALS)).toMatch(/tool is switched off/);
  });
});

describe("share links", () => {
  it("round-trips a spec and dials, unicode included", () => {
    const spec = { ...tutor, name: "Señora ✨" };
    const back = decodeShare(encodeShare(spec, { ...DEFAULT_DIALS, chaos: true }));
    expect(back?.spec.name).toBe("Señora ✨");
    expect(back?.dials.chaos).toBe(true);
  });

  it("rejects junk and oversized codes", () => {
    expect(decodeShare("not base64 !!")).toBeNull();
    expect(decodeShare("A".repeat(5000))).toBeNull();
    expect(decodeShare(btoa(JSON.stringify({ s: { name: "" } })))).toBeNull();
  });

  it("clamps fields and drops unknown tools", () => {
    const s = sanitizeSpec({ name: "x".repeat(99), role: "r", tools: ["about_kamrul", "rm_rf"], rules: Array(9).fill("rule") });
    expect(s?.name).toHaveLength(28);
    expect(s?.tools).toEqual(["about_kamrul"]);
    expect(s?.rules).toHaveLength(4);
  });
});

describe("forgeOffline", () => {
  it("maps descriptions to presets, or builds a custom agent", () => {
    expect(forgeOffline("an English tutor").preset).toBe("tutor");
    expect(forgeOffline("a haiku poet").preset).toBe("haiku");
    const c = forgeOffline("a pirate who loves astronomy");
    expect(c.preset).toBe("custom");
    expect(c.role).toBe("pirate who loves astronomy");
  });
});

describe("tools", () => {
  it("calculator respects precedence and rejects non-math", () => {
    expect(calculate("2 + 3 * 4")).toBe(14);
    expect(calculate("(2 + 3) * 4 ^ 2")).toBe(80);
    expect(calculate("10 % 4 - -1")).toBe(3);
    expect(() => calculate("alert(1)")).toThrow();
    expect(() => calculate("2 +")).toThrow();
  });

  it("clock knows cities and rejects unknown ones", () => {
    expect(cityTime("Tokyo")).toMatch(/Tokyo \(Asia\/Tokyo\)/);
    expect(() => cityTime("Atlantis")).toThrow();
  });

  it("about_kamrul finds evaluation work", () => {
    const titles = searchPortfolio("evaluation").map((d) => d.title).join(" | ");
    expect(titles).toMatch(/Inquest|Benchmarks/);
    expect(runTool("about_kamrul", '{"query":"contact email"}').text).toMatch(/kamrul\.hasan82747@gmail\.com/);
  });
});

describe("demo brain", () => {
  it("answers Kamrul questions with real data, in character", () => {
    const { reply, trace } = demoReply(tutor, "What has Kamrul built?", 0, false);
    expect(trace[0].t).toMatch(/^about_kamrul\(/);
    expect(reply).toMatch(/model answer/);
    expect(reply).toMatch(/Inquest|MONOLITH|Jhutlink/);
  });

  it("recovers from a sabotaged tool", () => {
    const { trace } = demoReply(tutor, "Tell me about Kamrul", 0, true);
    expect(trace.map((r) => r.k)).toEqual(["tool", "err", "retry", "ok"]);
  });

  it("uses the clock for the right city", () => {
    const { trace } = demoReply(tutor, "What time is it in Tokyo?", 0, false);
    expect(trace.at(-1)?.t).toMatch(/Tokyo/);
  });
});

/** A fake Groq SSE stream. */
function sse(chunks: object[]) {
  const body = chunks.map((c) => `data: ${JSON.stringify(c)}\n\n`).join("") + "data: [DONE]\n\n";
  return new Response(new ReadableStream({ start: (c) => (c.enqueue(new TextEncoder().encode(body)), c.close()) }), { status: 200 });
}

describe("runTurn", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("runs a tool round, then streams the answer", async () => {
    localStorage.setItem("portfolio.groq.model", "test-model");
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(sse([{ choices: [{ delta: { tool_calls: [{ index: 0, id: "c1", function: { name: "calculator", arguments: '{"expression":"6*7"}' } }] } }] }]))
      .mockResolvedValueOnce(sse([{ choices: [{ delta: { content: "It's " } }] }, { choices: [{ delta: { content: "42." } }], usage: { total_tokens: 99 } }]));
    vi.stubGlobal("fetch", fetchMock);
    const rows: TraceRow[] = [];
    let text = "";
    const r = await runTurn({
      key: "k",
      system: "s",
      history: [{ role: "user", content: "6 times 7?" }],
      tools: ["calculator"],
      temperature: 0.5,
      maxTokens: 100,
      chaos: false,
      onTrace: (x) => rows.push(x),
      onToken: (t) => (text += t),
    });
    expect(rows.map((x) => x.t)).toEqual(['calculator("6*7")', "calculator · = 42"]);
    expect(text).toBe("It's 42.");
    const second = JSON.parse(fetchMock.mock.calls[1][1].body);
    expect(second.messages.at(-1)).toMatchObject({ role: "tool", tool_call_id: "c1", content: "42" });
    expect(r.tokens).toBeGreaterThan(0);
    expect(second.model).toBe("test-model");
  });
});
