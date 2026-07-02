#!/usr/bin/env node
import "./load-env.js";
import fs from "node:fs";
import { planStore } from "../../src/scraper/plan-store.js";
import { executeScrapePlan } from "../../src/scraper/PlacePipeline.js";

const args = process.argv.slice(2);
const planPath = args.find((a) => !a.startsWith("--"));
const dryRun = args.includes("--dry-run");

if (!planPath) {
  console.error("Usage: run.ts <plan.json> [--dry-run]");
  process.exit(1);
}

async function main() {
  const fromFile = JSON.parse(fs.readFileSync(planPath, "utf8"));
  const stored = planStore.get(fromFile.planId);
  const plan =
    fromFile.status === "approved" || fromFile.status === "executed"
      ? { ...stored, ...fromFile, config: fromFile.config ?? stored?.config }
      : (stored ?? fromFile);

  if (stored.status !== "approved" && stored.status !== "executed" && !dryRun) {
    console.error("Plan must be approved first. Use MCP approve_google_maps_scrape or set status in plan file.");
    process.exit(1);
  }

  const result = await executeScrapePlan(stored.config, {
    dryRun,
    requestedConfig: stored.requestedInput,
  });

  if (!dryRun) {
    planStore.markExecuted(stored.planId);
  }

  console.log(JSON.stringify({ success: true, ...result }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
