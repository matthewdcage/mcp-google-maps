import { z } from "zod";
import { planStore } from "../../scraper/plan-store.js";
import { scrapeGuard } from "../../utils/scrape-guard.js";
import { executeScrapePlan } from "../../scraper/PlacePipeline.js";
import { formatPreviewMarkdown } from "../../scraper/preview.js";
import { getCurrentApiKey } from "../../utils/requestContext.js";

const NAME = "run_google_maps_scrape";
const DESCRIPTION =
  "Execute an approved Google Maps scrape plan. Writes results to runs/run-{ISO}-{slug}/ with manifest and JSONL.";

const SCHEMA = {
  planId: z.string().describe("Approved plan ID"),
  dryRun: z.boolean().optional().describe("If true, estimate only — no API calls"),
  runId: z.string().optional().describe("Optional custom run ID"),
  _confirmed: z.boolean().optional().describe("Required on first call if plan not yet approved"),
  _confirmationId: z.string().optional().describe("Confirmation token when approving inline"),
};

export type RunScrapeParams = z.infer<z.ZodObject<typeof SCHEMA>>;

async function ACTION(params: RunScrapeParams): Promise<{ content: { type: string; text: string }[]; isError?: boolean }> {
  const plan = planStore.get(params.planId);
  if (!plan) {
    return { isError: true, content: [{ type: "text", text: `Plan not found: ${params.planId}` }] };
  }

  if (plan.status !== "approved" && plan.status !== "executed") {
    const summary = plan.preview
      ? formatPreviewMarkdown(plan.preview, plan.planId)
      : `Run scrape plan ${plan.planId}`;

    const guard = scrapeGuard.requireApproval(
      plan.planId,
      plan.config,
      summary,
      params._confirmed,
      params._confirmationId
    );

    if (!guard.approved) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                success: false,
                requiresApproval: true,
                confirmationId: guard.confirmationId,
                message: guard.message,
              },
              null,
              2
            ),
          },
        ],
      };
    }
    planStore.approve(plan.planId);
  }

  try {
    const apiKey = getCurrentApiKey();
    const result = await executeScrapePlan(plan.config, {
      apiKey,
      runId: params.runId,
      dryRun: params.dryRun,
      requestedConfig: plan.requestedInput,
    });

    if (!params.dryRun) {
      planStore.markExecuted(plan.planId);
    }

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              success: true,
              planId: plan.planId,
              runId: result.manifest.run_id,
              runDir: result.runDir,
              manifest: result.manifest,
            },
            null,
            2
          ),
        },
      ],
    };
  } catch (error) {
    return {
      isError: true,
      content: [{ type: "text", text: error instanceof Error ? error.message : String(error) }],
    };
  }
}

export const RunScrape = { NAME, DESCRIPTION, SCHEMA, ACTION };
