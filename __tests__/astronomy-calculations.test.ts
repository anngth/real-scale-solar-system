import { describe, it, expect } from "vitest";
import {
  isDateInAccurateRange,
  validateDate,
  PLANET_BODY_MAP,
} from "@/utils/astronomy-calculations";

describe("Astronomy date range", () => {
  describe("Unit tests for astronomy utilities", () => {
    describe("isDateInAccurateRange", () => {
      it("should return true for dates between 1700 and 2300", () => {
        expect(isDateInAccurateRange(new Date("1700-01-01"))).toBe(true);
        expect(isDateInAccurateRange(new Date("2000-01-01"))).toBe(true);
        expect(isDateInAccurateRange(new Date("2300-12-31"))).toBe(true);
      });

      it("should return false for dates before 1700", () => {
        expect(isDateInAccurateRange(new Date("1699-12-31"))).toBe(false);
        expect(isDateInAccurateRange(new Date("1600-01-01"))).toBe(false);
      });

      it("should return false for dates after 2300", () => {
        expect(isDateInAccurateRange(new Date("2301-01-01"))).toBe(false);
        expect(isDateInAccurateRange(new Date("3000-01-01"))).toBe(false);
      });

      it("should return false for invalid dates", () => {
        expect(isDateInAccurateRange(new Date("invalid"))).toBe(false);
      });
    });

    describe("validateDate", () => {
      it("should return valid for dates in range", () => {
        const result = validateDate(new Date("2024-01-01"));
        expect(result.valid).toBe(true);
        expect(result.error).toBeUndefined();
      });

      it("should return error for dates before 1700", () => {
        const result = validateDate(new Date("1699-01-01"));
        expect(result.valid).toBe(false);
        expect(result.error).toContain("1700");
      });

      it("should return error for dates after 2300", () => {
        const result = validateDate(new Date("2301-01-01"));
        expect(result.valid).toBe(false);
        expect(result.error).toContain("2300");
      });

      it("should return error for invalid dates", () => {
        const result = validateDate(new Date("invalid"));
        expect(result.valid).toBe(false);
        expect(result.error).toContain("Invalid");
      });
    });

    describe("PLANET_BODY_MAP", () => {
      it("should have entries for all 8 planets", () => {
        expect(Object.keys(PLANET_BODY_MAP)).toHaveLength(8);
      });
    });
  });
});
