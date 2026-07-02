#!/usr/bin/env node
import "./load-env.js";
import fs from "node:fs";
import { planStore } from "../../src/scraper/plan-store.js";
import { formatPreviewMarkdown } from "../../src/scraper/preview.js";

const planPath = process.argv[2];
if (!planPath) {
  console.error("Usage: preview-plan.ts <plan.json>");
  process.exit(1);
}

const plan = JSON.parse(fs.readFileSync(planPath, "utf8"));
const stored = planStore.get(plan.planId) ?? plan;
console.log(formatPreviewMarkdown(stored.preview, stored.planId));
