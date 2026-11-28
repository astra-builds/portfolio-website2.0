import { describe, expect, it } from "vitest";
import { parseTraceLine } from "./groq";

describe("parseTraceLine", () => {
  it("parses a kind and text", () => {
    expect(parseTraceLine("tool| sql.query(invoices, q3) · 1,284 rows")).toEqual({
      k: "tool",
      t: "sql.query(invoices, q3) · 1,284 rows",
    });
  });

  it("accepts colon separators and leading numbering", () => {
    expect(parseTraceLine("1. plan: plan → [fetch, match, flag]")).toEqual({
      k: "plan",
      t: "plan → [fetch, match, flag]",
    });
  });

  it("strips bullets and quotes", () => {
    expect(parseTraceLine('- think| "17 unmatched, fuzzy-match"')).toEqual({
      k: "think",
      t: "17 unmatched, fuzzy-match",
    });
  });

  it("ignores prose and empty lines", () => {
    expect(parseTraceLine("Sure, here is the trace:")).toBeNull();
    expect(parseTraceLine("")).toBeNull();
    expect(parseTraceLine("```")).toBeNull();
  });

  it("rejects unknown kinds", () => {
    expect(parseTraceLine("note| hello")).toBeNull();
  });

  it("caps overly long text", () => {
    const long = "x".repeat(500);
    expect(parseTraceLine(`ok| ${long}`)!.t).toHaveLength(160);
  });
});
