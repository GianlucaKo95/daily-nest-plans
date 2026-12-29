import { basename } from "@/lib/basename";
import { supabase } from "@/lib/supabase";

export class ApiError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

/** Calls the server the app was loaded from. It talks to Bring! and iCloud. */
export async function api<T = unknown>(familyId: string, method: string, path: string, body?: unknown): Promise<T> {
  const token = (await supabase?.auth.getSession())?.data.session?.access_token;
  if (!token) throw new ApiError("Bitte melde dich an", 401);
  let res: Response;
  try {
    res = await fetch(`${basename === "/" ? "" : basename}/api${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, "X-Family-Id": familyId, ...(body !== undefined && { "Content-Type": "application/json" }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("Der Server ist gerade nicht erreichbar", 0);
  }
  // A plain web server without the API answers with the page itself
  const data = res.headers.get("Content-Type")?.includes("json") ? await res.json() : null;
  if (!data) throw new ApiError("Diese Installation hat noch keinen Kalender- und Bring!-Server, aktualisiere das Add-on", 501);
  if (!res.ok) throw new ApiError(data.error ?? "Da ist etwas schiefgegangen", res.status);
  return data as T;
}

export const messageOf = (e: unknown) => (e instanceof ApiError ? e.message : "Da ist etwas schiefgegangen");
