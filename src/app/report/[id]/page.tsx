"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Code2,
  MessageSquare,
  Printer,
  ShieldAlert,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import type { CandidateSubmission, TeamReview } from "@/lib/store";

export default function ShareableCandidateReportPage() {
  const params = useParams<{ id: string }>();
  const candidateId = params?.id;

  const [candidate, setCandidate] = useState<CandidateSubmission | null>(null);
  const [jobTitle, setJobTitle] = useState("Role");
  const [loading, setLoading] = useState(true);

  const [authorName, setAuthorName] = useState("");
  const [authorRole, setAuthorRole] = useState("Hiring Manager");
  const [vote, setVote] = useState<"strong_yes" | "yes" | "no">("strong_yes");
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch("/api/state")
      .then((r) => r.json())
      .then((data) => {
        const found = (data.candidates ?? []).find(
          (c: CandidateSubmission) => c.id === candidateId
        );
        if (found) {
          setCandidate(found);
          const job = (data.jobs ?? []).find(
            (j: { id: string; title: string }) => j.id === found.jobId
          );
          if (job) setJobTitle(job.title);
        }
      })
      .finally(() => setLoading(false));
  }, [candidateId]);

  async function handleAddReview(e: React.FormEvent) {
    e.preventDefault();
    if (!candidate) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidateId: candidate.id,
          authorName,
          authorRole,
          vote,
          comment,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setCandidate({
          ...candidate,
          reviews: data.reviews as TeamReview[],
        });
        setComment("");
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-slate-500">
        Loading candidate report...
      </div>
    );
  }

  if (!candidate) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-slate-900">Report Not Found</h1>
        <p className="mt-2 text-sm text-slate-500">
          This candidate report may have been deleted via GDPR controls.
        </p>
        <Link
          href="/recruiter"
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to HR Portal
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
      <div className="no-print flex items-center justify-between">
        <Link
          href="/recruiter"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to HR Portal
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Printer className="h-3.5 w-3.5" />
          Print / Save PDF
        </button>
      </div>

      {/* Executive Scorecard */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-blue-600">
              Shareable Candidate Report · {jobTitle}
            </div>
            <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
              {candidate.candidateName}
            </h1>
            <p className="text-xs text-slate-500">
              {candidate.email} · {candidate.parsedCV.yearsExperience} yrs exp
            </p>
          </div>
          <div className="text-right">
            <div className="text-3xl font-extrabold text-slate-900">
              {candidate.evaluation?.overallScore ?? candidate.parsedCV.matchScore}%
            </div>
            <div className="text-xs font-semibold text-blue-600">
              {candidate.evaluation?.fitRank ?? candidate.status}
            </div>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-700">
          {candidate.evaluation?.executiveSummary ?? candidate.parsedCV.summary}
        </p>

        {candidate.evaluation && (
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Object.entries(candidate.evaluation.skillVector).map(([k, v]) => (
              <div
                key={k}
                className="rounded-xl border border-slate-100 bg-slate-50 p-3"
              >
                <div className="text-[11px] capitalize text-slate-500">{k}</div>
                <div className="text-base font-extrabold text-slate-900">
                  {v}/10
                </div>
              </div>
            ))}
          </div>
        )}

        {candidate.evaluation &&
          candidate.evaluation.discrepancies.length > 0 && (
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase text-amber-900">
                <ShieldAlert className="h-4 w-4 text-amber-600" />
                Fact-Check Discrepancies
              </div>
              {candidate.evaluation.discrepancies.map((d, i) => (
                <p key={i} className="mt-1 text-xs text-amber-900">
                  • <strong>{d.claim}</strong> — {d.explanation}
                </p>
              ))}
            </div>
          )}

        {candidate.codeSubmission?.code && (
          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-900 p-4 text-slate-100">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-blue-300">
              <Code2 className="h-4 w-4" />
              Live Coding / Case-Study Submission (
              {candidate.codeSubmission.language})
            </div>
            <pre className="overflow-x-auto text-xs leading-relaxed">
              {candidate.codeSubmission.code}
            </pre>
          </div>
        )}

        <div className="mt-5 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
            {candidate.proctoring.verifiedAuthentic ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-amber-600" />
            )}
            Proctoring:{" "}
            {candidate.proctoring.verifiedAuthentic
              ? "Verified Authentic"
              : "Suspicious Activity"}
          </span>
          <span className="inline-flex items-center gap-1 text-slate-500">
            <ShieldCheck className="h-3.5 w-3.5" />
            Tab Switches: {candidate.proctoring.tabSwitches} · Clipboard
            Blocked: {candidate.proctoring.clipboardBlockedCount}
          </span>
        </div>
      </div>

      {/* Collaborative Hiring Team Calibration */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <MessageSquare className="h-4 w-4 text-blue-600" />
          Hiring Team Calibration &amp; Reviews ({candidate.reviews?.length ?? 0})
        </div>

        <form
          onSubmit={handleAddReview}
          className="no-print mt-4 grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3"
        >
          <input
            required
            placeholder="Your Name"
            value={authorName}
            onChange={(e) => setAuthorName(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
          />
          <input
            placeholder="Role (e.g. Tech Lead)"
            value={authorRole}
            onChange={(e) => setAuthorRole(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
          />
          <select
            value={vote}
            onChange={(e) =>
              setVote(e.target.value as "strong_yes" | "yes" | "no")
            }
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
          >
            <option value="strong_yes">Vote: Strong Yes</option>
            <option value="yes">Vote: Yes</option>
            <option value="no">Vote: No / Hold</option>
          </select>
          <textarea
            required
            rows={2}
            placeholder="Add calibration notes for the hiring team..."
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:col-span-3"
          />
          <div className="flex justify-end sm:col-span-3">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Post Calibration Vote
            </button>
          </div>
        </form>

        <div className="mt-4 space-y-2.5">
          {(candidate.reviews ?? []).map((rev) => (
            <div
              key={rev.id}
              className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900">
                  {rev.authorName} ·{" "}
                  <span className="font-normal text-slate-500">
                    {rev.authorRole}
                  </span>
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    rev.vote === "no"
                      ? "bg-red-100 text-red-700"
                      : "bg-emerald-100 text-emerald-700"
                  }`}
                >
                  {rev.vote === "no" ? (
                    <ThumbsDown className="h-3 w-3" />
                  ) : (
                    <ThumbsUp className="h-3 w-3" />
                  )}
                  {rev.vote.replace("_", " ").toUpperCase()}
                </span>
              </div>
              <p className="mt-1.5 text-slate-700">{rev.comment}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
