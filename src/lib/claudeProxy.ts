/**
 * claudeProxy.ts
 *
 * Calls Claude API via Supabase Edge Function proxy.
 * The API key stays server-side — never exposed in the browser.
 */

import { supabase } from "@/lib/supabase";

const PROXY_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/claude-proxy`;

export async function callClaude(
  prompt: string,
  maxTokens = 1500,
  system?: string,
  useWebSearch = false,
): Promise<string> {
  const session = supabase
    ? (await supabase.auth.getSession()).data.session
    : null;

  const token = session?.access_token ?? "";

  const response = await fetch(PROXY_URL, {
    method: "POST",
    headers: {
      "Content-Type":  "application/json",
      "Authorization": `Bearer ${token}`,
    },
    body: JSON.stringify({
      model:      "claude-sonnet-4-20250514",
      max_tokens: maxTokens,
      messages:   [{ role: "user", content: prompt }],
      system,
      useWebSearch,
    }),
  });

  if (!response.ok) {
    throw new Error(`Proxy error: ${response.status}`);
  }

  const data = await response.json();
  const text = data.content?.[0]?.text ?? "";
  return text.replace(/```json|```/g, "").trim();
}
