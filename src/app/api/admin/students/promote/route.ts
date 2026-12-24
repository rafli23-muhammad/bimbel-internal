import { z } from "zod";
import { handleApiError, jsonOk } from "@/lib/api";
import { requireAdminSession } from "@/lib/auth";
import {
  GraduateBehavior,
  executeMassPromotion,
  previewMassPromotion,
} from "@/services/promotion.service";

const promoteSchema = z.object({
  graduateBehavior: z.enum(["UTBK", "INACTIVE"]).default("UTBK"),
});

export async function GET(req: Request) {
  try {
    await requireAdminSession();
    const { searchParams } = new URL(req.url);
    const behavior =
      (searchParams.get("graduateBehavior") as GraduateBehavior | null) || "UTBK";
    const preview = await previewMassPromotion(behavior);
    return jsonOk(preview);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    await requireAdminSession();
    const body = await req.json().catch(() => ({}));
    const { graduateBehavior } = promoteSchema.parse(body);
    const result = await executeMassPromotion(graduateBehavior);
    return jsonOk(result);
  } catch (error) {
    return handleApiError(error);
  }
}
