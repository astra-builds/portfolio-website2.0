// The live agent loop: model → tool calls → results → model, then a streamed answer.
import { streamChat, type ChatMessage } from "./groq";
import { runTool, TOOL_SCHEMAS, type ToolName, type ToolOutcome } from "./tools";

export type TraceRow = { k: "plan" | "tool" | "err" | "retry" | "ok"; t: string };
export type Turn = { role: "user" | "assistant"; content: string };

const MAX_TOOL_ROUNDS = 3;

/** Short, readable form of a tool call for the trace, e.g. about_kamrul("projects"). */
export function describeCall(name: string, rawArgs: string) {
  try {
    const args = JSON.parse(rawArgs || "{}");
    const vals = Object.values(args).map((v) => JSON.stringify(v));
    return `${name}(${vals.join(", ").slice(0, 60)})`;
  } catch {
    return `${name}(…)`;
  }
}

/**
 * Runs tools for a list of calls, sabotaging the first one when `chaos.armed` is true.
 * Shared by the live loop and the demo brain so both trace the same way.
 */
export function execTools(
  calls: { name: string; args: string }[],
  chaos: { armed: boolean; failed: Set<string> },
  onTrace: (r: TraceRow) => void
): ToolOutcome[] {
  return calls.map((c) => {
    const label = describeCall(c.name, c.args);
    if (chaos.failed.has(c.name)) onTrace({ k: "retry", t: `retrying ${label}` });
    else onTrace({ k: "tool", t: label });
    if (chaos.armed) {
      chaos.armed = false;
      chaos.failed.add(c.name);
      onTrace({ k: "err", t: `${c.name} timed out (broken on purpose)` });
      return { ok: false, text: "error: the tool timed out after 30s", summary: "timed out" };
    }
    const out = runTool(c.name, c.args);
    onTrace(out.ok ? { k: "ok", t: `${c.name} · ${out.summary}` } : { k: "err", t: `${c.name} failed: ${out.summary}` });
    return out;
  });
}

export async function runTurn(opts: {
  key: string;
  system: string;
  history: Turn[];
  tools: ToolName[];
  temperature: number;
  maxTokens: number;
  chaos: boolean;
  signal?: AbortSignal;
  onTrace: (r: TraceRow) => void;
  onToken: (t: string) => void;
}): Promise<{ tokens: number }> {
  const { key, system, history, tools, temperature, maxTokens, signal, onTrace, onToken } = opts;
  const messages: ChatMessage[] = [{ role: "system", content: system }, ...history];
  const schemas = tools.map((t) => TOOL_SCHEMAS[t]);
  const chaos = { armed: opts.chaos && tools.length > 0, failed: new Set<string>() };
  let tokens = 0;

  for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
    const canUseTools = schemas.length > 0 && round < MAX_TOOL_ROUNDS;
    const res = await streamChat({ key, messages, tools: canUseTools ? schemas : undefined, temperature, maxTokens, signal, onToken });
    tokens += res.tokens;
    if (!res.toolCalls.length) return { tokens };

    const calls = res.toolCalls.map((c, i) => ({ ...c, id: c.id || `call_${round}_${i}`, args: c.args || "{}" }));
    messages.push({
      role: "assistant",
      content: res.content,
      tool_calls: calls.map((c) => ({ id: c.id, type: "function", function: { name: c.name, arguments: c.args } })),
    });
    const outs = execTools(calls, chaos, onTrace);
    outs.forEach((o, i) => messages.push({ role: "tool", tool_call_id: calls[i].id, content: o.text }));
  }
  return { tokens };
}
