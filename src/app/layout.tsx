import type { Metadata } from "next";
import Link from "next/link";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
});

export const metadata: Metadata = {
  title: "AspireXRecruiter — AI-Powered Recruitment Platform",
  description:
    "Your shortlist, ready by morning. AspireXRecruiter interviews every applicant, scores them against the role, and returns a ranked shortlist.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={jakarta.variable}>
      <body className="min-h-screen bg-[#fafaf9] font-sans text-[15px] text-[#18181b] antialiased">
        <header className="sticky top-0 z-50 border-b border-stone-200/80 bg-[#fafaf9]/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-900 text-xs font-bold tracking-tight text-white">
                AX
              </div>
              <span className="text-lg font-bold tracking-tight text-zinc-900">
                AspireXRecruiter
              </span>
            </Link>

            <nav className="hidden items-center gap-7 text-sm font-medium text-zinc-600 md:flex">
              <Link href="/#how-it-works" className="transition hover:text-zinc-900">
                How it works
              </Link>
              <Link href="/#features" className="transition hover:text-zinc-900">
                Platform
              </Link>
              <Link href="/candidate" className="transition hover:text-zinc-900">
                Candidate
              </Link>
              <Link href="/recruiter" className="transition hover:text-zinc-900">
                HR Portal
              </Link>
            </nav>

            <div className="flex items-center gap-2.5">
              <Link
                href="/candidate"
                className="rounded-full border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-800 transition hover:bg-stone-50 sm:text-sm"
              >
                Job Board
              </Link>
              <Link
                href="/recruiter"
                className="rounded-full bg-zinc-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800 sm:text-sm"
              >
                Recruiter login
              </Link>
            </div>
          </div>
        </header>

        <main>{children}</main>

        <footer className="mt-24 border-t border-stone-200 bg-white py-12">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-zinc-500 sm:flex-row sm:px-6">
            <p>© 2026 AspireXRecruiter. All rights reserved. · Screen with evidence</p>
            <div className="flex items-center gap-6">
              <Link href="/candidate" className="hover:text-zinc-900">
                Candidate Portal
              </Link>
              <Link href="/recruiter" className="hover:text-zinc-900">
                HR Portal
              </Link>
              <span>GDPR Ready · Gemini AI</span>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
