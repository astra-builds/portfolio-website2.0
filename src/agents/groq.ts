// Groq client for the Lab agent.
//
// Bring-your-own-key: the visitor's key lives in their own localStorage and
// requests go straight to Groq from the browser (Groq sends
// `access-control-allow-origin: *`). No key is ever bundled into this site.

/** Preferred models, best first. The first one the key can use wins (Groq retires models often). */
const PREFERRED = ["openai/gpt-oss-120b", "llama-3.3-70b-versatile", "moonshotai/kimi-k2-instruct", "meta-llama/llama-4-maverick-17b-128e-instruct", "qwen/qwen3-32b", "openai/gpt-oss-20b", "llama-3.1-8b-instant"];
const MODEL_STORAGE = "portfolio.groq.model";
const NOT_CHAT = /whisper|tts|guard|playai|orpheus|distil|embed|compound/i;

export function getGroqModel(): string | null {
  try {
    return localStorage.getItem(MODEL_STORAGE);
  } catch {
    return null;
  }
}

/** Ask Groq which models this key can use and pick the best chat model. */
export async function resolveModel(key: string, force = false): Promise<string> {
  const cached = getGroqModel();
  if (cached && !force) return cached;
  const res = await fetch("https://api.groq.com/openai/v1/models", { headers: { Authorization: `Bearer ${key}` } });
  if (!res.ok) throw await friendlyError(res);
  const ids: string[] = ((await res.json())?.data ?? []).map((m: { id: string }) => m.id);
  const pick = PREFERRED.find((p) => ids.includes(p)) ?? ids.find((id) => !NOT_CHAT.test(id));
  if (!pick) throw new Error("This Groq key has no chat models available");
  try {
    localStorage.setItem(MODEL_STORAGE, pick);
  } catch {
    /* fine */
  }
  return pick;
}
export const GROQ_KEYS_URL = "https://console.groq.com/keys";
const KEY_STORAGE = "portfolio.groq.key";
const ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";

/** Blended USD per token (~$0.59/M in, $0.79/M out for llama-3.3-70b). */
export const PRICE_PER_TOKEN = 0.0000007;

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
    localStorage.removeItem(MODEL_STORAGE);
  } catch {
    /* ignore */
  }
}

// ------------------------------------------------------------------ chat API

export type ToolCall = { id: string; name: string; args: string };

export type ChatMessage =
  | { role: "system" | "user"; content: string }
  | { role: "assistant"; content: string; tool_calls?: { id: string; type: "function"; function: { name: string; arguments: string } }[] }
  | { role: "tool"; tool_call_id: string; content: string };

export type ToolSchema = {
  type: "function";
  function: { name: string; description: string; parameters: Record<string, unknown> };
};

export type ChatResult = { content: string; toolCalls: ToolCall[]; tokens: number };

async function friendlyError(res: Response): Promise<Error> {
  let detail = `HTTP ${res.status}`;
  try {
    const body = await res.json();
    detail = body?.error?.message ?? JSON.stringify(body);
  } catch {
    /* keep the status code */
  }
  if (res.status === 401) return new Error("Invalid Groq API key");
  if (res.status === 429) return new Error("Groq rate limit, try again in a moment");
  return new Error(String(detail).slice(0, 140));
}

/**
 * One streamed chat completion. Text arrives through `onToken`; tool calls are
 * collected from the stream and returned whole.
 */
export async function streamChat(opts: {
  key: string;
  messages: ChatMessage[];
  tools?: ToolSchema[];
  temperature?: number;
  maxTokens?: number;
  json?: boolean;
  signal?: AbortSignal;
  onToken?: (t: string) => void;
}): Promise<ChatResult> {
  try {
    return await streamOnce(opts, await resolveModel(opts.key));
  } catch (e) {
    // The cached model may have been retired: refresh the choice and try once more.
    if (e instanceof Error && /does not exist|decommissioned|not found|no access/i.test(e.message)) {
      return streamOnce(opts, await resolveModel(opts.key, true));
    }
    throw e;
  }
}

async function streamOnce(opts: Parameters<typeof streamChat>[0], model: string): Promise<ChatResult> {
  const { key, messages, tools, temperature = 0.7, maxTokens = 400, json, signal, onToken } = opts;
  const res = await fetch(ENDPOINT, {
    method: "POST",
    signal,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model,
      stream: true,
      stream_options: { include_usage: true },
      temperature,
      max_tokens: maxTokens,
      messages,
      ...(tools?.length ? { tools, tool_choice: "auto" } : {}),
      ...(json ? { response_format: { type: "json_object" } } : {}),
    }),
  });
  if (!res.ok) throw await friendlyError(res);
  if (!res.body) throw new Error("Groq returned no response stream");

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let raw = "";
  let content = "";
  let tokens = 0;
  const calls: ToolCall[] = [];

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
        let chunk;
        try {
          chunk = JSON.parse(data);
        } catch {
          continue;
        }
        const delta = chunk?.choices?.[0]?.delta ?? {};
        if (delta.content) {
          content += delta.content;
          onToken?.(delta.content);
        }
        for (const tc of delta.tool_calls ?? []) {
          const i = tc.index ?? 0;
          calls[i] ??= { id: "", name: "", args: "" };
          if (tc.id) calls[i].id = tc.id;
          if (tc.function?.name) calls[i].name += tc.function.name;
          if (tc.function?.arguments) calls[i].args += tc.function.arguments;
        }
        const usage = chunk?.usage ?? chunk?.x_groq?.usage;
        if (usage?.total_tokens) tokens = usage.total_tokens;
      }
    }
  } finally {
    reader.releaseLock?.();
  }

  if (!tokens) tokens = Math.round((JSON.stringify(messages).length + content.length) / 4);
  return { content, toolCalls: calls.filter((c) => c && c.name), tokens };
}
