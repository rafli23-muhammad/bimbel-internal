import { z } from "zod";
import { handleApiError, jsonOk } from "@/lib/api";
import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const createCashFlowSchema = z.object({
  type: z.enum(["INCOME", "EXPENSE"]),
  category: z.enum([
    "REGISTRATION",
    "TUITION",
    "TUTOR_PAYROLL",
    "OPERATIONAL",
    "OTHER",
  ]),
  amount: z.number().int().positive(),
  transactionDate: z.string().optional(),
  description: z.string().trim().min(2),
});

export async function GET(req: Request) {
  try {
    await requireAdminSession();
    const { searchParams } = new URL(req.url);
    const now = new Date();
    const month = Number(searchParams.get("month") || now.getMonth() + 1);
    const year = Number(searchParams.get("year") || now.getFullYear());

    const start = new Date(year, month - 1, 1, 0, 0, 0, 0);
    const end = new Date(year, month, 0, 23, 59, 59, 999);

    const transactions = await prisma.cashFlowTransaction.findMany({
      where: {
        transactionDate: { gte: start, lte: end },
      },
      orderBy: { transactionDate: "desc" },
    });

    const totalIncome = transactions
      .filter((t) => t.type === "INCOME")
      .reduce((acc, t) => acc + t.amount, 0);
    const totalExpense = transactions
      .filter((t) => t.type === "EXPENSE")
      .reduce((acc, t) => acc + t.amount, 0);

    return jsonOk({
      month,
      year,
      totalIncome,
      totalExpense,
      netProfit: totalIncome - totalExpense,
      transactions,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    await requireAdminSession();
    const data = createCashFlowSchema.parse(await req.json());

    const transaction = await prisma.cashFlowTransaction.create({
      data: {
        type: data.type,
        category: data.category,
        amount: data.amount,
        transactionDate: data.transactionDate
          ? new Date(data.transactionDate)
          : new Date(),
        description: data.description,
      },
    });

    return jsonOk({ transaction }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
