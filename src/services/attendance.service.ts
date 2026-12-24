import {
  AttendanceStatus,
  EducationLevel,
  ProgramType,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface TutorRateRuleLike {
  educationLevel: EducationLevel;
  program: ProgramType;
  attendanceStatus: AttendanceStatus;
  durationMinutes: number | null;
  amount: number;
  isActive: boolean;
}

export interface StudentRateRuleLike {
  educationLevel: EducationLevel;
  program: ProgramType;
  durationMinutes: number | null;
  amount: number;
  isActive: boolean;
}

/**
 * Menghitung honor tentor untuk 1 sesi berdasarkan Jenjang, Program, Status (Hadir/Alfa),
 * Durasi, dan bonus jarak Home Privat (hanya berlaku saat HADIR).
 */
export function resolveTutorFee(
  rules: TutorRateRuleLike[],
  params: {
    educationLevel: EducationLevel;
    program: ProgramType;
    status: AttendanceStatus;
    durationMinutes: number;
    distanceBonusFee?: number;
  }
): number {
  const activeRules = rules.filter(
    (r) =>
      r.isActive &&
      r.educationLevel === params.educationLevel &&
      r.program === params.program &&
      r.attendanceStatus === params.status
  );

  const exactDurationRule = activeRules.find(
    (r) => r.durationMinutes === params.durationMinutes
  );
  const flatRule = activeRules.find((r) => r.durationMinutes === null);

  const baseAmount = exactDurationRule?.amount ?? flatRule?.amount ?? 0;
  const distanceAddon =
    params.program === "HOME_PRIVAT" && params.status === "HADIR"
      ? params.distanceBonusFee ?? 0
      : 0;

  return baseAmount + distanceAddon;
}

/**
 * Menghitung biaya les siswa untuk 1 sesi berdasarkan Jenjang, Program, Durasi,
 * dan biaya tambahan jarak Home Privat. Sesi ALFA tidak menagih siswa.
 */
export function resolveStudentFee(
  rules: StudentRateRuleLike[],
  params: {
    educationLevel: EducationLevel;
    program: ProgramType;
    status: AttendanceStatus;
    durationMinutes: number;
    distanceStudentExtra?: number;
  }
): number {
  if (params.status === "ALFA") {
    return 0;
  }

  const activeRules = rules.filter(
    (r) =>
      r.isActive &&
      r.educationLevel === params.educationLevel &&
      r.program === params.program
  );

  const exactDurationRule = activeRules.find(
    (r) => r.durationMinutes === params.durationMinutes
  );
  const flatRule = activeRules.find((r) => r.durationMinutes === null);

  const baseAmount = exactDurationRule?.amount ?? flatRule?.amount ?? 0;
  const distanceAddon =
    params.program === "HOME_PRIVAT" ? params.distanceStudentExtra ?? 0 : 0;

  return baseAmount + distanceAddon;
}

export interface SubmitAttendanceInput {
  sessionDate: Date;
  tutorId: string;
  subjectId?: string | null;
  program: ProgramType;
  educationLevel?: EducationLevel;
  studentId?: string | null;
  studentIds?: string[];
  studyGroupId?: string | null;
  manualTargetName?: string | null;
  durationMinutes: 60 | 90 | 120;
  status: AttendanceStatus;
  materialNotes?: string | null;
  presentStudentIds?: string[];
}

export async function recordAttendanceSession(input: SubmitAttendanceInput) {
  const [tutorRules, studentRules] = await Promise.all([
    prisma.tutorRateRule.findMany({ where: { isActive: true } }),
    prisma.studentRateRule.findMany({ where: { isActive: true } }),
  ]);

  let resolvedLevel: EducationLevel = input.educationLevel ?? "SD";
  let distanceBonusFee = 0;

  // Kumpulkan daftar siswa peserta sesi
  interface ParticipantSeed {
    studentId: string;
    status: AttendanceStatus;
    studentFeeSnapshot: number;
  }
  const participants: ParticipantSeed[] = [];

  if (input.studyGroupId) {
    const group = await prisma.studyGroup.findUniqueOrThrow({
      where: { id: input.studyGroupId },
      include: {
        members: {
          include: {
            student: {
              include: { distanceTier: true },
            },
          },
        },
      },
    });
    resolvedLevel = input.educationLevel ?? group.educationLevel;

    const presentSet = input.presentStudentIds
      ? new Set(input.presentStudentIds)
      : null;

    for (const member of group.members) {
      if (member.student.status !== "ACTIVE") continue;
      const participantStatus: AttendanceStatus =
        input.status === "ALFA"
          ? "ALFA"
          : presentSet && !presentSet.has(member.student.id)
            ? "ALFA"
            : "HADIR";

      const fee = resolveStudentFee(studentRules, {
        educationLevel: member.student.educationLevel,
        program: input.program,
        status: participantStatus,
        durationMinutes: input.durationMinutes,
        distanceStudentExtra: member.student.distanceTier?.studentExtra ?? 0,
      });

      participants.push({
        studentId: member.student.id,
        status: participantStatus,
        studentFeeSnapshot: fee,
      });
    }
  } else {
    const selectedIds = Array.from(
      new Set([
        ...(input.studentIds ?? []),
        ...(input.studentId ? [input.studentId] : []),
      ])
    );

    if (selectedIds.length > 0) {
      const students = await prisma.student.findMany({
        where: { id: { in: selectedIds } },
        include: { distanceTier: true },
      });

      if (students.length === 0) {
        throw new Error("Siswa yang dipilih tidak ditemukan.");
      }

      resolvedLevel = input.educationLevel ?? students[0].educationLevel;
      distanceBonusFee = Math.max(
        0,
        ...students.map((s) => s.distanceTier?.tutorBonusFee ?? 0)
      );

      for (const student of students) {
        const fee = resolveStudentFee(studentRules, {
          educationLevel: student.educationLevel,
          program: input.program,
          status: input.status,
          durationMinutes: input.durationMinutes,
          distanceStudentExtra: student.distanceTier?.studentExtra ?? 0,
        });

        participants.push({
          studentId: student.id,
          status: input.status,
          studentFeeSnapshot: fee,
        });
      }
    }
  }

  // Honor tentor dihitung 1x per sesi (termasuk untuk program KELOMPOK/CLASSICAL)
  const tutorFeeSnapshot = resolveTutorFee(tutorRules, {
    educationLevel: resolvedLevel,
    program: input.program,
    status: input.status,
    durationMinutes: input.durationMinutes,
    distanceBonusFee,
  });

  return prisma.attendance.create({
    data: {
      sessionDate: input.sessionDate,
      tutorId: input.tutorId,
      subjectId: input.subjectId ?? null,
      program: input.program,
      educationLevel: resolvedLevel,
      studyGroupId: input.studyGroupId ?? null,
      manualTargetName: input.manualTargetName ?? null,
      durationMinutes: input.durationMinutes,
      status: input.status,
      materialNotes: input.materialNotes ?? null,
      tutorFeeSnapshot,
      participants:
        participants.length > 0
          ? {
              create: participants,
            }
          : undefined,
    },
    include: {
      tutor: { select: { name: true } },
      studyGroup: { select: { name: true } },
      participants: {
        include: {
          student: { select: { fullName: true } },
        },
      },
    },
  });
}
