import { EducationLevel, StudentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type GraduateBehavior = "UTBK" | "INACTIVE";

export interface PromotionTransition {
  educationLevel: EducationLevel;
  gradeNumber: number | null;
  status: StudentStatus;
  changed: boolean;
}

/**
 * Menghitung jenjang & kelas berikutnya saat kenaikan kelas massal tahun ajaran baru.
 */
export function computeNextGrade(
  level: EducationLevel,
  gradeNumber: number | null,
  graduateBehavior: GraduateBehavior = "UTBK"
): PromotionTransition {
  switch (level) {
    case "TK":
      return {
        educationLevel: "SD",
        gradeNumber: 1,
        status: "ACTIVE",
        changed: true,
      };
    case "SD": {
      const current = gradeNumber ?? 1;
      if (current < 6) {
        return {
          educationLevel: "SD",
          gradeNumber: current + 1,
          status: "ACTIVE",
          changed: true,
        };
      }
      return {
        educationLevel: "SMP",
        gradeNumber: 7,
        status: "ACTIVE",
        changed: true,
      };
    }
    case "SMP": {
      const current = gradeNumber ?? 7;
      if (current < 9) {
        return {
          educationLevel: "SMP",
          gradeNumber: current + 1,
          status: "ACTIVE",
          changed: true,
        };
      }
      return {
        educationLevel: "SMA",
        gradeNumber: 10,
        status: "ACTIVE",
        changed: true,
      };
    }
    case "SMA": {
      const current = gradeNumber ?? 10;
      if (current < 12) {
        return {
          educationLevel: "SMA",
          gradeNumber: current + 1,
          status: "ACTIVE",
          changed: true,
        };
      }
      if (graduateBehavior === "UTBK") {
        return {
          educationLevel: "UTBK",
          gradeNumber: null,
          status: "ACTIVE",
          changed: true,
        };
      }
      return {
        educationLevel: "ALUMNI",
        gradeNumber: null,
        status: "INACTIVE",
        changed: true,
      };
    }
    default:
      return {
        educationLevel: level,
        gradeNumber,
        status: "ACTIVE",
        changed: false,
      };
  }
}

export async function previewMassPromotion(
  graduateBehavior: GraduateBehavior = "UTBK"
) {
  const activeStudents = await prisma.student.findMany({
    where: { status: "ACTIVE" },
    select: {
      id: true,
      fullName: true,
      educationLevel: true,
      gradeNumber: true,
    },
    orderBy: [{ educationLevel: "asc" }, { gradeNumber: "asc" }, { fullName: "asc" }],
  });

  const plan = activeStudents.map((s) => {
    const next = computeNextGrade(s.educationLevel, s.gradeNumber, graduateBehavior);
    return {
      studentId: s.id,
      fullName: s.fullName,
      fromLevel: s.educationLevel,
      fromGrade: s.gradeNumber,
      toLevel: next.educationLevel,
      toGrade: next.gradeNumber,
      toStatus: next.status,
      changed: next.changed,
    };
  });

  return {
    totalActive: activeStudents.length,
    totalWillPromote: plan.filter((p) => p.changed).length,
    items: plan,
  };
}

export async function executeMassPromotion(
  graduateBehavior: GraduateBehavior = "UTBK"
) {
  const preview = await previewMassPromotion(graduateBehavior);
  const toUpdate = preview.items.filter((i) => i.changed);

  await prisma.$transaction(
    toUpdate.map((item) =>
      prisma.student.update({
        where: { id: item.studentId },
        data: {
          educationLevel: item.toLevel,
          gradeNumber: item.toGrade,
          status: item.toStatus,
        },
      })
    )
  );

  return {
    updatedCount: toUpdate.length,
  };
}
