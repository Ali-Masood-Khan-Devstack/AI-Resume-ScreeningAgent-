import { NextRequest, NextResponse } from "next/server";
import { callGemini } from "@/lib/gemini";
import {
  getCandidateById,
  getConfig,
  getJobById,
  updateCandidate,
  ProctoringMetrics,
} from "@/lib/store";

export const maxDuration = 60;

interface TurnResponse {
  reply: string;
  isFollowUp: boolean;
  isComplete: boolean;
}

export async function POST(req: NextRequest) {
  try {
    const { candidateId, answer, proctoring, codeSubmission, finishEarly } =
      (await req.json()) as {
        candidateId: string;
        answer: string;
        proctoring?: Partial<ProctoringMetrics>;
        codeSubmission?: { language: string; code: string };
        finishEarly?: boolean;
      };

    if (!candidateId || !answer?.trim()) {
      return NextResponse.json(
        { error: "candidateId and answer are required" },
        { status: 400 }
      );
    }

    const candidate = await getCandidateById(candidateId);
    if (!candidate) {
      return NextResponse.json({ error: "Candidate not found" }, { status: 404 });
    }

    const [job, config] = await Promise.all([
      getJobById(candidate.jobId),
      getConfig(),
    ]);

    candidate.transcript.push({
      role: "candidate",
      text: answer.trim(),
      timestamp: new Date().toISOString(),
    });

    if (codeSubmission?.code?.trim()) {
      candidate.codeSubmission = {
        language: codeSubmission.language || "typescript",
        code: codeSubmission.code,
        updatedAt: new Date().toISOString(),
      };
    }

    if (proctoring) {
      candidate.proctoring = {
        ...candidate.proctoring,
        ...proctoring,
        verifiedAuthentic:
          (proctoring.tabSwitches ?? candidate.proctoring.tabSwitches) <= 1 &&
          (proctoring.clipboardBlockedCount ??
            candidate.proctoring.clipboardBlockedCount) <= 1,
      };
    }

    const TOTAL_TURNS = 7;
    const candidateTurns = candidate.transcript.filter(
      (m) => m.role === "candidate"
    ).length;

    if (candidateTurns >= TOTAL_TURNS || finishEarly) {
      const closingText =
        "Thank you very much for your time and detailed responses today. That concludes our structured interview—your transcript, code/case notes, and proctoring telemetry are now being analyzed by our dual-agent evaluation panel. You will see your feedback summary momentarily.";
      candidate.transcript.push({
        role: "ai",
        text: closingText,
        timestamp: new Date().toISOString(),
      });
      await updateCandidate(candidate);
      return NextResponse.json({
        reply: closingText,
        isFollowUp: false,
        isComplete: true,
        turnCount: candidateTurns,
      });
    }

    const transcriptText = candidate.transcript
      .map((m) => `${m.role.toUpperCase()}: ${m.text}`)
      .join("\n");

    const aiTurn = await callGemini<TurnResponse>({
      systemInstruction: `You are ${config.branding.interviewerName}, a senior, highly professional human-like interviewer for ${config.branding.companyName}. Conduct a realistic, thorough ${TOTAL_TURNS}-question interview. Acknowledge the candidate's previous answer briefly and naturally before asking your next question. Return strictly valid JSON.`,
      jsonMode: true,
      temperature: 0.35,
      prompt: `
TARGET ROLE: ${job?.title}
FULL JOB DESCRIPTION:
${job?.description}
REQUIRED SKILLS: ${job?.requiredSkills.join(", ")}

CANDIDATE PAST EXPERIENCES: ${JSON.stringify(candidate.parsedCV.pastExperiences ?? [])}
CV CLAIMS TO VERIFY: ${JSON.stringify(candidate.parsedCV.claims)}
TAILORED INTERVIEW PLAN: ${JSON.stringify(candidate.parsedCV.interviewPlan ?? [])}
${
  candidate.codeSubmission?.code
    ? `CANDIDATE CODE / CASE-STUDY PAD (${candidate.codeSubmission.language}):\n"""\n${candidate.codeSubmission.code}\n"""`
    : ""
}

TRANSCRIPT SO FAR:
${transcriptText}

Progress: Candidate just completed question ${candidateTurns} of ${TOTAL_TURNS}.
Instructions:
- Briefly acknowledge what the candidate just shared (1 short sentence, like a real interviewer).
- If their last answer was vague, avoided personal ownership, or contradicted a CV claim, set "isFollowUp": true and ask a sharp, professional probing follow-up question.
- Otherwise set "isFollowUp": false and ask the next logical question from the interview plan (covering their past CV projects/roles, core JD responsibilities, technical/problem-solving depth, or behavioral leadership).
- Keep your total response crisp, natural, and executive (2-3 sentences max).

Return JSON:
{
  "reply": "string",
  "isFollowUp": boolean,
  "isComplete": false
}
`,
    });

    candidate.transcript.push({
      role: "ai",
      text: aiTurn.reply,
      isFollowUp: aiTurn.isFollowUp,
      timestamp: new Date().toISOString(),
    });

    await updateCandidate(candidate);

    return NextResponse.json({
      reply: aiTurn.reply,
      isFollowUp: aiTurn.isFollowUp,
      isComplete: false,
      turnCount: candidateTurns,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Interview turn failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
