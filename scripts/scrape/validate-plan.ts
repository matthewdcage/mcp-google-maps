#!/usr/bin/env node
import "./load-env.js";
import fs from "node:fs";
import { validateScrapeConfig } from "../../src/scraper/schema.js";
import { buildPlanPreview } from "../../src/scraper/preview.js";

const configPath = process.argv[2];
if (!configPath) {
  console.error("Usage: validate-plan.ts <config.json>");
  process.exit(1);
}

async function main() {
  const input = JSON.parse(fs.readFileSync(configPath, "utf8"));
  const { config, violations, warnings } = validateScrapeConfig(input);

  if (violations.length) {
    console.log(JSON.stringify({ valid: false, violations, warnings }, null, 2));
    process.exit(1);
  }

  const { preview } = await buildPlanPreview(config);
  console.log(JSON.stringify({ valid: true, config, preview, warnings }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
