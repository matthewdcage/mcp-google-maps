import { z } from "zod";
import { readManifest } from "../../scraper/RunWriter.js";

const NAME = "get_scrape_run";
const DESCRIPTION = "Read manifest and status for a scrape run by runId.";

const SCHEMA = {
  runId: z.string().describe("Run ID e.g. run-2026-07-03T06-45-00-brisbane-cafes"),
};

export type GetScrapeRunParams = z.infer<z.ZodObject<typeof SCHEMA>>;

async function ACTION(params: GetScrapeRunParams): Promise<{ content: { type: string; text: string }[]; isError?: boolean }> {
  const manifest = readManifest(params.runId);
  if (!manifest) {
    return { isError: true, content: [{ type: "text", text: `Run not found: ${params.runId}` }] };
  }
  return { content: [{ type: "text", text: JSON.stringify(manifest, null, 2) }] };
}

export const GetScrapeRun = { NAME, DESCRIPTION, SCHEMA, ACTION };
