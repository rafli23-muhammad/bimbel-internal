import { z } from "zod";
import { handleApiError, jsonOk } from "@/lib/api";
import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  generateMonthlyPayrolls,
  groupPayrollItems,
} from "@/services/payroll.service";

const generatePayrollSchema = z.object({
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2020).max(2100),
});

export async function GET(req: Request) {
  try {
    await requireAdminSession();
    const { searchParams } = new URL(req.url);
    const month = searchParams.get("month");
    const year = searchParams.get("year");

    const payrolls = await prisma.tutorPayroll.findMany({
      where: {
        ...(month ? { periodMonth: Number(month) } : {}),
        ...(year ? { periodYear: Number(year) } : {}),
      },
      include: {
        tutor: { select: { id: true, name: true, phoneWa: true } },
        items: {
          include: {
            attendance: {
              include: {
                subject: { select: { name: true } },
                studyGroup: { select: { name: true } },
                participants: {
                  select: {
                    studentId: true,
                    student: { select: { fullName: true } },
                  },
                },
              },
            },
          },
        },
      },
      orderBy: [{ periodYear: "desc" }, { periodMonth: "desc" }],
    });

    const enriched = payrolls.map((p) => ({
      ...p,
      groupedRows: groupPayrollItems(p.items),
    }));

    return jsonOk({ payrolls: enriched });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    await requireAdminSession();
    const { month, year } = generatePayrollSchema.parse(await req.json());
    const result = await generateMonthlyPayrolls(month, year);
    return jsonOk(result, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
