import { describe, expect, it } from "vitest";
import { pathForUsername, usernameFromPath } from "./path";

describe("usernameFromPath", () => {
  it("extracts a username from /u/<username>", () => {
    expect(usernameFromPath("/u/tomohiko-takahashi")).toBe("tomohiko-takahashi");
    expect(usernameFromPath("/u/tomohiko-takahashi/")).toBe("tomohiko-takahashi");
  });

  it("decodes percent-encoding", () => {
    expect(usernameFromPath("/u/jane.doe")).toBe("jane.doe");
  });

  it("returns null for non-/u paths", () => {
    expect(usernameFromPath("/")).toBeNull();
    expect(usernameFromPath("/about")).toBeNull();
    expect(usernameFromPath("/u/")).toBeNull();
  });

  it("returns null for invalid usernames in the path", () => {
    expect(usernameFromPath("/u/has space")).toBeNull();
    expect(usernameFromPath("/u/a")).toBeNull();
  });
});

describe("pathForUsername", () => {
  it("builds a trailing-slash /u path", () => {
    expect(pathForUsername("tomohiko-takahashi")).toBe("/u/tomohiko-takahashi/");
  });
});
