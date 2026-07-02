import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type { ScrapeConfig } from "./schema.js";
import { PLANS_DIR } from "./constants.js";

export type PlanStatus = "draft" | "approved" | "rejected" | "executed";

export interface StoredPlan {
  planId: string;
  config: ScrapeConfig;
  requestedInput: unknown;
  status: PlanStatus;
  createdAt: string;
  approvedAt?: string;
  preview?: PlanPreview;
}

export interface PlanPreview {
  locationLabel: string;
  searchTerms: string[];
  estimatedCells: number;
  estimatedApiCalls: number;
  maxPlacesPerSearch: number;
  warnings: string[];
}

function planPath(planId: string): string {
  return path.join(PLANS_DIR, `${planId}.json`);
}

export class PlanStore {
  ensureDir(): void {
    fs.mkdirSync(PLANS_DIR, { recursive: true });
  }

  create(config: ScrapeConfig, requestedInput: unknown, preview: PlanPreview): StoredPlan {
    this.ensureDir();
    const plan: StoredPlan = {
      planId: randomUUID(),
      config,
      requestedInput,
      status: "draft",
      createdAt: new Date().toISOString(),
      preview,
    };
    fs.writeFileSync(planPath(plan.planId), JSON.stringify(plan, null, 2));
    return plan;
  }

  get(planId: string): StoredPlan | null {
    const p = planPath(planId);
    if (!fs.existsSync(p)) return null;
    return JSON.parse(fs.readFileSync(p, "utf8")) as StoredPlan;
  }

  approve(planId: string): StoredPlan | null {
    const plan = this.get(planId);
    if (!plan) return null;
    plan.status = "approved";
    plan.approvedAt = new Date().toISOString();
    fs.writeFileSync(planPath(planId), JSON.stringify(plan, null, 2));
    return plan;
  }

  markExecuted(planId: string): void {
    const plan = this.get(planId);
    if (!plan) return;
    plan.status = "executed";
    fs.writeFileSync(planPath(planId), JSON.stringify(plan, null, 2));
  }
}

export const planStore = new PlanStore();
