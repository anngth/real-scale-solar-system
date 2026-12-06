import { describe, expect, it } from "vitest";
import { buildShareUrl, parseShareParams } from "@/features/simulation-control/domain/share-link";

describe("share links", () => {
  it("round-trips a Speed Mode view", () => {
    const url = buildShareUrl("https://example.test/app?old=1#x", {
      time: Date.parse("2030-05-06T07:08:09.000Z"),
      mode: "speed",
      focus: "jupiter",
      speed: 12_000,
      isReversed: true,
      isPaused: false,
    });
    expect(url).toBe(
      "https://example.test/app?t=2030-05-06T07%3A08%3A09.000Z&focus=jupiter&speed=12000&reverse=1",
    );
    expect(parseShareParams(new URL(url).search)).toEqual({
      time: Date.parse("2030-05-06T07:08:09.000Z"),
      focus: "jupiter",
      speed: 12_000,
      isReversed: true,
    });
  });

  it("leaves clock settings out of a Date Mode link", () => {
    const url = new URL(
      buildShareUrl("https://example.test/", {
        time: 0,
        mode: "date",
        focus: null,
        speed: 5,
        isReversed: true,
        isPaused: true,
      }),
    );
    expect([...url.searchParams.keys()]).toEqual(["t", "mode"]);
  });

  it("ignores values that are malformed or out of range", () => {
    expect(parseShareParams("?t=garbage&speed=0&mode=weird")).toEqual({});
    expect(parseShareParams("?t=1500-01-01T00:00:00Z&speed=99999999999")).toEqual({});
  });
});
