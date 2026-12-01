import { describe, expect, it } from "vitest";
import { avatarInitial } from "@/lib/profiles";

describe("avatarInitial", () => {
  it("uses the first letter of the profile name, upper-cased", () => {
    expect(avatarInitial({ nickname: "bartek" }, "zed@example.com")).toBe("B");
  });

  it("ignores leading whitespace in the name", () => {
    expect(avatarInitial({ nickname: "  ola" }, "zed@example.com")).toBe("O");
  });

  it("keeps a Polish letter whole", () => {
    expect(avatarInitial({ nickname: "łukasz" }, "zed@example.com")).toBe("Ł");
  });

  it("keeps a character outside the BMP whole", () => {
    expect(avatarInitial({ nickname: "🏐 Kuba" }, "zed@example.com")).toBe("🏐");
  });

  it("falls back to the e-mail when the profile is missing or the name is blank", () => {
    expect(avatarInitial(null, "zed@example.com")).toBe("Z");
    expect(avatarInitial({ nickname: "   " }, "zed@example.com")).toBe("Z");
  });

  it("returns a question mark when there is nothing to show", () => {
    expect(avatarInitial(null, null)).toBe("?");
    expect(avatarInitial(undefined, "")).toBe("?");
  });
});
