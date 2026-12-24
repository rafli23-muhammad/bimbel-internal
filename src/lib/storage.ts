import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/prisma";

const MAX_UPLOAD_BYTES = 3 * 1024 * 1024; // 3 MB

function detectImageType(
  buffer: Buffer
): { ext: string; mimeType: string } | null {
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return { ext: "jpg", mimeType: "image/jpeg" };
  }
  if (
    buffer.length >= 4 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return { ext: "png", mimeType: "image/png" };
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { ext: "webp", mimeType: "image/webp" };
  }
  return null;
}

/**
 * Validates and persists an uploaded image.
 * - On Vercel/read-only serverless: stores in PostgreSQL UploadedAsset (/api/uploads/[id]).
 * - On local/VPS: writes to public/uploads/<subfolder>.
 */
export async function saveUploadedImage(
  file: File,
  subfolder: "proofs" | "qris" = "proofs"
): Promise<string> {
  if (file.size === 0) {
    throw new Error("File gambar kosong.");
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error("Ukuran file maksimal 3 MB.");
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const detected = detectImageType(buffer);

  if (!detected) {
    throw new Error(
      "Format file tidak didukung. Gunakan gambar JPG, PNG, atau WEBP."
    );
  }

  if (process.env.VERCEL) {
    const asset = await prisma.uploadedAsset.create({
      data: {
        mimeType: detected.mimeType,
        data: buffer,
      },
      select: { id: true },
    });
    return `/api/uploads/${asset.id}`;
  }

  const filename = `${Date.now()}-${randomUUID()}.${detected.ext}`;
  const uploadDir = path.join(process.cwd(), "public", "uploads", subfolder);
  await mkdir(uploadDir, { recursive: true });
  await writeFile(path.join(uploadDir, filename), buffer);

  return `/uploads/${subfolder}/${filename}`;
}

export async function savePaymentProof(file: File): Promise<string> {
  return saveUploadedImage(file, "proofs");
}
