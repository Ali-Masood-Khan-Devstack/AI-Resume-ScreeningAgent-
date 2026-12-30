"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Lock, ShieldCheck, Sparkles } from "lucide-react";
import { setSession } from "@/lib/auth";

export default function RecruiterLoginPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"signin" | "signup">("signin");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSession({
      role: "recruiter",
      name: name.trim() || email.split("@")[0] || "HR Manager",
      email: email.trim(),
      provider: "email",
    });
    router.push("/recruiter");
  }

  function handleQuickDemo() {
    setSession({
      role: "recruiter",
      name: "Sarah Chen (VP Engineering)",
      email: "sarah@techstart.io",
      provider: "demo",
    });
    router.push("/recruiter");
  }

  function handleGoogle() {
    setSession({
      role: "recruiter",
      name: "HR Google Account",
      email: "talent@techstart.io",
      provider: "google",
    });
    router.push("/recruiter");
  }

  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:items-center">
      <div className="rounded-3xl bg-slate-900 p-8 text-white shadow-xl">
        <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold">
          <Sparkles className="h-3.5 w-3.5 text-blue-400" />
          Hiring Portal
        </div>
        <h1 className="mt-5 text-3xl font-extrabold tracking-tight">
          Your shortlist, ready by morning.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          Sign in to post roles, configure white-label interviews, review
          dual-agent consensus scores, and manage Slack/Email shortlist alerts.
        </p>
        <ul className="mt-6 space-y-2.5 text-xs text-slate-200">
          <li className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            AI-matched applicants &amp; non-CV gatekeeper
          </li>
          <li className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            Dual-agent consensus &amp; fact-check alerts
          </li>
          <li className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            Shareable reports &amp; team calibration votes
          </li>
        </ul>
      </div>

      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900">
            {mode === "signin" ? "Recruiter Sign In" : "Create HR Account"}
          </h2>
          <Lock className="h-4 w-4 text-slate-400" />
        </div>

        <button
          type="button"
          onClick={handleQuickDemo}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-blue-700"
        >
          1-Click Demo HR Sign-In (Instant Access)
          <ArrowRight className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={handleGoogle}
          className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          Continue with Google
        </button>

        <div className="my-5 flex items-center gap-3 text-[11px] text-slate-400">
          <div className="h-px flex-1 bg-slate-200" />
          <span>OR WORK EMAIL</span>
          <div className="h-px flex-1 bg-slate-200" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === "signup" && (
            <input
              type="text"
              required
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          )}
          <input
            type="email"
            required
            placeholder="Work Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
          />
          <input
            type="password"
            required
            minLength={6}
            placeholder="Password (min 6 chars)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
          />
          <button
            type="submit"
            className="w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            {mode === "signin" ? "Sign in to HR Portal" : "Create HR Account"}
          </button>
        </form>

        <div className="mt-5 flex items-center justify-between text-xs text-slate-500">
          <button
            type="button"
            onClick={() =>
              setMode((m) => (m === "signin" ? "signup" : "signin"))
            }
            className="font-semibold text-blue-600 hover:underline"
          >
            {mode === "signin" ? "Create HR account" : "Back to sign in"}
          </button>
          <Link href="/login/candidate" className="hover:text-slate-800">
            Candidate sign in →
          </Link>
        </div>
      </div>
    </div>
  );
}
