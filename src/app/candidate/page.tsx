"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bot,
  Briefcase,
  CheckCircle2,
  Clock,
  Code2,
  FileText,
  Loader2,
  Lock,
  LogOut,
  MapPin,
  MessageSquare,
  Mic,
  MicOff,
  Send,
  ShieldCheck,
  Sparkles,
  Upload,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { clearSession, getSession, setSession, UserSession } from "@/lib/auth";
import type {
  CandidateSubmission,
  JobRole,
  WhiteLabelConfig,
} from "@/lib/store";
import type { JobMatchResult } from "@/app/api/match-jobs/route";

const SAMPLE_STRONG_CV = `Marcus Vance — Senior Platform Engineer (7 years)
Email: marcus.vance@example.com
Experience:
- Architected multi-region Kubernetes (AWS EKS) clusters handling 15M+ monthly active users.
- Built high-throughput Go microservices and sharded PostgreSQL databases using Citus, cutting p99 latency by 38%.
- Led on-call incident response and GitHub Actions CI/CD automation across 14 engineering squads.`;

const SAMPLE_EXAGGERATED_CV = `Jordan Taylor — Cloud & Platform Engineer (4 years)
Email: jordan.taylor@example.com
Experience:
- AWS Kubernetes — Led production Kubernetes cluster deployments and Helm chart architecture for high-traffic fintech APIs.
- Designed distributed PostgreSQL replication pipelines and zero-downtime CI/CD workflows.`;

export default function CandidatePortalPage() {
  const [session, setSessionState] = useState<UserSession | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [jobs, setJobs] = useState<JobRole[]>([]);
  const [branding, setBranding] = useState<WhiteLabelConfig>({
    companyName: "TechStart Solutions",
    interviewerName: "Aria (AI Talent Partner)",
    accentColor: "#2563eb",
    timedQuestions: true,
    proctoringEnabled: true,
  });

  const [selectedJobId, setSelectedJobId] = useState("");
  const [candidateName, setCandidateName] = useState("");
  const [email, setEmail] = useState("");
  const [cvText, setCvText] = useState("");
  const [uploadedFile, setUploadedFile] = useState<{
    base64: string;
    mimeType: string;
    fileName: string;
  } | null>(null);

  // Smart Role Matcher state (Job Board)
  const [matchResults, setMatchResults] = useState<JobMatchResult[] | null>(
    null
  );
  const [matchingJobs, setMatchingJobs] = useState(false);
  const [showMatcherPaste, setShowMatcherPaste] = useState(false);

  const [stage, setStage] = useState<
    "jobs" | "intake" | "interview" | "completed"
  >("jobs");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [candidate, setCandidate] = useState<CandidateSubmission | null>(null);
  const [messages, setMessages] = useState<
    Array<{ role: "ai" | "candidate"; text: string; isFollowUp?: boolean }>
  >([]);
  const [answer, setAnswer] = useState("");
  const [turnCount, setTurnCount] = useState(0);

  // Voice & Proctoring state
  const [interviewMode, setInterviewMode] = useState<"chat" | "voice">("chat");
  const [voicePlayback, setVoicePlayback] = useState(true);
  const [showCodePad, setShowCodePad] = useState(false);
  const [codeLang, setCodeLang] = useState("typescript");
  const [codeText, setCodeText] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [speechSupported, setSpeechSupported] = useState(true);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);

  const [tabSwitches, setTabSwitches] = useState(0);
  const [clipboardBlockedCount, setClipboardBlockedCount] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(45);
  const [proctorNotice, setProctorNotice] = useState<string | null>(null);

  useEffect(() => {
    const current = getSession();
    setSessionState(current);
    setAuthChecked(true);
    if (current?.role === "candidate") {
      setCandidateName((prev) => prev || current.name);
      setEmail((prev) => prev || current.email);
    }
    fetch("/api/state")
      .then((r) => r.json())
      .then((data) => {
        setJobs(data.jobs ?? []);
        if (data.jobs?.[0]) setSelectedJobId(data.jobs[0].id);
        if (data.branding) setBranding(data.branding);
      })
      .catch(() => {});
  }, []);

  // Track tab focus switches during active interview
  useEffect(() => {
    if (stage !== "interview" || !branding.proctoringEnabled) return;
    const onVisibility = () => {
      if (document.hidden) {
        setTabSwitches((n) => n + 1);
        setProctorNotice("Focus loss detected — recorded in proctoring log.");
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [stage, branding.proctoringEnabled]);

  // Check Web Speech API support & cleanup on unmount
  useEffect(() => {
    const win = window as unknown as {
      SpeechRecognition?: unknown;
      webkitSpeechRecognition?: unknown;
    };
    if (!win.SpeechRecognition && !win.webkitSpeechRecognition) {
      setSpeechSupported(false);
    }
    return () => {
      recognitionRef.current?.stop?.();
      window.speechSynthesis?.cancel?.();
    };
  }, []);

  // Speak latest AI question when in voice mode with playback enabled
  useEffect(() => {
    if (
      stage !== "interview" ||
      interviewMode !== "voice" ||
      !voicePlayback ||
      messages.length === 0
    ) {
      return;
    }
    const last = messages[messages.length - 1];
    if (last?.role === "ai" && typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(last.text);
      utterance.rate = 1.02;
      window.speechSynthesis.speak(utterance);
    }
  }, [messages, stage, interviewMode, voicePlayback]);

  function toggleVoiceRecording() {
    if (isListening) {
      recognitionRef.current?.stop?.();
      setIsListening(false);
      setInterimTranscript("");
      return;
    }

    const win = window as unknown as {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      SpeechRecognition?: any;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      webkitSpeechRecognition?: any;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setSpeechSupported(false);
      setError(
        "Voice transcription requires Chrome or Edge (Web Speech API). You can still use Text Chat."
      );
      return;
    }

    window.speechSynthesis?.cancel?.();
    const recognition = new SpeechRec();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onresult = (event: any) => {
      let finalChunk = "";
      let interimChunk = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalChunk += transcript + " ";
        } else {
          interimChunk += transcript;
        }
      }
      if (finalChunk) {
        setAnswer((prev) =>
          prev ? `${prev.trimEnd()} ${finalChunk.trim()}` : finalChunk.trim()
        );
      }
      setInterimTranscript(interimChunk);
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onerror = (event: any) => {
      setError(`Microphone error: ${event.error}. Check mic permissions.`);
      setIsListening(false);
      setInterimTranscript("");
    };

    recognition.onend = () => {
      setIsListening(false);
      setInterimTranscript("");
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
    setError(null);
  }

  // Question countdown timer
  useEffect(() => {
    if (stage !== "interview" || !branding.timedQuestions || loading) return;
    const timer = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [stage, branding.timedQuestions, loading]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      setError("File size must be under 3 MB.");
      return;
    }
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const base64 = dataUrl.split(",")[1] ?? "";
      setUploadedFile({
        base64,
        mimeType: file.type || "application/octet-stream",
        fileName: file.name,
      });
    };
    reader.readAsDataURL(file);
  }

  async function handleMatchJobs() {
    if (!cvText.trim() && !uploadedFile) {
      setError("Upload a CV file or paste your CV text to find best-fit jobs.");
      return;
    }
    setError(null);
    setMatchingJobs(true);
    try {
      const res = await fetch("/api/match-jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cvText,
          fileData: uploadedFile ?? undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.rejected
            ? `Document Flagged (Not a CV): ${data.error}`
            : data.error || "Failed to match jobs"
        );
      }
      setMatchResults(data.matches ?? []);
      if (data.candidateName && !candidateName) {
        setCandidateName(data.candidateName);
      }
      if (data.extractedCvText && !cvText) {
        setCvText(data.extractedCvText);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to match jobs");
    } finally {
      setMatchingJobs(false);
    }
  }

  async function handleStartInterview(e: React.FormEvent) {
    e.preventDefault();
    if (!cvText.trim() && !uploadedFile) {
      setError("Please upload your CV (PDF/DOCX/TXT) or paste your CV text.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/parse-cv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId: selectedJobId,
          candidateName,
          email,
          cvText,
          fileData: uploadedFile ?? undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.rejected
            ? `Document Flagged (Not a CV) — Interview Blocked: ${data.error}`
            : data.error || "Failed to parse CV"
        );
      }
      setCandidate(data.candidate);
      setMessages([{ role: "ai", text: data.firstQuestion }]);
      setSecondsLeft(45);
      setStage("interview");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  async function submitInterviewTurn(finishEarly = false) {
    if (!answer.trim() || !candidate) return;

    if (isListening) {
      recognitionRef.current?.stop?.();
      setIsListening(false);
      setInterimTranscript("");
    }
    window.speechSynthesis?.cancel?.();

    const currentAnswer = answer.trim();
    setAnswer("");
    setMessages((prev) => [...prev, { role: "candidate", text: currentAnswer }]);
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/interview/turn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidateId: candidate.id,
          answer: currentAnswer,
          finishEarly,
          codeSubmission:
            showCodePad && codeText.trim()
              ? { language: codeLang, code: codeText }
              : undefined,
          proctoring: {
            tabSwitches,
            clipboardBlockedCount,
            avgResponseSeconds: Math.max(5, 45 - secondsLeft),
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Interview turn failed");

      setMessages((prev) => [
        ...prev,
        { role: "ai", text: data.reply, isFollowUp: data.isFollowUp },
      ]);
      setTurnCount(data.turnCount ?? turnCount + 1);
      setSecondsLeft(45);

      if (data.isComplete) {
        // Trigger dual-agent consensus evaluation automatically
        const evalRes = await fetch("/api/interview/evaluate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ candidateId: candidate.id }),
        });
        const evalData = await evalRes.json();
        if (evalRes.ok && evalData.candidate) {
          setCandidate(evalData.candidate);
        }
        setStage("completed");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send answer");
    } finally {
      setLoading(false);
    }
  }

  async function handleSendAnswer(e: React.FormEvent) {
    e.preventDefault();
    await submitInterviewTurn(false);
  }

  if (!authChecked) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-zinc-500">
        Checking candidate session...
      </div>
    );
  }

  if (!session || session.role !== "candidate") {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <div className="rounded-3xl border border-stone-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-900 text-white">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-2xl font-semibold text-zinc-900">
            Candidate Portal Sign In
          </h1>
          <p className="mt-2 text-sm text-zinc-600">
            Sign in to match your CV against open roles, browse job
            descriptions, and take your proctored AI interview.
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => {
                const demo: UserSession = {
                  role: "candidate",
                  name: "Jordan Taylor",
                  email: "jordan.taylor@example.com",
                  provider: "demo",
                };
                setSession(demo);
                setSessionState(demo);
                setCandidateName(demo.name);
                setEmail(demo.email);
              }}
              className="w-full rounded-full bg-zinc-900 px-4 py-3 text-sm font-semibold text-white hover:bg-zinc-800"
            >
              1-Click Demo Candidate Sign-In
            </button>
            <Link
              href="/login/candidate"
              className="w-full rounded-full border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-800 hover:bg-stone-50"
            >
              Sign In with Email / Google
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      {/* White-Label Header Banner */}
      <div
        className="rounded-2xl p-6 text-white shadow-md"
        style={{ backgroundColor: branding.accentColor }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider opacity-85">
              <span>{branding.companyName} · Candidate Portal</span>
              <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] normal-case">
                Signed in: {session.name}
              </span>
            </div>
            <h1 className="mt-1 text-2xl font-bold">
              AI Screening &amp; Practice Interview
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <div className="rounded-xl bg-white/15 px-3.5 py-2 text-xs font-medium backdrop-blur-xs">
              Interviewer: {branding.interviewerName}
            </div>
            <button
              type="button"
              onClick={() => {
                clearSession();
                setSessionState(null);
              }}
              className="inline-flex items-center gap-1 rounded-xl bg-white/15 px-3 py-2 text-xs font-semibold hover:bg-white/25"
              title="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        {/* 4-Step Progress Indicator */}
        <div className="mt-5 grid grid-cols-4 gap-2 border-t border-white/20 pt-4 text-[11px] font-semibold">
          {[
            { key: "jobs", label: "1. Select Role" },
            { key: "intake", label: "2. Upload CV" },
            { key: "interview", label: "3. AI Interview" },
            { key: "completed", label: "4. Evaluation" },
          ].map((s) => {
            const active = stage === s.key;
            return (
              <div
                key={s.key}
                className={`rounded-lg px-2.5 py-1.5 text-center transition ${
                  active ? "bg-white text-slate-900 shadow-xs" : "bg-white/10 text-white/80"
                }`}
              >
                {s.label}
              </div>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* STAGE 0: JOB BOARD (List of Posted Jobs + Smart CV Role Matcher) */}
      {stage === "jobs" && (
        <div className="mt-6 space-y-5">
          {/* Smart Role Matcher Card */}
          <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  <Sparkles className="h-3.5 w-3.5 text-zinc-800" />
                  Smart Career Matcher
                </div>
                <h2 className="mt-1 text-base font-semibold text-zinc-900">
                  Upload your CV to see which jobs you are the best candidate for
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500">
                  Gemini scores your resume against every open role and ranks
                  your best matches.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowMatcherPaste((v) => !v)}
                className="text-xs font-semibold text-zinc-700 underline-offset-2 hover:underline"
              >
                {showMatcherPaste ? "Hide paste box" : "Or paste CV text"}
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-stone-300 bg-[#fafaf9] px-4 py-2 text-xs font-semibold text-zinc-800 transition hover:bg-stone-100">
                <Upload className="h-3.5 w-3.5" />
                {uploadedFile ? uploadedFile.fileName : "Upload CV (PDF/DOCX)"}
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.txt,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              {uploadedFile && (
                <button
                  type="button"
                  onClick={() => {
                    setUploadedFile(null);
                    setMatchResults(null);
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2.5 py-1 text-xs text-zinc-600 hover:bg-stone-200"
                >
                  <X className="h-3 w-3" />
                  Clear
                </button>
              )}

              <button
                type="button"
                disabled={matchingJobs || (!uploadedFile && !cvText.trim())}
                onClick={handleMatchJobs}
                className="inline-flex items-center gap-2 rounded-full bg-zinc-900 px-5 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-50"
              >
                {matchingJobs ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Ranking Open Roles...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" />
                    Find My Best-Matching Jobs
                  </>
                )}
              </button>
            </div>

            {showMatcherPaste && (
              <textarea
                rows={4}
                value={cvText}
                onChange={(e) => setCvText(e.target.value)}
                placeholder="Paste your resume text here to rank all open positions..."
                className="mt-3 w-full rounded-xl border border-stone-300 bg-[#fafaf9] px-3.5 py-2.5 text-xs focus:border-zinc-900 focus:bg-white focus:outline-none"
              />
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold text-zinc-900">
                Open Positions ({jobs.length})
              </h2>
              <p className="text-xs text-zinc-500">
                {matchResults
                  ? "Sorted by your best CV match score. Click any role to start your application."
                  : "Select a job description below to open its application & AI interview portal."}
              </p>
            </div>
          </div>

          {jobs.length === 0 ? (
            <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-sm text-zinc-500">
              No open roles posted right now. Check back soon!
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {(() => {
                const matchMap = new Map(
                  (matchResults ?? []).map((m) => [m.jobId, m])
                );
                const sortedJobs = matchResults
                  ? [...jobs].sort(
                      (a, b) =>
                        (matchMap.get(b.id)?.matchScore ?? 0) -
                        (matchMap.get(a.id)?.matchScore ?? 0)
                    )
                  : jobs;

                return sortedJobs.map((job) => {
                  const m = matchMap.get(job.id);
                  return (
                    <button
                      key={job.id}
                      type="button"
                      onClick={() => {
                        setSelectedJobId(job.id);
                        setError(null);
                        setStage("intake");
                      }}
                      className={`group flex flex-col justify-between rounded-2xl border bg-white p-5 text-left transition hover:border-zinc-900 hover:shadow-sm ${
                        m && m.matchScore >= 75
                          ? "border-emerald-300 ring-1 ring-emerald-200"
                          : "border-stone-200"
                      }`}
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-700">
                            <Briefcase className="h-3 w-3" />
                            {job.department}
                          </span>
                          {m ? (
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                m.matchScore >= 75
                                  ? "bg-emerald-100 text-emerald-800"
                                  : m.matchScore >= 55
                                    ? "bg-amber-100 text-amber-800"
                                    : "bg-stone-100 text-zinc-600"
                              }`}
                            >
                              {m.matchScore}% · {m.fitLabel}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500">
                              <MapPin className="h-3 w-3" />
                              {job.location}
                            </span>
                          )}
                        </div>
                        <h3 className="mt-3 text-lg font-semibold text-zinc-900">
                          {job.title}
                        </h3>
                        <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-zinc-600">
                          {m ? m.rationale : job.description}
                        </p>
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {(m ? m.matchingSkills : job.requiredSkills)
                            .slice(0, 5)
                            .map((skill) => (
                              <span
                                key={skill}
                                className="rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-zinc-700"
                              >
                                {skill}
                              </span>
                            ))}
                        </div>
                      </div>
                      <div className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-zinc-900">
                        Open Job Portal &amp; Apply
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                      </div>
                    </button>
                  );
                });
              })()}
            </div>
          )}
        </div>
      )}

      {/* STAGE 1: SELECTED JOB PORTAL & CV INTAKE */}
      {stage === "intake" && (
        <form
          onSubmit={handleStartInterview}
          className="mt-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <button
                type="button"
                onClick={() => {
                  setStage("jobs");
                  setError(null);
                }}
                className="mb-2 inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to all posted jobs
              </button>
              <h2 className="text-lg font-bold text-slate-900">
                {jobs.find((j) => j.id === selectedJobId)?.title ??
                  "Job Application"}
              </h2>
              <p className="text-xs text-slate-500">
                Upload your CV (PDF, DOCX, DOC, TXT) or paste it below to begin.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setCandidateName("Marcus Vance");
                  setEmail("marcus.vance@example.com");
                  setCvText(SAMPLE_STRONG_CV);
                }}
                className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
              >
                Load Strong Sample CV
              </button>
              <button
                type="button"
                onClick={() => {
                  setCandidateName("Jordan Taylor");
                  setEmail("jordan.taylor@example.com");
                  setCvText(SAMPLE_EXAGGERATED_CV);
                }}
                className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
              >
                Load Exaggerated CV (Demo Red Flag)
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Target Job Role
            </label>
            <select
              value={selectedJobId}
              onChange={(e) => setSelectedJobId(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
            >
              {jobs.map((job) => (
                <option key={job.id} value={job.id}>
                  {job.title} — {job.location}
                </option>
              ))}
            </select>
            {(() => {
              const activeJob = jobs.find((j) => j.id === selectedJobId);
              if (!activeJob) return null;
              return (
                <div className="mt-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
                  <div className="font-semibold text-slate-800">
                    {activeJob.department} · {activeJob.location}
                  </div>
                  <p className="mt-1 leading-relaxed">{activeJob.description}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {activeJob.requiredSkills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 ring-1 ring-slate-200"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Full Name
              </label>
              <input
                type="text"
                required
                value={candidateName}
                onChange={(e) => setCandidateName(e.target.value)}
                placeholder="Jane Doe"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="jane@example.com"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Upload CV (PDF, DOCX, DOC, TXT)
            </label>
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-3">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs ring-1 ring-slate-200 hover:bg-slate-50">
                <Upload className="h-3.5 w-3.5 text-blue-600" />
                Choose CV File
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.txt,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
              {uploadedFile ? (
                <div className="flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800">
                  <FileText className="h-3.5 w-3.5" />
                  <span>{uploadedFile.fileName}</span>
                  <button
                    type="button"
                    onClick={() => setUploadedFile(null)}
                    className="rounded p-0.5 hover:bg-blue-100"
                    title="Remove file"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <span className="text-xs text-slate-500">
                  Max 3 MB · Or paste your CV text below
                </span>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Or Paste Resume / CV Text
            </label>
            <textarea
              rows={5}
              value={cvText}
              onChange={(e) => setCvText(e.target.value)}
              placeholder="Paste your resume summary, technical skills, and key project claims (optional if you uploaded a file above)..."
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Preferred Interview Mode
            </label>
            <div className="mt-1.5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setInterviewMode("chat")}
                className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition ${
                  interviewMode === "chat"
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <MessageSquare className="h-4 w-4" />
                Text Chat
              </button>
              <button
                type="button"
                onClick={() => setInterviewMode("voice")}
                className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition ${
                  interviewMode === "voice"
                    ? "border-blue-600 bg-blue-600 text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <Mic className="h-4 w-4" />
                Voice Interview (Mic)
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Parsing CV &amp; Preparing Interview...
              </>
            ) : (
              <>
                <FileText className="h-4 w-4" />
                Parse CV &amp; Start AI Interview
              </>
            )}
          </button>
        </form>
      )}

      {/* STAGE 2: LIVE PROCTORED INTERVIEW */}
      {stage === "interview" && candidate && (
        <div className="mt-6 space-y-5">
          {/* Parsed CV Pill */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Sparkles className="h-4 w-4 text-blue-600" />
                CV Extraction Complete · {candidate.parsedCV.matchScore}% Role
                Match
              </div>
              <div className="flex flex-wrap gap-1.5">
                {candidate.parsedCV.skills.slice(0, 5).map((skill) => (
                  <span
                    key={skill}
                    className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {candidate.parsedCV.matchRationale}
            </p>
            {candidate.parsedCV.cvFlagged && (
              <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <div className="flex items-center gap-1.5 font-bold text-amber-800">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  CV Role / Job Description Mismatch Flagged (Match:{" "}
                  {candidate.parsedCV.matchScore}%)
                </div>
                {candidate.parsedCV.cvFlagReason && (
                  <p className="mt-1">{candidate.parsedCV.cvFlagReason}</p>
                )}
                {candidate.parsedCV.missingRequirements &&
                  candidate.parsedCV.missingRequirements.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {candidate.parsedCV.missingRequirements.map((req) => (
                        <span
                          key={req}
                          className="rounded bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-900"
                        >
                          Missing: {req}
                        </span>
                      ))}
                    </div>
                  )}
              </div>
            )}
          </div>

          {/* Security Proctoring Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-900 px-4 py-2.5 text-xs text-white">
            <div className="flex items-center gap-2 font-semibold text-emerald-400">
              <ShieldCheck className="h-4 w-4" />
              ACTIVE MONITORING
            </div>
            <div className="flex flex-wrap items-center gap-4">
              {branding.timedQuestions && (
                <span className="inline-flex items-center gap-1 font-mono">
                  <Clock className="h-3.5 w-3.5 text-amber-400" />
                  00:{secondsLeft.toString().padStart(2, "0")}
                </span>
              )}
              <span>Clipboard Blocked ({clipboardBlockedCount})</span>
              <span>Focus Switches ({tabSwitches})</span>
              <span className="rounded bg-white/15 px-2 py-0.5">
                Question {Math.min(turnCount + 1, 7)} / 7
              </span>
            </div>
          </div>

          {proctorNotice && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-800">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              {proctorNotice}
            </div>
          )}

          {/* Interview Mode Toggle: Text Chat vs Voice Interview */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-600">
                Response Mode:
              </span>
              <div className="inline-flex rounded-xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => {
                    if (isListening) toggleVoiceRecording();
                    setInterviewMode("chat");
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    interviewMode === "chat"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  Text Chat
                </button>
                <button
                  type="button"
                  onClick={() => setInterviewMode("voice")}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    interviewMode === "voice"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Mic className="h-3.5 w-3.5 text-blue-600" />
                  Voice Interview
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowCodePad((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  showCodePad
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                <Code2 className="h-3.5 w-3.5" />
                {showCodePad ? "Hide Coding / Case Pad" : "Open Coding / Case Pad"}
              </button>

              {interviewMode === "voice" && (
                <button
                  type="button"
                  onClick={() => {
                    if (voicePlayback) window.speechSynthesis?.cancel?.();
                    setVoicePlayback((v) => !v);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  {voicePlayback ? (
                    <>
                      <Volume2 className="h-3.5 w-3.5 text-blue-600" />
                      AI Voice On
                    </>
                  ) : (
                    <>
                      <VolumeX className="h-3.5 w-3.5 text-slate-400" />
                      AI Voice Muted
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {showCodePad && (
            <div className="rounded-2xl border border-slate-200 bg-slate-900 p-4 text-white shadow-xs">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-300">
                  <Code2 className="h-4 w-4" />
                  Live Coding / Case-Study Sandbox (Evaluated by Gemini)
                </span>
                <select
                  value={codeLang}
                  onChange={(e) => setCodeLang(e.target.value)}
                  className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs text-slate-200"
                >
                  <option value="typescript">TypeScript / JS</option>
                  <option value="python">Python</option>
                  <option value="sql">SQL Query</option>
                  <option value="case-study">System Design / Case Notes</option>
                </select>
              </div>
              <textarea
                rows={6}
                value={codeText}
                onChange={(e) => setCodeText(e.target.value)}
                placeholder="// Write your code, SQL query, or architecture notes here — Gemini will evaluate this alongside your answer..."
                className="w-full rounded-xl bg-slate-950 p-3 font-mono text-xs text-emerald-300 placeholder:text-slate-500 focus:outline-none"
              />
            </div>
          )}

          {/* Chat Transcript */}
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${
                  m.role === "candidate" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    m.role === "candidate"
                      ? "bg-slate-900 text-white"
                      : "border border-slate-200 bg-slate-50 text-slate-800"
                  }`}
                >
                  {m.role === "ai" && (
                    <div className="mb-1 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-blue-600">
                      <Bot className="h-3.5 w-3.5" />
                      {m.isFollowUp ? "Smart Follow-up" : branding.interviewerName}
                    </div>
                  )}
                  {m.text}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {turnCount >= 6
                  ? "Running Dual-Agent Consensus & Discrepancy Engine..."
                  : "Interviewer is reviewing your response..."}
              </div>
            )}
          </div>

          {/* Answer Input (Text Chat or Voice Transcription) */}
          <form onSubmit={handleSendAnswer} className="space-y-2.5">
            {interviewMode === "voice" && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={loading || !speechSupported}
                    onClick={toggleVoiceRecording}
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white transition ${
                      isListening
                        ? "animate-pulse bg-red-600 hover:bg-red-700"
                        : "bg-blue-600 hover:bg-blue-700"
                    } disabled:opacity-50`}
                  >
                    {isListening ? (
                      <>
                        <MicOff className="h-4 w-4" />
                        Stop Recording
                      </>
                    ) : (
                      <>
                        <Mic className="h-4 w-4" />
                        Start Speaking
                      </>
                    )}
                  </button>
                  <span className="text-xs text-slate-700">
                    {isListening
                      ? "Listening... your voice is being transcribed below for AI analysis."
                      : speechSupported
                        ? "Click Start Speaking to answer by voice (editable transcript appears below)."
                        : "Speech recognition unavailable in this browser; please use Chrome/Edge or Text Chat."}
                  </span>
                </div>
              </div>
            )}

            {interimTranscript && (
              <div className="rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-xs italic text-slate-600">
                Transcribing: &ldquo;{interimTranscript}&rdquo;
              </div>
            )}

            <textarea
              rows={3}
              required
              disabled={loading}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              onPaste={(e) => {
                if (branding.proctoringEnabled) {
                  e.preventDefault();
                  setClipboardBlockedCount((n) => n + 1);
                  setProctorNotice(
                    "Clipboard paste blocked by Anti-Cheat Proctoring."
                  );
                }
              }}
              placeholder={
                interviewMode === "voice"
                  ? "Your transcribed voice answer will appear here (you can also edit it before submitting)..."
                  : "Type your authentic answer here (paste is disabled when proctoring is active)..."
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm focus:border-blue-500 focus:outline-none"
            />
            <div className="flex flex-wrap items-center justify-end gap-2.5">
              {turnCount >= 2 && (
                <button
                  type="button"
                  disabled={loading || !answer.trim()}
                  onClick={() => submitInterviewTurn(true)}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Submit &amp; Finish Early
                </button>
              )}
              <button
                type="submit"
                disabled={loading || !answer.trim()}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
              >
                Submit Answer for AI Analysis
                <Send className="h-4 w-4" />
              </button>
            </div>
          </form>
        </div>
      )}

      {/* STAGE 3: COMPLETED & SCORED */}
      {stage === "completed" && candidate && (
        <div className="mt-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-7 w-7 text-emerald-600" />
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Interview Complete &amp; Scored
              </h2>
              <p className="text-xs text-slate-500">
                Your evaluation has been added to the Recruiter Shortlist.
              </p>
            </div>
          </div>

          {candidate.evaluation && (
            <div className="grid gap-4 rounded-xl border border-slate-100 bg-slate-50 p-4 sm:grid-cols-3">
              <div>
                <div className="text-xs text-slate-500">Overall Score</div>
                <div className="text-2xl font-bold text-slate-900">
                  {candidate.evaluation.overallScore}%
                </div>
                <div className="text-xs font-semibold text-blue-600">
                  {candidate.evaluation.fitRank}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">
                  Dual-Agent Consensus
                </div>
                <div className="text-sm font-bold text-slate-900">
                  Skills {candidate.evaluation.skillsAuditScore}% · Behavioral{" "}
                  {candidate.evaluation.behavioralScore}%
                </div>
                <div className="text-xs text-slate-500">
                  Diff: {candidate.evaluation.consensusDiff}%
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Fact-Check Flags</div>
                <div className="text-sm font-bold text-slate-900">
                  {candidate.evaluation.discrepancies.length} Flag(s)
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <Link
              href="/recruiter"
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              View in Recruiter Shortlist
              <ArrowRight className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={() => {
                setStage("jobs");
                setCandidate(null);
                setMessages([]);
                setTurnCount(0);
                setTabSwitches(0);
                setClipboardBlockedCount(0);
                setProctorNotice(null);
              }}
              className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Browse More Jobs
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
