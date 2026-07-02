#!/usr/bin/env node
import "./load-env.js";
import fs from "node:fs";
import path from "node:path";
import { readManifest } from "../../src/scraper/RunWriter.js";

const runId = process.argv[2];
const outDir = process.argv[3];

if (!runId) {
  console.error("Usage: export.ts <runId> [outDir]");
  process.exit(1);
}

const manifest = readManifest(runId);
if (!manifest) {
  console.error(`Run not found: ${runId}`);
  process.exit(1);
}

const srcDir = path.dirname(manifest.outputs.places_jsonl);
const dest = outDir ?? path.join("exports", runId);
fs.mkdirSync(dest, { recursive: true });

for (const [key, filePath] of Object.entries(manifest.outputs)) {
  if (fs.existsSync(filePath)) {
    fs.copyFileSync(filePath, path.join(dest, path.basename(filePath)));
  }
}

fs.writeFileSync(path.join(dest, "manifest.json"), JSON.stringify(manifest, null, 2));
console.log(JSON.stringify({ success: true, exportedTo: dest, manifest }, null, 2));
