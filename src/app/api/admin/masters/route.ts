import { z } from "zod";
import { handleApiError, jsonOk } from "@/lib/api";
import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const createMasterSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("tutor"),
    name: z.string().trim().min(2),
    phoneWa: z.string().trim().min(9),
  }),
  z.object({
    kind: z.literal("subject"),
    name: z.string().trim().min(2),
  }),
  z.object({
    kind: z.literal("room"),
    name: z.string().trim().min(1),
    capacity: z.number().int().positive().nullable().optional(),
  }),
  z.object({
    kind: z.literal("distanceTier"),
    label: z.string().trim().min(2),
    minKm: z.number().int().min(0),
    maxKm: z.number().int().nullable().optional(),
    tutorBonusFee: z.number().int().min(0),
    studentExtra: z.number().int().min(0).default(0),
  }),
]);

export async function GET() {
  try {
    await requireAdminSession();
    const [tutors, subjects, rooms, distanceTiers] = await Promise.all([
      prisma.tutor.findMany({ orderBy: { name: "asc" } }),
      prisma.subject.findMany({ orderBy: { name: "asc" } }),
      prisma.room.findMany({ orderBy: { name: "asc" } }),
      prisma.distanceTier.findMany({ orderBy: { minKm: "asc" } }),
    ]);

    return jsonOk({ tutors, subjects, rooms, distanceTiers });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    await requireAdminSession();
    const data = createMasterSchema.parse(await req.json());

    if (data.kind === "tutor") {
      const tutor = await prisma.tutor.create({
        data: { name: data.name, phoneWa: data.phoneWa },
      });
      return jsonOk({ item: tutor }, 201);
    }
    if (data.kind === "subject") {
      const subject = await prisma.subject.create({
        data: { name: data.name },
      });
      return jsonOk({ item: subject }, 201);
    }
    if (data.kind === "room") {
      const room = await prisma.room.create({
        data: { name: data.name, capacity: data.capacity ?? null },
      });
      return jsonOk({ item: room }, 201);
    }
    const tier = await prisma.distanceTier.create({
      data: {
        label: data.label,
        minKm: data.minKm,
        maxKm: data.maxKm ?? null,
        tutorBonusFee: data.tutorBonusFee,
        studentExtra: data.studentExtra,
      },
    });
    return jsonOk({ item: tier }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
