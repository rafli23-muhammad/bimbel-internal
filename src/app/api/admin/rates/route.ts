import { z } from "zod";
import { handleApiError, jsonOk } from "@/lib/api";
import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { studentRateSchema, tutorRateSchema } from "@/lib/validators";

const upsertRatePayload = z.discriminatedUnion("target", [
  z.object({ target: z.literal("tutor"), rule: tutorRateSchema }),
  z.object({ target: z.literal("student"), rule: studentRateSchema }),
]);

export async function GET() {
  try {
    await requireAdminSession();
    const [tutorRates, studentRates] = await Promise.all([
      prisma.tutorRateRule.findMany({
        orderBy: [
          { educationLevel: "asc" },
          { program: "asc" },
          { attendanceStatus: "asc" },
        ],
      }),
      prisma.studentRateRule.findMany({
        orderBy: [{ educationLevel: "asc" }, { program: "asc" }],
      }),
    ]);

    return jsonOk({ tutorRates, studentRates });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    await requireAdminSession();
    const payload = upsertRatePayload.parse(await req.json());

    if (payload.target === "tutor") {
      const r = payload.rule;
      const existing = await prisma.tutorRateRule.findFirst({
        where: {
          educationLevel: r.educationLevel,
          program: r.program,
          attendanceStatus: r.attendanceStatus,
          durationMinutes: r.durationMinutes ?? null,
        },
      });
      const saved = existing
        ? await prisma.tutorRateRule.update({
            where: { id: existing.id },
            data: { amount: r.amount, isActive: r.isActive },
          })
        : await prisma.tutorRateRule.create({
            data: {
              educationLevel: r.educationLevel,
              program: r.program,
              attendanceStatus: r.attendanceStatus,
              durationMinutes: r.durationMinutes ?? null,
              amount: r.amount,
              isActive: r.isActive,
            },
          });
      return jsonOk({ rule: saved });
    }

    const r = payload.rule;
    const existing = await prisma.studentRateRule.findFirst({
      where: {
        educationLevel: r.educationLevel,
        program: r.program,
        durationMinutes: r.durationMinutes ?? null,
      },
    });
    const saved = existing
      ? await prisma.studentRateRule.update({
          where: { id: existing.id },
          data: { amount: r.amount, isActive: r.isActive },
        })
      : await prisma.studentRateRule.create({
          data: {
            educationLevel: r.educationLevel,
            program: r.program,
            durationMinutes: r.durationMinutes ?? null,
            amount: r.amount,
            isActive: r.isActive,
          },
        });
    return jsonOk({ rule: saved });
  } catch (error) {
    return handleApiError(error);
  }
}
