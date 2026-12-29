/** Serves the app and connects it to Bring! and Apple calendars. Runs inside the add-on. */
import { createServer } from "node:http";
import { resolve } from "node:path";
import { Api } from "./api";
import { Auth } from "./auth";
import { Claude } from "./claude";
import { serveStatic } from "./static";
import { Store } from "./store";

const root = resolve(process.env.WEB_ROOT ?? "dist");
const data = process.env.DATA_DIR ?? "/data";
const store = new Store(resolve(data, "connections.json"));
await store.load();
const api = new Api(store, new Auth(process.env.SUPABASE_URL ?? "", process.env.SUPABASE_ANON_KEY ?? ""), await Claude.load(resolve(data, "options.json")));

const server = createServer((req, res) => {
  let url: URL, path: string;
  try {
    url = new URL(req.url ?? "/", "http://localhost");
    path = decodeURIComponent(url.pathname);
  } catch {
    return void res.writeHead(400).end();
  }
  const work = url.pathname.startsWith("/api/") && !url.pathname.startsWith("/api/hassio_ingress/")
    ? api.handle(req, res, url)
    : serveStatic(root, req, res, path);
  work.catch((e) => {
    console.error(e);
    if (!res.headersSent) res.writeHead(500);
    res.end();
  });
});

const port = Number(process.env.PORT ?? 8099);
server.listen(port, () => console.log(`Familienplaner läuft auf Port ${port}`));
for (const signal of ["SIGTERM", "SIGINT"] as const) process.on(signal, () => process.exit(0));
