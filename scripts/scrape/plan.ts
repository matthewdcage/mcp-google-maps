#!/usr/bin/env node
import "./load-env.js";
import fs from "node:fs";
import path from "node:path";
import { validateScrapeConfig } from "../../src/scraper/schema.js";
import { buildPlanPreview } from "../../src/scraper/preview.js";
import { planStore } from "../../src/scraper/plan-store.js";

const args = process.argv.slice(2);
const configPath = args.find((a) => !a.startsWith("--"));
const outPath = args.includes("--out")
  ? args[args.indexOf("--out") + 1]
  : path.join("plans", `draft-${Date.now()}.json`);

async function main() {
  const input = configPath
    ? JSON.parse(fs.readFileSync(configPath, "utf8"))
    : JSON.parse(fs.readFileSync(0, "utf8"));

  const { config, violations, warnings } = validateScrapeConfig(input);
  if (violations.length) {
    console.error(JSON.stringify({ success: false, violations }, null, 2));
    process.exit(1);
  }

  const { preview } = await buildPlanPreview(config);
  const plan = planStore.create(config, input, { ...preview, warnings: [...preview.warnings, ...warnings] });

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(plan, null, 2));
  console.log(JSON.stringify({ success: true, planId: plan.planId, outPath, preview: plan.preview }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
