import { handleApiError, jsonOk } from "@/lib/api";
import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const MONTH_NAMES_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

export async function GET() {
  try {
    await requireAdminSession();

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
    const sixMonthsAgoStart = new Date(now.getFullYear(), now.getMonth() - 5, 1, 0, 0, 0, 0);

    const [
      pendingRegistrations,
      activeStudents,
      activeTutors,
      totalGroups,
      unpaidInvoices,
      overdueInvoices,
      monthlyIncomeAgg,
      monthlyExpenseAgg,
      studentsByLevelRaw,
      recentCashFlows,
    ] = await Promise.all([
      prisma.registration.count({ where: { status: "PENDING" } }),
      prisma.student.count({ where: { status: "ACTIVE" } }),
      prisma.tutor.count({ where: { isActive: true } }),
      prisma.studyGroup.count({ where: { isActive: true } }),
      prisma.studentInvoice.count({ where: { status: { in: ["UNPAID", "PARTIAL"] } } }),
      prisma.studentInvoice.count({
        where: {
          status: { in: ["UNPAID", "PARTIAL"] },
          dueDate: { lt: now },
        },
      }),
      prisma.cashFlowTransaction.aggregate({
        where: {
          type: "INCOME",
          transactionDate: { gte: startOfMonth, lte: endOfMonth },
        },
        _sum: { amount: true },
      }),
      prisma.cashFlowTransaction.aggregate({
        where: {
          type: "EXPENSE",
          transactionDate: { gte: startOfMonth, lte: endOfMonth },
        },
        _sum: { amount: true },
      }),
      prisma.student.groupBy({
        by: ["educationLevel"],
        where: { status: "ACTIVE" },
        _count: { _all: true },
      }),
      prisma.cashFlowTransaction.findMany({
        where: {
          transactionDate: { gte: sixMonthsAgoStart, lte: endOfMonth },
        },
        select: {
          type: true,
          amount: true,
          transactionDate: true,
        },
      }),
    ]);

    const monthlyIncome = monthlyIncomeAgg._sum.amount ?? 0;
    const monthlyExpense = monthlyExpenseAgg._sum.amount ?? 0;

    // Susun tren 6 bulan terakhir
    const trendBuckets: {
      key: string;
      label: string;
      income: number;
      expense: number;
    }[] = [];

    for (let offset = 5; offset >= 0; offset--) {
      const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
      trendBuckets.push({
        key,
        label: `${MONTH_NAMES_ID[d.getMonth()]} ${d.getFullYear().toString().slice(-2)}`,
        income: 0,
        expense: 0,
      });
    }

    const bucketMap = new Map(trendBuckets.map((b) => [b.key, b]));
    for (const tx of recentCashFlows) {
      const d = new Date(tx.transactionDate);
      const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
      const bucket = bucketMap.get(key);
      if (!bucket) continue;
      if (tx.type === "INCOME") bucket.income += tx.amount;
      else bucket.expense += tx.amount;
    }

    const levelOrder = ["TK", "SD", "SMP", "SMA", "UTBK"];
    const levelMap = new Map(
      studentsByLevelRaw.map((row) => [row.educationLevel, row._count._all])
    );
    const studentsByLevel = levelOrder.map((level) => ({
      level,
      count: levelMap.get(level as never) ?? 0,
    }));

    return jsonOk({
      pendingRegistrations,
      activeStudents,
      activeTutors,
      totalGroups,
      unpaidInvoices,
      overdueInvoices,
      monthlyIncome,
      monthlyExpense,
      monthlyNetProfit: monthlyIncome - monthlyExpense,
      monthlyTrend: trendBuckets,
      studentsByLevel,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
