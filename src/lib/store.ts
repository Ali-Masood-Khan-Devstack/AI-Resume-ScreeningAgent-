import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

export interface WhiteLabelConfig {
  companyName: string;
  interviewerName: string;
  accentColor: string;
  timedQuestions: boolean;
  proctoringEnabled: boolean;
}

export interface AlertSettings {
  slackWebhookUrl: string;
  notificationEmail: string;
  minScoreThreshold: number;
}

export interface AlertLog {
  id: string;
  candidateId: string;
  candidateName: string;
  jobTitle: string;
  channel: "slack" | "email" | "in-app";
  triggerReason: string;
  summary: string;
  delivered: boolean;
  createdAt: string;
}

export interface TeamReview {
  id: string;
  authorName: string;
  authorRole: string;
  vote: "strong_yes" | "yes" | "no";
  comment: string;
  createdAt: string;
}

export interface CodeSubmission {
  language: string;
  code: string;
  updatedAt: string;
}

export interface JobRole {
  id: string;
  title: string;
  department: string;
  location: string;
  description: string;
  requiredSkills: string[];
  createdAt: string;
}

export interface ParsedCV {
  candidateName: string;
  email: string;
  yearsExperience: number;
  summary: string;
  skills: string[];
  pastExperiences?: string[];
  interviewPlan?: string[];
  claims: Array<{ topic: string; claim: string }>;
  matchScore: number;
  matchRationale: string;
  cvFlagged?: boolean;
  cvFlagReason?: string;
  missingRequirements?: string[];
  isValidCV?: boolean;
  invalidDocumentReason?: string;
}

export interface InterviewMessage {
  role: "ai" | "candidate";
  text: string;
  isFollowUp?: boolean;
  timestamp: string;
}

export interface DiscrepancyFlag {
  claim: string;
  interviewStatement: string;
  severity: "high" | "medium" | "low";
  explanation: string;
}

export interface EvaluationReport {
  overallScore: number;
  skillsAuditScore: number;
  behavioralScore: number;
  consensusReached: boolean;
  consensusDiff: number;
  fitRank: "Elite Fit" | "Strong Fit" | "Review Required" | "Not Recommended";
  skillVector: {
    communication: number;
    technicalDepth: number;
    leadership: number;
    problemSolving: number;
  };
  strengths: string[];
  weaknesses: string[];
  discrepancies: DiscrepancyFlag[];
  executiveSummary: string;
}

export interface ProctoringMetrics {
  tabSwitches: number;
  clipboardBlockedCount: number;
  avgResponseSeconds: number;
  verifiedAuthentic: boolean;
}

export interface CandidateSubmission {
  id: string;
  jobId: string;
  candidateName: string;
  email: string;
  cvText: string;
  cvFileName?: string;
  parsedCV: ParsedCV;
  transcript: InterviewMessage[];
  codeSubmission?: CodeSubmission;
  proctoring: ProctoringMetrics;
  evaluation?: EvaluationReport;
  reviews?: TeamReview[];
  status: "cv_screened" | "interviewing" | "shortlisted" | "flagged";
  createdAt: string;
}

export interface Database {
  branding: WhiteLabelConfig;
  alertSettings: AlertSettings;
  alerts: AlertLog[];
  jobs: JobRole[];
  candidates: CandidateSubmission[];
}

const SEED_DATA: Database = {
  branding: {
    companyName: "TechStart Solutions",
    interviewerName: "Aria (AI Talent Partner)",
    accentColor: "#2563eb",
    timedQuestions: true,
    proctoringEnabled: true,
  },
  alertSettings: {
    slackWebhookUrl: "",
    notificationEmail: "hiring@techstart.io",
    minScoreThreshold: 85,
  },
  alerts: [
    {
      id: "alert-seed-1",
      candidateId: "cand-jane-doe",
      candidateName: "Jane Doe",
      jobTitle: "Senior Platform Engineer",
      channel: "email",
      triggerReason: "Score 95% >= 85% threshold",
      summary:
        "Elite Fit (95%) — Consensus reached (Diff 2%). Ready for final human interview.",
      delivered: true,
      createdAt: "2026-12-19T14:05:10.000Z",
    },
    {
      id: "alert-seed-2",
      candidateId: "cand-alex-smith",
      candidateName: "Alex Smith",
      jobTitle: "Senior Platform Engineer",
      channel: "email",
      triggerReason: "Red Flag: CV vs Interview Discrepancy",
      summary:
        "Flagged for review — CV claimed prod Kubernetes leadership, interview contradicted.",
      delivered: true,
      createdAt: "2026-12-19T15:05:10.000Z",
    },
  ],
  jobs: [
    {
      id: "job-senior-platform",
      title: "Senior Platform Engineer",
      department: "Infrastructure & Cloud",
      location: "London, UK (Hybrid)",
      description:
        "Design and scale distributed backend services for 10M+ users using Kubernetes, Go/TypeScript, PostgreSQL, and AWS. Lead production incident response and mentor mid-level engineers.",
      requiredSkills: [
        "Kubernetes",
        "AWS",
        "Distributed Systems",
        "PostgreSQL",
        "Go or TypeScript",
        "CI/CD",
      ],
      createdAt: "2026-12-18T09:00:00.000Z",
    },
    {
      id: "job-fullstack-ai",
      title: "Full-Stack AI Engineer",
      department: "Product Engineering",
      location: "Remote",
      description:
        "Build customer-facing AI workflows with Next.js, TypeScript, Tailwind CSS, and LLM evaluation pipelines. Own features from prompt design to production telemetry.",
      requiredSkills: [
        "Next.js",
        "TypeScript",
        "LLM APIs",
        "React",
        "SQL",
        "System Design",
      ],
      createdAt: "2026-12-19T10:00:00.000Z",
    },
  ],
  candidates: [
    {
      id: "cand-jane-doe",
      jobId: "job-senior-platform",
      candidateName: "Jane Doe",
      email: "jane.doe@example.com",
      cvText:
        "Jane Doe - Senior Staff Engineer (6 years). Led multi-region Kubernetes clusters on AWS EKS serving 12M MAU. Built Go microservices, sharded PostgreSQL databases, and reduced p99 latency by 42%.",
      parsedCV: {
        isValidCV: true,
        candidateName: "Jane Doe",
        email: "jane.doe@example.com",
        yearsExperience: 6,
        summary:
          "Staff-level infrastructure engineer with deep AWS EKS, Go, and high-scale PostgreSQL experience.",
        skills: ["Kubernetes", "AWS", "Go", "PostgreSQL", "Distributed Systems"],
        claims: [
          {
            topic: "Kubernetes",
            claim: "Led multi-region Kubernetes clusters on AWS EKS serving 12M MAU",
          },
          {
            topic: "Database Scaling",
            claim: "Sharded PostgreSQL databases and reduced p99 latency by 42%",
          },
        ],
        matchScore: 95,
        matchRationale:
          "Strong alignment with all core platform requirements and proven 10M+ user scale.",
      },
      transcript: [
        {
          role: "ai",
          text: "Walk me through how you scaled PostgreSQL and handled eventual consistency when your service crossed 10M users.",
          timestamp: "2026-12-19T14:00:00.000Z",
        },
        {
          role: "candidate",
          text: "We partitioned hot tenant tables by org_id using Citus, added read replicas for analytics queries, and used an outbox pattern with Kafka so cache invalidations stayed eventually consistent within 200ms.",
          timestamp: "2026-12-19T14:01:30.000Z",
        },
        {
          role: "ai",
          text: "Smart Follow-up: What happened during your trickiest EKS node-drain or pod-eviction incident in production?",
          isFollowUp: true,
          timestamp: "2026-12-19T14:01:40.000Z",
        },
        {
          role: "candidate",
          text: "We hit a PodDisruptionBudget deadlock during an EKS 1.28 upgrade. We fixed it by tuning maxUnavailable, separating stateful sets onto dedicated node groups, and adding pre-upgrade dry-run checks in CI.",
          timestamp: "2026-12-19T14:03:00.000Z",
        },
      ],
      proctoring: {
        tabSwitches: 0,
        clipboardBlockedCount: 0,
        avgResponseSeconds: 48,
        verifiedAuthentic: true,
      },
      evaluation: {
        overallScore: 95,
        skillsAuditScore: 96,
        behavioralScore: 94,
        consensusReached: true,
        consensusDiff: 2,
        fitRank: "Elite Fit",
        skillVector: {
          communication: 9.2,
          technicalDepth: 9.6,
          leadership: 8.8,
          problemSolving: 9.5,
        },
        strengths: [
          "Concrete production depth with Citus sharding and outbox pattern",
          "Verified hands-on EKS upgrade troubleshooting experience",
          "Concise, structured communication under timed conditions",
        ],
        weaknesses: ["Limited mention of multi-team cost FinOps governance"],
        discrepancies: [],
        executiveSummary:
          "Top-tier platform candidate. Both Skills and Behavioral agents converged within 2% with zero resume discrepancies and clean proctoring.",
      },
      reviews: [
        {
          id: "rev-seed-1",
          authorName: "Sarah Chen",
          authorRole: "VP Engineering",
          vote: "strong_yes",
          comment:
            "Outbox pattern + Citus partitioning answer is spot-on. Fast-track to final system design.",
          createdAt: "2026-12-19T16:10:00.000Z",
        },
      ],
      status: "shortlisted",
      createdAt: "2026-12-19T14:05:00.000Z",
    },
    {
      id: "cand-alex-smith",
      jobId: "job-senior-platform",
      candidateName: "Alex Smith",
      email: "alex.smith@example.com",
      cvText:
        "Alex Smith - Cloud Engineer (4 years). AWS Kubernetes — Led deployments in prod for high-traffic APIs. Built CI/CD pipelines with GitHub Actions and Docker.",
      parsedCV: {
        isValidCV: true,
        candidateName: "Alex Smith",
        email: "alex.smith@example.com",
        yearsExperience: 4,
        summary:
          "Cloud engineer listing production AWS Kubernetes and Docker CI/CD.",
        skills: ["AWS", "Kubernetes", "Docker", "GitHub Actions"],
        claims: [
          {
            topic: "AWS Kubernetes",
            claim: "Led deployments in prod for high-traffic APIs on Kubernetes",
          },
        ],
        matchScore: 81,
        matchRationale: "Matches AWS, Kubernetes, and CI/CD keywords.",
      },
      transcript: [
        {
          role: "ai",
          text: "Your CV mentions leading production Kubernetes deployments on AWS. How did you structure your Helm charts and readiness probes?",
          timestamp: "2026-12-19T15:00:00.000Z",
        },
        {
          role: "candidate",
          text: "To be honest, I mostly worked with Docker Compose on EC2 instances. I never actually deployed Kubernetes in production myself—another team managed the cluster.",
          timestamp: "2026-12-19T15:01:15.000Z",
        },
      ],
      proctoring: {
        tabSwitches: 2,
        clipboardBlockedCount: 1,
        avgResponseSeconds: 36,
        verifiedAuthentic: false,
      },
      evaluation: {
        overallScore: 54,
        skillsAuditScore: 48,
        behavioralScore: 60,
        consensusReached: false,
        consensusDiff: 12,
        fitRank: "Review Required",
        skillVector: {
          communication: 7.0,
          technicalDepth: 4.8,
          leadership: 5.5,
          problemSolving: 6.2,
        },
        strengths: ["Honest when probed directly during the follow-up"],
        weaknesses: [
          "Lacks hands-on production Kubernetes experience",
          "2 tab switches and 1 clipboard paste attempt during session",
        ],
        discrepancies: [
          {
            claim:
              "AWS Kubernetes — Led deployments in prod for high-traffic APIs",
            interviewStatement:
              "Never actually deployed Kubernetes in production myself—another team managed the cluster.",
            severity: "high",
            explanation:
              "Direct contradiction between CV ownership claim and interview response.",
          },
        ],
        executiveSummary:
          "Flagged by Fact-Check Engine: CV claims production Kubernetes leadership, but candidate admitted no hands-on K8s deployment experience.",
      },
      reviews: [],
      status: "flagged",
      createdAt: "2026-12-19T15:05:00.000Z",
    },
  ],
};

type Sql = NeonQueryFunction<false, false>;

const g = globalThis as {
  __mvp_sql?: Sql;
  __mvp_ready?: Promise<void> | null;
};

function getSql(): Sql {
  if (!g.__mvp_sql) {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new Error("DATABASE_URL environment variable is not set");
    }
    g.__mvp_sql = neon(url);
  }
  return g.__mvp_sql;
}

async function initSchemaAndSeed(sql: Sql): Promise<void> {
  await sql.transaction([
    sql`
      CREATE TABLE IF NOT EXISTS mvp_config (
        id INTEGER PRIMARY KEY,
        branding JSONB NOT NULL,
        alert_settings JSONB NOT NULL
      )
    `,
    sql`
      CREATE TABLE IF NOT EXISTS mvp_jobs (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        department TEXT NOT NULL,
        location TEXT NOT NULL,
        description TEXT NOT NULL,
        required_skills JSONB NOT NULL DEFAULT '[]'::jsonb,
        created_at TEXT NOT NULL
      )
    `,
    sql`
      CREATE TABLE IF NOT EXISTS mvp_candidates (
        id TEXT PRIMARY KEY,
        job_id TEXT NOT NULL,
        candidate_name TEXT NOT NULL,
        email TEXT NOT NULL,
        cv_text TEXT NOT NULL,
        cv_file_name TEXT,
        parsed_cv JSONB NOT NULL,
        transcript JSONB NOT NULL DEFAULT '[]'::jsonb,
        code_submission JSONB,
        proctoring JSONB NOT NULL,
        evaluation JSONB,
        reviews JSONB NOT NULL DEFAULT '[]'::jsonb,
        status TEXT NOT NULL,
        created_at TEXT NOT NULL
      )
    `,
    sql`
      CREATE TABLE IF NOT EXISTS mvp_alerts (
        id TEXT PRIMARY KEY,
        candidate_id TEXT NOT NULL,
        candidate_name TEXT NOT NULL,
        job_title TEXT NOT NULL,
        channel TEXT NOT NULL,
        trigger_reason TEXT NOT NULL,
        summary TEXT NOT NULL,
        delivered BOOLEAN NOT NULL DEFAULT TRUE,
        created_at TEXT NOT NULL
      )
    `,
  ]);

  const existing = await sql`SELECT id FROM mvp_config WHERE id = 1`;
  if (existing.length === 0) {
    await sql.transaction([
      sql`
        INSERT INTO mvp_config (id, branding, alert_settings)
        VALUES (1, ${JSON.stringify(SEED_DATA.branding)}::jsonb, ${JSON.stringify(SEED_DATA.alertSettings)}::jsonb)
        ON CONFLICT (id) DO NOTHING
      `,
      ...SEED_DATA.jobs.map(
        (j) => sql`
          INSERT INTO mvp_jobs (id, title, department, location, description, required_skills, created_at)
          VALUES (${j.id}, ${j.title}, ${j.department}, ${j.location}, ${j.description}, ${JSON.stringify(j.requiredSkills)}::jsonb, ${j.createdAt})
          ON CONFLICT (id) DO NOTHING
        `
      ),
      ...SEED_DATA.candidates.map(
        (c) => sql`
          INSERT INTO mvp_candidates (
            id, job_id, candidate_name, email, cv_text, cv_file_name, parsed_cv,
            transcript, code_submission, proctoring, evaluation, reviews, status, created_at
          )
          VALUES (
            ${c.id}, ${c.jobId}, ${c.candidateName}, ${c.email}, ${c.cvText}, ${c.cvFileName ?? null},
            ${JSON.stringify(c.parsedCV)}::jsonb, ${JSON.stringify(c.transcript)}::jsonb,
            ${c.codeSubmission ? JSON.stringify(c.codeSubmission) : null}::jsonb,
            ${JSON.stringify(c.proctoring)}::jsonb,
            ${c.evaluation ? JSON.stringify(c.evaluation) : null}::jsonb,
            ${JSON.stringify(c.reviews ?? [])}::jsonb, ${c.status}, ${c.createdAt}
          )
          ON CONFLICT (id) DO NOTHING
        `
      ),
      ...SEED_DATA.alerts.map(
        (a) => sql`
          INSERT INTO mvp_alerts (id, candidate_id, candidate_name, job_title, channel, trigger_reason, summary, delivered, created_at)
          VALUES (${a.id}, ${a.candidateId}, ${a.candidateName}, ${a.jobTitle}, ${a.channel}, ${a.triggerReason}, ${a.summary}, ${a.delivered}, ${a.createdAt})
          ON CONFLICT (id) DO NOTHING
        `
      ),
    ]);
  }
}

async function db(): Promise<Sql> {
  const sql = getSql();
  if (!g.__mvp_ready) {
    g.__mvp_ready = initSchemaAndSeed(sql).catch((err) => {
      g.__mvp_ready = null;
      throw err;
    });
  }
  await g.__mvp_ready;
  return sql;
}

function mapJob(r: Record<string, unknown>): JobRole {
  return {
    id: String(r.id),
    title: String(r.title),
    department: String(r.department),
    location: String(r.location),
    description: String(r.description),
    requiredSkills: (r.required_skills as string[]) ?? [],
    createdAt: String(r.created_at),
  };
}

function mapCandidate(r: Record<string, unknown>): CandidateSubmission {
  return {
    id: String(r.id),
    jobId: String(r.job_id),
    candidateName: String(r.candidate_name),
    email: String(r.email),
    cvText: String(r.cv_text),
    cvFileName: r.cv_file_name ? String(r.cv_file_name) : undefined,
    parsedCV: r.parsed_cv as ParsedCV,
    transcript: (r.transcript as InterviewMessage[]) ?? [],
    codeSubmission: (r.code_submission as CodeSubmission | null) ?? undefined,
    proctoring: r.proctoring as ProctoringMetrics,
    evaluation: (r.evaluation as EvaluationReport | null) ?? undefined,
    reviews: (r.reviews as TeamReview[]) ?? [],
    status: r.status as CandidateSubmission["status"],
    createdAt: String(r.created_at),
  };
}

function mapAlert(r: Record<string, unknown>): AlertLog {
  return {
    id: String(r.id),
    candidateId: String(r.candidate_id),
    candidateName: String(r.candidate_name),
    jobTitle: String(r.job_title),
    channel: r.channel as AlertLog["channel"],
    triggerReason: String(r.trigger_reason),
    summary: String(r.summary),
    delivered: Boolean(r.delivered),
    createdAt: String(r.created_at),
  };
}

export async function readDb(): Promise<Database> {
  const sql = await db();
  const [configRows, jobRows, candidateRows, alertRows] = await Promise.all([
    sql`SELECT branding, alert_settings FROM mvp_config WHERE id = 1`,
    sql`SELECT * FROM mvp_jobs ORDER BY created_at DESC`,
    sql`SELECT * FROM mvp_candidates ORDER BY created_at DESC`,
    sql`SELECT * FROM mvp_alerts ORDER BY created_at DESC`,
  ]);

  const cfg = configRows[0] as
    | { branding: WhiteLabelConfig; alert_settings: AlertSettings }
    | undefined;

  return {
    branding: cfg?.branding ?? SEED_DATA.branding,
    alertSettings: cfg?.alert_settings ?? SEED_DATA.alertSettings,
    jobs: jobRows.map(mapJob),
    candidates: candidateRows.map(mapCandidate),
    alerts: alertRows.map(mapAlert),
  };
}

export async function updateConfig(patch: {
  branding?: Partial<WhiteLabelConfig>;
  alertSettings?: Partial<AlertSettings>;
}): Promise<void> {
  const sql = await db();
  const [row] = (await sql`
    SELECT branding, alert_settings FROM mvp_config WHERE id = 1
  `) as { branding: WhiteLabelConfig; alert_settings: AlertSettings }[];

  const nextBranding = patch.branding
    ? { ...(row?.branding ?? SEED_DATA.branding), ...patch.branding }
    : row?.branding ?? SEED_DATA.branding;
  const nextAlerts = patch.alertSettings
    ? { ...(row?.alert_settings ?? SEED_DATA.alertSettings), ...patch.alertSettings }
    : row?.alert_settings ?? SEED_DATA.alertSettings;

  await sql`
    UPDATE mvp_config
    SET branding = ${JSON.stringify(nextBranding)}::jsonb,
        alert_settings = ${JSON.stringify(nextAlerts)}::jsonb
    WHERE id = 1
  `;
}

export async function getConfig(): Promise<{
  branding: WhiteLabelConfig;
  alertSettings: AlertSettings;
}> {
  const sql = await db();
  const [row] = (await sql`
    SELECT branding, alert_settings FROM mvp_config WHERE id = 1
  `) as { branding: WhiteLabelConfig; alert_settings: AlertSettings }[];
  return {
    branding: row?.branding ?? SEED_DATA.branding,
    alertSettings: row?.alert_settings ?? SEED_DATA.alertSettings,
  };
}

export async function listJobs(): Promise<JobRole[]> {
  const sql = await db();
  const rows = await sql`SELECT * FROM mvp_jobs ORDER BY created_at DESC`;
  return rows.map(mapJob);
}

export async function getJobById(jobId: string): Promise<JobRole | undefined> {
  const sql = await db();
  const rows = await sql`SELECT * FROM mvp_jobs WHERE id = ${jobId}`;
  if (rows[0]) return mapJob(rows[0]);
  const all = await sql`SELECT * FROM mvp_jobs ORDER BY created_at DESC LIMIT 1`;
  return all[0] ? mapJob(all[0]) : undefined;
}

export async function createJob(job: JobRole): Promise<JobRole[]> {
  const sql = await db();
  await sql`
    INSERT INTO mvp_jobs (id, title, department, location, description, required_skills, created_at)
    VALUES (${job.id}, ${job.title}, ${job.department}, ${job.location}, ${job.description}, ${JSON.stringify(job.requiredSkills)}::jsonb, ${job.createdAt})
  `;
  return listJobs();
}

export async function deleteJob(jobId: string): Promise<JobRole[] | null> {
  const sql = await db();
  const deleted = await sql`DELETE FROM mvp_jobs WHERE id = ${jobId} RETURNING id`;
  if (deleted.length === 0) return null;
  return listJobs();
}

export async function getCandidateById(
  candidateId: string
): Promise<CandidateSubmission | undefined> {
  const sql = await db();
  const rows = await sql`SELECT * FROM mvp_candidates WHERE id = ${candidateId}`;
  return rows[0] ? mapCandidate(rows[0]) : undefined;
}

export async function insertCandidate(c: CandidateSubmission): Promise<void> {
  const sql = await db();
  await sql`
    INSERT INTO mvp_candidates (
      id, job_id, candidate_name, email, cv_text, cv_file_name, parsed_cv,
      transcript, code_submission, proctoring, evaluation, reviews, status, created_at
    )
    VALUES (
      ${c.id}, ${c.jobId}, ${c.candidateName}, ${c.email}, ${c.cvText}, ${c.cvFileName ?? null},
      ${JSON.stringify(c.parsedCV)}::jsonb, ${JSON.stringify(c.transcript)}::jsonb,
      ${c.codeSubmission ? JSON.stringify(c.codeSubmission) : null}::jsonb,
      ${JSON.stringify(c.proctoring)}::jsonb,
      ${c.evaluation ? JSON.stringify(c.evaluation) : null}::jsonb,
      ${JSON.stringify(c.reviews ?? [])}::jsonb, ${c.status}, ${c.createdAt}
    )
  `;
}

export async function updateCandidate(c: CandidateSubmission): Promise<void> {
  const sql = await db();
  await sql`
    UPDATE mvp_candidates
    SET transcript = ${JSON.stringify(c.transcript)}::jsonb,
        code_submission = ${c.codeSubmission ? JSON.stringify(c.codeSubmission) : null}::jsonb,
        proctoring = ${JSON.stringify(c.proctoring)}::jsonb,
        evaluation = ${c.evaluation ? JSON.stringify(c.evaluation) : null}::jsonb,
        reviews = ${JSON.stringify(c.reviews ?? [])}::jsonb,
        status = ${c.status}
    WHERE id = ${c.id}
  `;
}

export async function deleteCandidate(
  candidateId: string
): Promise<CandidateSubmission[] | null> {
  const sql = await db();
  const deleted = await sql`
    DELETE FROM mvp_candidates WHERE id = ${candidateId} RETURNING id
  `;
  if (deleted.length === 0) return null;
  const rows = await sql`SELECT * FROM mvp_candidates ORDER BY created_at DESC`;
  return rows.map(mapCandidate);
}

export async function insertAlert(a: AlertLog): Promise<void> {
  const sql = await db();
  await sql`
    INSERT INTO mvp_alerts (id, candidate_id, candidate_name, job_title, channel, trigger_reason, summary, delivered, created_at)
    VALUES (${a.id}, ${a.candidateId}, ${a.candidateName}, ${a.jobTitle}, ${a.channel}, ${a.triggerReason}, ${a.summary}, ${a.delivered}, ${a.createdAt})
  `;
}
