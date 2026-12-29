/** Questions to Claude, with the key from the add-on settings. The key never reaches the browser. */
import { readFile } from "node:fs/promises";
import { UserError } from "./http";

const API = process.env.ANTHROPIC_URL ?? "https://api.anthropic.com";
const DEFAULT_MODEL = "claude-sonnet-5-6";
const PER_DAY = 60; // per family. Anybody can sign up, so nobody may use up the owner's credit

interface Block { type: string; text?: string }
interface Answer { content: Block[]; stop_reason: string }

export class Claude {
  private asked = new Map<string, { day: string; count: number }>();

  constructor(private readonly key: string, private readonly model: string) {}

  /** Home Assistant writes the settings of the add-on to options.json. */
  static async load(file: string) {
    const options = await readFile(file, "utf8").then(JSON.parse).catch(() => ({}));
    const pick = (name: string, env?: string) => String(options[name] || env || "").trim();
    return new Claude(pick("anthropic_api_key", process.env.ANTHROPIC_API_KEY), pick("ai_model", process.env.AI_MODEL) || DEFAULT_MODEL);
  }

  get ready() { return !!this.key; }

  private count(familyId: string) {
    const day = new Date().toISOString().slice(0, 10);
    const seen = this.asked.get(familyId);
    const count = seen?.day === day ? seen.count + 1 : 1;
    if (count > PER_DAY) throw new UserError("Für heute sind genug Fragen gestellt, morgen geht es weiter", 429);
    this.asked.set(familyId, { day, count });
  }

  async ask(familyId: string, prompt: string, webSearch: boolean): Promise<string> {
    if (!this.key) throw new UserError("Im Add-on ist noch kein Anthropic-Schlüssel eingetragen", 424);
    if (!prompt.trim()) throw new UserError("Die Frage ist leer");
    this.count(familyId);
    const messages: { role: string; content: unknown }[] = [{ role: "user", content: prompt }];
    for (let turn = 0; turn < 4; turn++) {
      const answer = await this.send(messages, webSearch);
      if (answer.stop_reason === "pause_turn") { // a long search goes on in the next request
        messages.push({ role: "assistant", content: answer.content });
        continue;
      }
      // Thoughts and remarks around a search come first, the answer is the last text
      const text = answer.content.filter((b) => b.type === "text").at(-1)?.text;
      if (!text || answer.stop_reason === "max_tokens") break;
      return text;
    }
    throw new UserError("Die KI ist mit der Antwort nicht fertig geworden, versuch es noch einmal", 502);
  }

  private async send(messages: unknown[], webSearch: boolean): Promise<Answer> {
    const res = await fetch(`${API}/v1/messages`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": this.key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: this.model, max_tokens: 16_000, output_config: { effort: "low" }, messages,
        ...(webSearch && { tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 3 }] }),
      }),
      signal: AbortSignal.timeout(150_000),
    }).catch(() => { throw new UserError("Die KI ist gerade nicht erreichbar", 504); });
    if (res.ok) return res.json() as Promise<Answer>;

    const message = String(((await res.json().catch(() => null)) as { error?: { message?: string } } | null)?.error?.message ?? "");
    console.warn(`[ki] ${res.status} ${message.slice(0, 300)}`);
    if (/credit balance/i.test(message)) throw new UserError("Das Guthaben bei Anthropic ist aufgebraucht", 502);
    if (res.status === 401 || res.status === 403) throw new UserError("Anthropic lehnt den Schlüssel aus dem Add-on ab", 502);
    if (res.status === 404) throw new UserError(`Das KI-Modell „${this.model}“ gibt es nicht mehr`, 502);
    if (res.status === 429 || res.status === 529) throw new UserError("Die KI ist gerade überlastet, versuch es gleich noch einmal", 503);
    throw new UserError("Die KI konnte die Frage nicht beantworten", 502);
  }
}
