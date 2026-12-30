"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Bell,
  Briefcase,
  CheckCircle2,
  Code2,
  Database,
  Download,
  ExternalLink,
  Lock,
  LogOut,
  Palette,
  Plus,
  Printer,
  Search,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import { clearSession, getSession, setSession, UserSession } from "@/lib/auth";
import type {
  AlertLog,
  AlertSettings,
  CandidateSubmission,
  JobRole,
  WhiteLabelConfig,
} from "@/lib/store";

const SWATCHES = [
  "#2563eb",
  "#059669",
  "#4f46e5",
  "#e11d48",
  "#d97706",
  "#0f172a",
];

export default function RecruiterDashboardPage() {
  const [session, setSessionState] = useState<UserSession | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [jobs, setJobs] = useState<JobRole[]>([]);
  const [candidates, setCandidates] = useState<CandidateSubmission[]>([]);
  const [alerts, setAlerts] = useState<AlertLog[]>([]);
  const [alertSettings, setAlertSettings] = useState<AlertSettings>({
    slackWebhookUrl: "",
    notificationEmail: "hiring@techstart.io",
    minScoreThreshold: 85,
  });
  const [storageInfo, setStorageInfo] = useState<{
    database: string;
    fileStorage: string;
  } | null>(null);
  const [showAlertsPanel, setShowAlertsPanel] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [branding, setBranding] = useState<WhiteLabelConfig>({
    companyName: "TechStart Solutions",
    interviewerName: "Aria (AI Talent Partner)",
    accentColor: "#18181b",
    timedQuestions: true,
    proctoringEnabled: true,
  });

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filterJobId, setFilterJobId] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const [showNewJob, setShowNewJob] = useState(false);
  const [newJobTitle, setNewJobTitle] = useState("");
  const [newJobDept, setNewJobDept] = useState("Engineering");
  const [newJobLoc, setNewJobLoc] = useState("Remote");
  const [newJobDesc, setNewJobDesc] = useState("");
  const [newJobSkills, setNewJobSkills] = useState("");

  async function loadState() {
    const res = await fetch("/api/state");
    const data = await res.json();
    setJobs(data.jobs ?? []);
    setCandidates(data.candidates ?? []);
    setAlerts(data.alerts ?? []);
    if (data.alertSettings) setAlertSettings(data.alertSettings);
    if (data.storageInfo) setStorageInfo(data.storageInfo);
    if (data.branding) setBranding(data.branding);
    if (!selectedId && data.candidates?.[0]) {
      setSelectedId(data.candidates[0].id);
    }
  }

  useEffect(() => {
    setSessionState(getSession());
    setAuthChecked(true);
    loadState();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const jobTitleMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const j of jobs) map.set(j.id, j.title);
    return map;
  }, [jobs]);

  const stats = useMemo(() => {
    const total = candidates.length;
    const shortlisted = candidates.filter((c) => c.status === "shortlisted").length;
    const flagged = candidates.filter((c) => c.status === "flagged").length;
    const avgScore =
      total > 0
        ? Math.round(
            candidates.reduce(
              (sum, c) =>
                sum + (c.evaluation?.overallScore ?? c.parsedCV.matchScore),
              0
            ) / total
          )
        : 0;
    return { total, shortlisted, flagged, avgScore };
  }, [candidates]);

  const rankedCandidates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = candidates.filter((c) => {
      if (filterJobId !== "all" && c.jobId !== filterJobId) return false;
      if (filterStatus !== "all" && c.status !== filterStatus) return false;
      if (
        q &&
        !c.candidateName.toLowerCase().includes(q) &&
        !c.email.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
    return [...filtered].sort(
      (a, b) =>
        (b.evaluation?.overallScore ?? b.parsedCV.matchScore) -
        (a.evaluation?.overallScore ?? a.parsedCV.matchScore)
    );
  }, [candidates, filterJobId, filterStatus, searchQuery]);

  const activeCandidate =
    rankedCandidates.find((c) => c.id === selectedId) ?? rankedCandidates[0];

  async function updateAlertSettings(patch: Partial<AlertSettings>) {
    const next = { ...alertSettings, ...patch };
    setAlertSettings(next);
    await fetch("/api/state", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ alertSettings: patch }),
    });
  }

  function handleCopyShareLink(id: string) {
    const url = `${window.location.origin}/report/${id}`;
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  async function updateBranding(patch: Partial<WhiteLabelConfig>) {
    const next = { ...branding, ...patch };
    setBranding(next);
    await fetch("/api/state", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ branding: patch }),
    });
  }

  async function handleCreateJob(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/state", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        newJob: {
          title: newJobTitle,
          department: newJobDept,
          location: newJobLoc,
          description: newJobDesc,
          requiredSkills: newJobSkills
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        },
      }),
    });
    const data = await res.json();
    setJobs(data.jobs ?? []);
    setShowNewJob(false);
    setNewJobTitle("");
    setNewJobDesc("");
    setNewJobSkills("");
  }

  async function handleDeleteJob(jobId: string) {
    const res = await fetch(
      `/api/state?jobId=${encodeURIComponent(jobId)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      const data = await res.json();
      setJobs(data.jobs ?? []);
      if (filterJobId === jobId) setFilterJobId("all");
    }
  }

  async function handleGdprDelete(candidateId: string) {
    const res = await fetch(
      `/api/state?candidateId=${encodeURIComponent(candidateId)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      const data = await res.json();
      setCandidates(data.candidates);
      setSelectedId(data.candidates[0]?.id ?? null);
    }
  }

  function handleExportCsv() {
    const headers = [
      "Name",
      "Email",
      "Role",
      "Status",
      "OverallScore",
      "SkillsAudit",
      "Behavioral",
      "Discrepancies",
    ];
    const rows = rankedCandidates.map((c) => [
      `"${c.candidateName}"`,
      `"${c.email}"`,
      `"${jobTitleMap.get(c.jobId) ?? "Archived Role"}"`,
      c.status,
      c.evaluation?.overallScore ?? c.parsedCV.matchScore,
      c.evaluation?.skillsAuditScore ?? "",
      c.evaluation?.behavioralScore ?? "",
      c.evaluation?.discrepancies.length ?? 0,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "aspirexrecruiter-shortlist.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  if (!authChecked) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-slate-500">
        Checking HR session...
      </div>
    );
  }

  if (!session || session.role !== "recruiter") {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-white">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900">
            HR Talent Portal Locked
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Sign in with a Recruiter account to manage job descriptions,
            configure Slack/Email alerts, and inspect candidate shortlists.
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => {
                const demo: UserSession = {
                  role: "recruiter",
                  name: "Sarah Chen (VP Engineering)",
                  email: "sarah@techstart.io",
                  provider: "demo",
                };
                setSession(demo);
                setSessionState(demo);
              }}
              className="w-full rounded-full bg-[#18181b] px-4 py-3 text-sm font-semibold text-white hover:bg-zinc-800"
            >
              1-Click Demo HR Sign-In
            </button>
            <Link
              href="/login/recruiter"
              className="w-full rounded-full border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-[#18181b] hover:bg-stone-50"
            >
              Sign In with Work Email / Google
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Top Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
            <span>HR Talent Portal · {branding.companyName}</span>
            <span className="rounded-full border border-stone-200 bg-white px-2.5 py-0.5 text-[10px] font-medium normal-case tracking-normal text-zinc-600">
              Signed in: {session.name}
            </span>
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-[-0.025em] text-[#18181b] sm:text-3xl">
            Ranked Shortlist &amp; Consensus Insights
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAlertsPanel((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50"
          >
            <Bell className="h-3.5 w-3.5 text-blue-600" />
            Alerts ({alerts.length})
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => setShowNewJob((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Post Job Role
          </button>
          <button
            type="button"
            onClick={() => {
              clearSession();
              setSessionState(null);
            }}
            title="Sign out"
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Automated Slack/Email Alerts & Storage Panel */}
      {showAlertsPanel && (
        <div className="no-print mt-5 space-y-4 rounded-2xl border border-blue-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Bell className="h-4 w-4 text-blue-600" />
              Automated Shortlist &amp; Red-Flag Alerts (Slack / Email)
            </div>
            {storageInfo && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-600">
                <Database className="h-3.5 w-3.5" />
                {storageInfo.database} · {storageInfo.fileStorage}
              </span>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600">
                Slack Incoming Webhook URL (optional)
              </label>
              <input
                type="url"
                value={alertSettings.slackWebhookUrl}
                onChange={(e) =>
                  updateAlertSettings({ slackWebhookUrl: e.target.value })
                }
                placeholder="https://hooks.slack.com/services/..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600">
                Notification Email
              </label>
              <input
                type="email"
                value={alertSettings.notificationEmail}
                onChange={(e) =>
                  updateAlertSettings({ notificationEmail: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600">
                Auto-Alert Score Threshold (%)
              </label>
              <input
                type="number"
                min={50}
                max={100}
                value={alertSettings.minScoreThreshold}
                onChange={(e) =>
                  updateAlertSettings({
                    minScoreThreshold: Number(e.target.value) || 85,
                  })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              />
            </div>
          </div>

          <div className="max-h-48 space-y-2 overflow-y-auto">
            {alerts.map((a) => (
              <div
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2 text-xs"
              >
                <div>
                  <span className="font-bold text-slate-900">
                    {a.candidateName}
                  </span>{" "}
                  <span className="text-slate-500">({a.jobTitle})</span> —{" "}
                  <span className="font-semibold text-blue-700">
                    {a.triggerReason}
                  </span>
                  <div className="text-[11px] text-slate-500">{a.summary}</div>
                </div>
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-800">
                  {a.channel} {a.delivered ? "sent ✓" : "logged"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* KPI Summary Strip */}
      <div className="no-print mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          { label: "Active Roles", value: jobs.length, color: "text-slate-900" },
          { label: "Total Screened", value: stats.total, color: "text-slate-900" },
          {
            label: "Shortlisted",
            value: stats.shortlisted,
            color: "text-emerald-600",
          },
          {
            label: "Flagged / Blocked",
            value: stats.flagged,
            color: "text-amber-600",
          },
          {
            label: "Avg. Score",
            value: `${stats.avgScore}%`,
            color: "text-blue-600",
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs"
          >
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {kpi.label}
            </div>
            <div className={`mt-1 text-2xl font-extrabold ${kpi.color}`}>
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      {/* White-Label Branding Bar */}
      <div className="no-print mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="flex flex-wrap items-center gap-3">
          <Palette className="h-4 w-4 text-slate-500" />
          <span className="text-xs font-semibold text-slate-700">
            White-Label Theme:
          </span>
          <div className="flex items-center gap-1.5">
            {SWATCHES.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => updateBranding({ accentColor: hex })}
                className={`h-5 w-5 rounded-full border transition ${
                  branding.accentColor === hex
                    ? "scale-110 border-slate-900 ring-2 ring-slate-200"
                    : "border-transparent"
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
          <input
            type="text"
            value={branding.companyName}
            onChange={(e) => updateBranding({ companyName: e.target.value })}
            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-800"
            placeholder="Company Name"
          />
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-600">
          <label className="flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={branding.proctoringEnabled}
              onChange={(e) =>
                updateBranding({ proctoringEnabled: e.target.checked })
              }
            />
            Anti-Cheat Proctoring
          </label>
          <label className="flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={branding.timedQuestions}
              onChange={(e) =>
                updateBranding({ timedQuestions: e.target.checked })
              }
            />
            45s Question Timer
          </label>
        </div>
      </div>

      {/* New Job Form */}
      {showNewJob && (
        <form
          onSubmit={handleCreateJob}
          className="no-print mt-4 grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-2"
        >
          <input
            required
            placeholder="Job Title (e.g. Staff Backend Engineer)"
            value={newJobTitle}
            onChange={(e) => setNewJobTitle(e.target.value)}
            className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
          <input
            required
            placeholder="Required Skills (comma separated)"
            value={newJobSkills}
            onChange={(e) => setNewJobSkills(e.target.value)}
            className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
          <input
            required
            placeholder="Department (e.g. Engineering)"
            value={newJobDept}
            onChange={(e) => setNewJobDept(e.target.value)}
            className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
          <input
            required
            placeholder="Location (e.g. Remote / London)"
            value={newJobLoc}
            onChange={(e) => setNewJobLoc(e.target.value)}
            className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
          <textarea
            required
            rows={3}
            placeholder="Job Description & Responsibilities..."
            value={newJobDesc}
            onChange={(e) => setNewJobDesc(e.target.value)}
            className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm sm:col-span-2"
          />
          <div className="flex justify-end gap-2 sm:col-span-2">
            <button
              type="button"
              onClick={() => setShowNewJob(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
            >
              Publish Job Role ({jobs.length} active)
            </button>
          </div>
        </form>
      )}

      {/* Active Jobs Management */}
      <div className="no-print mt-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
            <Briefcase className="h-3.5 w-3.5" />
            Posted Job Descriptions ({jobs.length})
          </span>
          <span className="text-[11px] text-slate-400">
            Visible to candidates on the Job Board
          </span>
        </div>
        {jobs.length === 0 ? (
          <p className="mt-2 text-xs text-slate-500">
            No job descriptions posted yet. Click &ldquo;Post Job Role&rdquo; to add one.
          </p>
        ) : (
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {jobs.map((j) => (
              <div
                key={j.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-slate-900">
                    {j.title}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {j.department} · {j.location}
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                    {j.description}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteJob(j.id)}
                  title="Remove job description"
                  className="shrink-0 rounded-lg border border-red-200 bg-white p-1.5 text-red-600 transition hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Main Split View: Ranked List + Deep Dive */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Left: Ranked Candidates */}
        <div className="no-print space-y-3 lg:col-span-5">
          <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5" />
                Candidates ({rankedCandidates.length})
              </span>
            </div>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by candidate name or email..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={filterJobId}
                onChange={(e) => setFilterJobId(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
              >
                <option value="all">All Job Roles</option>
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.title}
                  </option>
                ))}
              </select>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
              >
                <option value="all">All Statuses</option>
                <option value="shortlisted">Shortlisted</option>
                <option value="flagged">Flagged / Blocked</option>
                <option value="interviewing">Interviewing</option>
              </select>
            </div>
          </div>

          {rankedCandidates.map((c, idx) => {
            const score = c.evaluation?.overallScore ?? c.parsedCV.matchScore;
            const isSelected = activeCandidate?.id === c.id;
            const jobTitle = jobTitleMap.get(c.jobId) ?? "Archived Role";
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedId(c.id)}
                className={`w-full rounded-2xl border p-4 text-left transition ${
                  isSelected
                    ? "border-slate-900 bg-white shadow-md ring-1 ring-slate-900/5"
                    : "border-slate-200 bg-white/90 hover:border-slate-300"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-slate-400">
                      #{idx + 1} · {c.evaluation?.fitRank ?? "CV Screened"}
                    </div>
                    <div className="mt-0.5 text-base font-bold text-slate-900">
                      {c.candidateName}
                    </div>
                    <div className="text-xs text-slate-500">{c.email}</div>
                    <div className="mt-1.5 inline-block rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                      Interview: {jobTitle}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-extrabold text-slate-900">
                      {score}%
                    </div>
                    {c.status === "flagged" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                        <AlertTriangle className="h-3 w-3" />
                        Flagged
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                        <CheckCircle2 className="h-3 w-3" />
                        {c.status}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right: Candidate Deep-Dive Report */}
        <div className="lg:col-span-7">
          {activeCandidate ? (
            <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <div className="inline-block rounded-md bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
                    Role: {jobTitleMap.get(activeCandidate.jobId) ?? "Archived Role"}
                  </div>
                  <h2 className="mt-1.5 text-2xl font-extrabold text-slate-900">
                    {activeCandidate.candidateName}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {activeCandidate.email} · {activeCandidate.parsedCV.yearsExperience}{" "}
                    yrs exp
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                    {activeCandidate.parsedCV.summary}
                  </p>
                </div>
                <div className="no-print flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyShareLink(activeCandidate.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    {copiedId === activeCandidate.id
                      ? "Link Copied ✓"
                      : "Share Report"}
                  </button>
                  <Link
                    href={`/report/${activeCandidate.id}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    title="Open shareable read-only report"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGdprDelete(activeCandidate.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    GDPR Delete
                  </button>
                </div>
              </div>

              {activeCandidate.parsedCV.cvFlagged && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-900">
                    <AlertTriangle className="h-4 w-4 text-rose-600" />
                    {activeCandidate.parsedCV.isValidCV === false
                      ? "Invalid Document (Not a CV) — Interview Blocked"
                      : `CV vs. Job Description Mismatch (${activeCandidate.parsedCV.matchScore}% Match)`}
                  </div>
                  {activeCandidate.parsedCV.cvFlagReason && (
                    <p className="mt-1.5 text-xs text-rose-900">
                      {activeCandidate.parsedCV.cvFlagReason}
                    </p>
                  )}
                  {activeCandidate.parsedCV.missingRequirements &&
                    activeCandidate.parsedCV.missingRequirements.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {activeCandidate.parsedCV.missingRequirements.map(
                          (req) => (
                            <span
                              key={req}
                              className="rounded-md bg-rose-100 px-2 py-0.5 text-[11px] font-medium text-rose-900"
                            >
                              Missing: {req}
                            </span>
                          )
                        )}
                      </div>
                    )}
                </div>
              )}

              {activeCandidate.evaluation && (
                <>
                  {/* Dual-Agent Consensus */}
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-xl bg-slate-50 p-3.5">
                      <div className="text-xs text-slate-500">
                        Agent A · Skills Audit
                      </div>
                      <div className="mt-1 text-xl font-extrabold text-slate-900">
                        {activeCandidate.evaluation.skillsAuditScore}%
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-blue-600"
                          style={{
                            width: `${activeCandidate.evaluation.skillsAuditScore}%`,
                          }}
                        />
                      </div>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3.5">
                      <div className="text-xs text-slate-500">
                        Agent B · Behavioral
                      </div>
                      <div className="mt-1 text-xl font-extrabold text-slate-900">
                        {activeCandidate.evaluation.behavioralScore}%
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-indigo-600"
                          style={{
                            width: `${activeCandidate.evaluation.behavioralScore}%`,
                          }}
                        />
                      </div>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3.5">
                      <div className="text-xs text-slate-500">Consensus</div>
                      <div className="mt-1 text-sm font-bold text-slate-900">
                        {activeCandidate.evaluation.consensusReached
                          ? "Consensus Reached ✓"
                          : "Divergence Review"}
                      </div>
                      <div className="text-xs text-slate-500">
                        Diff: {activeCandidate.evaluation.consensusDiff}%
                      </div>
                    </div>
                  </div>

                  {/* Discrepancy Fact-Check Alerts */}
                  {activeCandidate.evaluation.discrepancies.length > 0 && (
                    <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-4">
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-900">
                        <ShieldAlert className="h-4 w-4 text-amber-600" />
                        Fact-Check Engine: Discrepancy Detected
                      </div>
                      {activeCandidate.evaluation.discrepancies.map((d, i) => (
                        <div key={i} className="text-xs text-amber-900">
                          <p>
                            <strong>CV Claim:</strong> {d.claim}
                          </p>
                          <p className="mt-0.5">
                            <strong>Interview Statement:</strong>{" "}
                            {d.interviewStatement}
                          </p>
                          <p className="mt-0.5 text-amber-700">
                            {d.explanation}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Executive Summary & Skill Vector */}
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Executive Summary &amp; Skill Vector
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                      {activeCandidate.evaluation.executiveSummary}
                    </p>
                    <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {Object.entries(
                        activeCandidate.evaluation.skillVector
                      ).map(([k, v]) => (
                        <div
                          key={k}
                          className="rounded-xl border border-slate-100 bg-slate-50 p-3"
                        >
                          <div className="text-[11px] capitalize text-slate-500">
                            {k}
                          </div>
                          <div className="text-sm font-extrabold text-slate-900">
                            {v}/10
                          </div>
                          <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-slate-200">
                            <div
                              className="h-full rounded-full bg-emerald-600"
                              style={{ width: `${Math.min(100, v * 10)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Strengths & Weaknesses */}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-3.5">
                      <div className="text-xs font-bold text-emerald-900">
                        Verified Strengths
                      </div>
                      <ul className="mt-1.5 space-y-1 text-xs text-emerald-800">
                        {activeCandidate.evaluation.strengths.map((s, i) => (
                          <li key={i}>• {s}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                      <div className="text-xs font-bold text-slate-800">
                        Gaps &amp; Risks
                      </div>
                      <ul className="mt-1.5 space-y-1 text-xs text-slate-600">
                        {activeCandidate.evaluation.weaknesses.map((w, i) => (
                          <li key={i}>• {w}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </>
              )}

              {/* Proctoring Telemetry */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  Proctoring:{" "}
                  {activeCandidate.proctoring.verifiedAuthentic
                    ? "Verified Authentic"
                    : "Suspicious Activity"}
                </span>
                <span className="text-slate-500">
                  Tab Switches: {activeCandidate.proctoring.tabSwitches} ·
                  Clipboard Blocked:{" "}
                  {activeCandidate.proctoring.clipboardBlockedCount}
                </span>
              </div>

              {/* Live Coding / Case-Study Submission */}
              {activeCandidate.codeSubmission?.code && (
                <div className="rounded-xl border border-slate-200 bg-slate-900 p-4 text-slate-100">
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-blue-300">
                    <Code2 className="h-4 w-4" />
                    Coding / Case-Study Pad (
                    {activeCandidate.codeSubmission.language})
                  </div>
                  <pre className="max-h-48 overflow-auto text-xs leading-relaxed">
                    {activeCandidate.codeSubmission.code}
                  </pre>
                </div>
              )}

              {/* Team Calibration Reviews */}
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs">
                <span className="font-semibold text-slate-700">
                  Team Reviews: {activeCandidate.reviews?.length ?? 0} vote(s)
                </span>
                <Link
                  href={`/report/${activeCandidate.id}`}
                  className="font-semibold text-blue-600 hover:underline"
                >
                  Open Collaborative Review &amp; Vote →
                </Link>
              </div>

              {/* Transcript */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Interview Transcript
                </h3>
                {activeCandidate.transcript.length === 0 ? (
                  <p className="mt-2 rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-xs text-slate-500">
                    No interview conducted (blocked at CV gate).
                  </p>
                ) : (
                  <div className="mt-2 max-h-64 space-y-2.5 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-xs">
                    {activeCandidate.transcript.map((m, i) => (
                      <div key={i}>
                        <span className="font-bold uppercase text-slate-700">
                          {m.role === "ai"
                            ? "AI"
                            : activeCandidate.candidateName}
                          :
                        </span>{" "}
                        <span className="text-slate-600">{m.text}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              No matching candidates found.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
