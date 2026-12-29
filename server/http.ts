import type { IncomingMessage, ServerResponse } from "node:http";

/** An error whose text is meant for the person in front of the app. */
export class UserError extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}

export async function readJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > 200_000) throw new UserError("Die Anfrage ist zu groß", 413);
    chunks.push(chunk as Buffer);
  }
  if (size === 0) return {};
  try {
    const body: unknown = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (typeof body === "object" && body !== null && !Array.isArray(body)) return body as Record<string, unknown>;
  } catch { /* handled below */ }
  throw new UserError("Die Anfrage ist nicht lesbar");
}

export function sendJson(res: ServerResponse, status: number, body: unknown) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(body));
}

export const text = (v: unknown, max = 500): string => (typeof v === "string" ? v.slice(0, max) : "");
