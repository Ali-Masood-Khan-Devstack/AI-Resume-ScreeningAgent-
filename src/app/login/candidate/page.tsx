"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Mic, Sparkles } from "lucide-react";
import { setSession } from "@/lib/auth";

export default function CandidateLoginPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"signin" | "signup">("signin");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSession({
      role: "candidate",
      name: name.trim() || email.split("@")[0] || "Candidate",
      email: email.trim(),
      provider: "email",
    });
    router.push("/candidate");
  }

  function handleQuickDemo() {
    setSession({
      role: "candidate",
      name: "Jordan Taylor",
      email: "jordan.taylor@example.com",
      provider: "demo",
    });
    router.push("/candidate");
  }

  function handleGoogle() {
    setSession({
      role: "candidate",
      name: "Candidate Google User",
      email: "candidate@gmail.com",
      provider: "google",
    });
    router.push("/candidate");
  }

  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:items-center">
      <div className="rounded-3xl bg-blue-700 p-8 text-white shadow-xl">
        <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
          <Sparkles className="h-3.5 w-3.5" />
          Candidate Portal
        </div>
        <h1 className="mt-5 text-3xl font-extrabold tracking-tight">
          Prepared before the first real interview.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-blue-100">
          Browse open roles, upload your CV, and complete voice or text AI
          interviews with instant skill feedback.
        </p>
        <div className="mt-6 flex items-center gap-2 text-xs text-blue-100">
          <Mic className="h-4 w-4" />
          Supports Live Voice Transcription, Text Chat &amp; Coding Sandbox
        </div>
      </div>

      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <h2 className="text-xl font-bold text-slate-900">
          {mode === "signin"
            ? "Candidate Sign In"
            : "Create Candidate Account"}
        </h2>

        <button
          type="button"
          onClick={handleQuickDemo}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800"
        >
          1-Click Demo Candidate Sign-In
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
          <span>OR EMAIL</span>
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
            placeholder="Email Address"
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
            className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            {mode === "signin" ? "Continue to Job Board" : "Create Account"}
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
            {mode === "signin" ? "Create account" : "Back to sign in"}
          </button>
          <Link href="/login/recruiter" className="hover:text-slate-800">
            Recruiter sign in →
          </Link>
        </div>
      </div>
    </div>
  );
}
