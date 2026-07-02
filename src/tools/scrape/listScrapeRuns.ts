import { z } from "zod";
import { listRuns } from "../../scraper/RunWriter.js";

const NAME = "list_scrape_runs";
const DESCRIPTION = "List scrape runs from runs-index.json (newest first).";

const SCHEMA = {
  limit: z.number().int().positive().optional().describe("Max entries (default 20)"),
};

export type ListScrapeRunsParams = z.infer<z.ZodObject<typeof SCHEMA>>;

async function ACTION(params: ListScrapeRunsParams): Promise<{ content: { type: string; text: string }[] }> {
  const limit = params.limit ?? 20;
  const runs = listRuns().slice(0, limit);
  return { content: [{ type: "text", text: JSON.stringify({ success: true, runs }, null, 2) }] };
}

export const ListScrapeRuns = { NAME, DESCRIPTION, SCHEMA, ACTION };
