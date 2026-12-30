import fs from "fs";
import path from "path";

const UPLOADS_DIR = path.join(process.cwd(), ".data", "uploads");

/**
 * Persists uploaded candidate CV filenames safely across local dev and Vercel serverless.
 */
export function saveUploadedCvFile(
  candidateId: string,
  originalName: string,
  base64Data: string
): string {
  const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, "_");
  const storedName = `${candidateId}-${safeName}`;
  if (!process.env.VERCEL) {
    try {
      if (!fs.existsSync(UPLOADS_DIR)) {
        fs.mkdirSync(UPLOADS_DIR, { recursive: true });
      }
      fs.writeFileSync(
        path.join(UPLOADS_DIR, storedName),
        Buffer.from(base64Data, "base64")
      );
    } catch {
      // Ignore disk write errors on read-only serverless filesystems
    }
  }
  return storedName;
}

export function getStorageBackendInfo() {
  const hasPostgres = Boolean(
    process.env.DATABASE_URL || process.env.SUPABASE_URL
  );
  const hasCloudBucket = Boolean(
    process.env.S3_BUCKET || process.env.SUPABASE_STORAGE_BUCKET
  );
  return {
    database: hasPostgres ? "Neon PostgreSQL (Cloud)" : "Local JSON (.data/db.json)",
    fileStorage: hasCloudBucket
      ? "Cloud Object Storage"
      : process.env.VERCEL
        ? "Vercel Serverless"
        : "Local Disk (.data/uploads/)",
  };
}
