import { z } from "zod";
import { planStore } from "../../scraper/plan-store.js";
import { scrapeGuard } from "../../utils/scrape-guard.js";
import { formatPreviewMarkdown } from "../../scraper/preview.js";

const NAME = "approve_google_maps_scrape";
const DESCRIPTION =
  "Approve a scrape plan before execution. Requires planId. Use _confirmed + _confirmationId after reviewing the plan summary.";

const SCHEMA = {
  planId: z.string().describe("Plan ID from plan_google_maps_scrape"),
  _confirmed: z.boolean().optional().describe("Set true after user approval"),
  _confirmationId: z.string().optional().describe("Confirmation token from prior approval prompt"),
};

export type ApproveScrapeParams = z.infer<z.ZodObject<typeof SCHEMA>>;

async function ACTION(params: ApproveScrapeParams): Promise<{ content: { type: string; text: string }[]; isError?: boolean }> {
  const plan = planStore.get(params.planId);
  if (!plan) {
    return { isError: true, content: [{ type: "text", text: `Plan not found: ${params.planId}` }] };
  }

  if (plan.status === "approved" || plan.status === "executed") {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({ success: true, planId: plan.planId, status: plan.status, alreadyApproved: true }, null, 2),
        },
      ],
    };
  }

  const summary = plan.preview
    ? formatPreviewMarkdown(plan.preview, plan.planId)
    : `Approve scrape plan ${plan.planId}`;

  const guard = scrapeGuard.requireApproval(
    plan.planId,
    plan.config,
    summary,
    params._confirmed,
    params._confirmationId
  );

  if (!guard.approved) {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              success: false,
              requiresApproval: true,
              planId: plan.planId,
              confirmationId: guard.confirmationId,
              message: guard.message,
              summary: guard.summary,
            },
            null,
            2
          ),
        },
      ],
    };
  }

  const approved = planStore.approve(plan.planId);
  return {
    content: [
      {
        type: "text",
        text: JSON.stringify(
          {
            success: true,
            planId: approved!.planId,
            status: approved!.status,
            message: "Plan approved. Call run_google_maps_scrape with the same planId.",
          },
          null,
          2
        ),
      },
    ],
  };
}

export const ApproveScrape = { NAME, DESCRIPTION, SCHEMA, ACTION };
