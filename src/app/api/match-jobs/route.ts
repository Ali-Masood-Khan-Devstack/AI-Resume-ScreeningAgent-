import { NextRequest, NextResponse } from "next/server";
import mammoth from "mammoth";
import { callGemini } from "@/lib/gemini";
import { listJobs } from "@/lib/store";

export const maxDuration = 60;

interface UploadedFileData {
  base64: string;
  mimeType: string;
  fileName: string;
}

export interface JobMatchResult {
  jobId: string;
  matchScore: number;
  fitLabel: "Best Match" | "Strong Fit" | "Partial Fit" | "Low Fit";
  rationale: string;
  matchingSkills: string[];
  missingSkills: string[];
}

interface MatchJobsResponse {
  isValidCV: boolean;
  invalidDocumentReason?: string;
  candidateName?: string;
  matches: JobMatchResult[];
}

async function extractText(file: UploadedFileData): Promise<{
  extractedText?: string;
  inlinePdf?: { mimeType: string; data: string };
}> {
  const name = file.fileName.toLowerCase();
  const buffer = Buffer.from(file.base64, "base64");

  if (name.endsWith(".pdf") || file.mimeType === "application/pdf") {
    return { inlinePdf: { mimeType: "application/pdf", data: file.base64 } };
  }
  if (
    name.endsWith(".docx") ||
    file.mimeType ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    const result = await mammoth.extractRawText({ buffer });
    return { extractedText: result.value };
  }
  if (name.endsWith(".txt") || file.mimeType.startsWith("text/")) {
    return { extractedText: buffer.toString("utf-8") };
  }
  if (name.endsWith(".doc") || file.mimeType === "application/msword") {
    const raw = buffer.toString("latin1");
    const runs = raw.match(/[A-Za-z0-9@.,:;!?()/\-+'" \r\n]{4,}/g) ?? [];
    return { extractedText: runs.join(" ").replace(/\s+/g, " ").trim() };
  }
  throw new Error("Unsupported file format. Upload PDF, DOCX, DOC, or TXT.");
}

export async function POST(req: NextRequest) {
  try {
    const { cvText, fileData } = (await req.json()) as {
      cvText?: string;
      fileData?: UploadedFileData;
    };

    if (!cvText?.trim() && !fileData) {
      return NextResponse.json(
        { error: "Please upload a CV or paste CV text to match jobs." },
        { status: 400 }
      );
    }

    const jobs = await listJobs();
    if (jobs.length === 0) {
      return NextResponse.json({
        isValidCV: true,
        matches: [],
      });
    }

    let resolvedText = cvText?.trim() ?? "";
    let inlinePdf: { mimeType: string; data: string } | undefined;

    if (fileData) {
      const extracted = await extractText(fileData);
      if (extracted.inlinePdf) inlinePdf = extracted.inlinePdf;
      if (extracted.extractedText) {
        resolvedText = resolvedText
          ? `${resolvedText}\n\n${extracted.extractedText}`
          : extracted.extractedText;
      }
    }

    const jobsSummary = jobs.map((j) => ({
      jobId: j.id,
      title: j.title,
      department: j.department,
      location: j.location,
      description: j.description,
      requiredSkills: j.requiredSkills,
    }));

    const result = await callGemini<MatchJobsResponse>({
      systemInstruction:
        "You are AspireXRecruiter's Career Matching Engine. Evaluate a candidate's CV against all open jobs and rank which roles they are the best fit for. Return strictly valid JSON.",
      jsonMode: true,
      temperature: 0.2,
      inlineFile: inlinePdf,
      prompt: `
1. First verify whether the provided document (${inlinePdf ? `PDF "${fileData?.fileName}"` : "text below"}) is a genuine CV / resume. If NOT a CV, set "isValidCV": false, explain why in "invalidDocumentReason", and return "matches": [].
2. Otherwise, score and rank the candidate against EVERY job listed below.

OPEN JOBS:
${JSON.stringify(jobsSummary, null, 2)}

${resolvedText ? `CANDIDATE CV TEXT:\n"""\n${resolvedText}\n"""` : ""}

Return JSON:
{
  "isValidCV": boolean,
  "invalidDocumentReason": "string",
  "candidateName": "string",
  "matches": [
    {
      "jobId": "exact jobId from OPEN JOBS",
      "matchScore": number (0-100),
      "fitLabel": "Best Match" | "Strong Fit" | "Partial Fit" | "Low Fit",
      "rationale": "1-2 sentences explaining why this job is or isn't a great fit for their CV",
      "matchingSkills": ["string"],
      "missingSkills": ["string"]
    }
  ]
}
`,
    });

    if (!result.isValidCV) {
      return NextResponse.json(
        {
          rejected: true,
          error:
            result.invalidDocumentReason ||
            "The uploaded document does not appear to be a valid CV or resume.",
        },
        { status: 422 }
      );
    }

    const sortedMatches = [...(result.matches ?? [])].sort(
      (a, b) => b.matchScore - a.matchScore
    );

    return NextResponse.json({
      isValidCV: true,
      candidateName: result.candidateName,
      extractedCvText: resolvedText,
      matches: sortedMatches,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to match jobs";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
