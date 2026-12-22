import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { checkRateLimit } from "./rate-limit";

function req(ip: string): Request {
  return new Request("http://local/api/report/analyse", {
    method: "POST",
    headers: { "cf-connecting-ip": ip },
  });
}

describe("checkRateLimit", () => {
  beforeEach(() => vi.stubGlobal("navigator", { userAgent: "Cloudflare-Workers" }));
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("starts a new window after a minute", () => {
    vi.useFakeTimers();
    for (let i = 0; i < 10; i++) checkRateLimit(req("203.0.113.20"));
    expect(checkRateLimit(req("203.0.113.20"))?.status).toBe(429);
    vi.advanceTimersByTime(60_000);
    expect(checkRateLimit(req("203.0.113.20"))).toBeNull();
  });

  it("does not trust cf-connecting-ip on a host other than Cloudflare", () => {
    vi.stubGlobal("navigator", { userAgent: "Node.js/24" });
    for (let i = 0; i < 10; i++) {
      expect(checkRateLimit(req(`192.0.2.${i}`))).toBeNull();
    }
    expect(checkRateLimit(req("192.0.2.200"))?.status).toBe(429);
  });

  it("allows 10 requests per minute per IP, then answers 429", () => {
    const ip = "203.0.113.7";
    for (let i = 0; i < 10; i++) {
      expect(checkRateLimit(req(ip))).toBeNull();
    }
    const limited = checkRateLimit(req(ip));
    expect(limited?.status).toBe(429);
  });

  it("ignores an address the caller writes in x-forwarded-for", () => {
    const from = (fake: string) =>
      new Request("http://local/api/report/analyse", {
        method: "POST",
        headers: { "cf-connecting-ip": "203.0.113.9", "x-forwarded-for": fake },
      });
    for (let i = 0; i < 10; i++) {
      expect(checkRateLimit(from(`192.0.2.${i}`))).toBeNull();
    }
    expect(checkRateLimit(from("192.0.2.99"))?.status).toBe(429);
  });

  it("does not let one IP's budget affect another", () => {
    expect(checkRateLimit(req("203.0.113.8"))).toBeNull();
  });

  it("caps the whole instance at 500 AI calls per day", () => {
    // Unique IPs dodge the per-minute bucket; the daily counter still counts.
    let last: Response | null = null;
    for (let i = 0; i < 600; i++) {
      last = checkRateLimit(req(`198.51.100.${i % 250}-${i}`));
      if (last) break;
    }
    expect(last?.status).toBe(429);
  });
});