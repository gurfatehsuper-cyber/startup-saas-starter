import { describe, expect, it } from "vitest";

import { isStrongPassword } from "@/lib/password-policy";

describe("New account password requirements", () => {
  it("requires at least 12 characters", () => {
    expect(isStrongPassword("Abcdefgh1!x")).toBe(false);
    expect(isStrongPassword("Abcdefgh1!xy")).toBe(true);
  });
  it("requires an uppercase letter", () => {
    expect(isStrongPassword("abcdefghij1!")).toBe(false);
  });
  it("requires a lowercase letter", () => {
    expect(isStrongPassword("ABCDEFGHIJ1!")).toBe(false);
  });
  it("requires a number", () => {
    expect(isStrongPassword("Abcdefghijk!")).toBe(false);
  });
  it("requires a symbol, not just a space", () => {
    expect(isStrongPassword("Abcdefghij1 ")).toBe(false);
  });
});