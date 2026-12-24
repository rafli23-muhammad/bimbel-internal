import assert from "node:assert/strict";
import test from "node:test";
import {
  resolveStudentFee,
  resolveTutorFee,
} from "../src/services/attendance.service";
import { computeNextGrade } from "../src/services/promotion.service";
import {
  ScheduleConflictCandidate,
  findScheduleConflicts,
  formatSchedulesToWaText,
} from "../src/services/schedule.service";
import { groupPayrollItems } from "../src/services/payroll.service";

test("findScheduleConflicts detects tutor and room overlaps on same mode and day", () => {
  const existing: ScheduleConflictCandidate[] = [
    {
      id: "sched-1",
      mode: "REGULAR",
      dayOfWeek: 1,
      specificDate: null,
      startMinute: 900, // 15:00
      endMinute: 990, // 16:30
      tutorId: "tutor-a",
      roomId: "room-1",
      tutorName: "Kak Budi",
      roomName: "Ruang A",
      subjectName: "Matematika",
      targetName: "Nadia",
    },
  ];

  // Bentrok tentor & ruangan pada jam overlap (16:00 - 17:30)
  const overlapBoth = findScheduleConflicts(existing, {
    mode: "REGULAR",
    dayOfWeek: 1,
    startMinute: 960,
    endMinute: 1050,
    tutorId: "tutor-a",
    roomId: "room-1",
  });
  assert.equal(overlapBoth.length, 1);
  assert.deepEqual(overlapBoth[0].reasons, ["TENTOR", "RUANGAN"]);

  // Jam bersebelahan tepat (16:30 - 18:00) tidak boleh dianggap bentrok
  const adjacent = findScheduleConflicts(existing, {
    mode: "REGULAR",
    dayOfWeek: 1,
    startMinute: 990,
    endMinute: 1080,
    tutorId: "tutor-a",
    roomId: "room-1",
  });
  assert.equal(adjacent.length, 0);

  // Mode EXAM tidak bentrok dengan REGULAR
  const differentMode = findScheduleConflicts(existing, {
    mode: "EXAM",
    dayOfWeek: 1,
    startMinute: 900,
    endMinute: 990,
    tutorId: "tutor-a",
    roomId: "room-1",
  });
  assert.equal(differentMode.length, 0);
});

test("computeNextGrade promotes students accurately across levels", () => {
  assert.deepEqual(computeNextGrade("TK", null), {
    educationLevel: "SD",
    gradeNumber: 1,
    status: "ACTIVE",
    changed: true,
  });
  assert.deepEqual(computeNextGrade("SD", 6), {
    educationLevel: "SMP",
    gradeNumber: 7,
    status: "ACTIVE",
    changed: true,
  });
  assert.deepEqual(computeNextGrade("SMP", 9), {
    educationLevel: "SMA",
    gradeNumber: 10,
    status: "ACTIVE",
    changed: true,
  });
  assert.deepEqual(computeNextGrade("SMA", 12, "UTBK"), {
    educationLevel: "UTBK",
    gradeNumber: null,
    status: "ACTIVE",
    changed: true,
  });
  assert.deepEqual(computeNextGrade("SMA", 12, "INACTIVE"), {
    educationLevel: "ALUMNI",
    gradeNumber: null,
    status: "INACTIVE",
    changed: true,
  });
});

test("resolveTutorFee & resolveStudentFee apply dynamic level, program, distance, and Alfa rules", () => {
  const tutorRules = [
    {
      educationLevel: "SMP" as const,
      program: "HOME_PRIVAT" as const,
      attendanceStatus: "HADIR" as const,
      durationMinutes: null,
      amount: 60000,
      isActive: true,
    },
    {
      educationLevel: "SMP" as const,
      program: "HOME_PRIVAT" as const,
      attendanceStatus: "ALFA" as const,
      durationMinutes: null,
      amount: 10000,
      isActive: true,
    },
  ];

  // Home Privat HADIR mendapat bonus jarak
  assert.equal(
    resolveTutorFee(tutorRules, {
      educationLevel: "SMP",
      program: "HOME_PRIVAT",
      status: "HADIR",
      durationMinutes: 90,
      distanceBonusFee: 20000,
    }),
    80000
  );

  // Home Privat ALFA tidak mendapat bonus jarak transport
  assert.equal(
    resolveTutorFee(tutorRules, {
      educationLevel: "SMP",
      program: "HOME_PRIVAT",
      status: "ALFA",
      durationMinutes: 90,
      distanceBonusFee: 20000,
    }),
    10000
  );

  const studentRules = [
    {
      educationLevel: "SMP" as const,
      program: "HOME_PRIVAT" as const,
      durationMinutes: null,
      amount: 100000,
      isActive: true,
    },
  ];

  assert.equal(
    resolveStudentFee(studentRules, {
      educationLevel: "SMP",
      program: "HOME_PRIVAT",
      status: "HADIR",
      durationMinutes: 90,
      distanceStudentExtra: 20000,
    }),
    120000
  );

  assert.equal(
    resolveStudentFee(studentRules, {
      educationLevel: "SMP",
      program: "HOME_PRIVAT",
      status: "ALFA",
      durationMinutes: 90,
      distanceStudentExtra: 20000,
    }),
    0
  );
});

test("formatSchedulesToWaText formats schedule text cleanly", () => {
  const text = formatSchedulesToWaText("JADWAL BIMBEL", [
    {
      dayOfWeek: 1,
      specificDate: null,
      startMinute: 900,
      endMinute: 990,
      subjectName: "Matematika",
      tutorName: "Kak Budi",
      targetName: "Nadia",
      roomName: "Ruang A",
    },
  ]);

  assert.match(text, /\*JADWAL BIMBEL\*/);
  assert.match(text, /\*Senin\*/);
  assert.match(text, /15:00 - 16:30 \| Matematika \(Nadia\)/);
});

test("groupPayrollItems groups attendance by target, program, duration, and status like Excel sheet", () => {
  const rows = groupPayrollItems([
    {
      id: "pi-1",
      amount: 60000,
      attendance: {
        id: "att-1",
        sessionDate: "2026-12-01",
        program: "HOME_PRIVAT",
        educationLevel: "SMA",
        durationMinutes: 120,
        status: "HADIR",
        studyGroupId: null,
        manualTargetName: null,
        subject: { name: "Matematika" },
        studyGroup: null,
        participants: [{ studentId: "stu-difa", student: { fullName: "Difa" } }],
      },
    },
    {
      id: "pi-2",
      amount: 60000,
      attendance: {
        id: "att-2",
        sessionDate: "2026-12-03",
        program: "HOME_PRIVAT",
        educationLevel: "SMA",
        durationMinutes: 120,
        status: "HADIR",
        studyGroupId: null,
        manualTargetName: null,
        subject: { name: "Matematika" },
        studyGroup: null,
        participants: [{ studentId: "stu-difa", student: { fullName: "Difa" } }],
      },
    },
    {
      id: "pi-3",
      amount: 50000,
      attendance: {
        id: "att-3",
        sessionDate: "2026-12-05",
        program: "HOME_PRIVAT",
        educationLevel: "SMA",
        durationMinutes: 90,
        status: "HADIR",
        studyGroupId: null,
        manualTargetName: null,
        subject: { name: "Matematika" },
        studyGroup: null,
        participants: [{ studentId: "stu-difa", student: { fullName: "Difa" } }],
      },
    },
  ]);

  assert.equal(rows.length, 2);
  const twoHour = rows.find((r) => r.durationMinutes === 120);
  const oneHalfHour = rows.find((r) => r.durationMinutes === 90);
  assert.equal(twoHour?.sessionsCount, 2);
  assert.equal(twoHour?.subtotal, 120000);
  assert.equal(oneHalfHour?.sessionsCount, 1);
  assert.equal(oneHalfHour?.subtotal, 50000);
});
