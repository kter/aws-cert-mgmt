import { describe, expect, it } from "vitest";
import { normalizeUsername, usernameSchema } from "../src/apiSchemas.js";

describe("usernameSchema", () => {
  it("accepts typical Credly usernames", () => {
    for (const u of ["tomohiko-takahashi", "credly", "jane.doe", "a_b", "user123"]) {
      expect(usernameSchema.safeParse(u).success).toBe(true);
    }
  });

  it("trims surrounding whitespace", () => {
    expect(normalizeUsername("  tomohiko-takahashi  ")).toBe("tomohiko-takahashi");
  });

  it("rejects invalid usernames", () => {
    for (const u of ["", "a", "-leading", "trailing-", "has space", "with/slash", "x".repeat(65)]) {
      expect(normalizeUsername(u)).toBeNull();
    }
  });
});
