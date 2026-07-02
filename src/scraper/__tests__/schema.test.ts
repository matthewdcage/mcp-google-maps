import { describe, expect, it } from "vitest";
import { detectPhase2Fields, validateScrapeConfig } from "../schema.js";

describe("validateScrapeConfig", () => {
  it("accepts minimal Phase 1 config", () => {
    const { config, violations } = validateScrapeConfig({
      searchStringsArray: ["cafe"],
      locationQuery: "Brisbane, Australia",
    });
    expect(violations).toHaveLength(0);
    expect(config.searchStringsArray).toEqual(["cafe"]);
    expect(config.language).toBe("en-AU");
  });

  it("rejects Phase 2 scrapeContacts", () => {
    const violations = detectPhase2Fields({ scrapeContacts: true });
    expect(violations.some((v) => v.field === "scrapeContacts")).toBe(true);
  });

  it("rejects enableCompetitorAnalysis", () => {
    const { violations } = validateScrapeConfig({
      searchStringsArray: ["restaurant"],
      locationQuery: "Sydney",
      enableCompetitorAnalysis: true,
    });
    expect(violations.length).toBeGreaterThan(0);
  });
});
