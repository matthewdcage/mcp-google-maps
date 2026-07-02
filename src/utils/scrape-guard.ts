import { randomUUID } from "node:crypto";
import type { ScrapeConfig } from "../scraper/schema.js";

export interface ScrapeConfirmationToken {
  id: string;
  planId: string;
  summary: string;
  config: ScrapeConfig;
  createdAt: number;
  expiresAt: number;
}

export interface ScrapeGuardResult {
  approved: boolean;
  confirmationId?: string;
  message: string;
  summary?: string;
}

class ScrapeGuardManager {
  private tokens = new Map<string, ScrapeConfirmationToken>();

  createToken(planId: string, config: ScrapeConfig, summary: string): ScrapeConfirmationToken {
    const now = Date.now();
    const token: ScrapeConfirmationToken = {
      id: randomUUID(),
      planId,
      summary,
      config,
      createdAt: now,
      expiresAt: now + 10 * 60 * 1000,
    };
    this.tokens.set(token.id, token);
    return token;
  }

  validate(confirmationId: string, planId: string): { valid: boolean; reason?: string; token?: ScrapeConfirmationToken } {
    const token = this.tokens.get(confirmationId);
    if (!token) {
      return { valid: false, reason: "Confirmation ID not found or expired (10-minute TTL)." };
    }
    if (Date.now() > token.expiresAt) {
      this.tokens.delete(confirmationId);
      return { valid: false, reason: "Confirmation expired. Re-run plan_google_maps_scrape." };
    }
    if (token.planId !== planId) {
      return { valid: false, reason: `Confirmation was for plan ${token.planId}, not ${planId}.` };
    }
    this.tokens.delete(confirmationId);
    return { valid: true, token };
  }

  requireApproval(
    planId: string,
    config: ScrapeConfig,
    summary: string,
    confirmed?: boolean,
    confirmationId?: string
  ): ScrapeGuardResult {
    if (confirmed && confirmationId) {
      const check = this.validate(confirmationId, planId);
      if (!check.valid) {
        return { approved: false, message: check.reason ?? "Invalid confirmation." };
      }
      return { approved: true, message: "Scrape approved via confirmation token." };
    }

    const token = this.createToken(planId, config, summary);
    return {
      approved: false,
      confirmationId: token.id,
      summary,
      message: [
        "SCRAPE APPROVAL REQUIRED",
        "",
        summary,
        "",
        "Re-call approve_google_maps_scrape or run_google_maps_scrape with:",
        `  planId: "${planId}"`,
        `  _confirmed: true`,
        `  _confirmationId: "${token.id}"`,
      ].join("\n"),
    };
  }
}

export const scrapeGuard = new ScrapeGuardManager();
