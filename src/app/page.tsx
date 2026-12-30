import Link from "next/link";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  FileSearch,
  Mic,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";

export default function HomePage() {

  return (
    <div>
      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pb-20 pt-14 sm:px-6 lg:pt-20">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
              Recruitment intelligence
            </div>
            <h1 className="mt-5 text-4xl font-semibold tracking-[-0.03em] text-[#18181b] sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08]">
              Your shortlist, ready by morning.
            </h1>
            <p className="mt-5 text-base leading-[1.65] text-zinc-600 sm:text-[17px]">
              AspireXRecruiter interviews every applicant, scores them against
              the role, and returns a ranked shortlist — so hiring teams only
              meet people worth meeting.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/candidate"
                className="inline-flex items-center gap-2 rounded-full bg-zinc-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-zinc-800"
              >
                Explore Open Jobs &amp; Match CV
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/recruiter"
                className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-6 py-3 text-sm font-semibold text-zinc-800 transition hover:bg-stone-50"
              >
                Open the HR portal
              </Link>
            </div>

            <div className="mt-12 grid grid-cols-3 gap-6 border-t border-stone-200 pt-6">
              <div>
                <div className="text-xl font-semibold text-zinc-900">24/7</div>
                <div className="text-xs text-zinc-500">Interview coverage</div>
              </div>
              <div>
                <div className="text-xl font-semibold text-zinc-900">3 steps</div>
                <div className="text-xs text-zinc-500">To a shortlist</div>
              </div>
              <div>
                <div className="text-xl font-semibold text-zinc-900">1 report</div>
                <div className="text-xs text-zinc-500">For every candidate</div>
              </div>
            </div>
          </div>

          {/* Dynamic Animated AX Emblem Showcase */}
          <div className="relative flex h-[340px] items-center justify-center overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm sm:h-[380px]">
            {/* Subtle radial grid backdrop */}
            <div
              className="pointer-events-none absolute inset-0 opacity-40"
              style={{
                backgroundImage:
                  "radial-gradient(#d6d3d1 1px, transparent 1px)",
                backgroundSize: "20px 20px",
              }}
            />

            {/* Outer rotating orbital ring */}
            <div className="pointer-events-none absolute h-64 w-64 animate-[spin_28s_linear_infinite] rounded-full border border-dashed border-stone-300 sm:h-72 sm:w-72">
              <span className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-zinc-900 shadow-xs" />
              <span className="absolute -bottom-1.5 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-emerald-600" />
            </div>

            {/* Inner counter-rotating orbital ring */}
            <div className="pointer-events-none absolute h-44 w-44 animate-[spin_18s_linear_infinite_reverse] rounded-full border border-stone-200 sm:h-52 sm:w-52">
              <span className="absolute top-1/2 -right-1.5 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-blue-600" />
            </div>

            {/* Soft breathing halo */}
            <div className="pointer-events-none absolute h-36 w-36 animate-pulse rounded-full bg-zinc-900/5 blur-xl" />

            {/* Centerpiece AX Logo */}
            <div className="relative z-10 flex flex-col items-center">
              <div className="group flex h-28 w-28 items-center justify-center rounded-3xl border border-zinc-800 bg-gradient-to-br from-zinc-900 via-zinc-800 to-zinc-950 shadow-xl transition-transform duration-500 hover:scale-105 sm:h-32 sm:w-32">
                <svg
                  viewBox="0 0 120 80"
                  className="h-14 w-20 sm:h-16 sm:w-24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-label="AspireXRecruiter AX Logo"
                >
                  {/* Stylized A */}
                  <path
                    d="M16 66L36 14H46L66 66H55L50.5 53H31.5L27 66H16ZM34.5 44H47.5L41 25.5L34.5 44Z"
                    fill="white"
                  />
                  {/* Dynamic X with accent stroke */}
                  <path
                    d="M68 14L84.5 38.5L67 66H78.5L90 47L101.5 66H113L95.5 38.5L112 14H100.5L90 30.5L79.5 14H68Z"
                    fill="#38bdf8"
                  />
                </svg>
              </div>
              <div className="mt-4 text-center">
                <div className="text-sm font-semibold tracking-tight text-zinc-900">
                  AspireXRecruiter
                </div>
                <div className="mt-0.5 flex items-center justify-center gap-1.5 text-[11px] font-medium text-zinc-500">
                  <span className="h-1.5 w-1.5 animate-ping rounded-full bg-emerald-500" />
                  Autonomous AI Talent Engine
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section
        id="how-it-works"
        className="border-y border-stone-200 bg-white py-20"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <div className="text-xs font-semibold uppercase tracking-widest text-zinc-500">
              How it works
            </div>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-zinc-900">
              From job posting to shortlist in three steps
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                step: "Step 01",
                title: "Post Your Job",
                desc: "HR publishes roles and required skills, while candidates upload their CV to instantly see which roles they match best.",
                icon: FileSearch,
              },
              {
                step: "Step 02",
                title: "AI Interviews",
                desc: "Valid CVs enter a 7-question voice or text interview with live coding/case-study evaluation and anti-cheat proctoring.",
                icon: Mic,
              },
              {
                step: "Step 03",
                title: "Review Shortlist",
                desc: "Dual-agent consensus scoring, discrepancy alerts, Slack notifications, and shareable team reports.",
                icon: Users,
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-stone-200 bg-[#fafaf9] p-6"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    {item.step}
                  </span>
                  <item.icon className="h-5 w-5 text-zinc-700" />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-zinc-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Platform Features */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="max-w-2xl">
          <div className="text-xs font-semibold uppercase tracking-widest text-zinc-500">
            The platform
          </div>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-zinc-900">
            Everything required to screen with confidence
          </h2>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              title: "Smart CV-to-Job Matcher",
              desc: "Candidates upload their CV once to see ranked match scores across all open roles before applying.",
              icon: FileSearch,
            },
            {
              title: "Voice, Chat & Coding Pad",
              desc: "Supports live speech-to-text voice interviews, text chat, and an embedded code/case-study sandbox.",
              icon: Bot,
            },
            {
              title: "Dual-Agent Consensus",
              desc: "Skills Auditor and Behavioral Auditor score each transcript independently for bias-free consensus.",
              icon: CheckCircle2,
            },
            {
              title: "Discrepancy & Non-CV Gate",
              desc: "Blocks non-CV uploads automatically and flags contradictions between CV claims and interview answers.",
              icon: ShieldAlert,
            },
            {
              title: "Anti-Cheat Proctoring",
              desc: "Tracks focus/tab switches, blocks clipboard pasting, and enforces optional 45-second question timers.",
              icon: ShieldCheck,
            },
            {
              title: "Slack Alerts & Shareable Reports",
              desc: "Fires automated Slack/Email alerts for top candidates and generates shareable team calibration reports.",
              icon: Users,
            },
          ].map((feat) => (
            <div
              key={feat.title}
              className="rounded-2xl border border-stone-200 bg-white p-6"
            >
              <feat.icon className="h-5 w-5 text-zinc-800" />
              <h3 className="mt-3 text-base font-semibold text-zinc-900">
                {feat.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">
                {feat.desc}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
