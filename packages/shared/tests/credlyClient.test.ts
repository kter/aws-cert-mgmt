import { describe, expect, it, vi } from "vitest";
import {
  CredlyFetchError,
  CredlyNotFoundError,
  fetchAwsCertifications,
} from "../src/credlyClient.js";
import { badgesResponse, rawBadge } from "./fixtures.js";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("fetchAwsCertifications", () => {
  it("fetches a single page and returns only AWS badges", async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse(
        badgesResponse([
          rawBadge({ name: "AWS Certified Cloud Practitioner" }),
          rawBadge({ name: "Azure", issuer: "Microsoft" }),
        ]),
      ),
    );
    const badges = await fetchAwsCertifications("someone", { fetchImpl });
    expect(badges.map((b) => b.name)).toEqual(["AWS Certified Cloud Practitioner"]);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("sends a browser-like User-Agent", async () => {
    const fetchImpl = vi.fn(async (_url: string | URL | Request, _init?: RequestInit) =>
      jsonResponse(badgesResponse([])),
    );
    await fetchAwsCertifications("someone", { fetchImpl });
    const init = fetchImpl.mock.calls[0]![1]!;
    const headers = new Headers(init.headers);
    expect(headers.get("User-Agent")).toContain("Mozilla/5.0");
  });

  it("follows pagination using total_pages", async () => {
    const fetchImpl = vi.fn(async (url: string | URL | Request) => {
      const u = String(url);
      if (u.includes("page=1")) {
        return jsonResponse(badgesResponse([rawBadge({ name: "AWS One", id: "1" })], 2));
      }
      return jsonResponse(badgesResponse([rawBadge({ name: "AWS Two", id: "2" })], 2));
    });
    const badges = await fetchAwsCertifications("someone", { fetchImpl });
    expect(badges.map((b) => b.name).sort()).toEqual(["AWS One", "AWS Two"]);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("stops at maxPages even if total_pages is huge", async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse(badgesResponse([rawBadge({ name: "AWS", id: Math.random().toString() })], 999)),
    );
    await fetchAwsCertifications("someone", { fetchImpl, maxPages: 3 });
    expect(fetchImpl).toHaveBeenCalledTimes(3);
  });

  it("throws CredlyNotFoundError on 404", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ error: "not found" }, 404));
    await expect(fetchAwsCertifications("ghost", { fetchImpl })).rejects.toBeInstanceOf(
      CredlyNotFoundError,
    );
  });

  it("throws CredlyFetchError on 5xx", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({}, 503));
    await expect(fetchAwsCertifications("x", { fetchImpl })).rejects.toBeInstanceOf(
      CredlyFetchError,
    );
  });

  it("throws CredlyFetchError on network failure", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new Error("ECONNRESET");
    });
    await expect(fetchAwsCertifications("x", { fetchImpl })).rejects.toBeInstanceOf(
      CredlyFetchError,
    );
  });

  it("throws CredlyFetchError on non-JSON body", async () => {
    const fetchImpl = vi.fn(async () => new Response("<html>nope</html>", { status: 200 }));
    await expect(fetchAwsCertifications("x", { fetchImpl })).rejects.toBeInstanceOf(
      CredlyFetchError,
    );
  });
});
