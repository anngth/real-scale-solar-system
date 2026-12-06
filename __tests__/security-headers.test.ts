import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { SECURITY_HEADERS } from "../security-headers.mjs";

/** Headers listed under the catch-all `/*` rule of public/_headers. */
function readStaticHeaders(): { key: string; value: string }[] {
  const text = readFileSync(resolve(__dirname, "../public/_headers"), "utf8");
  return text
    .split("\n")
    .slice(1)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const colon = line.indexOf(":");
      return { key: line.slice(0, colon).trim(), value: line.slice(colon + 1).trim() };
    });
}

describe("security headers", () => {
  it("keeps public/_headers in step with security-headers.mjs", () => {
    expect(readStaticHeaders()).toEqual(SECURITY_HEADERS);
  });

  it("closes the CSP gaps that default-src does not cover", () => {
    const csp = SECURITY_HEADERS.find((header) => header.key === "Content-Security-Policy")?.value ?? "";
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
  });
});
