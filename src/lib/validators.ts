import { z } from "zod";

export const ProgramTypeEnum = z.enum([
  "PRIVAT",
  "HOME_PRIVAT",
  "KELOMPOK",
  "CLASSICAL",
]);

export const EducationLevelEnum = z.enum([
  "TK",
  "SD",
  "SMP",
  "SMA",
  "UTBK",
  "ALUMNI",
]);

export const PaymentMethodEnum = z.enum(["CASH", "TRANSFER"]);
export const ScheduleModeEnum = z.enum(["REGULAR", "EXAM"]);
export const AttendanceStatusEnum = z.enum(["HADIR", "ALFA"]);

export const publicRegistrationSchema = z.object({
  studentName: z.string().trim().min(2, "Nama minimal 2 karakter"),
  address: z.string().trim().min(5, "Alamat minimal 5 karakter"),
  studentWa: z.string().trim().min(9, "Nomor WA siswa tidak valid"),
  parentWa: z.string().trim().min(9, "Nomor WA orang tua tidak valid"),
  schoolName: z.string().trim().min(2, "Asal sekolah wajib diisi"),
  educationLevel: EducationLevelEnum,
  gradeNumber: z.number().int().min(1).max(12).nullable().optional(),
  program: ProgramTypeEnum,
  studyGroupId: z.string().cuid().nullable().optional(),
  distanceTierId: z.string().cuid().nullable().optional(),
  paymentMethod: PaymentMethodEnum,
  paymentChannelId: z.string().cuid().nullable().optional(),
  registrationFee: z.number().int().min(0).default(0),
  paymentProofUrl: z.string().nullable().optional(),
  websiteTrap: z.string().max(0).optional(), // honeypot anti-bot
});

export const scheduleInputSchema = z
  .object({
    mode: ScheduleModeEnum,
    tutorId: z.string().min(1, "Tentor wajib dipilih"),
    subjectId: z.string().min(1, "Mata pelajaran wajib dipilih"),
    roomId: z.string().nullable().optional(),
    studentId: z.string().nullable().optional(),
    studyGroupId: z.string().nullable().optional(),
    dayOfWeek: z.number().int().min(1).max(7),
    specificDate: z.string().nullable().optional(),
    startTime: z.string().regex(/^\d{2}:\d{2}$/, "Format jam HH:MM"),
    endTime: z.string().regex(/^\d{2}:\d{2}$/, "Format jam HH:MM"),
    notes: z.string().max(500).nullable().optional(),
  })
  .refine((data) => data.studentId || data.studyGroupId, {
    message: "Pilih Siswa atau Kelompok Belajar",
    path: ["studentId"],
  });

export const publicAttendanceSchema = z.object({
  tutorToken: z.string().optional(),
  sharedPin: z.string().optional(),
  tutorId: z.string().optional(),
  sessionDate: z.string().min(1, "Tanggal wajib diisi"),
  program: ProgramTypeEnum,
  educationLevel: EducationLevelEnum.optional(),
  subjectId: z.string().nullable().optional(),
  studentId: z.string().nullable().optional(),
  studentIds: z.array(z.string()).optional(),
  studyGroupId: z.string().nullable().optional(),
  manualTargetName: z.string().trim().nullable().optional(),
  durationMinutes: z.union([z.literal(60), z.literal(90), z.literal(120)]),
  status: AttendanceStatusEnum,
  materialNotes: z.string().max(1000).nullable().optional(),
  presentStudentIds: z.array(z.string()).optional(),
});

export const studentRateSchema = z.object({
  educationLevel: EducationLevelEnum,
  program: ProgramTypeEnum,
  durationMinutes: z
    .union([z.literal(60), z.literal(90), z.literal(120)])
    .nullable()
    .optional(),
  amount: z.number().int().min(0),
  isActive: z.boolean().default(true),
});

export const tutorRateSchema = z.object({
  educationLevel: EducationLevelEnum,
  program: ProgramTypeEnum,
  attendanceStatus: AttendanceStatusEnum,
  durationMinutes: z
    .union([z.literal(60), z.literal(90), z.literal(120)])
    .nullable()
    .optional(),
  amount: z.number().int().min(0),
  isActive: z.boolean().default(true),
});

export const paymentChannelSchema = z.object({
  name: z.string().trim().min(2, "Nama metode pembayaran wajib diisi"),
  type: PaymentMethodEnum,
  accountName: z.string().trim().nullable().optional(),
  accountNumber: z.string().trim().nullable().optional(),
  qrisImageUrl: z.string().trim().nullable().optional(),
  instructions: z.string().trim().nullable().optional(),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
});

export const updateAdminAccountSchema = z.object({
  name: z.string().trim().min(2, "Nama admin minimal 2 karakter"),
  email: z.string().trim().email("Format email tidak valid"),
  currentPassword: z.string().optional(),
  newPassword: z.string().optional(),
});

export const updateAttendancePinSchema = z.object({
  attendancePin: z
    .string()
    .trim()
    .min(4, "Password/PIN presensi minimal 4 karakter")
    .max(32, "Password/PIN presensi maksimal 32 karakter"),
});
