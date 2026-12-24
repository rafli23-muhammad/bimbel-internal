import { z } from "zod";
import { handleApiError, jsonOk } from "@/lib/api";
import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateMonthlyInvoices } from "@/services/billing.service";

const generateSchema = z.object({
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2020).max(2100),
  dueDate: z.string().min(1),
});

export async function GET(req: Request) {
  try {
    await requireAdminSession();
    const { searchParams } = new URL(req.url);
    const month = searchParams.get("month");
    const year = searchParams.get("year");

    const invoices = await prisma.studentInvoice.findMany({
      where: {
        ...(month ? { periodMonth: Number(month) } : {}),
        ...(year ? { periodYear: Number(year) } : {}),
      },
      include: {
        student: {
          select: {
            id: true,
            fullName: true,
            educationLevel: true,
            program: true,
            studentWa: true,
            parentWa: true,
          },
        },
        payments: {
          orderBy: { paidAt: "desc" },
        },
      },
      orderBy: [{ periodYear: "desc" }, { periodMonth: "desc" }, { createdAt: "desc" }],
    });

    return jsonOk({ invoices });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    await requireAdminSession();
    const body = generateSchema.parse(await req.json());
    const dueDate = new Date(`${body.dueDate}T23:59:59`);
    const result = await generateMonthlyInvoices(body.month, body.year, dueDate);
    return jsonOk(result, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
