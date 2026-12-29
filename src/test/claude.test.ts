import { describe, expect, it } from "vitest";
import { readJsonAnswer } from "@/lib/claude";

describe("readJsonAnswer", () => {
  it("finds the JSON among words and code fences", () => {
    expect(readJsonAnswer('```json\n[{"name":"Milch"}]\n```')).toEqual([{ name: "Milch" }]);
    expect(readJsonAnswer('Hier ist es: {"a":[1,2]} Guten Appetit')).toEqual({ a: [1, 2] });
  });
  it("explains itself when there is none", () => {
    expect(() => readJsonAnswer("Das weiß ich nicht")).toThrow("Unlesbares");
    expect(() => readJsonAnswer('[{"a":1}')).toThrow("Unlesbares");
  });
});
