# AspireXRecruiter
 Deployed live on Vercel: [airecruitx-three.vercel.app](https://airecruitx-three.vercel.app)

 [![Architecture diagram](https://gitdiagram.com/diagram-badge.svg)](https://gitdiagram.com/ali-masood-khan-devstack/ai-resume-screeningagent-?utm_source=readme&utm_medium=badge)

**Your shortlist, ready by morning.**

AspireXRecruiter is an autonomous AI recruitment and resume-screening platform built with **Next.js 15**, **React 19**, **Google Gemini**, and **Neon Serverless PostgreSQL**. Candidates match their CVs against open roles and complete proctored voice, chat, and live-coding interviews; hiring teams receive consensus-scored shortlists, fact-check discrepancy alerts, and shareable calibration reports.

---

## Key Features

### Candidate Portal (`/candidate`)
- **Smart Career Matcher (`POST /api/match-jobs`)** — Upload a CV (`PDF`, `DOCX`, `DOC`, `TXT`) or paste resume text once to score and rank fit across every open role (`Best Match`, `Strong Fit`, `Partial Fit`, `Low Fit`) with matching and missing skills.
- **CV Gatekeeper & 7-Question Planner (`POST /api/parse-cv`)** — Extracts structured claims, career history, skills, and a tailored 7-question interview plan. Automatically blocks non-CV uploads (`422`) and flags mismatched profiles (`cvFlagged`).
- **Multi-Modal AI Interview (`POST /api/interview/turn`)**
  - **Voice Interview**: Live browser speech-to-text transcription (`SpeechRecognition`) paired with spoken AI questions (`speechSynthesis`) and mute toggle.
  - **Text Chat**: Typed Q&A with context-aware probing follow-ups when answers are vague or contradict CV claims.
  - **Live Coding / Case-Study Sandbox**: Embedded editor supporting TypeScript/JS, Python, SQL, and System Design notes evaluated alongside the transcript.
- **Anti-Cheat Proctoring**: Tracks tab/focus switches, blocks clipboard pasting, counts blocked events, and enforces an optional 45-second per-question countdown timer.

### Evaluation & Alerting (`POST /api/interview/evaluate`)
- **Dual-Agent Consensus Engine**:
  - **Agent A (Skills Auditor)** evaluates technical depth, code/case-study quality, and role alignment.
  - **Agent B (Behavioral Auditor)** evaluates communication, ownership, and leadership signals.
  - Computes `overallScore`, `consensusDiff`, `consensusReached` (`<= 6%`), `fitRank`, and a 4-axis `skillVector`.
- **Fact-Check Discrepancy Detector**: Compares explicit CV claims against interview statements and flags contradictions (`high` / `medium` / `low` severity).
- **Automated Slack & Email Alerts**: Dispatches Slack incoming webhook notifications (when configured) and logs high-score or red-flag alerts.

### HR Talent Portal & Collaboration (`/recruiter`, `/report/[id]`)
- **Ranked Shortlist Dashboard**: KPI strip, job/status filters, search, full interview transcripts, proctoring telemetry, CSV export, print-to-PDF, and GDPR candidate deletion.
- **Job Role Management**: Create and delete open roles with required skills (`GET/PATCH/DELETE /api/state`).
- **White-Label Customization**: Configurable company name, accent color swatches, proctoring toggle, and question timer toggle.
- **Shareable Team Calibration Reports (`/report/[id]`)**: Read-only candidate scorecards with collaborative hiring team votes (`Strong Yes`, `Yes`, `No / Hold`) via `POST /api/reviews`.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Framework** | Next.js 15 (App Router), React 19, TypeScript |
| **Styling** | Tailwind CSS v4, Lucide React (`lucide-react`) |
| **AI Engine** | Google Gemini API (`gemini-3.5-flash-lite` default, multimodal inline PDF support) |
| **Database** | Neon Serverless PostgreSQL (`@neondatabase/serverless`) |
| **Document Parsing** | `mammoth` (DOCX), Gemini inline PDF parsing, TXT/DOC extraction |
| **Voice** | Web Speech API (`SpeechRecognition` & `speechSynthesis`) |
| **Hosting** | Vercel (Fluid Compute / Serverless Functions) |

---

## Project Structure

```text
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── interview/
│   │   │   │   ├── evaluate/route.ts   # Dual-agent scoring, discrepancy check & Slack/email alerts
│   │   │   │   └── turn/route.ts       # 7-turn adaptive interview loop & follow-up probing
│   │   │   ├── match-jobs/route.ts     # Smart CV-to-all-open-jobs matcher & non-CV gate
│   │   │   ├── parse-cv/route.ts       # CV extraction, mismatch flagging & interview plan
│   │   │   ├── reviews/route.ts        # Hiring team calibration votes & notes
│   │   │   └── state/route.ts          # Jobs, candidates, alerts, branding & GDPR delete
│   │   ├── candidate/page.tsx          # Job board, CV matcher, voice/chat/code interview UI
│   │   ├── login/
│   │   │   ├── candidate/page.tsx      # Candidate sign-in (Demo / Google / Email)
│   │   │   └── recruiter/page.tsx      # Recruiter sign-in (Demo / Google / Email)
│   │   ├── recruiter/page.tsx          # HR dashboard, KPIs, alerts, white-labeling & CSV export
│   │   ├── report/[id]/page.tsx        # Shareable candidate scorecard & team calibration
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx                    # Landing page
│   └── lib/
│       ├── auth.ts                     # Client session helpers
│       ├── gemini.ts                   # Gemini REST wrapper with JSON fence stripping
│       ├── storage.ts                  # Serverless-safe upload helper & storage metadata
│       └── store.ts                    # Neon PostgreSQL persistence, auto-schema & seed data
├── supabase/schema.sql                 # Reference PostgreSQL schema
├── .env.example
├── next.config.ts
└── package.json
```

---

## Environment Variables

Copy `.env.example` to `.env.local` and configure:

| Variable | Required | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | Yes | Google Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey) |
| `GEMINI_MODEL` | No | Optional model override (defaults to `gemini-3.5-flash-lite`) |
| `DATABASE_URL` | Yes | Neon or PostgreSQL connection string |

---

## Local Development

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env.local
# Add your GEMINI_API_KEY and DATABASE_URL to .env.local

# 3. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in Chrome or Edge (recommended for Web Speech API voice interviews).

To verify a production build locally:

```bash
npx tsc --noEmit
npm run build
```

---

## Deployment on Vercel

1. **Provision Database**: Connect **Neon Postgres** via the Vercel Marketplace (sets `DATABASE_URL` automatically; schema tables and initial seed records are created automatically on first request).
2. **Set Secrets**: Add `GEMINI_API_KEY` in Vercel Project Settings → Environment Variables.
3. **Deploy**:

```bash
npx vercel --prod
```

> **Note:** Uploaded CV files are capped at **3 MB** client-side to ensure base64 JSON payloads remain under Vercel's 4.5 MB serverless function request body limit.

---

## Notes

- Login pages (`/login/candidate`, `/login/recruiter`) use lightweight client-side demo/session storage (`localStorage`) for rapid evaluation; wire an OAuth/JWT provider (such as Clerk or Auth.js) before enforcing strict multi-tenant access control.
- Deployed live on Vercel: [airecruitx-three.vercel.app](https://airecruitx-three.vercel.app)



