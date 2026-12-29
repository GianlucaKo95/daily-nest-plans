import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

type Row = { data: unknown; updated_at: string };
const server = vi.hoisted(() => ({
  row: null as Row | null,
  offline: false,
  beforeWrite: null as null | (() => void),
  writes: 0,
}));

vi.mock("@/lib/supabase", () => {
  const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
  const from = () => {
    let op: "select" | "insert" | "update" = "select";
    let body: Row | null = null;
    const where: Record<string, unknown> = {};
    const run = async () => {
      if (server.offline) return { data: null, error: { message: "offline" } };
      if (op === "select") return { data: server.row ? clone(server.row) : null, error: null };
      server.beforeWrite?.();
      server.beforeWrite = null;
      if (op === "insert" && server.row) return { data: null, error: { code: "23505" } };
      if (op === "update" && server.row?.updated_at !== where.updated_at) return { data: [], error: null };
      server.row = clone(body!);
      server.writes++;
      return { data: [{}], error: null };
    };
    const q = {
      select: () => q,
      insert: (b: Row) => { op = "insert"; body = b; return q; },
      update: (b: Row) => { op = "update"; body = b; return q; },
      eq: (k: string, v: unknown) => { where[k] = v; return q; },
      maybeSingle: run,
      then: (ok: (v: unknown) => unknown, no: (e: unknown) => unknown) => run().then(ok, no),
    };
    return q;
  };
  const channel = { on: () => channel, subscribe: () => channel };
  return { supabase: { from, channel: () => channel, removeChannel: () => {} }, isSupabaseAvailable: true };
});

import { useSupabaseSync } from "@/hooks/useSupabaseSync";

type Item = { id: string };
const list = (...ids: string[]): Item[] => ids.map((id) => ({ id }));
const onServer = () => (server.row!.data as Item[]).map((i) => i.id);
const start = (family = "f1") =>
  renderHook(() => useSupabaseSync<Item[]>("shopping_items", "items", family, []));

describe("useSupabaseSync", () => {
  beforeEach(() => {
    localStorage.clear();
    server.row = { data: list("milch"), updated_at: "2026-12-29T08:00:00.000Z" };
    server.offline = false;
    server.beforeWrite = null;
    server.writes = 0;
  });

  it("does not lose an entry somebody else saves in between", async () => {
    const { result } = start();
    await waitFor(() => expect(result.current[2]).toBe(true));
    server.beforeWrite = () => {
      server.row = { data: list("milch", "brot"), updated_at: "2026-12-29T08:01:00.000Z" };
    };
    act(() => result.current[1]((p) => [...p, { id: "eier" }]));
    await waitFor(() => expect(onServer()).toEqual(["milch", "brot", "eier"]));
    expect(result.current[0].map((i) => i.id)).toEqual(["milch", "brot", "eier"]);
  });

  it("applies offline changes to the newer server state after a restart", async () => {
    const first = start();
    await waitFor(() => expect(first.result.current[2]).toBe(true));
    server.offline = true;
    act(() => first.result.current[1]((p) => [...p, { id: "tee" }]));
    first.unmount();
    server.offline = false;
    server.row = { data: list("milch", "brot"), updated_at: "2026-12-29T09:00:00.000Z" };
    start();
    await waitFor(() => expect(onServer()).toEqual(["milch", "brot", "tee"]));
  });

  it("starts from the server without writing when nothing changed", async () => {
    localStorage.setItem("items", JSON.stringify(list("alt")));
    const { result } = start();
    await waitFor(() => expect(result.current[0]).toEqual(list("milch")));
    await new Promise((r) => setTimeout(r, 400));
    expect(server.writes).toBe(0);
  });

  it("keeps unsaved changes of one family out of another", async () => {
    const first = start("f1");
    await waitFor(() => expect(first.result.current[2]).toBe(true));
    server.offline = true;
    act(() => first.result.current[1]((p) => [...p, { id: "geheim" }]));
    first.unmount();
    server.offline = false;
    server.row = { data: list("saft"), updated_at: "2026-12-29T09:00:00.000Z" };
    const second = start("f2");
    await waitFor(() => expect(second.result.current[0]).toEqual(list("saft")));
    await new Promise((r) => setTimeout(r, 400));
    expect(onServer()).toEqual(["saft"]);
  });

  it("creates the row for a new family", async () => {
    server.row = null;
    const { result } = start();
    await waitFor(() => expect(result.current[2]).toBe(true));
    act(() => result.current[1](list("salz")));
    await waitFor(() => expect(server.row && onServer()).toEqual(["salz"]));
  });
});
