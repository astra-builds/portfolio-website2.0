// Groq client for the live Lab agent.
//
// Bring-your-own-key: the visitor's key lives in their own localStorage and
// the request goes straight to Groq from the browser (Groq sends
// `access-control-allow-origin: *`). No key is ever bundled into this site.

export const GROQ_MODEL = "llama-3.3-70b-versatile";
export const GROQ_KEYS_URL = "https://console.groq.com/keys";
const KEY_STORAGE = "portfolio.groq.key";
const ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";

// Blended USD per token (~$0.59/M in, $0.79/M out for llama-3.3-70b).
const PRICE_PER_TOKEN = 0.0000007;

export type TraceKind = "plan" | "tool" | "think" | "err" | "retry" | "ok";
const KINDS: readonly TraceKind[] = ["plan", "tool", "think", "err", "retry", "ok"];

export function getGroqKey(): string | null {
  try {
    return localStorage.getItem(KEY_STORAGE);
  } catch {
    return null;
  }
}

export function setGroqKey(key: string) {
  try {
    localStorage.setItem(KEY_STORAGE, key.trim());
  } catch {
    /* storage blocked — key just won't persist */
  }
}

export function clearGroqKey() {
  try {
    localStorage.removeItem(KEY_STORAGE);
  } catch {
    /* ignore */
  }
}

/** Parse one `kind|text` line from the model. Returns null for anything else. */
export function parseTraceLine(raw: string): { k: TraceKind; t: string } | null {
  const cleaned = raw
    .trim()
    .replace(/^```[a-z]*\s*/i, "")
    .replace(/```$/, "")
    .replace(/^[-*•]\s+/, "")
    .replace(/^\d+[.)]\s*/, "")
    .trim();
  const match = cleaned.match(/^(plan|tool|think|err|retry|ok)\s*[|:]\s*(.+)$/i);
  if (!match) return null;
  const k = match[1].toLowerCase() as TraceKind;
  if (!KINDS.includes(k)) return null;
  const t = match[2]
    .trim()
    .replace(/^["'`]+|["'`]+$/g, "")
    .trim();
  if (!t) return null;
  return { k, t: t.slice(0, 160) };
}

function systemPrompt(chaos: boolean): string {
  return `You are the reasoning engine behind a small reliability demo on an agentic AI engineer's portfolio. Given a goal, produce a realistic machine execution trace — the kind shown in an agent trace viewer.

OUTPUT RULES:
- Output ONLY trace lines. One step per line. Format: kind|text
- kind must be exactly one of: plan, tool, think, err, retry, ok
- No markdown, no code fences, no headings, no numbering, no preamble or explanation.
- 6 to 9 lines. Every text is a single line under 90 characters.
- The first line is plan| with a short plan array, e.g. plan| plan → [fetch, match, flag, report]
- Use concrete, plausible tool calls with args and results, e.g. tool| sql.query(invoices, q3) · 1,284 rows
- Use think| sparingly for decisions and observations.
- The last line is ok| with a concrete outcome and numbers.${chaos ? "\n- Include exactly one err| line describing a realistic tool failure, immediately followed by one retry| line describing the fallback or recovery. Then continue and finish successfully." : ""}`;
}

export type StreamResult = { tokens: number; cost: number; steps: number };

/**
 * Stream a trace from Groq. Calls `onStep` as each line completes.
 * Throws a friendly Error on auth/rate-limit/network failure.
 */
export async function streamAgentTrace(opts: {
  key: string;
  goal: string;
  chaos: boolean;
  signal?: AbortSignal;
  onStep: (kind: TraceKind, text: string) => void;
}): Promise<StreamResult> {
  const { key, goal, chaos, signal, onStep } = opts;
  const system = systemPrompt(chaos);

  const res = await fetch(ENDPOINT, {
    method: "POST",
    signal,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      stream: true,
      stream_options: { include_usage: true },
      temperature: 0.7,
      max_tokens: 420,
      messages: [
        { role: "system", content: system },
        { role: "user", content: `Goal: ${goal}` },
      ],
    }),
  });

  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const body = await res.json();
      detail = body?.error?.message ?? JSON.stringify(body);
    } catch {
      /* keep the status code */
    }
    if (res.status === 401) throw new Error("Invalid Groq API key");
    if (res.status === 429) throw new Error("Groq rate limit — try again in a moment");
    throw new Error(String(detail).slice(0, 120));
  }
  if (!res.body) throw new Error("Groq returned no response stream");

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let raw = "";
  let text = "";
  let outChars = 0;
  let usage = 0;
  let steps = 0;

  const emit = async (line: string) => {
    const step = parseTraceLine(line);
    if (!step) return;
    steps++;
    onStep(step.k, step.t);
    // Small beat so the trace reads like it's working, not dumping.
    if (!signal?.aborted) await new Promise<void>((r) => setTimeout(r, 170));
  };

  const drain = async () => {
    let nl: number;
    while ((nl = text.indexOf("\n")) >= 0) {
      const line = text.slice(0, nl);
      text = text.slice(nl + 1);
      await emit(line);
    }
  };

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      raw += decoder.decode(value, { stream: true });
      let nl: number;
      while ((nl = raw.indexOf("\n")) >= 0) {
        const line = raw.slice(0, nl).trim();
        raw = raw.slice(nl + 1);
        if (!line.startsWith("data:")) continue;
        const data = line.slice(5).trim();
        if (!data || data === "[DONE]") continue;
        try {
          const json = JSON.parse(data);
          const delta: string = json?.choices?.[0]?.delta?.content ?? "";
          if (delta) {
            outChars += delta.length;
            text += delta;
            await drain();
          }
          if (json?.usage?.total_tokens) usage = json.usage.total_tokens;
        } catch {
          /* partial JSON fragment — wait for the next chunk */
        }
      }
    }
    if (text.trim()) await emit(text.trim());
  } finally {
    reader.releaseLock?.();
  }

  if (!steps) throw new Error("The model returned no usable trace — try again");

  const promptChars = system.length + goal.length + 32;
  const tokens = usage || Math.round((promptChars + outChars) / 4);
  return { tokens, cost: tokens * PRICE_PER_TOKEN, steps };
}
