import { NextRequest, NextResponse } from "next/server";
import { getCandidateById, updateCandidate, TeamReview } from "@/lib/store";

export async function POST(req: NextRequest) {
  try {
    const { candidateId, authorName, authorRole, vote, comment } =
      (await req.json()) as {
        candidateId: string;
        authorName: string;
        authorRole?: string;
        vote: "strong_yes" | "yes" | "no";
        comment: string;
      };

    if (!candidateId || !authorName?.trim() || !comment?.trim()) {
      return NextResponse.json(
        { error: "candidateId, authorName, and comment are required" },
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

    const review: TeamReview = {
      id: `rev-${Date.now()}`,
      authorName: authorName.trim(),
      authorRole: authorRole?.trim() || "Hiring Manager",
      vote: vote || "yes",
      comment: comment.trim(),
      createdAt: new Date().toISOString(),
    };

    candidate.reviews = [review, ...(candidate.reviews ?? [])];
    await updateCandidate(candidate);

    return NextResponse.json({ review, reviews: candidate.reviews });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save review";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
