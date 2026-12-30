import { NextRequest, NextResponse } from "next/server";
import mammoth from "mammoth";
import { callGemini } from "@/lib/gemini";
import { saveUploadedCvFile } from "@/lib/storage";
import {
  getJobById,
  insertCandidate,
  CandidateSubmission,
  ParsedCV,
} from "@/lib/store";

export const maxDuration = 60;

interface ParseCvResponse {
  parsedCV: ParsedCV;
  firstQuestion: string;
}

interface UploadedFileData {
  base64: string;
  mimeType: string;
  fileName: string;
}

async function extractTextFromUpload(file: UploadedFileData): Promise<{
  extractedText?: string;
  inlinePdf?: { mimeType: string; data: string };
}> {
  const name = file.fileName.toLowerCase();
  const buffer = Buffer.from(file.base64, "base64");

  if (name.endsWith(".pdf") || file.mimeType === "application/pdf") {
    return {
      inlinePdf: { mimeType: "application/pdf", data: file.base64 },
    };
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
    const text = runs.join(" ").replace(/\s+/g, " ").trim();
    if (text.length < 40) {
      throw new Error(
        "Could not extract readable text from legacy .doc binary. Please save as .docx or .pdf, or paste your CV text."
      );
    }
    return { extractedText: text };
  }

  throw new Error("Unsupported file format. Please upload PDF, DOCX, DOC, or TXT.");
}

export async function POST(req: NextRequest) {
  try {
    const { jobId, candidateName, email, cvText, fileData } =
      (await req.json()) as {
        jobId: string;
        candidateName: string;
        email: string;
        cvText?: string;
        fileData?: UploadedFileData;
      };

    if (!jobId || (!cvText?.trim() && !fileData)) {
      return NextResponse.json(
        { error: "Please select a job and either paste your CV or upload a PDF/DOCX file." },
        { status: 400 }
      );
    }

    const job = await getJobById(jobId);
    if (!job) {
      return NextResponse.json({ error: "No job roles found" }, { status: 404 });
    }

    let resolvedCvText = cvText?.trim() ?? "";
    let inlinePdf: { mimeType: string; data: string } | undefined;

    if (fileData) {
      const extracted = await extractTextFromUpload(fileData);
      if (extracted.inlinePdf) {
        inlinePdf = extracted.inlinePdf;
      }
      if (extracted.extractedText) {
        resolvedCvText = resolvedCvText
          ? `${resolvedCvText}\n\n${extracted.extractedText}`
          : extracted.extractedText;
      }
    }

    const result = await callGemini<ParseCvResponse>({
      systemInstruction:
        "You are a Senior Executive Technical Recruiter and CV Extraction Engine for AspireXRecruiter. Thoroughly read the entire Job Description and every detail of the candidate's CV (past roles, companies, projects, metrics, skills, education). Return strictly valid JSON.",
      jsonMode: true,
      temperature: 0.25,
      inlineFile: inlinePdf,
      prompt: `
Perform a comprehensive, end-to-end analysis of the candidate's CV (${inlinePdf ? `attached as PDF "${fileData?.fileName}"` : "provided below"}) against the entire Job Description, and design a realistic 7-question professional interview plan.

TARGET JOB:
Title: ${job.title}
Department: ${job.department}
Location: ${job.location}
Full Job Description & Responsibilities:
"""
${job.description}
"""
Required Skills: ${job.requiredSkills.join(", ")}

CANDIDATE INPUT:
Provided Name: ${candidateName || "Unknown"}
Provided Email: ${email || "candidate@example.com"}
${resolvedCvText ? `CV Text:\n"""\n${resolvedCvText}\n"""` : ""}

First, verify whether the provided document is genuinely a CV / resume (contains career history, skills, education, or professional profile).
If it is NOT a CV/resume (for example: an invoice, receipt, random article, recipe, source code, gibberish, or unrelated document), set "isValidCV": false, explain what it appears to be in "invalidDocumentReason", set "cvFlagged": true, "matchScore": 0, and leave "firstQuestion": "".

Return a JSON object with this exact shape:
{
  "parsedCV": {
    "isValidCV": boolean,
    "invalidDocumentReason": "string (empty if isValidCV is true)",
    "candidateName": "string",
    "email": "string",
    "yearsExperience": number,
    "summary": "2-3 sentence executive summary covering career trajectory and fit",
    "skills": ["string"],
    "pastExperiences": ["Role at Company (Duration) — key achievement or project"],
    "interviewPlan": [
      "Q1: Warm opening & career transition into target role",
      "Q2: Deep-dive into specific past project/experience from CV",
      "Q3: Ownership & architecture trade-off from another CV role",
      "Q4: Core JD technical/domain requirement scenario",
      "Q5: Problem-solving / edge-case / live coding or case-study probe",
      "Q6: Behavioral leadership, conflict, or incident-response question",
      "Q7: 90-day impact & closing question"
    ],
    "claims": [
      { "topic": "short skill/project topic", "claim": "specific claim from CV to verify in interview" }
    ],
    "matchScore": number (0-100, based on alignment with the job title, responsibilities, and required skills),
    "matchRationale": "1-2 sentences explaining the match score",
    "cvFlagged": boolean (set to true if isValidCV is false OR matchScore < 60 OR if the CV's background/domain significantly differentiates from the target job's role, responsibilities, or overall job description),
    "cvFlagReason": "If cvFlagged is true, explain clearly why (non-CV document or how it differs from the role/job description); otherwise empty string",
    "missingRequirements": ["List key responsibilities or required skills from the job description that are missing from the CV"]
  },
  "firstQuestion": "A polished, realistic, human-like opening interview question welcoming the candidate by name, referencing their most recent role/experience on their CV, and asking how it connects to ${job.title} (empty string if isValidCV is false)."
}
`,
    });

    const now = new Date().toISOString();
    const candidateId = `cand-${Date.now()}`;
    const storedFileName = fileData
      ? saveUploadedCvFile(candidateId, fileData.fileName, fileData.base64)
      : undefined;
    const isValidCV = result.parsedCV.isValidCV !== false;
    const submission: CandidateSubmission = {
      id: candidateId,
      jobId: job.id,
      candidateName: result.parsedCV.candidateName || candidateName || "Candidate",
      email: result.parsedCV.email || email || "candidate@example.com",
      cvText:
        resolvedCvText ||
        `[Uploaded PDF: ${fileData?.fileName ?? "resume.pdf"}]\n${result.parsedCV.summary}`,
      cvFileName: storedFileName,
      parsedCV: {
        ...result.parsedCV,
        isValidCV,
        cvFlagged: !isValidCV || result.parsedCV.cvFlagged,
      },
      transcript: isValidCV
        ? [
            {
              role: "ai",
              text: result.firstQuestion,
              timestamp: now,
            },
          ]
        : [],
      proctoring: {
        tabSwitches: 0,
        clipboardBlockedCount: 0,
        avgResponseSeconds: 0,
        verifiedAuthentic: true,
      },
      status: !isValidCV || result.parsedCV.cvFlagged ? "flagged" : "interviewing",
      createdAt: now,
    };

    await insertCandidate(submission);

    if (!isValidCV) {
      return NextResponse.json(
        {
          rejected: true,
          error:
            result.parsedCV.invalidDocumentReason ||
            "The uploaded document does not appear to be a valid CV or resume. Interview cannot proceed.",
          candidate: submission,
        },
        { status: 422 }
      );
    }

    return NextResponse.json({
      candidate: submission,
      firstQuestion: result.firstQuestion,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to parse CV";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
