import { NextRequest, NextResponse } from "next/server";
import {
  readDb,
  updateConfig,
  createJob,
  deleteJob,
  deleteCandidate,
  AlertSettings,
  JobRole,
  WhiteLabelConfig,
} from "@/lib/store";
import { getStorageBackendInfo } from "@/lib/storage";

export async function GET() {
  const db = await readDb();
  return NextResponse.json({
    ...db,
    storageInfo: getStorageBackendInfo(),
  });
}

export async function PATCH(req: NextRequest) {
  const body = (await req.json()) as {
    branding?: Partial<WhiteLabelConfig>;
    alertSettings?: Partial<AlertSettings>;
    newJob?: Omit<JobRole, "id" | "createdAt">;
  };

  if (body.branding || body.alertSettings) {
    await updateConfig({
      branding: body.branding,
      alertSettings: body.alertSettings,
    });
  }

  if (body.newJob) {
    const job: JobRole = {
      id: `job-${Date.now()}`,
      createdAt: new Date().toISOString(),
      ...body.newJob,
    };
    await createJob(job);
  }

  const db = await readDb();
  return NextResponse.json({
    ...db,
    storageInfo: getStorageBackendInfo(),
  });
}

export async function DELETE(req: NextRequest) {
  const candidateId = req.nextUrl.searchParams.get("candidateId");
  const jobId = req.nextUrl.searchParams.get("jobId");

  if (!candidateId && !jobId) {
    return NextResponse.json(
      { error: "candidateId or jobId query param is required" },
      { status: 400 }
    );
  }

  if (jobId) {
    const jobs = await deleteJob(jobId);
    if (!jobs) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }
    return NextResponse.json({ deletedJob: jobId, jobs });
  }

  const candidates = await deleteCandidate(candidateId!);
  if (!candidates) {
    return NextResponse.json({ error: "Candidate not found" }, { status: 404 });
  }

  return NextResponse.json({ deleted: candidateId, candidates });
}
