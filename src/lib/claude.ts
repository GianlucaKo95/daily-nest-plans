/**
 * Questions to Claude. They go through the server in the add-on. As long as no
 * key is entered there, the edge function of earlier versions answers instead.
 */
import { api, ApiError } from "@/lib/api";
import { supabase } from "@/lib/supabase";

const MODEL = "claude-sonnet-5-6";

/** Takes the JSON out of an answer that may have words around it. */
export function readJsonAnswer<T>(text: string): T {
  const start = text.search(/[[{]/);
  const end = Math.max(text.lastIndexOf("]"), text.lastIndexOf("}"));
  if (start < 0 || end < start) throw new ApiError("Die KI hat etwas Unlesbares geantwortet, versuch es noch einmal", 502);
  try {
    return JSON.parse(text.slice(start, end + 1)) as T;
  } catch {
    throw new ApiError("Die KI hat etwas Unlesbares geantwortet, versuch es noch einmal", 502);
  }
}

async function askEdgeFunction(prompt: string, webSearch: boolean): Promise<string> {
  const token = (await supabase?.auth.getSession())?.data.session?.access_token;
  const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/claude-proxy`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    // The model thinks before it answers, and that counts towards the limit
    body: JSON.stringify({ model: MODEL, max_tokens: 12_000, messages: [{ role: "user", content: prompt }], useWebSearch: webSearch }),
  }).catch(() => null);
  const data = res?.ok ? await res.json().catch(() => null) : null;
  const text = (data?.content as { type: string; text?: string }[] | undefined)?.filter((b) => b.type === "text").at(-1)?.text;
  if (!text) throw new ApiError("Die KI antwortet nicht. Trage im Add-on einen Anthropic-Schlüssel ein, siehe Familie, Dienste", 502);
  return text;
}

export async function askClaude<T>(familyId: string | null, prompt: string, webSearch = false): Promise<T> {
  if (!familyId) throw new ApiError("Für die KI-Hilfen brauchst du ein Konto, siehe Familie, Konto", 401);
  let text: string;
  try {
    text = (await api<{ text: string }>(familyId, "POST", "/ai", { prompt, webSearch })).text;
  } catch (e) {
    if (!(e instanceof ApiError) || e.status !== 424) throw e;
    text = await askEdgeFunction(prompt, webSearch);
  }
  return readJsonAnswer<T>(text);
}
