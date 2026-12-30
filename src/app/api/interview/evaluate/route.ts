import { NextRequest, NextResponse } from "next/server";
import { callGemini } from "@/lib/gemini";
import {
  getCandidateById,
  getConfig,
  getJobById,
  insertAlert,
  updateCandidate,
  AlertLog,
  EvaluationReport,
} from "@/lib/store";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const { candidateId } = (await req.json()) as { candidateId: string };
    if (!candidateId) {
      return NextResponse.json(
        { error: "candidateId is required" },
        { status: 400 }
      );
    }

    const candidate = await getCandidateById(candidateId);
    if (!candidate) {
      return NextResponse.json(
        { error: "Candidate not found" },
        { status: 404 }
      );
    }

    const [job, config] = await Promise.all([
      getJobById(candidate.jobId),
      getConfig(),
    ]);
    const transcriptText = candidate.transcript
      .map((m) => `${m.role.toUpperCase()}: ${m.text}`)
      .join("\n");

    const evaluation = await callGemini<EvaluationReport>({
      systemInstruction:
        "You are AspireXRecruiter's Dual-Agent Consensus & Fact-Check Engine (Agent A: Technical Skills Auditor, Agent B: Behavioral Auditor, plus Discrepancy Detector). Be rigorous and evidence-based. Return strictly valid JSON.",
      jsonMode: true,
      temperature: 0.2,
      prompt: `
Evaluate this candidate for ${job?.title}.

JOB DESCRIPTION:
${job?.description}
REQUIRED SKILLS: ${job?.requiredSkills.join(", ")}

PARSED CV CLAIMS:
${JSON.stringify(candidate.parsedCV.claims, null, 2)}

FULL INTERVIEW TRANSCRIPT:
${transcriptText}

${
  candidate.codeSubmission?.code
    ? `LIVE CODING / CASE-STUDY SUBMISSION (${candidate.codeSubmission.language}):\n"""\n${candidate.codeSubmission.code}\n"""`
    : ""
}

PROCTORING METRICS:
Tab Switches: ${candidate.proctoring.tabSwitches}
Clipboard Paste Attempts Blocked: ${candidate.proctoring.clipboardBlockedCount}

Instructions:
1. Agent A scores technical depth, code/case-study quality (if provided), & role fit (skillsAuditScore: 0-100).
2. Agent B scores communication, ownership & behavioral signals (behavioralScore: 0-100).
3. Compute overallScore (average, penalized if high-severity discrepancies exist), consensusDiff = |skillsAuditScore - behavioralScore|, consensusReached = consensusDiff <= 6.
4. Fact-Check Engine: Compare CV claims against the transcript. If the candidate contradicted a CV claim or admitted not having hands-on experience they claimed, add an item to "discrepancies" with severity "high" or "medium".
5. Return this exact JSON schema:
{
  "overallScore": number,
  "skillsAuditScore": number,
  "behavioralScore": number,
  "consensusReached": boolean,
  "consensusDiff": number,
  "fitRank": "Elite Fit" | "Strong Fit" | "Review Required" | "Not Recommended",
  "skillVector": {
    "communication": number (0-10),
    "technicalDepth": number (0-10),
    "leadership": number (0-10),
    "problemSolving": number (0-10)
  },
  "strengths": ["string"],
  "weaknesses": ["string"],
  "discrepancies": [
    {
      "claim": "string",
      "interviewStatement": "string",
      "severity": "high" | "medium" | "low",
      "explanation": "string"
    }
  ],
  "executiveSummary": "2-3 sentence evidence-based summary for the hiring manager."
}
`,
    });

    candidate.evaluation = evaluation;
    const hasHighDiscrepancy = evaluation.discrepancies.some(
      (d) => d.severity === "high"
    );
    candidate.status =
      hasHighDiscrepancy ||
      !candidate.proctoring.verifiedAuthentic ||
      Boolean(candidate.parsedCV.cvFlagged)
        ? "flagged"
        : "shortlisted";

    const threshold = config.alertSettings?.minScoreThreshold ?? 85;
    const shouldAlert =
      evaluation.overallScore >= threshold || candidate.status === "flagged";

    if (shouldAlert) {
      const triggerReason =
        candidate.status === "flagged"
          ? `Red Flag (${evaluation.discrepancies.length} discrepancy, score ${evaluation.overallScore}%)`
          : `High Score ${evaluation.overallScore}% >= ${threshold}% threshold`;

      let slackDelivered = false;
      const webhookUrl = config.alertSettings?.slackWebhookUrl?.trim();
      if (webhookUrl) {
        try {
          const slackRes = await fetch(webhookUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              text: `*AspireXRecruiter Alert* — *${candidate.candidateName}* (${job?.title ?? "Role"})\n• *Trigger:* ${triggerReason}\n• *Fit:* ${evaluation.fitRank} (${evaluation.overallScore}%)\n• *Summary:* ${evaluation.executiveSummary}`,
            }),
          });
          slackDelivered = slackRes.ok;
        } catch {
          slackDelivered = false;
        }
      }

      const alertLog: AlertLog = {
        id: `alert-${Date.now()}`,
        candidateId: candidate.id,
        candidateName: candidate.candidateName,
        jobTitle: job?.title ?? "Role",
        channel: webhookUrl ? "slack" : "email",
        triggerReason,
        summary: `${evaluation.fitRank} (${evaluation.overallScore}%) — ${evaluation.executiveSummary}`,
        delivered: webhookUrl ? slackDelivered : true,
        createdAt: new Date().toISOString(),
      };
      await insertAlert(alertLog);
    }

    await updateCandidate(candidate);
    return NextResponse.json({ candidate });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Evaluation failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
