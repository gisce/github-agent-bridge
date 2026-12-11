import React from "react";
import ReactDOM from "react-dom/client";
import { QueryClient, QueryClientProvider, useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { Activity, AlertTriangle, ArrowLeft, Bell, Brain, CheckCircle2, ChevronDown, Clock3, Cpu, Eye, ExternalLink, Filter, Gauge, KeyRound, Link, Pencil, RefreshCw, RotateCcw, Save, Search, ShieldCheck, TerminalSquare, TimerReset, Trash2, UserCircle2, Wrench, X } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { Bar, BarChart, CartesianGrid, Cell, ComposedChart, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import "./styles.css";

type StatusCounts = Record<string, number>;

type MetricsSummary = {
  db_exists: boolean;
  schema_ok?: boolean;
  schema_error?: string;
  status_counts: StatusCounts;
  by_repo: Record<string, number>;
  by_action: Record<string, number>;
  by_intent: Record<string, number>;
  by_created_day: Record<string, number>;
  runtime_usage: RuntimeUsage;
  runtime_usage_by_actor: RuntimeUsageActor[];
  runtime_usage_by_repo: RuntimeUsageRepository[];
  runtime_seconds: Percentiles;
  queue_wait_seconds: Percentiles;
  slo?: SloSummary;
};

type SloWindow = "24h" | "7d" | "30d";
type RuntimeWindow = "7d" | "30d" | "all";

type SloLatency = {
  unit: "seconds";
  p50: number | null;
  p90: number | null;
  p99: number | null;
  sample_count: number;
  missing_count: number;
};

type SloRate = {
  rate: number | null;
  percent: number | null;
  numerator: number;
  denominator: number;
  sample_count: number;
  missing_count: number;
  requeued_runs?: number;
};

type SloRates = {
  blocked: SloRate;
  no_op: SloRate;
  retry: SloRate;
  coalescing: SloRate;
};

type SloSummary = {
  window: {
    value: SloWindow;
    start: string;
    end: string;
    timezone: string;
  };
  cohort: {
    decision: string;
    terminal_outcomes: string[];
    sample_count: number;
    missing_count: number;
    excluded_count: number;
  };
  latencies: {
    source_received_to_queued: SloLatency;
    queued_to_claimed: SloLatency;
    claimed_to_first_output: SloLatency;
    claimed_to_done: SloLatency;
  };
  rates: SloRates;
  trends: {
    bucket: "day";
    timezone: string;
    daily: Array<{
      bucket: string;
      cohort: {
        sample_count: number;
        missing_count: number;
        excluded_count: number;
      };
      rates: SloRates;
    }>;
  };
};

type RuntimeUsage = {
  day: RuntimeUsageBucket[];
  month: RuntimeUsageBucket[];
};

type RuntimeUsageBucket = {
  bucket: string;
  seconds: number;
  minutes: number;
  runs?: number;
  jobs: number;
  work_seconds: number;
  review_seconds: number;
  work_runs: number;
  review_runs: number;
  work_jobs: number;
  review_jobs: number;
};

type RuntimeUsageActor = {
  actor: string;
  avatar_url: string | null;
  seconds: number;
  minutes: number;
  runs: number;
  work_seconds: number;
  review_seconds: number;
  work_runs: number;
  review_runs: number;
};

type RuntimeUsageRepository = {
  repo: string;
  seconds: number;
  minutes: number;
  runs: number;
  work_seconds: number;
  review_seconds: number;
  work_runs: number;
  review_runs: number;
};

type RuntimeRepositoryPieDatum = RuntimeUsageRepository & {
  percentage: number;
  repositories: RuntimeUsageRepository[];
};

type Percentiles = {
  median: number | null;
  p90: number | null;
  p99: number | null;
};

type About = {
  service: string;
  version: string;
  repository_url: string;
};

type DashboardStatus = {
  service: string;
  read_only: boolean;
  dashboard_url?: string;
  dashboard_url_source?: "configured" | "forwarded" | "request";
  admin_actions: string[];
  webhook_configured?: boolean;
  autoupdate: AutoupdateState;
  executor_pause?: ExecutorPauseState;
  metrics?: {
    executor_worker_count?: number;
    executor_worker_live_count?: number;
    executor_worker_busy_count?: number;
    executor_worker_draining_count?: number;
    knowledge?: {
      proposed?: number;
      approved?: number;
      rejected?: number;
      errors?: number;
    };
  };
};

type ExecutorPauseState = {
  paused: boolean;
  reason?: string;
  updated_at?: string;
  error?: string;
};

type ExecutorCapacity = {
  desired: number;
  live: number;
  busy: number;
  draining: number;
};

type WebhookSummary = {
  mode: string;
  configured: boolean;
  receipts: Record<string, number>;
  duplicate_deliveries: number;
  cross_source_matches: number;
  enqueue?: Record<string, number>;
  totals?: { hooks: number; deliveries: number };
  coverage?: {
    both: number;
    imap_only: number;
    webhook_only: number;
    decision_mismatches?: number;
    incomplete_decision_traces?: number;
    split_identities?: number;
    observation_complete?: boolean;
    observation_started_at?: string | null;
    promotion_state?: "insufficient_data" | "blocked" | "ready";
    promotion_ready?: boolean;
    imap_eligible: number;
    ratio?: number | null;
    mean_match_delay_ms?: number | null;
    window_start?: string;
    window_end?: string;
    observation_days?: number;
    grace_seconds?: number;
    scope_repositories?: string[] | null;
    outside_scope_imap_eligible?: number;
    outside_scope_webhook_eligible?: number;
  };
};

type WebhookException = {
  kind: "imap_only" | "webhook_only" | "unmatchable" | "decision_mismatch" | "split_identity";
  event_key?: string | null;
  related_event_key?: string | null;
  reference: string;
  related_reference?: string | null;
  created_at: string;
  repository?: string | null;
  event_type?: string | null;
  event_action?: string | null;
};

type WebhookExceptionsResponse = { exceptions: WebhookException[] };

type WebhookSection = "overview" | "hooks" | "deliveries";

type WebhookTimeseriesResponse = {
  from: string;
  to: string;
  bucket: "hour" | "day";
  points: WebhookTimeseriesPoint[];
};

type WebhookHooksResponse = {
  hooks: WebhookHook[];
  next_cursor?: string | null;
};

type WebhookDeliveriesResponse = {
  deliveries: WebhookDelivery[];
  next_cursor?: string | null;
};

type WebhookTimeseriesPoint = {
  bucket: string;
  observed: number;
  duplicate: number;
  unsupported: number;
};

type WebhookHook = {
  id: string;
  target: string;
  target_type: "organization" | "repository";
  name?: string | null;
  active: boolean;
  events: string[];
  content_type?: string | null;
  ssl_verify?: boolean | null;
  delivery_url?: string | null;
  github_api_url?: string | null;
  ping_url?: string | null;
  deliveries_url?: string | null;
  github_created_at?: string | null;
  github_updated_at?: string | null;
  last_ping_at?: string | null;
  last_event_at?: string | null;
  last_delivery_id?: string | null;
  last_event_name?: string | null;
  last_action?: string | null;
  last_repository?: string | null;
  last_result?: string | null;
  status: "receiving" | "quiet" | "inactive" | "never_seen" | "stale_config";
  admin_url?: string | null;
};

type WebhookHookDetailResponse = {
  hook: WebhookHook;
  stats: { deliveries: number; duplicates: number; unsupported: number };
  recent_deliveries: WebhookDelivery[];
  recent_actions?: WebhookHookAction[];
};

type WebhookHookAction = {
  id: number;
  action: "ping";
  actor: string;
  status: "requested" | "succeeded" | "failed";
  detail?: string | null;
  created_at: string;
  completed_at?: string | null;
};

type WebhookDeliveryDetailResponse = {
  delivery: WebhookDelivery;
  payload_hash: string;
  payload: unknown | null;
  job: {
    id: number;
    work_key: string;
    status: string;
    action: string;
    decision: string;
    work_intent: string;
    updated_at: string;
  } | null;
};

type WebhookDeliveryFilters = {
  hook_id: string;
  event_name: string;
  repository: string;
  result: string;
  enqueue_status: string;
};

type WebhookDelivery = {
  delivery_id: string;
  created_at: string;
  hook_id?: string | null;
  event_name: string;
  action?: string | null;
  repository?: string | null;
  status: string;
  enqueue_status?: string | null;
  job_id?: number | null;
  event_key?: string | null;
  duplicate_count?: number;
  hook?: {
    id: string;
    target?: string | null;
    target_type?: "organization" | "repository" | null;
    admin_url?: string | null;
  } | null;
};

type AutoupdateState = {
  updated_at?: string;
  installed_version?: string;
  installed_tag?: string;
  target?: {
    tag_name?: string;
    name?: string;
    url?: string;
    body?: string;
    published_at?: string;
    source?: string;
  };
  decision?: string;
  executor_reload_pending?: boolean;
  dashboard_applied_at?: string;
  blocked_reason?: string;
  queue?: {
    active_counts?: Record<string, number>;
    active_total?: number;
  };
  classification?: {
    risk?: string;
    migration_files?: string[];
    risky_files?: string[];
  };
  warnings?: string[];
};

type Job = {
  id: number;
  work_key: string;
  repo: string | null;
  thread: number | null;
  status: string;
  runnable?: boolean;
  blocked_by_job_id?: number | null;
  queue_state?: string;
  action: string;
  decision: string;
  intent: string;
  action_mode?: string;
  intent_classifier?: IntentClassifierSummary | null;
  subject: string;
  trigger_actor: string | null;
  trigger_actor_avatar_url: string | null;
  attempts: number;
  coalesced_count: number;
  last_error: string | null;
  locked_by: string | null;
  created_at: string;
  updated_at: string;
  started_at: string | null;
  finished_at: string | null;
  queue_wait_seconds: number | null;
  runtime_seconds: number | null;
  github_urls: string[];
  model_route?: JobModelRoute;
  worklog?: WorklogEntry[];
};

type JobModelRoute = {
  configured: boolean;
  model: string | null;
  thinking: string | null;
  summary: string;
};

type IntentClassifierSummary = {
  enabled: boolean;
  parser?: {
    action?: string;
    work_intent?: string;
  };
  llm?: {
    action?: string;
    work_intent?: string;
    addressed_to_agent?: boolean;
    write_permission?: string;
    scope?: string;
    main_request?: string;
    subordinate_reason?: string;
    confidence?: number;
    reason?: string;
    applied?: boolean;
  };
  error?: string | null;
};

type WorklogEntry = {
  id: number;
  ts: string;
  phase: string;
  summary: string;
  detail: string | null;
};

type ProcessSample = {
  pid: number;
  ppid: number;
  state: string;
  cmd: string;
  cpu_ticks: number;
  io_bytes: { read_bytes?: number; write_bytes?: number } | null;
  children?: ProcessSample[];
};

type PersistedProcessSample = {
  id: number;
  ts: string;
  executor_pid: number | null;
  root_pid: number | null;
  running_job_ids: number[];
  cpu_ticks: number;
  io_bytes: number;
  active_since_last_sample: boolean;
  idle_seconds: number | null;
};

type ProgressEntry = {
  id: number;
  ts: string;
  kind: "semantic" | "visible";
  phase: string;
  summary: string;
  detail: string | null;
  age_seconds?: number | null;
};

type ProcessesResponse = {
  running_jobs: Array<{
    id: number;
    work_key: string;
    work_intent: string;
    locked_by: string | null;
    age_seconds: number | null;
    idle_seconds: number | null;
    semantic_progress?: ProgressEntry | null;
    visible_progress?: ProgressEntry | null;
  }>;
  executor: {
    service: string;
    pid: number | null;
    children: ProcessSample[];
    workers?: Array<{ worker_id: string; loop_state: string; active_job_id: number | null }>;
    expected_workers?: number;
    live_workers?: number;
    busy_workers?: number;
    draining_workers?: number;
  };
  signals: {
    live_process: { state: string; child_count: number };
    process_activity: { state: string; idle_seconds: number | null; sample_ts: string | null };
    semantic_progress: Array<{ id: number; semantic_progress?: ProgressEntry | null }>;
    visible_progress: Array<{ id: number; visible_progress?: ProgressEntry | null }>;
  };
  alerts: string[];
  samples: PersistedProcessSample[];
  detail: string;
};

type SystemdUnit = {
  role: string;
  kind: string;
  unit: string;
  load_state: string;
  active_state: string;
  sub_state: string;
  result: string;
  exec_main_status: string | null;
  main_pid: number | null;
  uptime_seconds: number | null;
  active_enter_timestamp: string;
  inactive_enter_timestamp: string;
  next_elapse: string;
  last_trigger: string;
  unit_file_state: string;
  ok: boolean;
};

type SystemdResponse = {
  available: boolean;
  units: SystemdUnit[];
  errors: string[];
};

type JournalLine = {
  unit: string;
  line: string;
};

type AlertRecord = {
  fingerprint: string;
  source: string;
  severity: string;
  message: string;
  first_seen: string;
  last_seen: string;
  resolved_at: string | null;
  observations: number;
};

type SessionCorrelation = {
  id: string;
  source: string;
  transcript_available: boolean;
  transcript_exposure: string;
  job_id: number;
  work_key: string;
  status: string;
  detail: string;
};

type SessionEvent = {
  id: number;
  ts: string;
  job_id: number;
  work_key: string | null;
  session_id: string;
  event_type: string;
  summary: string;
  detail: string | null;
};

type TranscriptEntry = {
  timestamp: string | null;
  role: string;
  kind: string;
  title: string;
  text: string;
};

type SessionEventGroup = {
  id: string;
  badge: string;
  meta: string | null;
  summary: string;
  detail: string | null;
  eventType: string;
  count: number;
};

type TranscriptEntryGroup = {
  id: string;
  badge: string;
  meta: string | null;
  summary: string;
  text: string;
  kind: string;
  count: number;
};

type UserProfile = {
  login: string;
  avatar_url: string;
  html_url: string;
  is_admin: boolean;
};

type JobActor = {
  login: string;
  avatar_url: string | null;
  job_count: number;
  last_seen: string | null;
};

type JobFilters = {
  status: string;
  repo: string;
  thread: string;
  action: string;
  intent: string;
  actor: string;
};

const emptyJobFilters: JobFilters = { status: "", repo: "", thread: "", action: "", intent: "", actor: "" };

type KnowledgeProposal = {
  id: string;
  event_id: string;
  created_at: string;
  updated_at: string;
  status: string;
  scope: string;
  type: string;
  confidence: number;
  rule: string;
  reason: string;
  model: string;
  error: string | null;
  source_event: KnowledgeEvent | null;
  can_manage?: boolean;
};

type KnowledgeRule = {
  id: string;
  scope: string;
  type: string;
  confidence: number;
  rule: string;
  created_at: string;
  last_seen: string;
  source_events: string[];
  source_event_details: KnowledgeEvent[];
  observations: number;
  can_manage?: boolean;
};

type KnowledgeEvent = {
  id: string;
  occurred_at: string;
  captured_at: string;
  source: string;
  scope: string;
  actor: string;
  trigger_actor: string | null;
  trigger_actor_avatar_url: string | null;
  github_urls: string[];
  source_url: string | null;
  source_job_id: number | null;
  source_table: string | null;
  github_context: Record<string, unknown>;
  comment: string;
  context: Record<string, unknown>;
  classification: string;
  confidence: number;
  memorable: boolean;
  can_manage?: boolean;
};

type KnowledgeResponse = {
  repositories: string[];
  events: KnowledgeEvent[];
  proposals: KnowledgeProposal[];
  rules: KnowledgeRule[];
  summary: Record<string, number>;
  section: KnowledgeTab | null;
  next_offset: number | null;
};

type KnowledgeTab = "proposals" | "rules" | "events";

type McpTokenRecord = {
  id: string;
  name: string;
  user_login: string | null;
  created_by: string | null;
  created_at: string;
  last_used_at: string | null;
  revoked_at: string | null;
  expires_at: string | null;
};

type McpTokenCreateResponse = {
  token: string;
  record: McpTokenRecord;
  detail: string;
};

type McpUsersResponse = {
  users: UserProfile[];
};

type WebPushSubscriptionStatus = {
  enabled: boolean;
  subscriptions: Array<{
    id: number;
    endpoint: string;
    updated_at: string;
    last_success_at: string | null;
    last_error: string | null;
  }>;
};

type WebPushConfig = {
  public_key: string;
  configured: boolean;
  status: WebPushSubscriptionStatus;
};

type WebPushPayload = {
  title?: string;
  body?: string;
  url?: string;
  job_url?: string;
  github_url?: string | null;
  followup_url?: string | null;
  job_id?: number;
  work_key?: string;
  status?: string;
  summary?: string;
  detail?: string | null;
  timestamp?: string;
};

type InAppPushNotification = WebPushPayload & {
  id: number;
  receivedAt: number;
};

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
    },
  },
});

const initialJobLimit = 12;
const jobLimitStep = 12;
const staleRelativeDateMs = 7 * 24 * 60 * 60 * 1000;
const liveTickMs = 1000;
const dashboardTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

function cn(...values: Array<string | false | null | undefined>) {
  return twMerge(clsx(values));
}

function redirectToLogin(path: string) {
  window.location.replace(path);
}

function createUnauthorizedHandler(redirect = redirectToLogin) {
  let redirectStarted = false;
  return () => {
    if (redirectStarted) return;
    redirectStarted = true;
    redirect("/auth/login");
  };
}

// Each login replaces the OAuth state cookie, so the page must start this flow only once.
const handleUnauthorized = createUnauthorizedHandler();

async function api<T>(path: string, init?: RequestInit, onUnauthorized = handleUnauthorized): Promise<T> {
  const headers = new Headers(init?.headers);
  headers.set("Accept", "application/json");
  const response = await fetch(path, { ...init, headers });
  if (response.status === 401) {
    onUnauthorized();
  }
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}`);
  }
  return response.json() as Promise<T>;
}

function formatSeconds(value: number | null | undefined) {
  if (value === null || value === undefined) return "n/a";
  const seconds = Math.max(0, Math.floor(value));
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ${seconds % 60}s`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

const dateTimeFormatter = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  timeZoneName: "short",
});

const compactDateFormatter = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function parseDate(value: string | null | undefined) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDateTime(value: string | null | undefined) {
  const date = parseDate(value);
  return date ? dateTimeFormatter.format(date) : (value ?? "");
}

function compactDate(value: string | null | undefined) {
  const date = parseDate(value);
  return date ? compactDateFormatter.format(date) : (value ?? "");
}

function formatRelativeTime(value: string | null | undefined, now: number) {
  const date = parseDate(value);
  if (!date) return value ?? "";
  const diffMs = now - date.getTime();
  const absMs = Math.abs(diffMs);
  if (absMs > staleRelativeDateMs) return compactDate(value);
  const suffix = diffMs >= 0 ? "ago" : "from now";
  const seconds = Math.round(absMs / 1000);
  if (seconds < 45) return diffMs >= 0 ? "just now" : "soon";
  if (seconds < 90) return `1m ${suffix}`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ${suffix}`;
  if (minutes < 90) return `1h ${suffix}`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ${suffix}`;
  if (hours < 36) return `1d ${suffix}`;
  return `${Math.round(hours / 24)}d ${suffix}`;
}

function TimeText({
  value,
  compact = false,
  relative = false,
  now = Date.now(),
}: {
  value: string | null | undefined;
  compact?: boolean;
  relative?: boolean;
  now?: number;
}) {
  const date = parseDate(value);
  if (!date) return <>{value ?? ""}</>;
  return (
    <time dateTime={date.toISOString()} title={`UTC: ${date.toISOString()}`}>
      {relative ? formatRelativeTime(value, now) : compact ? compactDate(value) : formatDateTime(value)}
    </time>
  );
}

function elapsedSecondsSince(value: string | null | undefined, now: number) {
  const date = parseDate(value);
  if (!date) return null;
  return Math.max(0, Math.floor((now - date.getTime()) / 1000));
}

function jobRuntimeSeconds(job: Job, now: number) {
  if (job.status === "running") return elapsedSecondsSince(job.started_at, now) ?? job.runtime_seconds;
  return job.runtime_seconds;
}

function queueWaitSeconds(job: Job, now: number) {
  if (job.status === "pending") return elapsedSecondsSince(job.created_at, now) ?? job.queue_wait_seconds;
  return job.queue_wait_seconds;
}

function useNow(enabled: boolean) {
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => {
    if (!enabled) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), liveTickMs);
    return () => window.clearInterval(timer);
  }, [enabled]);
  return now;
}

function firstLogLine(value: string | null | undefined) {
  const line = (value ?? "").split(/\r?\n/).map((item) => item.trim()).find(Boolean);
  return line ?? "";
}

function compactLogSummary(label: string, text: string | null | undefined, count = 1) {
  const preview = firstLogLine(text);
  const countLabel = count > 1 ? ` (${count})` : "";
  return preview ? `${label}${countLabel}: ${preview}` : `${label}${countLabel}`;
}

function isCliOutputKind(kind: string) {
  return kind === "openclaw_stdout" || kind === "openclaw_stderr";
}

function joinLogText(items: Array<string | null | undefined>) {
  return items.map((item) => item?.trim()).filter(Boolean).join("\n");
}

function groupSessionEvents(events: SessionEvent[]) {
  const groups: SessionEventGroup[] = [];
  for (const event of events) {
    const previous = groups[groups.length - 1];
    if (previous && isCliOutputKind(event.event_type) && previous.eventType === event.event_type) {
      previous.count += 1;
      previous.meta = event.ts;
      previous.detail = joinLogText([previous.detail, event.detail]);
      previous.summary = compactLogSummary(event.summary, previous.detail, previous.count);
      continue;
    }
    groups.push({
      id: String(event.id),
      badge: event.event_type,
      meta: event.ts,
      summary: isCliOutputKind(event.event_type) ? compactLogSummary(event.summary, event.detail) : event.summary,
      detail: event.detail,
      eventType: event.event_type,
      count: 1,
    });
  }
  return groups;
}

function groupTranscriptEntries(entries: TranscriptEntry[]) {
  const groups: TranscriptEntryGroup[] = [];
  entries.forEach((entry, index) => {
    const previous = groups[groups.length - 1];
    if (previous && isCliOutputKind(entry.kind) && previous.kind === entry.kind) {
      previous.count += 1;
      previous.meta = entry.timestamp;
      previous.text = joinLogText([previous.text, entry.text]);
      previous.summary = compactLogSummary(`${entry.role} · ${entry.kind}`, previous.text, previous.count);
      return;
    }
    groups.push({
      id: `${entry.timestamp ?? "entry"}-${index}`,
      badge: entry.title,
      meta: entry.timestamp,
      summary: isCliOutputKind(entry.kind) ? compactLogSummary(`${entry.role} · ${entry.kind}`, entry.text) : `${entry.role} · ${entry.kind}`,
      text: entry.text,
      kind: entry.kind,
      count: 1,
    });
  });
  return groups;
}

function defaultLogOpen(kind: string, running: boolean, index: number, total: number) {
  if (kind === "openclaw_stdout") return false;
  return running || index >= total - 2;
}

function statusTone(status: string) {
  return {
    pending: { badge: "border-amber-300 bg-amber-50 text-amber-800", dot: "bg-amber-500" },
    running: { badge: "border-blue-300 bg-blue-50 text-blue-700", dot: "bg-blue-600" },
    blocked: { badge: "border-red-300 bg-red-50 text-red-700", dot: "bg-red-600" },
    denied: { badge: "border-red-300 bg-red-50 text-red-700", dot: "bg-red-600" },
    done: { badge: "border-emerald-300 bg-emerald-50 text-emerald-700", dot: "bg-emerald-600" },
    waiting_approval: { badge: "border-slate-300 bg-slate-50 text-slate-700", dot: "bg-slate-500" },
  }[status] ?? { badge: "border-slate-300 bg-slate-50 text-slate-700", dot: "bg-slate-500" };
}

function buildJobQuery(filters: JobFilters, limit: number) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value.trim()) params.set(key, value.trim());
  }
  params.set("limit", String(limit));
  return `/api/jobs?${params.toString()}`;
}

function buildKnowledgeQuery(repo: string, status: string, section: KnowledgeTab, limit = 50, offset = 0) {
  const params = new URLSearchParams();
  if (repo.trim()) params.set("repo", repo.trim());
  if (section === "proposals" && status.trim()) params.set("status", status.trim());
  params.set("section", section);
  params.set("limit", String(limit));
  if (offset > 0) params.set("offset", String(offset));
  return `/api/knowledge?${params.toString()}`;
}

function webhookQuerySelection(section: WebhookSection) {
  return {
    timeseries: section === "overview",
    hooks: section === "hooks",
    deliveries: section === "deliveries",
  };
}

function webhookTimeseriesPath(from: string, to: string, bucket: "hour" | "day" = "day") {
  const params = new URLSearchParams({ from, to, bucket });
  return `/api/webhooks/github/timeseries?${params.toString()}`;
}

function webhookHooksPath(limit = 50, cursor?: string | null) {
  const params = new URLSearchParams({ limit: String(limit) });
  if (cursor) params.set("cursor", cursor);
  return `/api/webhooks/github/hooks?${params.toString()}`;
}

function webhookDeliveriesPath(limit = 50, cursor?: string | null, filters?: Partial<WebhookDeliveryFilters>) {
  const params = new URLSearchParams({ limit: String(limit) });
  if (cursor) params.set("cursor", cursor);
  for (const [key, value] of Object.entries(filters ?? {})) {
    if (value?.trim()) params.set(key, value.trim());
  }
  return `/api/webhooks/github/deliveries?${params.toString()}`;
}

function webhookMonitoringWindow(now = new Date()) {
  return {
    from: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    to: now.toISOString(),
  };
}

function metricsSummaryPath(timezone = dashboardTimeZone, window: SloWindow = "7d", runtimeWindow: RuntimeWindow = "7d") {
  const params = new URLSearchParams({ window, runtime_window: runtimeWindow, timezone });
  return `/api/metrics/summary?${params.toString()}`;
}

function safeExternalUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : "#";
  } catch {
    return "#";
  }
}

function supportsWebPush() {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

function isWebPushMessage(value: unknown): value is { type: "github-agent-bridge:push"; payload: WebPushPayload } {
  return Boolean(value && typeof value === "object" && "type" in value && (value as { type?: unknown }).type === "github-agent-bridge:push");
}

function urlBase64ToUint8Array(value: string) {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  const output = new Uint8Array(raw.length);
  for (let index = 0; index < raw.length; index += 1) {
    output[index] = raw.charCodeAt(index);
  }
  return output;
}

function jobPath(jobId: number) {
  return `/jobs/${jobId}`;
}

function parseSseData<T>(message: MessageEvent): T | null {
  try {
    return JSON.parse(message.data) as T;
  } catch {
    return null;
  }
}

function appendUniqueById<T extends { id: number }>(items: T[], item: T) {
  if (items.some((existing) => existing.id === item.id)) return items;
  return [...items, item];
}

function appendTranscriptEntry(items: TranscriptEntry[], item: TranscriptEntry) {
  const key = transcriptKey(item);
  if (items.some((existing) => transcriptKey(existing) === key)) return items;
  return [...items, item];
}

function transcriptKey(item: TranscriptEntry) {
  return `${item.timestamp ?? ""}:${item.role}:${item.kind}:${item.title}:${item.text}`;
}

function shouldRefreshJobForSessionEvent(eventType: string) {
  return ["claimed", "dispatch_started", "dispatch_finished", "done", "blocked", "denied", "waiting_approval"].includes(eventType);
}

function isRetryableStatus(status: string) {
  return status === "blocked";
}

function isDismissableStatus(status: string) {
  return ["blocked", "denied", "waiting_approval"].includes(status);
}

function canCancelJob(job: Job, user?: UserProfile) {
  if (job.status !== "running") return false;
  if (user?.is_admin) return true;
  return Boolean(user?.login && job.trigger_actor && user.login.toLowerCase() === job.trigger_actor.toLowerCase());
}

function selectedJobIdFromPath(pathname = window.location.pathname) {
  const match = pathname.match(/^\/jobs\/(\d+)\/?$/);
  return match ? Number(match[1]) : null;
}

function isKnowledgePath(pathname = window.location.pathname) {
  return /^\/knowledge\/?$/.test(pathname);
}

function isMcpPath(pathname = window.location.pathname) {
  return /^\/mcp\/?$/.test(pathname);
}

function isSystemPath(pathname = window.location.pathname) {
  return /^\/system\/?$/.test(pathname);
}

function selectedWebhookHookIdFromPath(pathname = window.location.pathname) {
  const match = pathname.match(/^\/webhooks\/hooks\/([^/]+)\/?$/);
  return match ? decodeURIComponent(match[1]) : null;
}

function selectedWebhookDeliveryIdFromPath(pathname = window.location.pathname) {
  const match = pathname.match(/^\/webhooks\/deliveries\/([^/]+)\/?$/);
  return match ? decodeURIComponent(match[1]) : null;
}

function isWebhooksPath(pathname = window.location.pathname) {
  return /^\/webhooks(?:\/(?:hooks|deliveries)\/[^/]+)?\/?$/.test(pathname);
}

function repoFromScope(scope: string) {
  return scope.startsWith("repo:") ? scope.slice("repo:".length) : scope;
}

function hasActiveJobFilters(filters: JobFilters) {
  return Object.values(filters).some((value) => value.trim() !== "");
}

function activeJobFilterChips(filters: JobFilters) {
  return [
    { key: "status", label: "Status", value: filters.status },
    { key: "repo", label: "Repo", value: filters.repo },
    { key: "thread", label: "Thread", value: filters.thread },
    { key: "action", label: "Action", value: filters.action },
    { key: "actor", label: "Actor", value: filters.actor.trim() ? `@${filters.actor.trim().replace(/^@/, "")}` : "" },
    { key: "intent", label: "Intent", value: filters.intent },
  ].filter((chip) => chip.value.trim() !== "");
}

function App() {
  const queryClient = useQueryClient();
  const [filters, setFilters] = React.useState<JobFilters>(emptyJobFilters);
  const [jobLimit, setJobLimit] = React.useState(initialJobLimit);
  const jobLoadPendingRef = React.useRef(false);
  const [knowledgeRepo, setKnowledgeRepo] = React.useState("");
  const [knowledgeStatus, setKnowledgeStatus] = React.useState("proposed");
  const [knowledgeSection, setKnowledgeSection] = React.useState<KnowledgeTab>("proposals");
  const [webhookSection, setWebhookSection] = React.useState<WebhookSection>("overview");
  const [webhookDeliveryFilters, setWebhookDeliveryFilters] = React.useState<WebhookDeliveryFilters>({
    hook_id: "", event_name: "", repository: "", result: "", enqueue_status: "",
  });
  const [webhookWindow, setWebhookWindow] = React.useState(() => webhookMonitoringWindow());
  const [autoupdateAction, setAutoupdateAction] = React.useState<"refresh" | "apply" | "complete" | null>(null);
  const [autoupdateError, setAutoupdateError] = React.useState("");
  const [executorPausePending, setExecutorPausePending] = React.useState(false);
  const [executorPauseError, setExecutorPauseError] = React.useState("");
  const [executorResizePending, setExecutorResizePending] = React.useState(false);
  const [executorResizeError, setExecutorResizeError] = React.useState("");
  const [sloWindow, setSloWindow] = React.useState<SloWindow>("7d");
  const [runtimeWindow, setRuntimeWindow] = React.useState<RuntimeWindow>("7d");
  const [pathname, setPathname] = React.useState(() => window.location.pathname);
  const [inAppPush, setInAppPush] = React.useState<InAppPushNotification | null>(null);
  const jobRouteId = selectedJobIdFromPath(pathname);
  const isJobDetailRoute = jobRouteId !== null;
  const isKnowledgeRoute = isKnowledgePath(pathname);
  const isMcpRoute = isMcpPath(pathname);
  const isSystemRoute = isSystemPath(pathname);
  const isWebhooksRoute = isWebhooksPath(pathname);
  const selectedWebhookHookId = selectedWebhookHookIdFromPath(pathname);
  const selectedWebhookDeliveryId = selectedWebhookDeliveryIdFromPath(pathname);
  const isDashboardRoute = !isJobDetailRoute && !isKnowledgeRoute && !isMcpRoute && !isSystemRoute && !isWebhooksRoute;
  const selectedJobId = jobRouteId;
  const metrics = useQuery({ queryKey: ["metrics", dashboardTimeZone, sloWindow, runtimeWindow], queryFn: () => api<{ metrics: MetricsSummary }>(metricsSummaryPath(dashboardTimeZone, sloWindow, runtimeWindow)), enabled: isDashboardRoute || isSystemRoute });
  const dashboardStatus = useQuery({ queryKey: ["dashboard-status"], queryFn: () => api<DashboardStatus>("/api/status"), refetchInterval: isSystemRoute ? 10000 : false });
  const me = useQuery({ queryKey: ["me"], queryFn: () => api<{ user: UserProfile }>("/api/me"), refetchInterval: false });
  const webhookEnabled = isWebhooksRoute && Boolean(me.data?.user?.is_admin && dashboardStatus.data?.webhook_configured);
  const webhookQuery = webhookQuerySelection(webhookSection);
  const webPush = useQuery({ queryKey: ["web-push-config"], queryFn: () => api<WebPushConfig>("/api/web-push/config"), enabled: Boolean(me.data?.user) });
  const about = useQuery({ queryKey: ["about"], queryFn: () => api<About>("/api/about") });
  const actorOptions = useQuery({ queryKey: ["job-actors"], queryFn: () => api<{ actors: JobActor[] }>("/api/jobs/actors"), enabled: isDashboardRoute });
  const jobs = useQuery({
    queryKey: ["jobs", filters, jobLimit],
    queryFn: () => api<{ jobs: Job[] }>(buildJobQuery(filters, jobLimit)),
    enabled: isDashboardRoute,
    placeholderData: (previousData) => previousData,
  });
  const processes = useQuery({ queryKey: ["processes"], queryFn: () => api<ProcessesResponse>("/api/processes"), enabled: isSystemRoute, refetchInterval: isSystemRoute ? 10000 : false });
  const systemd = useQuery({ queryKey: ["systemd"], queryFn: () => api<SystemdResponse>("/api/systemd"), enabled: isSystemRoute });
  const alerts = useQuery({ queryKey: ["alerts"], queryFn: () => api<{ alerts: AlertRecord[] }>("/api/alerts"), enabled: isSystemRoute });
  const webhookSummary = useQuery({
    queryKey: ["webhook-summary"],
    queryFn: () => api<WebhookSummary>("/api/webhooks/github/summary"),
    enabled: webhookEnabled,
  });
  const webhookTimeseries = useQuery({
    queryKey: ["webhook-timeseries", webhookWindow.from, webhookWindow.to, "day"],
    queryFn: () => api<WebhookTimeseriesResponse>(webhookTimeseriesPath(webhookWindow.from, webhookWindow.to)),
    enabled: webhookEnabled && webhookQuery.timeseries,
  });
  const webhookExceptions = useQuery({
    queryKey: ["webhook-exceptions"],
    queryFn: () => api<WebhookExceptionsResponse>("/api/webhooks/github/exceptions"),
    enabled: webhookEnabled && webhookQuery.timeseries,
  });
  const webhookHooks = useInfiniteQuery({
    queryKey: ["webhook-hooks"],
    queryFn: ({ pageParam }) => api<WebhookHooksResponse>(webhookHooksPath(50, pageParam)),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.next_cursor ?? undefined,
    enabled: webhookEnabled && webhookQuery.hooks && selectedWebhookHookId === null && selectedWebhookDeliveryId === null,
  });
  const webhookDeliveries = useInfiniteQuery({
    queryKey: ["webhook-deliveries", webhookDeliveryFilters],
    queryFn: ({ pageParam }) => api<WebhookDeliveriesResponse>(webhookDeliveriesPath(50, pageParam, webhookDeliveryFilters)),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.next_cursor ?? undefined,
    enabled: webhookEnabled && webhookQuery.deliveries && selectedWebhookHookId === null && selectedWebhookDeliveryId === null,
  });
  const webhookHookDetail = useQuery({
    queryKey: ["webhook-hook", selectedWebhookHookId],
    queryFn: () => api<WebhookHookDetailResponse>(`/api/webhooks/github/hooks/${encodeURIComponent(selectedWebhookHookId ?? "")}`),
    enabled: webhookEnabled && selectedWebhookHookId !== null,
  });
  const pingWebhookHook = React.useCallback(async (hookId: string) => {
    const result = await api<{ detail: string }>(`/api/webhooks/github/hooks/${encodeURIComponent(hookId)}/ping`, { method: "POST" });
    void webhookHookDetail.refetch();
    window.setTimeout(() => void webhookHookDetail.refetch(), 1500);
    return result.detail;
  }, [webhookHookDetail]);
  const webhookDeliveryDetail = useQuery({
    queryKey: ["webhook-delivery", selectedWebhookDeliveryId],
    queryFn: () => api<WebhookDeliveryDetailResponse>(`/api/webhooks/github/deliveries/${encodeURIComponent(selectedWebhookDeliveryId ?? "")}`),
    enabled: webhookEnabled && selectedWebhookDeliveryId !== null,
  });
  const knowledge = useInfiniteQuery({
    queryKey: ["knowledge", knowledgeSection, knowledgeRepo, knowledgeSection === "proposals" ? knowledgeStatus : ""],
    queryFn: ({ pageParam }) => api<KnowledgeResponse>(buildKnowledgeQuery(knowledgeRepo, knowledgeStatus, knowledgeSection, 50, pageParam)),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => lastPage.next_offset ?? undefined,
    enabled: isKnowledgeRoute,
  });
  const mcpTokens = useQuery({
    queryKey: ["mcp-tokens"],
    queryFn: () => api<{ tokens: McpTokenRecord[] }>("/api/mcp/tokens"),
    enabled: isMcpRoute && Boolean(me.data?.user),
  });
  const mcpUsers = useQuery({
    queryKey: ["mcp-users"],
    queryFn: () => api<McpUsersResponse>("/api/mcp/users"),
    enabled: isMcpRoute && Boolean(me.data?.user),
  });
  const detail = useQuery({
    queryKey: ["job", selectedJobId],
    queryFn: () => api<{ job: Job }>(`/api/jobs/${selectedJobId}`),
    enabled: selectedJobId !== null,
  });
  const session = useQuery({
    queryKey: ["job-session", selectedJobId],
    queryFn: () => api<{ session: SessionCorrelation }>(`/api/jobs/${selectedJobId}/session`),
    enabled: selectedJobId !== null,
  });
  const sessionEvents = useQuery({
    queryKey: ["job-session-events", selectedJobId],
    queryFn: () => api<{ events: SessionEvent[] }>(`/api/jobs/${selectedJobId}/session/events`),
    enabled: selectedJobId !== null,
  });
  const transcript = useQuery({
    queryKey: ["job-session-transcript", selectedJobId],
    queryFn: () => api<{ entries: TranscriptEntry[] }>(`/api/jobs/${selectedJobId}/session/transcript`),
    enabled: selectedJobId !== null,
  });
  const retryJob = React.useCallback(async (jobId: number) => {
    const payload = await api<{ job: Job }>(`/api/jobs/${jobId}/retry`, { method: "POST" });
    queryClient.setQueryData<{ job: Job }>(["job", jobId], { job: payload.job });
    queryClient.invalidateQueries({ queryKey: ["jobs"] });
    queryClient.invalidateQueries({ queryKey: ["metrics"] });
  }, [queryClient]);
  const dismissJob = React.useCallback(async (jobId: number) => {
    const payload = await api<{ job: Job }>(`/api/jobs/${jobId}/dismiss`, { method: "POST" });
    queryClient.setQueryData<{ job: Job }>(["job", jobId], { job: payload.job });
    queryClient.invalidateQueries({ queryKey: ["jobs"] });
    queryClient.invalidateQueries({ queryKey: ["metrics"] });
  }, [queryClient]);
  const cancelJob = React.useCallback(async (jobId: number, reason?: string) => {
    const payload = await api<{ job: Job }>(`/api/jobs/${jobId}/cancel`, { method: "POST", body: JSON.stringify({ reason: reason || "" }) });
    queryClient.setQueryData<{ job: Job }>(["job", jobId], { job: payload.job });
    queryClient.invalidateQueries({ queryKey: ["jobs"] });
    queryClient.invalidateQueries({ queryKey: ["metrics"] });
    queryClient.invalidateQueries({ queryKey: ["dashboard-status"] });
  }, [queryClient]);
  const moderateKnowledgeProposal = React.useCallback(async (proposalId: string, action: "approve" | "reject") => {
    await api<{ proposal: KnowledgeProposal }>(`/api/knowledge/proposals/${encodeURIComponent(proposalId)}/${action}`, { method: "POST" });
    queryClient.invalidateQueries({ queryKey: ["knowledge"] });
    queryClient.invalidateQueries({ queryKey: ["dashboard-status"] });
  }, [queryClient]);
  const deleteKnowledgeRule = React.useCallback(async (ruleId: string) => {
    await api<{ detail: string }>(`/api/knowledge/rules/${encodeURIComponent(ruleId)}`, { method: "DELETE" });
    queryClient.invalidateQueries({ queryKey: ["knowledge"] });
  }, [queryClient]);

  const updateKnowledgeRuleScope = React.useCallback(async (ruleId: string, scope: string) => {
    await api<{ rule: KnowledgeRule }>(`/api/knowledge/rules/${encodeURIComponent(ruleId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scope }),
    });
    queryClient.invalidateQueries({ queryKey: ["knowledge"] });
  }, [queryClient]);
  const createMcpToken = React.useCallback(async (name: string, userLogin?: string) => {
    const created = await api<McpTokenCreateResponse>("/api/mcp/tokens", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, user_login: userLogin || undefined }),
    });
    queryClient.invalidateQueries({ queryKey: ["mcp-tokens"] });
    return created;
  }, [queryClient]);
  const updateMcpTokenOwner = React.useCallback(async (tokenId: string, userLogin: string) => {
    await api<{ token: McpTokenRecord }>(`/api/mcp/tokens/${encodeURIComponent(tokenId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_login: userLogin }),
    });
    queryClient.invalidateQueries({ queryKey: ["mcp-tokens"] });
    queryClient.invalidateQueries({ queryKey: ["mcp-users"] });
  }, [queryClient]);
  const revokeMcpToken = React.useCallback(async (tokenId: string) => {
    await api<{ detail: string }>(`/api/mcp/tokens/${encodeURIComponent(tokenId)}`, { method: "DELETE" });
    queryClient.invalidateQueries({ queryKey: ["mcp-tokens"] });
  }, [queryClient]);
  const runAutoupdateAction = React.useCallback(async (action: "refresh" | "apply" | "complete") => {
    const path = {
      refresh: "/api/autoupdate/refresh",
      apply: "/api/autoupdate/apply",
      complete: "/api/autoupdate/complete-pending",
    }[action];
    setAutoupdateAction(action);
    setAutoupdateError("");
    try {
      await api(path, { method: "POST" });
      queryClient.invalidateQueries({ queryKey: ["dashboard-status"] });
    } catch (error) {
      queryClient.invalidateQueries({ queryKey: ["dashboard-status"] });
      setAutoupdateError(error instanceof Error ? error.message : String(error));
    } finally {
      setAutoupdateAction(null);
    }
  }, [queryClient]);
  const setExecutorPaused = React.useCallback(async (paused: boolean) => {
    setExecutorPausePending(true);
    setExecutorPauseError("");
    try {
      const result = await api<{ executor_pause: ExecutorPauseState }>(`/api/executor/${paused ? "pause" : "resume"}`, { method: "POST" });
      queryClient.setQueryData<DashboardStatus>(["dashboard-status"], (current) => current ? { ...current, executor_pause: result.executor_pause } : current);
      await queryClient.invalidateQueries({ queryKey: ["dashboard-status"] });
    } catch (error) {
      setExecutorPauseError(error instanceof Error ? error.message : String(error));
    } finally {
      setExecutorPausePending(false);
    }
  }, [queryClient]);
  const resizeExecutor = React.useCallback(async (workers: number) => {
    setExecutorResizePending(true);
    setExecutorResizeError("");
    try {
      await api<{ executor_capacity: ExecutorCapacity }>("/api/executor/resize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workers }),
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["dashboard-status"] }),
        queryClient.invalidateQueries({ queryKey: ["processes"] }),
      ]);
    } catch (error) {
      setExecutorResizeError(error instanceof Error ? error.message : String(error));
    } finally {
      setExecutorResizePending(false);
    }
  }, [queryClient]);
  const enableWebPush = React.useCallback(async () => {
    const publicKey = webPush.data?.public_key;
    if (!publicKey) throw new Error("web_push_not_configured");
    if (!supportsWebPush()) throw new Error("web_push_not_supported");
    const permission = await window.Notification.requestPermission();
    if (permission !== "granted") throw new Error("notification_permission_denied");
    const registration = await navigator.serviceWorker.register("/service-worker.js");
    const existing = await registration.pushManager.getSubscription();
    const subscription = existing ?? await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    });
    await api("/api/web-push/subscriptions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(subscription.toJSON()),
    });
    queryClient.invalidateQueries({ queryKey: ["web-push-config"] });
  }, [queryClient, webPush.data?.public_key]);
  const disableWebPush = React.useCallback(async () => {
    if (!supportsWebPush()) return;
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();
    if (!subscription) return;
    const endpoint = subscription.endpoint;
    await subscription.unsubscribe();
    await api("/api/web-push/subscriptions", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ endpoint }),
    });
    queryClient.invalidateQueries({ queryKey: ["web-push-config"] });
  }, [queryClient]);

  React.useEffect(() => {
    if (!webPush.data?.status.enabled || !supportsWebPush()) return;
    void navigator.serviceWorker.register("/service-worker.js").catch(() => undefined);
  }, [webPush.data?.status.enabled]);

  React.useEffect(() => {
    if (selectedJobId === null) return;
    const source = new EventSource(`/api/jobs/${selectedJobId}/session/stream`);
    source.addEventListener("session_event", (message) => {
      const event = parseSseData<SessionEvent>(message);
      if (!event) return;
      queryClient.setQueryData<{ events: SessionEvent[] }>(["job-session-events", selectedJobId], (current) => ({
        events: appendUniqueById(current?.events ?? [], event),
      }));
      if (shouldRefreshJobForSessionEvent(event.event_type)) {
        queryClient.invalidateQueries({ queryKey: ["job", selectedJobId] });
        queryClient.invalidateQueries({ queryKey: ["jobs"] });
      }
    });
    source.addEventListener("transcript_entry", (message) => {
      const payload = parseSseData<{ job_id: number; entry: TranscriptEntry }>(message);
      if (!payload || payload.job_id !== selectedJobId) return;
      queryClient.setQueryData<{ entries: TranscriptEntry[] }>(["job-session-transcript", selectedJobId], (current) => ({
        entries: appendTranscriptEntry(current?.entries ?? [], payload.entry),
      }));
    });
    source.onerror = () => {
      queryClient.invalidateQueries({ queryKey: ["job", selectedJobId] });
      queryClient.invalidateQueries({ queryKey: ["job-session-events", selectedJobId] });
      queryClient.invalidateQueries({ queryKey: ["job-session-transcript", selectedJobId] });
    };
    return () => source.close();
  }, [selectedJobId, queryClient]);

  React.useEffect(() => {
    const syncFromPath = () => {
      if (isWebhooksPath(window.location.pathname)) setWebhookWindow(webhookMonitoringWindow());
      setPathname(window.location.pathname);
    };
    window.addEventListener("popstate", syncFromPath);
    return () => window.removeEventListener("popstate", syncFromPath);
  }, []);

  React.useEffect(() => {
    if (!("serviceWorker" in navigator)) return undefined;
    const onMessage = (event: MessageEvent) => {
      if (!isWebPushMessage(event.data)) return;
      const notification = { ...event.data.payload, id: Date.now(), receivedAt: Date.now() };
      setInAppPush(notification);
      if (notification.job_id) {
        queryClient.invalidateQueries({ queryKey: ["jobs"] });
        queryClient.invalidateQueries({ queryKey: ["job", notification.job_id] });
        queryClient.invalidateQueries({ queryKey: ["metrics"] });
      }
    };
    navigator.serviceWorker.addEventListener("message", onMessage);
    return () => navigator.serviceWorker.removeEventListener("message", onMessage);
  }, [queryClient]);

  React.useEffect(() => {
    if (!inAppPush) return undefined;
    const timer = window.setTimeout(() => setInAppPush(null), 12000);
    return () => window.clearTimeout(timer);
  }, [inAppPush]);

  const viewJob = React.useCallback((jobId: number) => {
    window.history.pushState({}, "", jobPath(jobId));
    setPathname(window.location.pathname);
  }, []);
  const navigateDashboard = React.useCallback((path: string) => {
    window.history.pushState({}, "", path);
    if (isWebhooksPath(path)) setWebhookWindow(webhookMonitoringWindow());
    setPathname(window.location.pathname);
  }, []);

  const counts = metrics.data?.metrics.status_counts ?? {};
  const jobRows = jobs.data?.jobs ?? [];
  const systemUpdateAvailable = Boolean(me.data?.user?.is_admin && hasActionableAutoupdate(dashboardStatus.data?.autoupdate));
  const applyFilters = React.useCallback((nextFilters: JobFilters) => {
    setFilters(nextFilters);
    setJobLimit(initialJobLimit);
    jobLoadPendingRef.current = false;
  }, []);
  React.useEffect(() => {
    if (!jobs.isFetching) jobLoadPendingRef.current = false;
  }, [jobs.isFetching]);
  const loadMoreJobs = React.useCallback(() => {
    if (jobLoadPendingRef.current) return;
    jobLoadPendingRef.current = true;
    setJobLimit((current) => current + jobLimitStep);
  }, []);
  const selectedJob = selectedJobId ? (detail.data?.job ?? null) : null;
  const hasLiveJob = jobRows.some((job) => job.status === "running" || job.status === "pending") || selectedJob?.status === "running" || selectedJob?.status === "pending" || Boolean(processes.data?.running_jobs.length);
  const now = useNow(hasLiveJob);
  const detailStatus = <JobDetailStatus selectedJobId={selectedJobId} selectedJob={selectedJob} loading={detail.isLoading} error={detail.error} session={session.data?.session} sessionEvents={sessionEvents.data?.events} transcript={transcript.data?.entries} now={now} />;
  const webhookHookRows = webhookHooks.data?.pages.flatMap((page) => page.hooks) ?? [];
  const webhookDeliveryRows = webhookDeliveries.data?.pages.flatMap((page) => page.deliveries) ?? [];
  const knowledgePages = knowledge.data?.pages ?? [];
  const latestKnowledgePage = knowledgePages[knowledgePages.length - 1];
  const knowledgeData = knowledgePages.length > 0 ? {
    ...knowledgePages[0],
    repositories: latestKnowledgePage?.repositories ?? knowledgePages[0].repositories,
    summary: latestKnowledgePage?.summary ?? knowledgePages[0].summary,
    proposals: knowledgePages.flatMap((page) => page.proposals),
    rules: knowledgePages.flatMap((page) => page.rules),
    events: knowledgePages.flatMap((page) => page.events),
    next_offset: latestKnowledgePage?.next_offset ?? null,
  } : undefined;
  const webhookSectionLoading = webhookSection === "overview" ? webhookTimeseries.isLoading : webhookSection === "hooks" ? webhookHooks.isLoading : webhookDeliveries.isLoading;
  const webhookSectionError = webhookSection === "overview" ? webhookTimeseries.error : webhookSection === "hooks" ? webhookHooks.error : webhookDeliveries.error;
  const refreshWebhooks = () => {
    webhookSummary.refetch();
    if (webhookSection === "overview") webhookExceptions.refetch();
    if (webhookSection === "overview") setWebhookWindow(webhookMonitoringWindow());
    if (webhookSection === "hooks") webhookHooks.refetch();
    if (webhookSection === "deliveries") webhookDeliveries.refetch();
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-slate-800 bg-slate-950 text-white">
        <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-3 px-4 py-4 md:px-6">
          <div className="min-w-0">
            <h1 className="truncate text-xl font-semibold">GitHub Agent Bridge</h1>
            <ProductMeta about={about.data} />
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <WebPushControl config={webPush.data} loading={webPush.isLoading} onEnable={enableWebPush} onDisable={disableWebPush} />
            <UserMenu user={me.data?.user} loading={me.isLoading} />
          </div>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-[1440px] gap-4 px-3 py-4 sm:px-4 md:px-6 md:py-5">
        <SectionNav isDashboardRoute={isDashboardRoute} isSystemRoute={isSystemRoute} isKnowledgeRoute={isKnowledgeRoute} isMcpRoute={isMcpRoute} isWebhooksRoute={isWebhooksRoute} showWebhooks={Boolean(me.data?.user?.is_admin && dashboardStatus.data?.webhook_configured)} knowledgeBadgeCount={dashboardStatus.data?.metrics?.knowledge?.proposed ?? 0} systemUpdateAvailable={systemUpdateAvailable} onNavigate={navigateDashboard} />
        <WebPushToast notification={inAppPush} onDismiss={() => setInAppPush(null)} onNavigate={navigateDashboard} />
        {jobRouteId !== null ? (
          <JobDetailPage
            jobId={jobRouteId}
            detail={detailStatus}
            selectedJob={selectedJob}
            user={me.data?.user}
            onBackToDashboard={() => navigateDashboard("/")}
            onRetry={retryJob}
            onDismiss={dismissJob}
            onCancel={cancelJob}
            onRefresh={() => {
              detail.refetch();
              session.refetch();
              sessionEvents.refetch();
              transcript.refetch();
            }}
          />
        ) : isKnowledgeRoute ? (
          <KnowledgePage
            data={knowledgeData}
            loading={knowledge.isLoading}
            error={knowledge.error}
            repo={knowledgeRepo}
            status={knowledgeStatus}
            activeTab={knowledgeSection}
            user={me.data?.user}
            now={now}
            onRepoChange={setKnowledgeRepo}
            onStatusChange={setKnowledgeStatus}
            onTabChange={setKnowledgeSection}
            onApprove={(proposalId) => moderateKnowledgeProposal(proposalId, "approve")}
            onReject={(proposalId) => moderateKnowledgeProposal(proposalId, "reject")}
            onUpdateRuleScope={updateKnowledgeRuleScope}
            onDeleteRule={deleteKnowledgeRule}
            onRefresh={() => knowledge.refetch()}
            hasMore={Boolean(knowledge.hasNextPage)}
            loadingMore={knowledge.isFetchingNextPage}
            onLoadMore={() => knowledge.fetchNextPage()}
          />
        ) : isMcpRoute ? (
          <McpPage
            tokens={mcpTokens.data?.tokens}
            loading={mcpTokens.isLoading}
            error={mcpTokens.error}
            user={me.data?.user}
            ownerOptions={mcpUsers.data?.users ?? []}
            dashboardUrl={dashboardStatus.data?.dashboard_url}
            dashboardUrlSource={dashboardStatus.data?.dashboard_url_source}
            now={now}
            onCreate={createMcpToken}
            onUpdateOwner={updateMcpTokenOwner}
            onRevoke={revokeMcpToken}
            onRefresh={() => mcpTokens.refetch()}
          />
        ) : isWebhooksRoute ? (
          selectedWebhookDeliveryId ? (
            <WebhookDeliveryDetailPage
              data={webhookDeliveryDetail.data}
              loading={webhookDeliveryDetail.isLoading}
              error={webhookDeliveryDetail.error}
              onBack={() => {
                setWebhookSection("deliveries");
                navigateDashboard("/webhooks");
              }}
              onRefresh={() => webhookDeliveryDetail.refetch()}
              onViewHook={(hookId) => navigateDashboard(`/webhooks/hooks/${encodeURIComponent(hookId)}`)}
              onViewJob={viewJob}
            />
          ) : selectedWebhookHookId ? (
            <WebhookHookDetailPage
              data={webhookHookDetail.data}
              loading={webhookHookDetail.isLoading}
              error={webhookHookDetail.error}
              onBack={() => {
                setWebhookSection("hooks");
                navigateDashboard("/webhooks");
              }}
              onRefresh={() => webhookHookDetail.refetch()}
              onViewHook={(hookId) => navigateDashboard(`/webhooks/hooks/${encodeURIComponent(hookId)}`)}
              onViewDelivery={(deliveryId) => navigateDashboard(`/webhooks/deliveries/${encodeURIComponent(deliveryId)}`)}
              onPing={pingWebhookHook}
            />
          ) : (
            <WebhookPage
              summary={webhookSummary.data}
              timeseries={webhookTimeseries.data?.points}
              exceptions={webhookExceptions.data?.exceptions}
              hooks={webhookHookRows}
              deliveries={webhookDeliveryRows}
              section={webhookSection}
              summaryLoading={webhookSummary.isLoading}
              sectionLoading={webhookSectionLoading}
              loadingMore={webhookSection === "hooks" ? webhookHooks.isFetchingNextPage : webhookDeliveries.isFetchingNextPage}
              hasMore={webhookSection === "hooks" ? webhookHooks.hasNextPage : webhookDeliveries.hasNextPage}
              deliveryFilters={webhookDeliveryFilters}
              error={webhookSummary.error ?? webhookSectionError}
              onSectionChange={setWebhookSection}
              onLoadMore={() => webhookSection === "hooks" ? webhookHooks.fetchNextPage() : webhookDeliveries.fetchNextPage()}
              onDeliveryFiltersChange={setWebhookDeliveryFilters}
              onViewHook={(hookId) => navigateDashboard(`/webhooks/hooks/${encodeURIComponent(hookId)}`)}
              onViewDelivery={(deliveryId) => navigateDashboard(`/webhooks/deliveries/${encodeURIComponent(deliveryId)}`)}
              onRefresh={refreshWebhooks}
            />
          )
        ) : isSystemRoute ? (
          <>
            <AutoupdateNotice
              state={dashboardStatus.data?.autoupdate}
              isAdmin={Boolean(me.data?.user?.is_admin)}
              runningAction={autoupdateAction}
              actionError={autoupdateError}
              onRefresh={() => runAutoupdateAction("refresh")}
              onApply={() => runAutoupdateAction("apply")}
              onCompletePending={() => runAutoupdateAction("complete")}
            />
            <SystemPage
              executorPause={dashboardStatus.data?.executor_pause}
              executorPauseLoading={dashboardStatus.isLoading}
              executorPauseStatusError={dashboardStatus.error}
              executorPausePending={executorPausePending}
              executorPauseError={executorPauseError}
              executorCapacity={{
                desired: processes.data?.executor.expected_workers ?? dashboardStatus.data?.metrics?.executor_worker_count ?? 0,
                live: processes.data?.executor.live_workers ?? dashboardStatus.data?.metrics?.executor_worker_live_count ?? 0,
                busy: processes.data?.executor.busy_workers ?? dashboardStatus.data?.metrics?.executor_worker_busy_count ?? 0,
                draining: processes.data?.executor.draining_workers ?? dashboardStatus.data?.metrics?.executor_worker_draining_count ?? 0,
              }}
              executorResizePending={executorResizePending}
              executorResizeError={executorResizeError}
              isAdmin={Boolean(me.data?.user?.is_admin)}
              onExecutorPauseChange={setExecutorPaused}
              onExecutorResize={resizeExecutor}
              processes={processes.data}
              processesLoading={processes.isLoading}
              processesError={processes.error}
              systemd={systemd.data}
              systemdLoading={systemd.isLoading}
              systemdError={systemd.error}
              alerts={alerts.data?.alerts}
              alertsLoading={alerts.isLoading}
              alertsError={alerts.error}
              sloSummary={metrics.data?.metrics}
              sloLoading={metrics.isLoading}
              sloError={metrics.error}
              sloWindow={sloWindow}
              now={now}
              onRefreshProcesses={() => processes.refetch()}
              onRefreshSystemd={() => systemd.refetch()}
              onRefreshAlerts={() => alerts.refetch()}
              onSloWindowChange={setSloWindow}
              onRefreshSlo={() => metrics.refetch()}
            />
          </>
        ) : (
          <>
            {metrics.error ? <Banner tone="error" text={metrics.error.message} /> : null}
            {dashboardStatus.error ? <Banner tone="error" text={dashboardStatus.error.message} /> : null}
            <section className="grid grid-cols-2 gap-3 xl:grid-cols-4" aria-label="Summary metrics">
              <Metric title="Pending" value={counts.pending ?? 0} icon={<Clock3 className="h-5 w-5" />} />
              <Metric title="Running" value={counts.running ?? 0} icon={<Activity className="h-5 w-5" />} />
              <Metric title="Blocked" value={counts.blocked ?? 0} icon={<AlertTriangle className="h-5 w-5" />} />
              <Metric title="Done" value={counts.done ?? 0} icon={<CheckCircle2 className="h-5 w-5" />} />
            </section>

            <section className="grid gap-3">
              <JobsHeader count={jobRows.length} limit={jobLimit} loading={jobs.isLoading} onRefresh={() => jobs.refetch()} />
              <Panel title="Recent jobs" flushHeader>
                <Filters filters={filters} actorOptions={actorOptions.data?.actors ?? []} onChange={applyFilters} />
                {jobs.error ? <Banner tone="error" text={jobs.error.message} /> : null}
                <JobsList
                  jobs={jobRows}
                  loading={jobs.isLoading}
                  loadingMore={jobs.isFetching && !jobs.isLoading}
                  hasMore={jobRows.length >= jobLimit}
                  onLoadMore={loadMoreJobs}
                  onViewJob={viewJob}
                  now={now}
                  user={me.data?.user}
                  onRetry={retryJob}
                  onDismiss={dismissJob}
                  onCancel={cancelJob}
                />
              </Panel>
              <Panel title="Runtime & jobs" action={<RefreshButton onClick={() => metrics.refetch()} />}>
                <RuntimeUsageChart
                  usage={metrics.data?.metrics.runtime_usage}
                  jobsByCreatedDay={metrics.data?.metrics.by_created_day}
                  loading={metrics.isLoading}
                  totalJobs={totalJobs(counts)}
                />
              </Panel>
              <Panel title="Runtime by user">
                <RuntimeByUserChart
                  usage={metrics.data?.metrics.runtime_usage_by_actor}
                  loading={metrics.isLoading}
                  totalJobs={totalJobs(counts)}
                  window={runtimeWindow}
                  onWindowChange={setRuntimeWindow}
                />
              </Panel>
              <Panel title="Runtime by repository">
                <RuntimeByRepositoryChart
                  usage={metrics.data?.metrics.runtime_usage_by_repo}
                  loading={metrics.isLoading}
                  totalJobs={totalJobs(counts)}
                  window={runtimeWindow}
                  onWindowChange={setRuntimeWindow}
                />
              </Panel>
            </section>

            <section className="grid gap-4 xl:grid-cols-2">
              <Panel title="Runtime percentiles">
                <PercentileChart label="runtime" values={metrics.data?.metrics.runtime_seconds} />
              </Panel>
              <Panel title="Queue wait percentiles">
                <PercentileChart label="queue wait" values={metrics.data?.metrics.queue_wait_seconds} />
              </Panel>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

function ProductMeta({ about }: { about: About | undefined }) {
  const version = about?.version ? `v${about.version}` : "version loading";
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-300">
      <span>Operational dashboard</span>
      <span className="font-mono text-xs text-slate-400">{version}</span>
      {about?.repository_url ? (
        <a className="inline-flex items-center gap-1 text-xs font-semibold text-slate-200 hover:underline" href={safeExternalUrl(about.repository_url)} rel="noreferrer" target="_blank">
          <ExternalLink className="h-3.5 w-3.5" aria-hidden />
          GitHub
        </a>
      ) : null}
    </p>
  );
}

function hasActionableAutoupdate(state: AutoupdateState | undefined) {
  return Boolean(state?.target?.tag_name?.trim() && state.decision !== "noop");
}

function AutoupdateNotice({
  state,
  isAdmin,
  runningAction = null,
  actionError = "",
  onRefresh,
  onApply,
  onCompletePending,
}: {
  state: AutoupdateState | undefined;
  isAdmin: boolean;
  runningAction?: "refresh" | "apply" | "complete" | null;
  actionError?: string;
  onRefresh?: () => Promise<void> | void;
  onApply?: () => Promise<void> | void;
  onCompletePending?: () => Promise<void> | void;
}) {
  if (!state || !hasActionableAutoupdate(state)) return null;
  const targetTag = state?.target?.tag_name?.trim();
  if (!isAdmin || !targetTag) return null;
  const decision = autoupdateDecisionLabel(state.decision);
  const activeTotal = state.queue?.active_total ?? 0;
  const risk = autoupdateRiskLabel(state.classification?.risk);
  const changelog = changelogMarkdown(state.target?.body);
  const migrationCount = state.classification?.migration_files?.length ?? 0;
  const riskyCount = state.classification?.risky_files?.length ?? 0;
  const canComplete = Boolean(state.executor_reload_pending && state.dashboard_applied_at && onCompletePending);
  const canApply = Boolean(onApply && (migrationCount === 0 || activeTotal === 0));

  return (
    <section className="rounded-md border border-amber-300 bg-amber-50 p-3 text-amber-950 shadow-sm" aria-label="Update available">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-700" aria-hidden />
            <h2 className="text-sm font-semibold">Update available</h2>
            <span className="rounded-sm border border-amber-300 bg-white px-1.5 py-0.5 font-mono text-[11px] text-amber-800">{targetTag}</span>
            {state.target?.url ? (
              <a className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 hover:underline" href={safeExternalUrl(state.target.url)} rel="noreferrer" target="_blank">
                <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                Release
              </a>
            ) : null}
          </div>
          <p className="mt-1 text-sm text-amber-900">
            {decision}
            {state.installed_tag ? <span className="font-mono"> from {state.installed_tag}</span> : null}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {onRefresh ? (
              <button
                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-amber-300 bg-white px-2.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60"
                type="button"
                disabled={runningAction !== null}
                onClick={onRefresh}
              >
                <RefreshCw className={cn("h-3.5 w-3.5", runningAction === "refresh" && "animate-spin")} aria-hidden />
                {runningAction === "refresh" ? "Checking..." : "Check now"}
              </button>
            ) : null}
            {canApply ? (
              <button
                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-amber-800 px-2.5 text-xs font-semibold text-white hover:bg-amber-900 disabled:cursor-not-allowed disabled:opacity-60"
                type="button"
                disabled={runningAction !== null}
                onClick={() => {
                  if (!window.confirm(`Apply ${targetTag}? This can restart bridge services according to the recorded safe plan.`)) return;
                  onApply?.();
                }}
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                {runningAction === "apply" ? "Applying..." : "Apply update"}
              </button>
            ) : null}
            {canComplete ? (
              <button
                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-amber-300 bg-white px-2.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60"
                type="button"
                disabled={runningAction !== null}
                onClick={onCompletePending}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                {runningAction === "complete" ? "Completing..." : "Complete reload"}
              </button>
            ) : null}
          </div>
        </div>
        <div className="grid gap-2 text-xs sm:grid-cols-3 lg:min-w-[420px]">
          <AutoupdateStat label="Impact" value={risk} />
          <AutoupdateStat label="Active jobs" value={String(activeTotal)} />
          <AutoupdateStat label="Admin only" value="autoupdate" />
        </div>
      </div>
      {state.blocked_reason || state.executor_reload_pending || migrationCount > 0 || riskyCount > 0 ? (
        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          {state.executor_reload_pending ? <span className="rounded-sm border border-amber-300 bg-white px-2 py-1 font-semibold">executor reload pending</span> : null}
          {state.blocked_reason ? <span className="rounded-sm border border-amber-300 bg-white px-2 py-1 font-mono">{state.blocked_reason}</span> : null}
          {migrationCount > 0 ? <span className="rounded-sm border border-amber-300 bg-white px-2 py-1">{migrationCount} migration file{migrationCount === 1 ? "" : "s"}</span> : null}
          {riskyCount > 0 ? <span className="rounded-sm border border-amber-300 bg-white px-2 py-1">{riskyCount} executor/shared file{riskyCount === 1 ? "" : "s"}</span> : null}
        </div>
      ) : null}
      {changelog ? (
        <div className="mt-3 rounded-md border border-amber-200 bg-white/70 p-2.5">
          <div className="text-[11px] font-semibold uppercase text-amber-800">Changelog preview</div>
          <ReleaseChangelogMarkdown markdown={changelog} />
        </div>
      ) : null}
      {state.warnings?.length ? <div className="mt-2 font-mono text-xs text-amber-800">{state.warnings[0]}</div> : null}
      {actionError ? <div className="mt-2 rounded-sm border border-amber-300 bg-white px-2 py-1 font-mono text-xs text-amber-900">Action failed: {actionError}</div> : null}
    </section>
  );
}

function AutoupdateStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-md border border-amber-200 bg-white/80 px-2 py-1.5">
      <div className="text-[11px] font-semibold uppercase text-amber-700">{label}</div>
      <div className="mt-0.5 truncate font-mono text-xs text-amber-950">{value}</div>
    </div>
  );
}

function autoupdateDecisionLabel(decision: string | undefined) {
  return ({
    stage_dashboard_reload: "Dashboard reload can be staged now",
    stage_defer_executor_reload: "Dashboard reload can be staged; executor reload waits for the queue",
    stage_full_reload: "Full reload can be staged now",
    defer_migration: "Migration release is waiting for a quiet queue",
  }[decision ?? ""] ?? "Update plan recorded");
}

function autoupdateRiskLabel(risk: string | undefined) {
  return ({
    dashboard_only: "dashboard only",
    executor_or_queue: "executor or queue",
    executor_or_shared: "executor or shared",
    migration_required: "migration",
    none: "none",
  }[risk ?? ""] ?? "unknown");
}

function changelogMarkdown(body: string | undefined) {
  return (body ?? "").trim();
}

function ReleaseChangelogMarkdown({ markdown }: { markdown: string }) {
  return (
    <div className="mt-1 text-sm leading-relaxed text-amber-950">
      <ReactMarkdown
        allowedElements={["a", "blockquote", "code", "em", "h1", "h2", "h3", "h4", "li", "ol", "p", "strong", "ul"]}
        components={{
          a: ({ href, children }) => (
            <a className="font-semibold text-amber-800 underline underline-offset-2" href={safeExternalUrl(href ?? "")} rel="noreferrer" target="_blank">
              {children}
            </a>
          ),
          blockquote: ({ children }) => <blockquote className="mt-2 border-l-2 border-amber-300 pl-2 text-amber-900">{children}</blockquote>,
          code: ({ children }) => <code className="rounded-sm bg-amber-100 px-1 py-0.5 font-mono text-[0.85em] text-amber-950">{children}</code>,
          h1: ({ children }) => <h3 className="mt-2 text-sm font-semibold text-amber-950 first:mt-0">{children}</h3>,
          h2: ({ children }) => <h3 className="mt-2 text-sm font-semibold text-amber-950 first:mt-0">{children}</h3>,
          h3: ({ children }) => <h3 className="mt-2 text-sm font-semibold text-amber-950 first:mt-0">{children}</h3>,
          h4: ({ children }) => <h4 className="mt-2 text-xs font-semibold uppercase text-amber-800 first:mt-0">{children}</h4>,
          li: ({ children }) => <li className="break-words pl-0.5 [overflow-wrap:anywhere]">{children}</li>,
          ol: ({ children }) => <ol className="mt-1 list-decimal space-y-1 pl-5 first:mt-0">{children}</ol>,
          p: ({ children }) => <p className="mt-1 break-words [overflow-wrap:anywhere] first:mt-0">{children}</p>,
          strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
          em: ({ children }) => <em className="italic">{children}</em>,
          ul: ({ children }) => <ul className="mt-1 list-disc space-y-1 pl-5 first:mt-0">{children}</ul>,
        }}
      >
        {markdown}
      </ReactMarkdown>
    </div>
  );
}

function SectionNav({
  isDashboardRoute,
  isSystemRoute = false,
  isKnowledgeRoute,
  isMcpRoute = false,
  isWebhooksRoute = false,
  showWebhooks = false,
  knowledgeBadgeCount = 0,
  systemUpdateAvailable = false,
  onNavigate,
}: {
  isDashboardRoute: boolean;
  isSystemRoute?: boolean;
  isKnowledgeRoute: boolean;
  isMcpRoute?: boolean;
  isWebhooksRoute?: boolean;
  showWebhooks?: boolean;
  knowledgeBadgeCount?: number;
  systemUpdateAvailable?: boolean;
  onNavigate?: (path: string) => void;
}) {
  return (
    <nav className="flex min-w-0 rounded-lg border border-border bg-panel p-1 shadow-sm" aria-label="Dashboard sections">
      <SectionLink href="/" active={isDashboardRoute} onNavigate={onNavigate}>
        <TerminalSquare className="h-4 w-4" aria-hidden />
        <span>Jobs</span>
      </SectionLink>
      <SectionLink href="/system" active={isSystemRoute} onNavigate={onNavigate}>
        <Gauge className="h-4 w-4" aria-hidden />
        <span>System</span>
        {systemUpdateAvailable ? (
          <span
            className={cn(
              "inline-flex h-5 min-w-5 items-center justify-center rounded-full border px-1 font-mono text-[11px] leading-none",
              isSystemRoute ? "border-white/40 bg-white/15 text-white" : "border-amber-200 bg-amber-100 text-amber-800",
            )}
            aria-label="System update available"
          >
            !
          </span>
        ) : null}
      </SectionLink>
      {showWebhooks ? (
        <SectionLink href="/webhooks" active={isWebhooksRoute} onNavigate={onNavigate}>
          <Activity className="h-4 w-4" aria-hidden />
          <span>Webhooks</span>
        </SectionLink>
      ) : null}
      <SectionLink href="/knowledge" active={isKnowledgeRoute} onNavigate={onNavigate}>
        <Brain className="h-4 w-4" aria-hidden />
        <span>Knowledge</span>
        {knowledgeBadgeCount > 0 ? (
          <span
            className={cn(
              "inline-flex h-5 min-w-5 items-center justify-center rounded-full border px-1 font-mono text-[11px] leading-none",
              isKnowledgeRoute ? "border-white/40 bg-white/15 text-white" : "border-amber-200 bg-amber-100 text-amber-800",
            )}
            aria-label={`${knowledgeBadgeCount} proposed knowledge ${knowledgeBadgeCount === 1 ? "item" : "items"}`}
          >
            {knowledgeBadgeCount}
          </span>
        ) : null}
      </SectionLink>
      <SectionLink href="/mcp" active={isMcpRoute} onNavigate={onNavigate}>
        <KeyRound className="h-4 w-4" aria-hidden />
        <span>MCP</span>
      </SectionLink>
    </nav>
  );
}

type WebhookPageProps = {
  summary?: WebhookSummary;
  timeseries?: WebhookTimeseriesPoint[];
  exceptions?: WebhookException[];
  hooks?: WebhookHook[];
  deliveries?: WebhookDelivery[];
  section: WebhookSection;
  summaryLoading: boolean;
  sectionLoading: boolean;
  loadingMore: boolean;
  hasMore: boolean;
  deliveryFilters: WebhookDeliveryFilters;
  error: Error | null;
  onSectionChange: (section: WebhookSection) => void;
  onLoadMore: () => void;
  onDeliveryFiltersChange: (filters: WebhookDeliveryFilters) => void;
  onViewHook: (hookId: string) => void;
  onViewDelivery?: (deliveryId: string) => void;
  onRefresh: () => void;
};

function WebhookLoadingState({ text }: { text: string }) {
  return <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted"><RefreshCw className="h-4 w-4 animate-spin" aria-hidden />{text}</div>;
}

function WebhookPage({
  summary,
  timeseries,
  exceptions,
  hooks,
  deliveries,
  section,
  summaryLoading,
  sectionLoading,
  loadingMore,
  hasMore,
  deliveryFilters,
  error,
  onSectionChange,
  onLoadMore,
  onDeliveryFiltersChange,
  onViewHook,
  onViewDelivery = () => undefined,
  onRefresh,
}: WebhookPageProps) {
  const observed = Object.values(summary?.receipts ?? {}).reduce((total, count) => total + count, 0);
  const promotionState = summary?.coverage?.promotion_state
    ?? (summary?.coverage?.promotion_ready ? "ready" : "blocked");
  const promotionLabel = promotionState === "insufficient_data" ? "insufficient data" : promotionState;
  const promotionScopeLabel = summary?.mode === "primary"
    ? "Primary eligibility scope"
    : summary?.mode === "canary"
      ? "Canary rollout cohort"
      : "Shadow rollout cohort";
  const sections = [
    { id: "overview" as const, label: "Overview" },
    { id: "hooks" as const, label: "Hooks", count: summary?.totals?.hooks },
    { id: "deliveries" as const, label: "Deliveries", count: summary?.totals?.deliveries },
  ];
  return (
    <section className="grid gap-4">
      <PageTitle icon={<Activity className="h-5 w-5 text-muted" aria-hidden />} title="GitHub webhooks" subtitle={summary?.mode === "primary" ? "Primary webhook ingestion. IMAP remains active as an idempotent safety net." : summary?.mode === "canary" ? "Canary ingestion health. Only the webhook canary allowlist may create jobs." : "Shadow ingestion health. Deliveries are observed but do not create jobs."} action={<RefreshButton onClick={onRefresh} />} />
      {error ? <Banner tone="error" text={error.message} /> : null}
      <div className="flex max-w-full flex-wrap rounded-md border border-border bg-white p-1" role="tablist" aria-label="Webhook dashboard section">
        {sections.map((item) => <button key={item.id} type="button" role="tab" aria-label={item.count === undefined ? item.label : `${item.label} (${item.count} total)`} aria-selected={section === item.id} className={cn("inline-flex h-8 items-center gap-2 rounded px-3 text-sm font-semibold", section === item.id ? "bg-primary text-white" : "text-muted hover:bg-slate-50 hover:text-foreground")} onClick={() => onSectionChange(item.id)}>{item.label}{item.count !== undefined ? <span className="rounded border border-current/30 px-1 font-mono text-[10px]">{item.count}</span> : null}</button>)}
      </div>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4" aria-label="Webhook status">
        <Metric title="Receipts" value={observed} icon={<Activity className="h-5 w-5" />} />
        <Metric title="Duplicates" value={summary?.duplicate_deliveries ?? 0} icon={<RefreshCw className="h-5 w-5" />} />
        <Metric title="Cross-source matches" value={summary?.cross_source_matches ?? 0} icon={<Link className="h-5 w-5" />} />
        <Metric title="Mode" value={summaryLoading ? "…" : summary?.mode ?? "unknown"} icon={<Eye className="h-5 w-5" />} />
      </div>
      {section === "overview" ? <>
        <Panel title="Delivery activity">
          {sectionLoading ? <WebhookLoadingState text="Loading delivery activity…" /> : timeseries?.length ? <div className="h-72" aria-label="Webhook deliveries over time"><ResponsiveContainer width="100%" height="100%"><BarChart data={timeseries}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="bucket" /><YAxis allowDecimals={false} /><Tooltip /><Legend /><Bar dataKey="observed" stackId="deliveries" fill="#2563eb" /><Bar dataKey="duplicate" stackId="deliveries" fill="#f59e0b" /><Bar dataKey="unsupported" stackId="deliveries" fill="#94a3b8" /></BarChart></ResponsiveContainer></div> : <EmptyState text="No webhook activity in the selected 30-day window." />}
        </Panel>
        <Panel title="Receipt states">
          {summaryLoading ? <WebhookLoadingState text="Loading webhook summary…" /> : Object.keys(summary?.receipts ?? {}).length ? <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{Object.entries(summary?.receipts ?? {}).sort(([left], [right]) => left.localeCompare(right)).map(([state, count]) => <MiniStat key={state} label={state} value={count} />)}</div> : <EmptyState text="No webhook deliveries observed yet." />}
        </Panel>
        <Panel title="Cross-source coverage">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <MiniStat label="Both sources" value={summary?.coverage?.both ?? 0} />
            <MiniStat label="IMAP only" value={summary?.coverage?.imap_only ?? 0} />
            <MiniStat label="Webhook only" value={summary?.coverage?.webhook_only ?? 0} />
            <MiniStat label="Coverage" value={summary?.coverage?.ratio == null ? "not measurable" : `${Math.round(summary.coverage.ratio * 100)}%`} />
            <MiniStat label="Decision mismatches" value={summary?.coverage?.decision_mismatches ?? 0} />
            <MiniStat label="Incomplete decision traces" value={summary?.coverage?.incomplete_decision_traces ?? 0} />
            <MiniStat label="Split identities" value={summary?.coverage?.split_identities ?? 0} />
            <MiniStat label="Promotion gate" value={promotionLabel} />
            <MiniStat label="Outside scope IMAP" value={summary?.coverage?.outside_scope_imap_eligible ?? 0} />
            <MiniStat label="Outside scope webhook" value={summary?.coverage?.outside_scope_webhook_eligible ?? 0} />
          </div>
          {summary?.coverage?.window_start && summary.coverage.window_end ? <p className="mt-3 font-mono text-xs text-muted">Actionable IMAP events and comparable webhook events from <TimeText value={summary.coverage.window_start} /> to <TimeText value={summary.coverage.window_end} />; {summary.coverage.observation_days ?? 7} observation days required and newest {summary.coverage.grace_seconds ?? 0}s excluded. {promotionScopeLabel}: {summary.coverage.scope_repositories == null ? "all repositories" : `${summary.coverage.scope_repositories.length} configured repositories`}{summary.coverage.observation_started_at ? <>; observation epoch <TimeText value={summary.coverage.observation_started_at} /></> : null}.</p> : null}
        </Panel>
        {Object.keys(summary?.enqueue ?? {}).length ? <Panel title="Canary ingestion decisions"><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{Object.entries(summary?.enqueue ?? {}).sort(([left], [right]) => left.localeCompare(right)).map(([state, count]) => <MiniStat key={state} label={state} value={count} />)}</div></Panel> : null}
        <Panel title="Exceptions requiring review">
          {exceptions?.length ? <div className="overflow-x-auto"><table className="w-full min-w-[840px] text-left text-sm"><thead className="border-b border-border text-xs text-muted"><tr><th className="px-3 py-2">Type</th><th className="px-3 py-2">Repository</th><th className="px-3 py-2">Event</th><th className="px-3 py-2">References</th><th className="px-3 py-2">Observed</th></tr></thead><tbody>{exceptions.map((item) => <tr key={`${item.kind}:${item.reference}:${item.related_reference ?? ""}`} className="border-b border-border/70 last:border-0"><td className="px-3 py-2 font-semibold">{item.kind}</td><td className="px-3 py-2 font-mono text-xs">{item.repository ?? "unknown"}</td><td className="px-3 py-2 font-mono text-xs">{item.event_type ? `${item.event_type}${item.event_action ? `:${item.event_action}` : ""}` : "unknown"}</td><td className="px-3 py-2 font-mono text-xs"><div>{item.reference}</div>{item.related_reference ? <div>{item.related_reference}</div> : null}{item.event_key ? <div className="text-muted">{item.event_key}{item.related_event_key ? ` ↔ ${item.related_event_key}` : ""}</div> : null}</td><td className="px-3 py-2 font-mono text-xs text-muted"><TimeText value={item.created_at} compact /></td></tr>)}</tbody></table></div> : <EmptyState text="No cross-source exceptions in retained data." />}
        </Panel>
      </> : null}
      {section === "hooks" ? <Panel title="Hook inventory">
        {sectionLoading ? <WebhookLoadingState text="Loading hook inventory…" /> : hooks?.length ? <LazyScrollFrame noun="hooks" hasMore={hasMore} loading={loadingMore} onLoadMore={onLoadMore}><table className="w-full min-w-[920px] text-left text-sm"><thead><tr className="sticky top-0 z-10 border-b border-border bg-panel text-left text-xs text-muted"><th className="px-3 py-2">Target</th><th className="px-3 py-2">State</th><th className="px-3 py-2">Configuration</th><th className="px-3 py-2">Last delivery</th><th className="px-3 py-2">Last ping</th></tr></thead><tbody>{hooks.map((hook) => <tr key={hook.id} className="cursor-pointer border-b border-border/70 last:border-0 hover:bg-slate-50" onClick={() => onViewHook(hook.id)}><td className="px-3 py-3"><button type="button" className="text-left font-semibold text-primary hover:underline" onClick={(event) => { event.stopPropagation(); onViewHook(hook.id); }}>{hook.target}</button><div className="font-mono text-xs text-muted">{hook.target_type} · #{hook.id}</div></td><td className="px-3 py-3"><span className={cn("rounded border px-2 py-1 text-xs font-semibold", hook.status === "receiving" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : hook.status === "inactive" ? "border-red-200 bg-red-50 text-red-700" : "border-slate-200 bg-slate-50 text-slate-600")}>{hook.status}</span></td><td className="max-w-sm px-3 py-3 text-xs"><div>{hook.events.join(", ") || "No event snapshot"}</div><div className="mt-1 font-mono text-muted">{hook.content_type ?? "content type unknown"} · SSL {hook.ssl_verify === null || hook.ssl_verify === undefined ? "unknown" : hook.ssl_verify ? "verified" : "disabled"}</div></td><td className="px-3 py-3 text-xs"><div className="font-semibold">{hook.last_event_name ?? "Never"}{hook.last_action ? ` · ${hook.last_action}` : ""}</div><div className="mt-1 font-mono text-muted">{hook.last_repository ?? "No repository"}{hook.last_event_at ? <> · <TimeText value={hook.last_event_at} compact /></> : null}</div></td><td className="px-3 py-3 font-mono text-xs text-muted">{hook.last_ping_at ? <TimeText value={hook.last_ping_at} compact /> : "Never"}</td></tr>)}</tbody></table></LazyScrollFrame> : <EmptyState text="No hook inventory is available. Redeliver a signed ping from GitHub to create the sanitized configuration snapshot." />}
      </Panel> : null}
      {section === "deliveries" ? <Panel title="Recent deliveries">
        <WebhookDeliveryFiltersForm filters={deliveryFilters} onChange={onDeliveryFiltersChange} />
        {sectionLoading ? <WebhookLoadingState text="Loading deliveries…" /> : deliveries?.length ? <LazyScrollFrame noun="deliveries" hasMore={hasMore} loading={loadingMore} onLoadMore={onLoadMore}><WebhookDeliveriesTable deliveries={deliveries} onViewHook={onViewHook} onViewDelivery={onViewDelivery} /></LazyScrollFrame> : <EmptyState text="No deliveries match the current filters." />}
      </Panel> : null}
    </section>
  );
}

function WebhookDeliveryFiltersForm({ filters, onChange }: { filters: WebhookDeliveryFilters; onChange: (filters: WebhookDeliveryFilters) => void }) {
  const fields: Array<{ key: keyof WebhookDeliveryFilters; label: string; placeholder: string }> = [
    { key: "hook_id", label: "Hook ID", placeholder: "690954530" },
    { key: "event_name", label: "Event", placeholder: "issue_comment" },
    { key: "repository", label: "Repository", placeholder: "gisce/repository" },
    { key: "result", label: "Result", placeholder: "observed" },
    { key: "enqueue_status", label: "Ingestion", placeholder: "enqueued" },
  ];
  return <div className="grid gap-2 border-b border-border p-3 sm:grid-cols-2 xl:grid-cols-5">{fields.map((field) => <label key={field.key} className="grid gap-1 text-xs font-semibold text-muted">{field.label}<input className="h-9 rounded-md border border-border bg-white px-2 font-mono text-xs text-foreground" value={filters[field.key]} placeholder={field.placeholder} onChange={(event) => onChange({ ...filters, [field.key]: event.target.value })} /></label>)}</div>;
}

function WebhookDeliveriesTable({ deliveries, onViewHook, onViewDelivery = () => undefined }: { deliveries: WebhookDelivery[]; onViewHook: (hookId: string) => void; onViewDelivery?: (deliveryId: string) => void }) {
  return <table className="w-full min-w-[1120px] text-left text-sm"><thead><tr className="sticky top-0 z-10 border-b border-border bg-panel text-left text-xs text-muted"><th className="px-3 py-2">Received</th><th className="px-3 py-2">Hook</th><th className="px-3 py-2">Event</th><th className="px-3 py-2">Repository</th><th className="px-3 py-2">Result</th><th className="px-3 py-2">Ingestion</th><th className="px-3 py-2">Delivery</th></tr></thead><tbody>{deliveries.map((delivery) => <tr key={delivery.delivery_id} className="border-b border-border/70 last:border-0 hover:bg-slate-50"><td className="px-3 py-3 font-mono text-xs text-muted"><TimeText value={delivery.created_at} compact /></td><td className="px-3 py-3">{delivery.hook_id ? <button type="button" className="text-left text-primary hover:underline" onClick={() => onViewHook(delivery.hook_id!)}><span className="block font-semibold">{delivery.hook?.target ?? `Hook #${delivery.hook_id}`}</span><span className="font-mono text-xs">#{delivery.hook_id}</span></button> : <span className="text-xs text-muted">Unknown (legacy)</span>}</td><td className="px-3 py-3 font-semibold">{delivery.event_name}{delivery.action ? ` · ${delivery.action}` : ""}</td><td className="px-3 py-3">{delivery.repository ?? "—"}</td><td className="px-3 py-3"><span className="rounded border border-border bg-slate-50 px-2 py-1 text-xs font-semibold">{delivery.status}</span>{delivery.duplicate_count ? <span className="ml-2 font-mono text-xs text-muted">{delivery.duplicate_count} retries</span> : null}</td><td className="px-3 py-3">{delivery.enqueue_status ? <><span className="rounded border border-border bg-slate-50 px-2 py-1 text-xs font-semibold">{delivery.enqueue_status}</span>{delivery.job_id ? <a className="ml-2 font-mono text-xs font-semibold text-primary hover:underline" href={`/jobs/${delivery.job_id}`}>Job #{delivery.job_id}</a> : null}</> : <span className="text-xs text-muted">shadow</span>}</td><td className="max-w-[14rem] px-3 py-3"><button type="button" className="block max-w-full truncate font-mono text-xs font-semibold text-primary hover:underline" title={delivery.delivery_id} onClick={() => onViewDelivery(delivery.delivery_id)}>{delivery.delivery_id}</button></td></tr>)}</tbody></table>;
}

function LazyScrollFrame({ noun, hasMore, loading, onLoadMore, children, className }: { noun: string; hasMore: boolean; loading: boolean; onLoadMore?: () => void; children: React.ReactNode; className?: string }) {
  return <div data-testid={`lazy-scroll-${noun}`} className={cn("max-h-[640px] overflow-auto rounded-md border border-border", className)}>{children}<LazyLoadSentinel noun={noun} hasMore={hasMore} loading={loading} onLoadMore={onLoadMore} /></div>;
}

function LazyLoadSentinel({ noun, hasMore, loading, onLoadMore }: { noun: string; hasMore: boolean; loading: boolean; onLoadMore?: () => void }) {
  const ref = React.useRef<HTMLDivElement | null>(null);
  const requested = React.useRef(false);
  React.useEffect(() => {
    if (!loading) requested.current = false;
  }, [loading]);
  React.useEffect(() => {
    const node = ref.current;
    if (!node || !hasMore || loading || !onLoadMore) return;
    const requestMore = () => {
      if (requested.current) return;
      requested.current = true;
      onLoadMore();
    };
    if (!("IntersectionObserver" in window)) {
      requestMore();
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) requestMore();
    }, { rootMargin: "240px 0px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, loading, noun, onLoadMore]);
  if (!hasMore && !loading) return null;
  return <div ref={ref} className="flex min-h-10 items-center justify-center border-t border-border px-3 py-2 text-xs font-medium text-muted" aria-live="polite">{loading ? `Loading more ${noun}...` : `Scroll for more ${noun}`}</div>;
}

function WebhookHookDetailPage({ data, loading, error, onBack, onRefresh, onViewHook, onViewDelivery = () => undefined, onPing }: { data?: WebhookHookDetailResponse; loading: boolean; error: Error | null; onBack: () => void; onRefresh: () => void; onViewHook: (hookId: string) => void; onViewDelivery?: (deliveryId: string) => void; onPing?: (hookId: string) => Promise<string> }) {
  const [pingPending, setPingPending] = React.useState(false);
  const [pingResult, setPingResult] = React.useState("");
  const [pingError, setPingError] = React.useState("");
  if (loading) return <WebhookLoadingState text="Loading hook detail…" />;
  if (error) return <div className="grid gap-3"><Banner tone="error" text={error.message} /><button type="button" className="w-fit rounded border border-border px-3 py-2 text-sm font-semibold" onClick={onBack}>Back to hooks</button></div>;
  if (!data) return <EmptyState text="Hook detail is not available." />;
  const rawHook = data.hook;
  const hook = {
    ...rawHook,
    github_created_at: rawHook.github_created_at ? <TimeText value={rawHook.github_created_at} /> : "unknown",
    github_updated_at: rawHook.github_updated_at ? <TimeText value={rawHook.github_updated_at} /> : "unknown",
    last_ping_at: rawHook.last_ping_at ? <TimeText value={rawHook.last_ping_at} /> : "never",
    last_event_at: rawHook.last_event_at ? <TimeText value={rawHook.last_event_at} /> : "never",
  };
  const requestPing = async () => {
    if (!onPing || pingPending) return;
    setPingPending(true);
    setPingResult("");
    setPingError("");
    try {
      setPingResult(await onPing(hook.id));
    } catch (err) {
      setPingError(err instanceof Error ? err.message : String(err));
    } finally {
      setPingPending(false);
    }
  };
  const recentActions = (data.recent_actions ?? []).map((action) => ({
    ...action,
    created_at: <TimeText value={action.created_at} compact />,
  }));
  return <section className="grid gap-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><button type="button" className="mb-2 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline" onClick={onBack}><ArrowLeft className="h-4 w-4" aria-hidden />Back to hooks</button><h2 className="text-xl font-semibold">{hook.target}</h2><p className="font-mono text-xs text-muted">{hook.target_type} webhook #{hook.id}</p></div><div className="flex flex-wrap gap-2">{hook.ping_url && onPing ? <button type="button" className="inline-flex h-8 items-center gap-2 rounded-md border border-border px-3 text-sm font-semibold hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60" disabled={pingPending} onClick={() => void requestPing()}><Activity className={cn("h-4 w-4", pingPending && "animate-pulse")} aria-hidden />{pingPending ? "Sending ping…" : "Send ping"}</button> : null}<RefreshButton onClick={onRefresh} />{hook.admin_url ? <a className="inline-flex h-8 items-center gap-2 rounded-md border border-border px-3 text-sm font-semibold hover:bg-slate-50" href={safeExternalUrl(hook.admin_url)} target="_blank" rel="noreferrer"><ExternalLink className="h-4 w-4" aria-hidden />Open in GitHub</a> : null}</div></div>{pingError ? <Banner tone="error" text={pingError} /> : null}{pingResult ? <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{pingResult}</div> : null}<div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><Metric title="State" value={hook.status} icon={<Activity className="h-5 w-5" />} /><Metric title="Deliveries" value={data.stats.deliveries} icon={<Link className="h-5 w-5" />} /><Metric title="Retries" value={data.stats.duplicates} icon={<RefreshCw className="h-5 w-5" />} /><Metric title="Unsupported" value={data.stats.unsupported} icon={<AlertTriangle className="h-5 w-5" />} /></div><Panel title="Sanitized configuration"><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"><MiniStat label="Active" value={hook.active ? "yes" : "no"} /><MiniStat label="Content type" value={hook.content_type ?? "unknown"} /><MiniStat label="SSL verification" value={hook.ssl_verify === null || hook.ssl_verify === undefined ? "unknown" : hook.ssl_verify ? "enabled" : "disabled"} /><MiniStat label="Destination URL" value={hook.delivery_url ?? "unknown"} /><MiniStat label="GitHub created" value={hook.github_created_at ?? "unknown"} /><MiniStat label="GitHub updated" value={hook.github_updated_at ?? "unknown"} /><MiniStat label="Last ping" value={hook.last_ping_at ?? "never"} /><MiniStat label="Last delivery" value={hook.last_event_at ?? "never"} /><MiniStat label="Last result" value={hook.last_result ?? "unknown"} /></div><div className="mt-3 rounded-md border border-border p-3"><div className="text-xs font-semibold text-muted">Subscribed events</div><div className="mt-2 flex flex-wrap gap-1.5">{hook.events.length ? hook.events.map((event) => <span key={event} className="rounded border border-border bg-slate-50 px-2 py-1 font-mono text-xs">{event}</span>) : <span className="text-sm text-muted">No event snapshot; send a ping to refresh it.</span>}</div></div></Panel><Panel title="Latest observed delivery"><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"><MiniStat label="Event" value={hook.last_event_name ? `${hook.last_event_name}${hook.last_action ? ` · ${hook.last_action}` : ""}` : "none"} /><MiniStat label="Repository" value={hook.last_repository ?? "none"} /><MiniStat label="Delivery ID" value={hook.last_delivery_id ?? "none"} /></div></Panel><Panel title="Recent administrative actions">{recentActions.length ? <div className="divide-y divide-border rounded-md border border-border">{recentActions.map((action) => <div key={action.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm"><div><span className="font-semibold">{action.action}</span><span className="ml-2 text-muted">by @{action.actor}</span></div><span className="font-mono text-xs text-muted">{action.status} · {action.created_at}</span></div>)}</div> : <EmptyState text="No administrative actions recorded for this hook." />}</Panel><Panel title="Recent deliveries">{data.recent_deliveries.length ? <WebhookDeliveriesTable deliveries={data.recent_deliveries} onViewHook={onViewHook} onViewDelivery={onViewDelivery} /> : <EmptyState text="This hook has no retained deliveries." />}</Panel></section>;
}

function WebhookDeliveryDetailPage({ data, loading, error, onBack, onRefresh, onViewHook, onViewJob }: { data?: WebhookDeliveryDetailResponse; loading: boolean; error: Error | null; onBack: () => void; onRefresh: () => void; onViewHook: (hookId: string) => void; onViewJob: (jobId: number) => void }) {
  if (loading) return <WebhookLoadingState text="Loading delivery detail…" />;
  if (error) return <div className="grid gap-3"><Banner tone="error" text={error.message} /><button type="button" className="w-fit rounded border border-border px-3 py-2 text-sm font-semibold" onClick={onBack}>Back to deliveries</button></div>;
  if (!data) return <EmptyState text="Delivery detail is not available." />;
  const delivery = {
    ...data.delivery,
    created_at: <TimeText value={data.delivery.created_at} />,
  };
  return <section className="grid gap-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><button type="button" className="mb-2 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline" onClick={onBack}><ArrowLeft className="h-4 w-4" aria-hidden />Back to deliveries</button><h2 className="text-xl font-semibold">{delivery.event_name}{delivery.action ? ` · ${delivery.action}` : ""}</h2><p className="font-mono text-xs text-muted">Delivery {delivery.delivery_id}</p></div><RefreshButton onClick={onRefresh} /></div><Panel title="Delivery"><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"><MiniStat label="Received" value={delivery.created_at} /><MiniStat label="Repository" value={delivery.repository ?? "unknown"} /><MiniStat label="Result" value={delivery.status} /><MiniStat label="Event key" value={delivery.event_key ?? "unmatchable"} /><MiniStat label="Payload SHA-256" value={data.payload_hash} /><MiniStat label="Retries" value={delivery.duplicate_count ?? 0} /></div>{delivery.hook_id ? <button type="button" className="mt-3 text-sm font-semibold text-primary hover:underline" onClick={() => onViewHook(delivery.hook_id!)}>View hook #{delivery.hook_id}</button> : null}</Panel><Panel title="Generated job">{data.job ? <div className="flex flex-wrap items-center justify-between gap-3"><div><div className="font-semibold">{data.job.work_key}</div><div className="mt-1 font-mono text-xs text-muted">Job #{data.job.id} · {data.job.status} · {data.job.action} · {data.job.work_intent}</div></div><button type="button" className="rounded-md border border-border px-3 py-2 text-sm font-semibold hover:bg-slate-50" onClick={() => onViewJob(data.job!.id)}>Open job</button></div> : <EmptyState text="This delivery did not generate or coalesce into a job." />}</Panel><Panel title="Full payload">{data.payload === null ? <EmptyState text="Payload was not retained for this legacy delivery." /> : <pre className="max-h-[640px] overflow-auto rounded-md border border-border bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">{JSON.stringify(data.payload, null, 2)}</pre>}</Panel></section>;
}

function SystemPage({
  executorPause,
  executorPauseLoading,
  executorPauseStatusError,
  executorPausePending,
  executorPauseError,
  executorCapacity,
  executorResizePending,
  executorResizeError,
  isAdmin,
  onExecutorPauseChange,
  onExecutorResize,
  processes,
  processesLoading,
  processesError,
  systemd,
  systemdLoading,
  systemdError,
  alerts,
  alertsLoading,
  alertsError,
  sloSummary,
  sloLoading,
  sloError,
  sloWindow,
  now,
  onRefreshProcesses,
  onRefreshSystemd,
  onRefreshAlerts,
  onSloWindowChange,
  onRefreshSlo,
}: {
  executorPause: ExecutorPauseState | undefined;
  executorPauseLoading: boolean;
  executorPauseStatusError: Error | null;
  executorPausePending: boolean;
  executorPauseError: string;
  executorCapacity: ExecutorCapacity;
  executorResizePending: boolean;
  executorResizeError: string;
  isAdmin: boolean;
  onExecutorPauseChange: (paused: boolean) => void;
  onExecutorResize: (workers: number) => void;
  processes: ProcessesResponse | undefined;
  processesLoading: boolean;
  processesError: Error | null;
  systemd: SystemdResponse | undefined;
  systemdLoading: boolean;
  systemdError: Error | null;
  alerts: AlertRecord[] | undefined;
  alertsLoading: boolean;
  alertsError: Error | null;
  sloSummary: MetricsSummary | undefined;
  sloLoading: boolean;
  sloError: Error | null;
  sloWindow: SloWindow;
  now: number;
  onRefreshProcesses: () => void;
  onRefreshSystemd: () => void;
  onRefreshAlerts: () => void;
  onSloWindowChange: (window: SloWindow) => void;
  onRefreshSlo: () => void;
}) {
  return (
    <section className="grid gap-4" aria-label="Bridge system">
      <ExecutorPauseControl
        state={executorPause}
        loading={executorPauseLoading}
        statusError={executorPauseStatusError}
        pending={executorPausePending}
        actionError={executorPauseError}
        capacity={executorCapacity}
        resizePending={executorResizePending}
        resizeError={executorResizeError}
        isAdmin={isAdmin}
        onChange={onExecutorPauseChange}
        onResize={onExecutorResize}
      />
      {sloError ? <Banner tone="error" text={sloError.message} /> : null}
      <SloDashboard
        summary={sloSummary}
        loading={sloLoading}
        window={sloWindow}
        onWindowChange={onSloWindowChange}
        onRefresh={onRefreshSlo}
      />
      <Panel title="Systemd" action={<RefreshButton onClick={onRefreshSystemd} />}>
        {systemdError ? <Banner tone="error" text={systemdError.message} /> : null}
        <SystemdUnits data={systemd} loading={systemdLoading} />
      </Panel>
      <Panel title="Process activity" action={<RefreshButton onClick={onRefreshProcesses} />}>
        {processesError ? <Banner tone="error" text={processesError.message} /> : null}
        <ProcessActivity data={processes} loading={processesLoading} />
      </Panel>
      <Panel title="Monitor alerts" action={<RefreshButton onClick={onRefreshAlerts} />}>
        {alertsError ? <Banner tone="error" text={alertsError.message} /> : null}
        <AlertsPanel alerts={alerts} loading={alertsLoading} now={now} />
      </Panel>
    </section>
  );
}

function ExecutorPauseControl({ state, loading, statusError, pending, actionError, capacity, resizePending = false, resizeError = "", isAdmin, onChange, onResize }: {
  state: ExecutorPauseState | undefined;
  loading: boolean;
  statusError: Error | null;
  pending: boolean;
  actionError: string;
  capacity?: ExecutorCapacity;
  resizePending?: boolean;
  resizeError?: string;
  isAdmin: boolean;
  onChange: (paused: boolean) => void;
  onResize?: (workers: number) => void;
}) {
  const paused = Boolean(state?.paused);
  const [desiredWorkers, setDesiredWorkers] = React.useState(() => String(capacity?.desired || 1));
  React.useEffect(() => {
    if (capacity?.desired) setDesiredWorkers(String(capacity.desired));
  }, [capacity?.desired]);
  const parsedWorkers = Number(desiredWorkers);
  const validWorkers = Number.isInteger(parsedWorkers) && parsedWorkers >= 1;
  return (
    <Panel title="Executor">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold">{state ? (paused ? "Paused" : "Accepting jobs") : (loading ? "Loading state..." : "State unavailable")}</p>
          {paused ? <p className="text-xs text-muted">New jobs remain pending; running jobs continue.</p> : null}
          {state?.reason ? <p className="mt-1 text-xs text-muted">Reason: {state.reason}</p> : null}
          {!isAdmin ? <p className="mt-1 text-xs text-muted">Admin only</p> : null}
        </div>
        <label className="inline-flex items-center gap-2 text-sm font-medium">
          <span>Pause</span>
          <input
            aria-label="Pause executor"
            role="switch"
            type="checkbox"
            checked={paused}
            disabled={!isAdmin || !state || Boolean(state.error) || Boolean(statusError) || pending}
            onChange={() => {
              const nextPaused = !paused;
              const message = nextPaused
                ? "Pause executor? New jobs will remain pending; running jobs will continue."
                : "Resume executor? Pending jobs may start running.";
              if (window.confirm(message)) onChange(nextPaused);
            }}
            className="peer sr-only"
          />
          <span aria-hidden className="relative h-6 w-11 rounded-full bg-slate-300 transition-colors peer-checked:bg-primary peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary peer-disabled:opacity-50 after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow-sm after:transition-transform peer-checked:after:translate-x-5" />
        </label>
      </div>
      {capacity ? (
        <div className="mt-3 grid gap-3 border-t border-border pt-3">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Executor capacity">
            <MiniStat label="Desired" value={capacity.desired} />
            <MiniStat label="Live" value={capacity.live} />
            <MiniStat label="Busy" value={capacity.busy} />
            <MiniStat label="Draining" value={capacity.draining} />
          </div>
          <form
            className="flex flex-wrap items-end gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (validWorkers && onResize) onResize(parsedWorkers);
            }}
          >
            <label className="grid gap-1 text-xs font-semibold text-muted">
              Desired workers
              <input
                aria-label="Desired workers"
                className="control w-28"
                type="number"
                min="1"
                step="1"
                value={desiredWorkers}
                disabled={!isAdmin || resizePending}
                onChange={(event) => setDesiredWorkers(event.target.value)}
              />
            </label>
            <button
              type="submit"
              className="h-9 rounded-md bg-primary px-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
              disabled={!isAdmin || resizePending || !validWorkers || parsedWorkers === capacity.desired}
            >
              {resizePending ? "Resizing…" : "Resize"}
            </button>
          </form>
        </div>
      ) : null}
      {statusError ? <Banner tone="error" text={statusError.message} /> : null}
      {state?.error ? <Banner tone="error" text={state.error} /> : null}
      {actionError ? <Banner tone="error" text={`Action failed: ${actionError}`} /> : null}
      {resizeError ? <Banner tone="error" text={`Resize failed: ${resizeError}`} /> : null}
    </Panel>
  );
}

function SectionLink({ href, active, children, onNavigate }: { href: string; active: boolean; children: React.ReactNode; onNavigate?: (path: string) => void }) {
  return (
    <a
      className={cn("inline-flex h-8 min-w-0 flex-1 items-center justify-center gap-1 rounded-md px-1.5 text-xs font-semibold sm:flex-none sm:gap-1.5 sm:px-3 sm:text-sm [&>span]:truncate [&>svg]:shrink-0", active ? "bg-primary text-white shadow-sm" : "text-muted hover:bg-slate-50 hover:text-foreground")}
      href={href}
      onClick={(event) => {
        if (!onNavigate || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
        event.preventDefault();
        onNavigate(href);
      }}
    >
      {children}
    </a>
  );
}

function JobDetailPage({
  jobId,
  detail,
  selectedJob,
  user,
  onBackToDashboard,
  onRetry,
  onDismiss,
  onCancel,
  onRefresh,
}: {
  jobId: number;
  detail: React.ReactNode;
  selectedJob: Job | null;
  user: UserProfile | undefined;
  onBackToDashboard: () => void;
  onRetry: (jobId: number) => Promise<void>;
  onDismiss: (jobId: number) => Promise<void>;
  onCancel: (jobId: number, reason?: string) => Promise<void>;
  onRefresh: () => void;
}) {
  const [retrying, setRetrying] = React.useState(false);
  const [dismissing, setDismissing] = React.useState(false);
  const [cancelling, setCancelling] = React.useState(false);
  const canRetry = Boolean(user?.is_admin && selectedJob && isRetryableStatus(selectedJob.status) && selectedJob.decision === "auto_trusted");
  const canDismiss = Boolean(user?.is_admin && selectedJob && isDismissableStatus(selectedJob.status));
  const canCancel = Boolean(selectedJob && canCancelJob(selectedJob, user));
  const retryLabel = retrying ? "Retrying..." : "Retry";
  const dismissLabel = dismissing ? "Dismissing..." : "Dismiss";
  const cancelLabel = cancelling ? "Cancelling..." : "Cancel";
  return (
    <div className="grid min-w-0 gap-3 sm:gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <a
          className="inline-flex h-9 items-center gap-2 rounded-md border border-border px-3 text-sm font-semibold text-foreground hover:bg-slate-50"
          href="/"
          onClick={(event) => {
            if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
            event.preventDefault();
            onBackToDashboard();
          }}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Dashboard
        </a>
        <div className="flex items-center gap-2">
          {canRetry ? (
            <button
              className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-primary px-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
              type="button"
              disabled={retrying}
              onClick={async () => {
                if (!window.confirm(`Retry job #${jobId}?`)) return;
                setRetrying(true);
                try {
                  await onRetry(jobId);
                } finally {
                  setRetrying(false);
                }
              }}
            >
              <RotateCcw className="h-4 w-4" aria-hidden />
              {retryLabel}
            </button>
          ) : null}
          {canDismiss ? (
            <button
              className="inline-flex h-9 items-center justify-center gap-2 rounded-md border border-border bg-white px-3 text-sm font-semibold text-foreground hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
              type="button"
              disabled={dismissing}
              onClick={async () => {
                if (!window.confirm(`Dismiss job #${jobId}?`)) return;
                setDismissing(true);
                try {
                  await onDismiss(jobId);
                } finally {
                  setDismissing(false);
                }
              }}
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden />
              {dismissLabel}
            </button>
          ) : null}
          {canCancel ? (
            <button
              className="inline-flex h-9 items-center justify-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
              type="button"
              disabled={cancelling}
              onClick={async () => {
                const reason = window.prompt(`Cancel job #${jobId}? Optional reason:`);
                if (reason === null) return;
                setCancelling(true);
                try {
                  await onCancel(jobId, reason);
                } finally {
                  setCancelling(false);
                }
              }}
            >
              <X className="h-4 w-4" aria-hidden />
              {cancelLabel}
            </button>
          ) : null}
          <RefreshButton onClick={onRefresh} />
        </div>
      </div>
      <Panel title={`Job #${jobId}`} className="p-3 sm:p-4">
        {detail}
      </Panel>
    </div>
  );
}

function JobDetailStatus({
  selectedJobId,
  selectedJob,
  loading,
  error,
  session,
  sessionEvents,
  transcript,
  now,
}: {
  selectedJobId: number | null;
  selectedJob: Job | null;
  loading: boolean;
  error: Error | null;
  session: SessionCorrelation | undefined;
  sessionEvents: SessionEvent[] | undefined;
  transcript: TranscriptEntry[] | undefined;
  now: number;
}) {
  if (selectedJob) return <JobDetail job={selectedJob} session={session} sessionEvents={sessionEvents} transcript={transcript} now={now} />;
  if (selectedJobId !== null && loading) return <EmptyState text="Loading selected job..." />;
  if (selectedJobId !== null && error) return <Banner tone="error" text={`Job #${selectedJobId}: ${error.message}`} />;
  return <EmptyState text="Select a job to inspect its timeline, worklog and GitHub links." />;
}

function KnowledgePage({
  data,
  loading,
  error,
  repo,
  status,
  activeTab: selectedTab,
  user,
  now,
  onRepoChange,
  onStatusChange,
  onTabChange,
  onApprove,
  onReject,
  onUpdateRuleScope,
  onDeleteRule,
  onRefresh,
  hasMore = false,
  loadingMore = false,
  onLoadMore = () => undefined,
}: {
  data: KnowledgeResponse | undefined;
  loading: boolean;
  error: Error | null;
  repo: string;
  status: string;
  activeTab?: KnowledgeTab;
  user: UserProfile | undefined;
  now: number;
  onRepoChange: (repo: string) => void;
  onStatusChange: (status: string) => void;
  onTabChange?: (tab: KnowledgeTab) => void;
  onApprove: (proposalId: string) => Promise<void>;
  onReject: (proposalId: string) => Promise<void>;
  onUpdateRuleScope: (ruleId: string, scope: string) => Promise<void>;
  onDeleteRule: (ruleId: string) => Promise<void>;
  onRefresh: () => void;
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
}) {
  const summary = data?.summary ?? {};
  const [localTab, setLocalTab] = React.useState<KnowledgeTab>("proposals");
  const activeTab = selectedTab ?? localTab;
  const changeTab = (tab: KnowledgeTab) => {
    setLocalTab(tab);
    onTabChange?.(tab);
  };
  const proposalCount = summary.proposals ?? (
    (summary.proposed ?? 0)
    + (summary.approved ?? 0)
    + (summary.rejected ?? 0)
    + (summary.errors ?? 0)
  );
  const tabs: Array<{ id: KnowledgeTab; label: string; count: number }> = [
    { id: "proposals", label: "Proposals", count: proposalCount },
    { id: "rules", label: "Rules", count: summary.rules ?? 0 },
    { id: "events", label: "Events", count: summary.events ?? 0 },
  ];
  return (
    <div className="grid min-w-0 gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <Brain className="h-5 w-5 text-muted" aria-hidden />
            Acquired knowledge
          </h2>
          <p className="text-xs text-muted">Captured feedback, proposed rules and curated agent memory.</p>
        </div>
        <RefreshButton onClick={onRefresh} />
      </div>

      {error ? <Banner tone="error" text={error.message} /> : null}

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Knowledge metrics">
        <Metric title="Proposed" value={summary.proposed ?? 0} icon={<Clock3 className="h-5 w-5" />} />
        <Metric title="Approved" value={summary.approved ?? 0} icon={<CheckCircle2 className="h-5 w-5" />} />
        <Metric title="Rules" value={summary.rules ?? 0} icon={<ShieldCheck className="h-5 w-5" />} />
        <Metric title="Events" value={summary.events ?? 0} icon={<Activity className="h-5 w-5" />} />
      </section>

      <Panel title="Filters" className="p-3">
        <div className={cn("grid gap-3", activeTab === "proposals" ? "md:grid-cols-[minmax(0,1fr)_220px]" : "md:grid-cols-[minmax(0,1fr)]")}>
          <Field label="Repository">
            <select className="control" value={repo} onChange={(event) => onRepoChange(event.target.value)}>
              <option value="">All repositories</option>
              {(data?.repositories ?? []).map((item) => (
                <option value={item} key={item}>{item}</option>
              ))}
            </select>
          </Field>
          {activeTab === "proposals" ? (
            <Field label="Proposal status">
              <select className="control" value={status} onChange={(event) => onStatusChange(event.target.value)}>
                <option value="">All statuses</option>
                <option value="proposed">proposed</option>
                <option value="approved">approved</option>
                <option value="rejected">rejected</option>
                <option value="error">error</option>
              </select>
            </Field>
          ) : null}
        </div>
      </Panel>

      <Panel
        title="Knowledge records"
        action={
          <div className="flex max-w-full flex-wrap rounded-md border border-border bg-white p-0.5" role="tablist" aria-label="Knowledge record type">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                className={cn("inline-flex h-8 items-center gap-1.5 rounded px-2.5 text-xs font-semibold", activeTab === tab.id ? "bg-primary text-white" : "text-muted hover:bg-slate-50 hover:text-foreground")}
                type="button"
                role="tab"
                aria-label={`${tab.label} (${tab.count})`}
                aria-selected={activeTab === tab.id}
                onClick={() => changeTab(tab.id)}
              >
                <span>{tab.label}</span>
                <span className={cn("rounded-sm border px-1 font-mono text-[10px]", activeTab === tab.id ? "border-white/40 text-white" : "border-border text-muted")}>{tab.count}</span>
              </button>
            ))}
          </div>
        }
      >
        {activeTab === "proposals" ? <KnowledgeProposals proposals={data?.proposals ?? []} loading={loading} isAdmin={Boolean(user?.is_admin)} now={now} onApprove={onApprove} onReject={onReject} /> : null}
        {activeTab === "rules" ? <KnowledgeRules rules={data?.rules ?? []} loading={loading} now={now} onUpdateRuleScope={onUpdateRuleScope} onDeleteRule={onDeleteRule} /> : null}
        {activeTab === "events" ? <KnowledgeEvents events={data?.events ?? []} loading={loading} now={now} /> : null}
        {hasMore ? (
          <div className="mt-3 flex justify-center border-t border-border pt-3">
            <button className="button-secondary" type="button" disabled={loadingMore} onClick={onLoadMore}>
              {loadingMore ? "Loading more..." : "Load more knowledge records"}
            </button>
          </div>
        ) : null}
      </Panel>
    </div>
  );
}

function KnowledgeProposals({
  proposals,
  loading,
  isAdmin,
  now,
  onApprove,
  onReject,
}: {
  proposals: KnowledgeProposal[];
  loading: boolean;
  isAdmin: boolean;
  now: number;
  onApprove: (proposalId: string) => Promise<void>;
  onReject: (proposalId: string) => Promise<void>;
}) {
  const [busyId, setBusyId] = React.useState<string | null>(null);
  if (loading && proposals.length === 0) return <EmptyState text="Loading proposals..." />;
  if (proposals.length === 0) return <EmptyState text="No proposals match the current filters." />;
  return (
    <div className="grid gap-2">
      {proposals.map((proposal) => (
        <article key={proposal.id} className="grid min-w-0 gap-2 rounded-md border border-border bg-white p-3">
          <KnowledgeRowHeader scope={proposal.scope} type={proposal.type} confidence={proposal.confidence} status={proposal.status} timestamp={proposal.updated_at} now={now} />
          <p className="min-w-0 break-words text-sm font-medium [overflow-wrap:anywhere]">{proposal.rule || proposal.reason || "No reusable rule proposed."}</p>
          {proposal.reason ? <p className="min-w-0 break-words text-xs text-muted [overflow-wrap:anywhere]">{proposal.reason}</p> : null}
          {proposal.source_event ? <KnowledgeSourceEvent event={proposal.source_event} /> : <p className="font-mono text-xs text-muted">Source event {proposal.event_id}</p>}
          {proposal.error ? <Banner tone="error" text={proposal.error} /> : null}
          {isAdmin && proposal.status === "proposed" ? (
            <div className="flex flex-wrap gap-2">
              <button
                className="inline-flex h-8 items-center gap-2 rounded-md bg-primary px-3 text-sm font-semibold text-white disabled:opacity-60"
                type="button"
                disabled={busyId === proposal.id}
                onClick={async () => {
                  setBusyId(proposal.id);
                  try {
                    await onApprove(proposal.id);
                  } finally {
                    setBusyId(null);
                  }
                }}
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden />
                Approve
              </button>
              <button
                className="inline-flex h-8 items-center gap-2 rounded-md border border-border px-3 text-sm font-semibold text-foreground hover:bg-slate-50 disabled:opacity-60"
                type="button"
                disabled={busyId === proposal.id}
                onClick={async () => {
                  setBusyId(proposal.id);
                  try {
                    await onReject(proposal.id);
                  } finally {
                    setBusyId(null);
                  }
                }}
              >
                <X className="h-4 w-4" aria-hidden />
                Reject
              </button>
            </div>
          ) : null}
        </article>
      ))}
    </div>
  );
}

function KnowledgeSourceEvent({ event }: { event: KnowledgeEvent }) {
  const actor = event.trigger_actor || (event.actor !== "github" ? event.actor : null);
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2 rounded-md border border-border bg-slate-50 px-2 py-1.5">
      <ActorLabel actor={actor} avatarUrl={event.trigger_actor_avatar_url} framed />
      {event.source_job_id ? (
        <a className="inline-flex h-7 items-center gap-1 rounded-md border border-border bg-white px-2 text-xs font-semibold text-foreground hover:bg-slate-50" href={jobPath(event.source_job_id)}>
          <Link className="h-3.5 w-3.5" aria-hidden />
          Job #{event.source_job_id}
        </a>
      ) : null}
      {event.github_urls.length > 0 ? <GitHubLinkList urls={event.github_urls} compact /> : <span className="font-mono text-xs text-muted">No GitHub link</span>}
    </div>
  );
}

function knowledgeRuleScopeOptions(scope: string) {
  const options = [{ value: "global", label: "global" }];
  if (scope.startsWith("repo:")) {
    const repo = scope.slice("repo:".length);
    const [owner, name] = repo.split("/", 2);
    if (owner && name) {
      options.push({ value: `org:${owner}`, label: `org:${owner}` });
      options.push({ value: `repo:${owner}/${name}`, label: `repo:${owner}/${name}` });
    }
  } else if (scope.startsWith("org:")) {
    options.push({ value: scope, label: scope });
  }
  if (!options.some((option) => option.value === scope)) options.push({ value: scope, label: scope });
  return options;
}

function KnowledgeRules({
  rules,
  loading,
  now,
  onUpdateRuleScope,
  onDeleteRule,
}: {
  rules: KnowledgeRule[];
  loading: boolean;
  now: number;
  onUpdateRuleScope: (ruleId: string, scope: string) => Promise<void>;
  onDeleteRule: (ruleId: string) => Promise<void>;
}) {
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [draftScope, setDraftScope] = React.useState("");
  if (loading && rules.length === 0) return <EmptyState text="Loading curated rules..." />;
  if (rules.length === 0) return <EmptyState text="No curated rules match the current filters." />;
  return (
    <div className="grid gap-2">
      {rules.map((rule) => {
        const sources = rule.source_event_details ?? [];
        const primarySource = sources[0];
        const actor = primarySource ? primarySource.trigger_actor || (primarySource.actor !== "github" ? primarySource.actor : null) : null;
        const sourceUrls = sources.flatMap((source) => source.github_urls ?? []);
        const scopeOptions = knowledgeRuleScopeOptions(rule.scope);
        const isEditing = editingId === rule.id;
        const isBusy = busyId === rule.id;
        const canManage = Boolean(rule.can_manage);
        return (
          <article key={rule.id} className="grid min-w-0 gap-2 rounded-md border border-border bg-white p-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <KnowledgeRowHeader scope={rule.scope} type={rule.type} confidence={rule.confidence} status={`${rule.observations} observation${rule.observations === 1 ? "" : "s"}`} timestamp={rule.last_seen} now={now} />
              {canManage ? (
                <div className="flex flex-wrap items-end gap-2">
                  {isEditing ? (
                    <>
                      <Field label="Scope">
                        <select
                          className="control h-8 min-w-[180px] py-1 text-xs"
                          value={draftScope}
                          disabled={isBusy}
                          onChange={(event) => setDraftScope(event.target.value)}
                        >
                          {scopeOptions.map((option) => (
                            <option value={option.value} key={option.value}>{option.label}</option>
                          ))}
                        </select>
                      </Field>
                      <button
                        className="inline-flex h-8 items-center gap-2 rounded-md border border-border px-3 text-sm font-semibold text-foreground hover:bg-slate-50 disabled:opacity-60"
                        type="button"
                        disabled={isBusy || draftScope === rule.scope}
                        title="Save scope"
                        onClick={async () => {
                          if (draftScope === rule.scope) return;
                          setBusyId(rule.id);
                          try {
                            await onUpdateRuleScope(rule.id, draftScope);
                            setEditingId(null);
                          } finally {
                            setBusyId(null);
                          }
                        }}
                      >
                        <Save className="h-4 w-4" aria-hidden />
                        Save
                      </button>
                      <button
                        className="inline-flex h-8 items-center gap-2 rounded-md border border-border px-3 text-sm font-semibold text-muted hover:bg-slate-50 disabled:opacity-60"
                        type="button"
                        disabled={isBusy}
                        title="Cancel scope edit"
                        onClick={() => {
                          setEditingId(null);
                          setDraftScope("");
                        }}
                      >
                        <X className="h-4 w-4" aria-hidden />
                        Cancel
                      </button>
                    </>
                  ) : (
                    <button
                      className="inline-flex h-8 items-center gap-2 rounded-md border border-border px-3 text-sm font-semibold text-foreground hover:bg-slate-50 disabled:opacity-60"
                      type="button"
                      disabled={isBusy}
                      title="Edit scope"
                      onClick={() => {
                        setEditingId(rule.id);
                        setDraftScope(rule.scope);
                      }}
                    >
                      <Pencil className="h-4 w-4" aria-hidden />
                      Edit
                    </button>
                  )}
                  <button
                    className="inline-flex h-8 items-center gap-2 rounded-md border border-red-200 px-3 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
                    type="button"
                    disabled={isBusy}
                    onClick={async () => {
                      if (!window.confirm("Delete this curated rule?")) return;
                      setBusyId(rule.id);
                      try {
                        await onDeleteRule(rule.id);
                      } finally {
                        setBusyId(null);
                      }
                    }}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                    Delete
                  </button>
                </div>
              ) : null}
            </div>
            <p className="min-w-0 break-words text-sm font-medium [overflow-wrap:anywhere]">{rule.rule}</p>
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <ActorLabel actor={actor} avatarUrl={primarySource?.trigger_actor_avatar_url} framed />
              {primarySource?.source_job_id ? (
                <a className="inline-flex h-7 items-center gap-1 rounded-md border border-border px-2 text-xs font-semibold text-foreground hover:bg-white" href={jobPath(primarySource.source_job_id)}>
                  <Link className="h-3.5 w-3.5" aria-hidden />
                  Job #{primarySource.source_job_id}
                </a>
              ) : null}
              {sourceUrls.length > 0 ? <GitHubLinkList urls={sourceUrls} compact /> : <span className="font-mono text-xs text-muted">No GitHub link</span>}
            </div>
          </article>
        );
      })}
    </div>
  );
}

function KnowledgeEvents({ events, loading, now }: { events: KnowledgeEvent[]; loading: boolean; now: number }) {
  if (loading && events.length === 0) return <EmptyState text="Loading captured events..." />;
  if (events.length === 0) return <EmptyState text="No captured feedback events match the current filters." />;
  return (
    <div className="grid gap-2">
      {events.map((event) => {
        const actor = event.trigger_actor || (event.actor !== "github" ? event.actor : null);
        return (
          <details key={event.id} className="group rounded-md border border-border bg-white">
            <summary className="grid cursor-pointer list-none gap-2 px-3 py-2 marker:hidden hover:bg-slate-50">
              <div className="flex min-w-0 items-center justify-between gap-2">
                <span className="inline-flex min-w-0 items-center gap-2 font-mono text-xs font-semibold text-muted">
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 transition-transform group-open:rotate-180" aria-hidden />
                  <span className="truncate">{repoFromScope(event.scope)}</span>
                </span>
                <span className="shrink-0 font-mono text-xs text-muted"><TimeText value={event.occurred_at} relative now={now} /></span>
              </div>
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <ActorLabel actor={actor} avatarUrl={event.trigger_actor_avatar_url} framed />
                {event.source_job_id ? (
                  <a className="inline-flex h-7 items-center gap-1 rounded-md border border-border px-2 text-xs font-semibold text-foreground hover:bg-white" href={jobPath(event.source_job_id)}>
                    <Link className="h-3.5 w-3.5" aria-hidden />
                    Job #{event.source_job_id}
                  </a>
                ) : null}
                {event.github_urls.length > 0 ? <GitHubLinkList urls={event.github_urls} compact /> : <span className="font-mono text-xs text-muted">No GitHub link</span>}
              </div>
              <p className="line-clamp-2 break-words text-sm [overflow-wrap:anywhere]">{event.comment}</p>
            </summary>
            <div className="grid gap-2 border-t border-border px-3 py-2">
              <div>
                <h3 className="mb-1 text-xs font-semibold text-muted">GitHub links</h3>
                {event.github_urls.length > 0 ? <GitHubLinkList urls={event.github_urls} /> : <p className="text-xs text-muted">No links recorded.</p>}
              </div>
              <pre className="max-h-72 overflow-auto rounded-md bg-slate-950 px-3 py-2 font-mono text-xs leading-relaxed text-slate-100">{JSON.stringify(event.context, null, 2)}</pre>
            </div>
          </details>
        );
      })}
    </div>
  );
}

function McpPage({
  tokens,
  loading,
  error,
  user,
  ownerOptions,
  dashboardUrl,
  dashboardUrlSource,
  now,
  onCreate,
  onUpdateOwner,
  onRevoke,
  onRefresh,
}: {
  tokens: McpTokenRecord[] | undefined;
  loading: boolean;
  error: Error | null;
  user: UserProfile | undefined;
  ownerOptions: UserProfile[];
  dashboardUrl?: string;
  dashboardUrlSource?: "configured" | "forwarded" | "request";
  now: number;
  onCreate: (name: string, userLogin?: string) => Promise<McpTokenCreateResponse>;
  onUpdateOwner: (tokenId: string, userLogin: string) => Promise<void>;
  onRevoke: (tokenId: string) => Promise<void>;
  onRefresh: () => void;
}) {
  const [name, setName] = React.useState("");
  const [userLogin, setUserLogin] = React.useState("");
  const [creating, setCreating] = React.useState(false);
  const [revokingId, setRevokingId] = React.useState<string | null>(null);
  const [updatingOwnerId, setUpdatingOwnerId] = React.useState<string | null>(null);
  const [createdToken, setCreatedToken] = React.useState<McpTokenCreateResponse | null>(null);
  const [actionError, setActionError] = React.useState("");
  const activeTokens = tokens ?? [];
  const selectedOwner = ownerOptions.find((option) => option.login === userLogin);
  React.useEffect(() => {
    if (!user?.is_admin) return;
    if (userLogin && ownerOptions.some((option) => option.login === userLogin)) return;
    setUserLogin(user?.login || ownerOptions[0]?.login || "");
  }, [ownerOptions, user?.is_admin, user?.login, userLogin]);
  const publicBaseUrl = (dashboardUrl || (typeof window === "undefined" ? "" : window.location.origin)).replace(/\/$/, "");
  const mcpDashboardUrl = `${publicBaseUrl}/mcp`;
  const mcpEndpointUrl = `${publicBaseUrl}/api/mcp`;
  return (
    <div className="grid min-w-0 gap-4">
      <PageTitle icon={<KeyRound className="h-5 w-5 text-muted" aria-hidden />} title="MCP access" subtitle={user?.is_admin ? "Issue and revoke globally readable knowledge tokens for any dashboard user." : "Issue and revoke globally readable knowledge tokens linked to your user."} action={<RefreshButton onClick={onRefresh} />} />
      {error ? <Banner tone="error" text={error.message} /> : null}
      {actionError ? <Banner tone="error" text={actionError} /> : null}
      <McpSetupGuide dashboardUrl={mcpDashboardUrl} endpointUrl={mcpEndpointUrl} dashboardUrlSource={dashboardUrlSource ?? "request"} />
      {createdToken ? (
        <section className="rounded-md border border-emerald-300 bg-emerald-50 p-3 text-emerald-950" aria-label="Created MCP token">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold">Token created</h2>
              <p className="mt-1 text-xs text-emerald-800">This secret is shown once. Store it in the local agent environment before leaving this page.</p>
            </div>
            <button className="inline-flex h-8 items-center gap-2 rounded-md border border-emerald-300 bg-white px-3 text-sm font-semibold text-emerald-900 hover:bg-emerald-100" type="button" onClick={() => setCreatedToken(null)}>
              <X className="h-4 w-4" aria-hidden />
              Hide
            </button>
          </div>
          <pre className="mt-3 overflow-auto rounded bg-emerald-950 px-3 py-2 font-mono text-xs text-emerald-50">{createdToken.token}</pre>
        </section>
      ) : null}
      <Panel title="Create token">
        <form
          className={user?.is_admin ? "grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(12rem,16rem)_auto]" : "grid gap-3 md:grid-cols-[minmax(0,1fr)_auto]"}
          onSubmit={async (event) => {
            event.preventDefault();
            const cleanName = name.trim();
            if (!cleanName) return;
            setCreating(true);
            setActionError("");
            try {
              const created = await onCreate(cleanName, user?.is_admin ? userLogin : undefined);
              setCreatedToken(created);
              setName("");
            } catch (err) {
              setActionError(err instanceof Error ? err.message : String(err));
            } finally {
              setCreating(false);
            }
          }}
        >
          <Field label="Token name">
            <input className="control" value={name} placeholder="local agent" disabled={creating} onChange={(event) => setName(event.target.value)} />
          </Field>
          {user?.is_admin ? (
            <Field label="Lifecycle owner">
              <McpUserSelect
                ariaLabel="Lifecycle owner"
                value={userLogin}
                ownerOptions={ownerOptions}
                disabled={creating || ownerOptions.length === 0}
                selectedSuffix={(option) => option.login === user?.login ? " (you)" : ""}
                emptyLabel="No known users"
                onChange={setUserLogin}
              />
              {selectedOwner ? <span className="font-normal text-muted">Token management will be linked to @{selectedOwner.login}; this does not restrict repository reads.</span> : null}
            </Field>
          ) : null}
          <button className="inline-flex h-9 items-center justify-center gap-2 self-end rounded-md bg-primary px-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60" type="submit" disabled={creating || !name.trim() || Boolean(user?.is_admin && !userLogin)}>
            <KeyRound className="h-4 w-4" aria-hidden />
            {creating ? "Creating..." : "Create token"}
          </button>
        </form>
      </Panel>
      <Panel title="Active tokens">
        <McpTokenList tokens={activeTokens} loading={loading} now={now} ownerOptions={ownerOptions} canManageOwners={Boolean(user?.is_admin)} revokingId={revokingId} updatingOwnerId={updatingOwnerId} onUpdateOwner={async (tokenId, owner) => {
          setUpdatingOwnerId(tokenId);
          setActionError("");
          try {
            await onUpdateOwner(tokenId, owner);
          } catch (err) {
            setActionError(err instanceof Error ? err.message : String(err));
          } finally {
            setUpdatingOwnerId(null);
          }
        }} onRevoke={async (tokenId) => {
          if (!window.confirm("Revoke this MCP token?")) return;
          setRevokingId(tokenId);
          setActionError("");
          try {
            await onRevoke(tokenId);
          } catch (err) {
            setActionError(err instanceof Error ? err.message : String(err));
          } finally {
            setRevokingId(null);
          }
        }} />
      </Panel>
    </div>
  );
}

function McpSetupGuide({ dashboardUrl, endpointUrl, dashboardUrlSource }: { dashboardUrl: string; endpointUrl: string; dashboardUrlSource: "configured" | "forwarded" | "request" }) {
  const sourceLabel = dashboardUrlSource === "configured" ? "Configured public URL" : dashboardUrlSource === "forwarded" ? "Forwarded public URL" : "Needs public URL";
  const needsPublicUrlConfig = dashboardUrlSource === "request";
  const displayDashboardUrl = needsPublicUrlConfig ? "Set GITHUB_AGENT_BRIDGE_DASHBOARD_PUBLIC_URL or forward X-Forwarded-* headers" : dashboardUrl;
  const displayEndpointUrl = needsPublicUrlConfig ? "Public dashboard URL required before connecting remote agents" : endpointUrl;
  const configEndpointUrl = needsPublicUrlConfig ? "https://bridge.example.com/api/mcp" : endpointUrl;
  const agentConfig = `{
  "mcpServers": {
    "github-agent-bridge": {
      "url": "${configEndpointUrl}",
      "headers": {
        "Authorization": "Bearer \${GITHUB_AGENT_BRIDGE_MCP_TOKEN}"
      }
    }
  }
}`;
  return (
    <Panel title="Connect an agent">
      {needsPublicUrlConfig ? (
        <Banner tone="warning" text="Set GITHUB_AGENT_BRIDGE_DASHBOARD_PUBLIC_URL, or forward X-Forwarded-* headers from the proxy, before connecting remote agents." />
      ) : null}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 gap-3">
          <div className="min-w-0 rounded-md border border-border bg-white p-3">
            <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
              <ExternalLink className="h-4 w-4 text-muted" aria-hidden />
              Public dashboard URL
              <span className="rounded-sm border border-border bg-slate-50 px-1.5 py-0.5 font-mono text-[11px] font-normal text-muted">{sourceLabel}</span>
            </div>
            <p className="mt-1 text-xs text-muted">Share this page URL with bridge admins only after it resolves to the external dashboard origin.</p>
            <pre className="mt-3 overflow-auto rounded-md bg-slate-950 px-3 py-2 font-mono text-xs text-slate-100">{displayDashboardUrl}</pre>
          </div>
          <div className="min-w-0 rounded-md border border-border bg-white p-3">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <ExternalLink className="h-4 w-4 text-muted" aria-hidden />
              HTTP MCP endpoint
            </div>
            <p className="mt-1 text-xs text-muted">Remote agents connect directly with a bearer token; no local `gab` binary is required on the agent host.</p>
            <pre className="mt-3 overflow-auto rounded-md bg-slate-950 px-3 py-2 font-mono text-xs text-slate-100">{displayEndpointUrl}</pre>
          </div>
        </div>
        <div className="grid min-w-0 gap-3">
          <div className="min-w-0 rounded-md border border-border bg-white p-3">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <KeyRound className="h-4 w-4 text-muted" aria-hidden />
              Agent config
            </div>
            <p className="mt-1 text-xs text-muted">Create a token below, then store the one-time secret as `GITHUB_AGENT_BRIDGE_MCP_TOKEN` for the agent.</p>
            <pre className="mt-3 max-h-64 overflow-auto rounded-md bg-slate-950 px-3 py-2 font-mono text-xs leading-relaxed text-slate-100">{agentConfig}</pre>
          </div>
          <div className="min-w-0 rounded-md border border-border bg-white p-3">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Brain className="h-4 w-4 text-muted" aria-hidden />
              Agent prompt
            </div>
            <p className="mt-1 text-xs text-muted">Ask the agent to use the read-only bridge knowledge server before acting on repository work.</p>
            <pre className="mt-3 max-h-40 overflow-auto rounded-md bg-slate-950 px-3 py-2 font-mono text-xs leading-relaxed text-slate-100">Use the github-agent-bridge MCP server for repository knowledge. Query list_repositories and list_knowledge before making repository decisions.</pre>
          </div>
        </div>
      </div>
    </Panel>
  );
}

function PageTitle({ icon, title, subtitle, action }: { icon: React.ReactNode; title: string; subtitle: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          {icon}
          {title}
        </h2>
        <p className="text-xs text-muted">{subtitle}</p>
      </div>
      {action}
    </div>
  );
}

function McpTokenList({
  tokens,
  loading,
  now,
  ownerOptions,
  canManageOwners,
  revokingId,
  updatingOwnerId,
  onUpdateOwner,
  onRevoke,
}: {
  tokens: McpTokenRecord[];
  loading: boolean;
  now: number;
  ownerOptions: UserProfile[];
  canManageOwners: boolean;
  revokingId: string | null;
  updatingOwnerId: string | null;
  onUpdateOwner: (tokenId: string, userLogin: string) => Promise<void>;
  onRevoke: (tokenId: string) => Promise<void>;
}) {
  if (loading && tokens.length === 0) return <EmptyState text="Loading MCP tokens..." />;
  if (tokens.length === 0) return <EmptyState text="No active MCP tokens." />;
  return (
    <>
      <div className="grid gap-2 md:hidden">
        {tokens.map((token) => (
          <article key={token.id} className="grid min-w-0 gap-3 rounded-md border border-border bg-white p-3">
            <div className="min-w-0">
              <h3 className="break-words text-sm font-semibold [overflow-wrap:anywhere]">{token.name}</h3>
              <div className="mt-1 break-all font-mono text-xs text-muted">{token.id}</div>
              {canManageOwners ? <McpOwnerSelect token={token} ownerOptions={ownerOptions} disabled={updatingOwnerId === token.id} onUpdateOwner={onUpdateOwner} /> : token.user_login ? <div className="mt-1 text-xs text-muted">Lifecycle owner: @{token.user_login}</div> : null}
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <MiniStat label="Created" value={<TimeText value={token.created_at} relative now={now} />} />
              <MiniStat label="Last used" value={token.last_used_at ? <TimeText value={token.last_used_at} relative now={now} /> : "never"} />
            </div>
            <button className="inline-flex h-8 items-center justify-center gap-2 rounded-md border border-red-200 px-3 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60" type="button" disabled={revokingId === token.id} onClick={() => onRevoke(token.id)}>
              <Trash2 className="h-4 w-4" aria-hidden />
              {revokingId === token.id ? "Revoking..." : "Revoke"}
            </button>
          </article>
        ))}
      </div>
      <div className="hidden overflow-auto rounded-md border border-border md:block">
        <table className="min-w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-border bg-slate-50 text-left text-xs text-muted">
              <th className="px-3 py-2 font-semibold">Name</th>
              <th className="px-3 py-2 font-semibold">Lifecycle owner</th>
              <th className="px-3 py-2 font-semibold">Created</th>
              <th className="px-3 py-2 font-semibold">Last used</th>
              <th className="px-3 py-2 font-semibold">ID</th>
              <th className="px-3 py-2 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {tokens.map((token) => (
              <tr key={token.id} className="border-b border-border last:border-b-0">
                <td className="px-3 py-3 font-semibold">{token.name}</td>
                <td className="px-3 py-3 text-xs text-muted">
                  {canManageOwners ? <McpOwnerSelect token={token} ownerOptions={ownerOptions} disabled={updatingOwnerId === token.id} onUpdateOwner={onUpdateOwner} /> : token.user_login ? `@${token.user_login}` : "unassigned"}
                </td>
                <td className="px-3 py-3 font-mono text-xs"><TimeText value={token.created_at} relative now={now} /></td>
                <td className="px-3 py-3 font-mono text-xs">{token.last_used_at ? <TimeText value={token.last_used_at} relative now={now} /> : "never"}</td>
                <td className="px-3 py-3 font-mono text-xs text-muted">{token.id}</td>
                <td className="px-3 py-3 text-right">
                  <button className="inline-flex h-8 items-center gap-2 rounded-md border border-red-200 px-3 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60" type="button" disabled={revokingId === token.id} onClick={() => onRevoke(token.id)}>
                    <Trash2 className="h-4 w-4" aria-hidden />
                    {revokingId === token.id ? "Revoking..." : "Revoke"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function McpOwnerSelect({ token, ownerOptions, disabled, onUpdateOwner }: { token: McpTokenRecord; ownerOptions: UserProfile[]; disabled: boolean; onUpdateOwner: (tokenId: string, userLogin: string) => Promise<void> }) {
  const value = token.user_login ?? "";
  return (
    <McpUserSelect
      ariaLabel={`Lifecycle owner for ${token.name}`}
      value={value}
      ownerOptions={ownerOptions}
      disabled={disabled || ownerOptions.length === 0}
      emptyLabel="Select owner"
      size="compact"
      onChange={(nextOwner) => {
        if (!nextOwner || nextOwner === token.user_login) return;
        void onUpdateOwner(token.id, nextOwner);
      }}
    />
  );
}

function McpUserSelect({
  value,
  ownerOptions,
  disabled,
  onChange,
  ariaLabel,
  selectedSuffix,
  emptyLabel,
  size = "default",
}: {
  value: string;
  ownerOptions: UserProfile[];
  disabled: boolean;
  onChange: (userLogin: string) => void;
  ariaLabel: string;
  selectedSuffix?: (option: UserProfile) => string;
  emptyLabel: string;
  size?: "default" | "compact";
}) {
  const selected = ownerOptions.find((option) => option.login === value);
  const selectedLabel = selected ? `@${selected.login}${selectedSuffix?.(selected) ?? ""}` : emptyLabel;
  return (
    <div className={cn("relative flex min-w-0 items-center gap-2 rounded-md border border-border bg-panel text-foreground focus-within:border-primary focus-within:ring-1 focus-within:ring-primary", disabled ? "opacity-60" : "", size === "compact" ? "h-8 w-44 max-w-full px-2" : "h-9 w-full px-2.5")}>
      <span className={cn("pointer-events-none flex shrink-0 items-center justify-center", size === "compact" ? "h-5 w-5" : "h-6 w-6")}>
        {selected?.avatar_url ? (
          <img className="h-full w-full rounded-full bg-slate-100" src={safeExternalUrl(selected.avatar_url)} alt="" referrerPolicy="no-referrer" />
        ) : (
          <UserCircle2 className={cn("text-muted", size === "compact" ? "h-4 w-4" : "h-5 w-5")} aria-hidden />
        )}
      </span>
      <span className={cn("pointer-events-none min-w-0 flex-1 truncate font-mono", selected ? "text-foreground" : "text-muted", size === "compact" ? "text-xs" : "text-sm")}>{selectedLabel}</span>
      <select
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
        aria-label={ariaLabel}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      >
        {ownerOptions.length === 0 || !value ? <option value="">{emptyLabel}</option> : null}
        {ownerOptions.map((option) => (
          <option key={option.login} value={option.login}>
            @{option.login}{selectedSuffix?.(option) ?? ""}
          </option>
        ))}
      </select>
      <ChevronDown className={cn("pointer-events-none shrink-0 text-muted", size === "compact" ? "h-3.5 w-3.5" : "h-4 w-4")} aria-hidden />
    </div>
  );
}

function GitHubLinkList({ urls, compact = false }: { urls: string[]; compact?: boolean }) {
  const visible = compact ? urls.slice(0, 2) : urls;
  const extra = urls.length - visible.length;
  return (
    <div className="flex min-w-0 max-w-full flex-wrap gap-1.5">
      {visible.map((url) => (
        <a
          key={url}
          className={cn(
            "inline-flex max-w-full items-center gap-1 rounded-md border border-border font-semibold text-primary hover:bg-white hover:underline",
            compact ? "h-7 px-2 text-xs" : "min-h-7 px-2 py-1 text-xs",
          )}
          href={safeExternalUrl(url)}
          aria-label={url}
          rel="noreferrer"
          target="_blank"
        >
          <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden />
          <span className="truncate">{compact ? githubLinkLabel(url) : url}</span>
        </a>
      ))}
      {extra > 0 ? <span className="inline-flex h-7 items-center rounded-md border border-border px-2 font-mono text-xs text-muted">+{extra}</span> : null}
    </div>
  );
}

function githubLinkLabel(url: string) {
  try {
    const parsed = new URL(url);
    return parsed.pathname.replace(/^\//, "") + parsed.hash;
  } catch {
    return url;
  }
}

function KnowledgeRowHeader({ scope, type, confidence, status, timestamp, now }: { scope: string; type: string; confidence: number; status: string; timestamp: string; now: number }) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs text-muted">
      <span className="truncate font-mono font-semibold text-foreground">{repoFromScope(scope)}</span>
      <span className="rounded-sm border border-border px-1.5 py-0.5 font-mono">{type}</span>
      <span className="rounded-sm border border-border px-1.5 py-0.5 font-mono">{Math.round(confidence * 100)}%</span>
      <span className="rounded-sm border border-border px-1.5 py-0.5 font-mono">{status}</span>
      <span className="font-mono"><TimeText value={timestamp} relative now={now} /></span>
    </div>
  );
}

function UserMenu({ user, loading }: { user: UserProfile | undefined; loading: boolean }) {
  const login = user?.login ? `@${user.login}` : loading ? "Loading profile..." : "GitHub OAuth";
  const mode = user?.is_admin ? "admin" : "read-only";
  const avatar = user?.avatar_url ? (
    <img className="h-10 w-10 rounded-full border border-slate-700 bg-slate-800" src={user.avatar_url} alt={user.login ? `${user.login} avatar` : ""} referrerPolicy="no-referrer" />
  ) : (
    <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-700 bg-slate-900">
      <UserCircle2 className="h-5 w-5" aria-hidden />
    </span>
  );
  const identity = user?.html_url ? (
    <a className="truncate font-semibold text-white hover:underline" href={safeExternalUrl(user.html_url)} rel="noreferrer" target="_blank">
      {login}
    </a>
  ) : (
    <div className="truncate font-semibold text-white">{login}</div>
  );
  return (
    <div className="flex max-w-full shrink-0 items-center gap-3 text-sm text-slate-300" aria-label={user?.login ? `Signed in as ${user.login}` : "Dashboard account"}>
      <ShieldCheck className="hidden h-4 w-4 shrink-0 sm:block" aria-hidden />
      <div className="hidden min-w-0 text-right sm:block">
        {identity}
        <div className="text-xs text-slate-400">Signed in · {mode}</div>
      </div>
      {avatar}
      {user?.login ? (
        <form action="/auth/logout" method="post">
          <button className="rounded-md border border-slate-700 px-2 py-1 text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white" type="submit">
            Sign out
          </button>
        </form>
      ) : null}
    </div>
  );
}

function WebPushControl({
  config,
  loading,
  onEnable,
  onDisable,
}: {
  config: WebPushConfig | undefined;
  loading: boolean;
  onEnable: () => Promise<void>;
  onDisable: () => Promise<void>;
}) {
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const enabled = Boolean(config?.status.enabled);
  const supported = typeof navigator !== "undefined" && typeof window !== "undefined" && supportsWebPush();
  const disabled = loading || busy || !config?.configured || !supported;
  const title = !supported ? "Notifications unavailable" : !config?.configured ? "Notifications not configured" : enabled ? "Disable notifications" : "Enable notifications";

  return (
    <div className="relative">
      <button
        className={cn(
          "inline-flex h-9 w-9 items-center justify-center rounded-md border text-sm font-semibold",
          enabled ? "border-emerald-400 bg-emerald-50 text-emerald-700" : "border-slate-700 bg-slate-900 text-slate-200",
          disabled && "cursor-not-allowed opacity-60",
        )}
        type="button"
        aria-label={title}
        title={error || title}
        disabled={disabled}
        onClick={async () => {
          setBusy(true);
          setError("");
          try {
            if (enabled) await onDisable();
            else await onEnable();
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err));
          } finally {
            setBusy(false);
          }
        }}
      >
        <Bell className={cn("h-4 w-4", busy && "animate-live-pulse")} aria-hidden />
      </button>
    </div>
  );
}

function WebPushToast({ notification, onDismiss, onNavigate }: { notification: InAppPushNotification | null; onDismiss: () => void; onNavigate: (path: string) => void }) {
  if (!notification) return null;
  const title = notification.title || "GitHub Agent Bridge";
  const body = notification.body || notification.summary || "Bridge job finished";
  const url = notification.url || notification.job_url || (notification.job_id ? jobPath(notification.job_id) : "/");
  const isInternal = url.startsWith("/");

  return (
    <aside className="fixed right-3 top-20 z-50 w-[min(calc(100vw-1.5rem),28rem)] rounded-md border border-emerald-300 bg-white shadow-xl shadow-slate-950/15" aria-live="assertive" aria-label="Bridge notification">
      <div className="flex items-start gap-3 p-3">
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-emerald-50 text-emerald-700">
          <Bell className="h-4 w-4" aria-hidden />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h2 className="min-w-0 break-words text-sm font-semibold text-foreground">{title}</h2>
            <button className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted hover:bg-slate-100 hover:text-foreground" type="button" aria-label="Dismiss notification" onClick={onDismiss}>
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
          <p className="mt-1 min-w-0 break-words text-sm text-muted">{body}</p>
          {notification.detail ? <p className="mt-1 line-clamp-2 min-w-0 break-words text-xs text-muted">{notification.detail}</p> : null}
          <button
            className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-2.5 text-xs font-semibold text-foreground hover:bg-slate-50"
            type="button"
            onClick={() => {
              onDismiss();
              if (isInternal) onNavigate(url);
              else window.open(safeExternalUrl(url), "_blank", "noopener,noreferrer");
            }}
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden />
            Open
          </button>
        </div>
      </div>
    </aside>
  );
}

function JobsHeader({ count, limit, loading, onRefresh }: { count: number; limit: number; loading: boolean; onRefresh: () => void }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg border border-border bg-white px-3 py-3 shadow-sm md:px-4">
      <div className="min-w-0">
        <h2 className="text-base font-semibold">Jobs</h2>
        <p className="text-xs text-muted">
          {loading ? "Refreshing latest jobs..." : `Showing ${count} of the latest ${limit} requested jobs`}
        </p>
      </div>
      <RefreshButton onClick={onRefresh} compactOnMobile />
    </div>
  );
}

function Panel({ title, action, children, className, flushHeader = false }: { title: string; action?: React.ReactNode; children: React.ReactNode; className?: string; flushHeader?: boolean }) {
  return (
    <section className={cn("min-w-0 rounded-lg border border-border bg-panel p-4 shadow-sm", className)}>
      <div className={cn("flex flex-wrap items-center justify-between gap-3", !flushHeader && "mb-4")}>
        <h2 className="text-sm font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Metric({ title, value, icon }: { title: string; value: number | string; icon: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-border bg-panel p-3 shadow-sm md:p-4">
      <div className="flex items-center justify-between text-muted">
        <span className="text-sm font-medium">{title}</span>
        {icon}
      </div>
      <strong className="mt-3 block text-2xl leading-none md:mt-4 md:text-3xl">{value}</strong>
    </div>
  );
}

const sloWindows: Array<{ value: SloWindow; label: string }> = [
  { value: "24h", label: "24 hours" },
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
];

const sloRateDefinitions: Array<{ key: keyof SloRates; label: string; detail: string; color: string }> = [
  { key: "blocked", label: "Blocked", detail: "finished service jobs", color: "#dc2626" },
  { key: "no_op", label: "No-op", detail: "finished service jobs", color: "#7c3aed" },
  { key: "retry", label: "Retried", detail: "claimed service jobs", color: "#d97706" },
  { key: "coalescing", label: "Coalesced", detail: "ingested notifications", color: "#0284c7" },
];

const sloLatencyDefinitions: Array<{ key: keyof SloSummary["latencies"]; label: string }> = [
  { key: "source_received_to_queued", label: "Source → queue" },
  { key: "queued_to_claimed", label: "Queue → claim" },
  { key: "claimed_to_first_output", label: "Claim → first output" },
  { key: "claimed_to_done", label: "Claim → done" },
];

function SloDashboard({
  summary,
  loading,
  window,
  onWindowChange,
  onRefresh,
}: {
  summary: MetricsSummary | undefined;
  loading: boolean;
  window: SloWindow;
  onWindowChange: (window: SloWindow) => void;
  onRefresh: () => void;
}) {
  const action = (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex h-8 rounded-md border border-border bg-white p-0.5" role="group" aria-label="SLO window">
        {sloWindows.map((item) => (
          <button
            key={item.value}
            className={cn("rounded px-2.5 text-xs font-semibold", window === item.value ? "bg-primary text-white" : "text-muted hover:bg-slate-50")}
            type="button"
            aria-label={item.label}
            aria-pressed={window === item.value}
            onClick={() => onWindowChange(item.value)}
          >
            {item.value}
          </button>
        ))}
      </div>
      <RefreshButton onClick={onRefresh} compactOnMobile />
    </div>
  );

  if (loading && !summary?.slo) {
    return (
      <Panel title="Service SLOs" action={action}>
        <div className="flex min-h-24 items-center justify-center gap-2 rounded-md border border-dashed border-border text-sm text-muted">
          <RefreshCw className="h-4 w-4 animate-spin" aria-hidden />
          Loading SLO metrics…
        </div>
      </Panel>
    );
  }
  if (summary?.schema_ok === false) {
    return (
      <Panel title="Service SLOs" action={action}>
        <Banner tone="warning" text={`SLO metrics are unavailable until the database schema is migrated${summary.schema_error ? `: ${summary.schema_error}` : "."}`} />
      </Panel>
    );
  }
  if (!summary?.slo) {
    return (
      <Panel title="Service SLOs" action={action}>
        <EmptyState text="No SLO read model is available." />
      </Panel>
    );
  }

  const slo = summary.slo;
  const trendData = slo.trends.daily.map((row) => ({
    bucket: row.bucket,
    blocked: row.rates.blocked.percent,
    no_op: row.rates.no_op.percent,
    retry: row.rates.retry.percent,
    coalescing: row.rates.coalescing.percent,
  }));
  return (
    <Panel title="Service SLOs" action={action}>
      <div className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-muted">
          <span>
            <strong className="text-foreground">{slo.cohort.sample_count}</strong> finished auto-trusted service job{slo.cohort.sample_count === 1 ? "" : "s"}
            {slo.cohort.missing_count > 0 ? ` · ${slo.cohort.missing_count} missing outcome` : ""}
            {slo.cohort.excluded_count > 0 ? ` · ${slo.cohort.excluded_count} excluded` : ""}
          </span>
          <span className="font-mono">{slo.window.timezone}</span>
        </div>

        <section className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4" aria-label="SLO reliability rates">
          {sloRateDefinitions.map((definition) => (
            <SloRateCard key={definition.key} definition={definition} rate={slo.rates[definition.key]} />
          ))}
        </section>

        <section aria-labelledby="slo-latency-heading">
          <h3 id="slo-latency-heading" className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Latency percentiles</h3>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
            {sloLatencyDefinitions.map((definition) => (
              <SloLatencyCard key={definition.key} label={definition.label} latency={slo.latencies[definition.key]} />
            ))}
          </div>
        </section>

        <section aria-labelledby="slo-trend-heading">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h3 id="slo-trend-heading" className="text-xs font-semibold uppercase tracking-wide text-muted">Daily reliability trend</h3>
            <span className="text-xs text-muted">Percent of each daily cohort</span>
          </div>
          <div className="h-64" role="img" aria-label="Daily SLO reliability rates chart">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="bucket" minTickGap={20} tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tickFormatter={(value) => `${value}%`} width={44} />
                <Legend />
                <Tooltip formatter={(value, name) => [value === null || value === undefined ? "n/a" : `${Number(value).toLocaleString(undefined, { maximumFractionDigits: 2 })}%`, sloRateDefinitions.find((item) => item.key === name)?.label ?? name]} />
                {sloRateDefinitions.map((definition) => (
                  <Line key={definition.key} type="monotone" dataKey={definition.key} name={definition.label} stroke={definition.color} strokeWidth={2} dot={{ r: 2 }} activeDot={{ r: 4 }} connectNulls={false} isAnimationActive={false} />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </Panel>
  );
}

function SloRateCard({ definition, rate }: { definition: (typeof sloRateDefinitions)[number]; rate: SloRate }) {
  const percent = rate.percent === null ? "n/a" : `${rate.percent.toLocaleString(undefined, { maximumFractionDigits: 2 })}%`;
  return (
    <div className="rounded-md border border-border bg-slate-50/70 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-muted">{definition.label}</span>
        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: definition.color }} aria-hidden />
      </div>
      <strong className="mt-2 block text-2xl leading-none">{percent}</strong>
      <p className="mt-2 text-xs text-muted">{rate.numerator} / {rate.denominator} {definition.detail}</p>
      {rate.missing_count > 0 ? <p className="mt-1 text-xs text-amber-700">{rate.missing_count} missing sample{rate.missing_count === 1 ? "" : "s"}</p> : null}
      {definition.key === "retry" && rate.requeued_runs ? <p className="mt-1 text-xs text-muted">{rate.requeued_runs} requeued run{rate.requeued_runs === 1 ? "" : "s"}</p> : null}
    </div>
  );
}

function SloLatencyCard({ label, latency }: { label: string; latency: SloLatency }) {
  return (
    <div className="rounded-md border border-border p-3">
      <h4 className="text-xs font-semibold text-muted">{label}</h4>
      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        <SloPercentile label="p50" value={latency.p50} />
        <SloPercentile label="p90" value={latency.p90} />
        <SloPercentile label="p99" value={latency.p99} />
      </div>
      <p className="mt-3 text-xs text-muted">{latency.sample_count} sample{latency.sample_count === 1 ? "" : "s"}{latency.missing_count > 0 ? ` · ${latency.missing_count} missing` : ""}</p>
    </div>
  );
}

function SloPercentile({ label, value }: { label: string; value: number | null }) {
  return (
    <div>
      <div className="font-mono text-sm font-semibold">{formatSeconds(value)}</div>
      <div className="mt-0.5 text-[10px] font-semibold uppercase text-muted">{label}</div>
    </div>
  );
}

function Filters({ filters, actorOptions, onChange }: { filters: JobFilters; actorOptions: JobActor[]; onChange: (filters: JobFilters) => void }) {
  const [draft, setDraft] = React.useState(filters);
  React.useEffect(() => setDraft(filters), [filters]);
  const activeChips = activeJobFilterChips(filters);
  const canClear = hasActiveJobFilters(filters) || hasActiveJobFilters(draft);
  const clearFilters = () => {
    setDraft(emptyJobFilters);
    onChange(emptyJobFilters);
  };

  return (
    <details className="my-3 rounded-md border border-border bg-slate-50/70">
      <summary className="grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 py-2 text-sm font-semibold marker:hidden">
        <span className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="inline-flex shrink-0 items-center gap-2">
            <Filter className="h-4 w-4 text-muted" aria-hidden />
            Filters
          </span>
          {activeChips.length > 0 ? (
            <span className="flex min-w-0 flex-wrap items-center gap-1.5" aria-label="Applied filters">
              {activeChips.map((chip) => (
                <span key={chip.key} className="inline-flex max-w-full items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">
                  <span className="text-blue-700/70">{chip.label}</span>
                  <span className="max-w-40 truncate font-mono">{chip.value.trim()}</span>
                </span>
              ))}
            </span>
          ) : null}
        </span>
        <span className="inline-flex shrink-0 items-center gap-2">
          {canClear ? (
            <button
              className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-border bg-white px-2.5 text-xs font-semibold text-foreground hover:bg-slate-50"
              type="button"
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                clearFilters();
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden />
              Clear filters
            </button>
          ) : null}
          <ChevronDown className="h-4 w-4 text-muted" aria-hidden />
        </span>
      </summary>
      <form
        className="grid gap-3 border-t border-border bg-white p-3 md:grid-cols-3 xl:grid-cols-9"
        onSubmit={(event) => {
          event.preventDefault();
          onChange(draft);
        }}
      >
        <Field label="Status">
          <select className="control" value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value })}>
            <option value="">All</option>
            <option value="pending">pending</option>
            <option value="running">running</option>
            <option value="blocked">blocked</option>
            <option value="done">done</option>
            <option value="denied">denied</option>
            <option value="waiting_approval">waiting_approval</option>
          </select>
        </Field>
        <Field label="Repository">
          <input className="control" value={draft.repo} placeholder="owner/repo" onChange={(event) => setDraft({ ...draft, repo: event.target.value })} />
        </Field>
        <Field label="Thread">
          <input className="control" value={draft.thread} inputMode="numeric" placeholder="issue or PR" onChange={(event) => setDraft({ ...draft, thread: event.target.value })} />
        </Field>
        <Field label="Action">
          <input className="control" value={draft.action} placeholder="reply_comment" onChange={(event) => setDraft({ ...draft, action: event.target.value })} />
        </Field>
        <Field label="Actor" className="xl:col-span-2">
          <ActorFilter value={draft.actor} options={actorOptions} onChange={(actor) => setDraft({ ...draft, actor })} />
        </Field>
        <Field label="Intent">
          <select className="control" value={draft.intent} onChange={(event) => setDraft({ ...draft, intent: event.target.value })}>
            <option value="">All</option>
            <option value="review_only">review_only</option>
            <option value="work_allowed">work_allowed</option>
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-2 self-end xl:col-span-2">
          <button className="inline-flex h-9 items-center justify-center gap-2 rounded-md border border-border px-3 text-sm font-semibold text-foreground hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-white" type="button" disabled={!canClear} onClick={clearFilters}>
            <RotateCcw className="h-4 w-4" aria-hidden />
            Clear
          </button>
          <button className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-primary px-3 text-sm font-semibold text-white" type="submit">
            <Search className="h-4 w-4" aria-hidden />
            Apply
          </button>
        </div>
      </form>
    </details>
  );
}

function ActorFilter({ value, options, onChange }: { value: string; options: JobActor[]; onChange: (actor: string) => void }) {
  const [open, setOpen] = React.useState(false);
  const normalizedValue = value.trim().replace(/^@/, "").toLowerCase();
  const matches = options
    .filter((actor) => !normalizedValue || actor.login.toLowerCase().includes(normalizedValue))
    .slice(0, 8);
  const selected = options.find((actor) => actor.login.toLowerCase() === normalizedValue);

  return (
    <div className="relative min-w-0">
      <div className="control flex items-center gap-2 px-2">
        {selected ? (
          <img className="h-5 w-5 shrink-0 rounded-full bg-slate-100" src={safeExternalUrl(selected.avatar_url ?? "")} alt={`${selected.login} avatar`} referrerPolicy="no-referrer" />
        ) : (
          <UserCircle2 className="h-4 w-4 shrink-0 text-muted" aria-hidden />
        )}
        <input
          className="min-w-0 flex-1 bg-transparent font-mono text-sm outline-none"
          value={value}
          placeholder="@login"
          onChange={(event) => {
            onChange(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => window.setTimeout(() => setOpen(false), 100)}
        />
        {value ? (
          <button className="rounded-sm p-1 text-muted hover:bg-slate-100" type="button" aria-label="Clear actor filter" onClick={() => onChange("")}>
            <X className="h-3.5 w-3.5" aria-hidden />
          </button>
        ) : null}
      </div>
      {open && matches.length > 0 ? (
        <div className="absolute left-0 right-0 z-20 mt-1 max-h-72 overflow-auto rounded-md border border-border bg-white p-1 shadow-lg">
          {matches.map((actor) => (
            <button
              key={actor.login}
              className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left hover:bg-slate-50"
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                onChange(actor.login);
                setOpen(false);
              }}
            >
              {actor.avatar_url ? (
                <img className="h-6 w-6 shrink-0 rounded-full bg-slate-100" src={safeExternalUrl(actor.avatar_url)} alt={`${actor.login} avatar`} referrerPolicy="no-referrer" />
              ) : (
                <UserCircle2 className="h-5 w-5 shrink-0 text-muted" aria-hidden />
              )}
              <span className="min-w-0 flex-1 truncate font-mono text-xs text-foreground">@{actor.login}</span>
              <span className="shrink-0 rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-muted">{actor.job_count}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn("grid min-w-0 gap-1 text-xs font-semibold text-muted", className)}>
      {label}
      {children}
    </label>
  );
}

function JobsList({
  jobs,
  loading,
  loadingMore = false,
  hasMore = false,
  onLoadMore,
  onViewJob,
  now,
  user,
  onRetry,
  onDismiss,
  onCancel,
}: {
  jobs: Job[];
  loading: boolean;
  loadingMore?: boolean;
  hasMore?: boolean;
  onLoadMore?: () => void;
  onViewJob: (id: number) => void;
  now: number;
  user?: UserProfile;
  onRetry?: (jobId: number) => Promise<void>;
  onDismiss?: (jobId: number) => Promise<void>;
  onCancel?: (jobId: number, reason?: string) => Promise<void>;
}) {
  const [retryingJobId, setRetryingJobId] = React.useState<number | null>(null);
  const [dismissingJobId, setDismissingJobId] = React.useState<number | null>(null);
  const [cancellingJobId, setCancellingJobId] = React.useState<number | null>(null);
  const loadMoreRequestedRef = React.useRef(false);
  const wasLoadingMoreRef = React.useRef(loadingMore);
  const canRetryFromList = Boolean(user?.is_admin && onRetry);
  const canDismissFromList = Boolean(user?.is_admin && onDismiss);
  React.useEffect(() => {
    if (wasLoadingMoreRef.current && !loadingMore) loadMoreRequestedRef.current = false;
    wasLoadingMoreRef.current = loadingMore;
  }, [loadingMore]);
  const requestMoreJobs = React.useCallback(() => {
    if (loadMoreRequestedRef.current) return;
    loadMoreRequestedRef.current = true;
    onLoadMore?.();
  }, [onLoadMore]);
  const retryJobFromList = React.useCallback(async (jobId: number) => {
    if (!onRetry) return;
    setRetryingJobId(jobId);
    try {
      await onRetry(jobId);
    } finally {
      setRetryingJobId(null);
    }
  }, [onRetry]);
  const dismissJobFromList = React.useCallback(async (jobId: number) => {
    if (!onDismiss) return;
    setDismissingJobId(jobId);
    try {
      await onDismiss(jobId);
    } finally {
      setDismissingJobId(null);
    }
  }, [onDismiss]);
  const cancelJobFromList = React.useCallback(async (jobId: number, reason?: string) => {
    if (!onCancel) return;
    setCancellingJobId(jobId);
    try {
      await onCancel(jobId, reason);
    } finally {
      setCancellingJobId(null);
    }
  }, [onCancel]);

  if (loading && jobs.length === 0) return <EmptyState text="Loading jobs..." />;
  if (jobs.length === 0) return <EmptyState text="No jobs match the current filters." />;
  return (
    <>
      <div className="grid gap-2 md:hidden">
        {jobs.map((job) => (
          <JobCard
            key={job.id}
            job={job}
            onViewJob={onViewJob}
            now={now}
            canRetry={canRetryFromList && isRetryableStatus(job.status) && job.decision === "auto_trusted"}
            retrying={retryingJobId === job.id}
            onRetry={retryJobFromList}
            canDismiss={canDismissFromList && isDismissableStatus(job.status)}
            dismissing={dismissingJobId === job.id}
            onDismiss={dismissJobFromList}
            canCancel={Boolean(onCancel && canCancelJob(job, user))}
            cancelling={cancellingJobId === job.id}
            onCancel={cancelJobFromList}
          />
        ))}
        <MobileLoadMoreJobs hasMore={hasMore} loading={loadingMore} onLoadMore={requestMoreJobs} />
      </div>
      <LazyScrollFrame noun="jobs" hasMore={hasMore} loading={loadingMore} onLoadMore={requestMoreJobs} className="hidden md:block">
        <table className="min-w-[1080px] table-fixed border-collapse text-sm">
          <thead>
            <tr className="sticky top-0 z-10 border-b border-border bg-panel text-left text-xs text-muted">
              <th className="w-[42%] px-3 py-2 font-semibold">Job</th>
              <th className="w-32 px-3 py-2 font-semibold">Status</th>
              <th className="w-40 px-3 py-2 font-semibold">Action</th>
              <th className="w-36 px-3 py-2 font-semibold">Actor</th>
              <th className="w-36 px-3 py-2 font-semibold">Timing</th>
              <th className="w-28 px-3 py-2 font-semibold">Updated</th>
              <th className="w-24 px-3 py-2 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {jobs.map((job) => (
              <DesktopJobRow
                key={job.id}
                job={job}
                now={now}
                onViewJob={onViewJob}
                canRetry={canRetryFromList && isRetryableStatus(job.status) && job.decision === "auto_trusted"}
                retrying={retryingJobId === job.id}
                onRetry={retryJobFromList}
                canDismiss={canDismissFromList && isDismissableStatus(job.status)}
                dismissing={dismissingJobId === job.id}
                onDismiss={dismissJobFromList}
                canCancel={Boolean(onCancel && canCancelJob(job, user))}
                cancelling={cancellingJobId === job.id}
                onCancel={cancelJobFromList}
              />
            ))}
          </tbody>
        </table>
      </LazyScrollFrame>
    </>
  );
}

function DesktopJobRow({
  job,
  now,
  onViewJob,
  canRetry,
  retrying,
  onRetry,
  canDismiss,
  dismissing,
  onDismiss,
  canCancel,
  cancelling,
  onCancel,
}: {
  job: Job;
  now: number;
  onViewJob: (id: number) => void;
  canRetry: boolean;
  retrying: boolean;
  onRetry: (jobId: number) => Promise<void>;
  canDismiss: boolean;
  dismissing: boolean;
  onDismiss: (jobId: number) => Promise<void>;
  canCancel: boolean;
  cancelling: boolean;
  onCancel: (jobId: number, reason?: string) => Promise<void>;
}) {
  return (
    <tr className="cursor-pointer border-b border-border align-top hover:bg-slate-50" onClick={() => onViewJob(job.id)}>
      <td className="min-w-0 px-3 py-3">
        <div className="flex min-w-0 items-start gap-2">
          <span className="mt-0.5 shrink-0 font-mono text-xs font-semibold text-muted">#{job.id}</span>
          <div className="min-w-0 space-y-1">
            <div className="line-clamp-2 text-sm font-semibold leading-snug text-foreground [overflow-wrap:anywhere]" title={job.subject}>
              {job.subject}
            </div>
            <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
              <span className="min-w-0 max-w-full truncate font-mono">{job.repo ?? job.work_key}</span>
              <span className="shrink-0">thread {job.thread ?? "n/a"}</span>
            </div>
          </div>
        </div>
      </td>
      <td className="px-3 py-3">
        <StatusBadge status={job.status} />
      </td>
      <td className="px-3 py-3">
        <div className="min-w-0 truncate text-sm text-foreground" title={job.action}>{job.action}</div>
        <div className="mt-1">
          <ActionModeBadge intent={job.intent} actionMode={job.action_mode} display="intent" compact />
        </div>
      </td>
      <td className="px-3 py-3">
        <ActorLabel actor={job.trigger_actor} avatarUrl={job.trigger_actor_avatar_url} />
      </td>
      <td className="px-3 py-3 text-xs text-muted">
        <div className="flex items-center justify-between gap-2">
          <span>wait</span>
          <span className="font-mono text-foreground">{formatSeconds(queueWaitSeconds(job, now))}</span>
        </div>
        <div className="mt-1 flex items-center justify-between gap-2">
          <span>run</span>
          <span className="font-mono text-foreground">{formatSeconds(jobRuntimeSeconds(job, now))}</span>
        </div>
        <div className="mt-1 flex items-center justify-between gap-2">
          <span>tries</span>
          <span className="font-mono text-foreground">{job.attempts}</span>
        </div>
      </td>
      <td className="px-3 py-3 font-mono text-xs">
        <TimeText value={job.updated_at} compact relative now={now} />
      </td>
      <td className="px-3 py-3 text-right">
        <div className="inline-flex items-center gap-1">
          <RetryJobButton jobId={job.id} canRetry={canRetry} retrying={retrying} onRetry={onRetry} compact />
          <DismissJobButton jobId={job.id} canDismiss={canDismiss} dismissing={dismissing} onDismiss={onDismiss} compact />
          <CancelJobButton jobId={job.id} canCancel={canCancel} cancelling={cancelling} onCancel={onCancel} compact />
        </div>
      </td>
    </tr>
  );
}

function MobileLoadMoreJobs({ hasMore, loading, onLoadMore }: { hasMore: boolean; loading: boolean; onLoadMore?: () => void }) {
  if (!hasMore && !loading) return null;
  return (
    <button
      className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-md border border-border px-3 py-2 text-sm font-semibold text-foreground hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 md:hidden"
      type="button"
      disabled={loading || !hasMore}
      onClick={() => onLoadMore?.()}
    >
      <ChevronDown className="h-4 w-4" aria-hidden />
      {loading ? "Loading more jobs..." : "Load more jobs"}
    </button>
  );
}

function JobCard({
  job,
  onViewJob,
  now,
  canRetry,
  retrying,
  onRetry,
  canDismiss,
  dismissing,
  onDismiss,
  canCancel,
  cancelling,
  onCancel,
}: {
  job: Job;
  onViewJob: (id: number) => void;
  now: number;
  canRetry: boolean;
  retrying: boolean;
  onRetry: (jobId: number) => Promise<void>;
  canDismiss: boolean;
  dismissing: boolean;
  onDismiss: (jobId: number) => Promise<void>;
  canCancel: boolean;
  cancelling: boolean;
  onCancel: (jobId: number, reason?: string) => Promise<void>;
}) {
  return (
    <article className="rounded-md border border-border bg-white shadow-[0_1px_0_rgba(15,23,42,0.03)]">
      <button className="grid w-full gap-2 p-3 text-left hover:bg-slate-50" type="button" onClick={() => onViewJob(job.id)}>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 space-y-1">
            <div className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-2">
              <span className="shrink-0 font-mono text-xs font-semibold text-muted">#{job.id}</span>
              <span className="truncate font-mono text-sm">{job.repo ?? job.work_key}</span>
            </div>
            <div className="line-clamp-2 text-sm leading-snug text-foreground">{job.subject}</div>
            <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
              <span>thread {job.thread ?? "n/a"} · {job.action}</span>
              <ActionModeBadge intent={job.intent} actionMode={job.action_mode} compact display="intent" />
              <ActorLabel actor={job.trigger_actor} avatarUrl={job.trigger_actor_avatar_url} />
            </div>
          </div>
          <StatusBadge status={job.status} />
        </div>
        <div className="grid grid-cols-3 gap-2 text-xs">
          <MiniStat label="Wait" value={formatSeconds(queueWaitSeconds(job, now))} />
          <MiniStat label="Runtime" value={formatSeconds(jobRuntimeSeconds(job, now))} />
          <MiniStat label="Updated" value={<TimeText value={job.updated_at} compact relative now={now} />} />
        </div>
      </button>
      {canRetry || canDismiss || canCancel ? (
        <div className="flex flex-wrap gap-2 border-t border-border px-3 py-2">
          <RetryJobButton jobId={job.id} canRetry={canRetry} retrying={retrying} onRetry={onRetry} />
          <DismissJobButton jobId={job.id} canDismiss={canDismiss} dismissing={dismissing} onDismiss={onDismiss} />
          <CancelJobButton jobId={job.id} canCancel={canCancel} cancelling={cancelling} onCancel={onCancel} />
        </div>
      ) : null}
    </article>
  );
}

function RetryJobButton({
  jobId,
  canRetry,
  retrying,
  onRetry,
  compact = false,
}: {
  jobId: number;
  canRetry: boolean;
  retrying: boolean;
  onRetry: (jobId: number) => Promise<void>;
  compact?: boolean;
}) {
  if (!canRetry) return null;
  const label = retrying ? "Retrying..." : "Retry";
  return (
    <button
      className={cn(
        "inline-flex h-8 items-center justify-center gap-2 rounded-md border border-border text-sm font-semibold text-foreground hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60",
        compact ? "w-8 px-0" : "px-3",
      )}
      type="button"
      disabled={retrying}
      aria-label={`Retry job #${jobId}`}
      title={`Retry job #${jobId}`}
      onClick={async (event) => {
        event.stopPropagation();
        if (!window.confirm(`Retry job #${jobId}?`)) return;
        await onRetry(jobId);
      }}
    >
      <RotateCcw className="h-4 w-4" aria-hidden />
      <span className={cn(compact && "sr-only")}>{label}</span>
    </button>
  );
}

function DismissJobButton({
  jobId,
  canDismiss,
  dismissing,
  onDismiss,
  compact = false,
}: {
  jobId: number;
  canDismiss: boolean;
  dismissing: boolean;
  onDismiss: (jobId: number) => Promise<void>;
  compact?: boolean;
}) {
  if (!canDismiss) return null;
  const label = dismissing ? "Dismissing..." : "Dismiss";
  return (
    <button
      className={cn(
        "inline-flex h-8 items-center justify-center gap-2 rounded-md border border-border text-sm font-semibold text-foreground hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60",
        compact ? "w-8 px-0" : "px-3",
      )}
      type="button"
      disabled={dismissing}
      aria-label={`Dismiss job #${jobId}`}
      title={`Dismiss job #${jobId}`}
      onClick={async (event) => {
        event.stopPropagation();
        if (!window.confirm(`Dismiss job #${jobId}?`)) return;
        await onDismiss(jobId);
      }}
    >
      <CheckCircle2 className="h-4 w-4" aria-hidden />
      <span className={cn(compact && "sr-only")}>{label}</span>
    </button>
  );
}

function CancelJobButton({
  jobId,
  canCancel,
  cancelling,
  onCancel,
  compact = false,
}: {
  jobId: number;
  canCancel: boolean;
  cancelling: boolean;
  onCancel: (jobId: number, reason?: string) => Promise<void>;
  compact?: boolean;
}) {
  if (!canCancel) return null;
  const label = cancelling ? "Cancelling..." : "Cancel";
  return (
    <button
      className={cn(
        "inline-flex h-8 items-center justify-center gap-2 rounded-md border border-red-200 bg-red-50 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60",
        compact ? "w-8 px-0" : "px-3",
      )}
      type="button"
      disabled={cancelling}
      aria-label={`Cancel job #${jobId}`}
      title={`Cancel job #${jobId}`}
      onClick={async (event) => {
        event.stopPropagation();
        const reason = window.prompt(`Cancel job #${jobId}? Optional reason:`);
        if (reason === null) return;
        await onCancel(jobId, reason);
      }}
    >
      <X className="h-4 w-4" aria-hidden />
      <span className={cn(compact && "sr-only")}>{label}</span>
    </button>
  );
}

function ActorLabel({ actor, avatarUrl, framed = false }: { actor: string | null | undefined; avatarUrl?: string | null; framed?: boolean }) {
  const avatar = avatarUrl ? (
    <img className="h-4 w-4 shrink-0 rounded-full bg-slate-100" src={safeExternalUrl(avatarUrl)} alt={actor ? `${actor} avatar` : ""} referrerPolicy="no-referrer" />
  ) : (
    <UserCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden />
  );
  const content = (
    <>
      {avatar}
      <span className="min-w-0 truncate">{actor ? `@${actor}` : "unknown actor"}</span>
    </>
  );
  if (framed) {
    return <span className="inline-flex h-7 max-w-full items-center gap-1 rounded-md border border-border px-2 text-xs font-semibold text-muted">{content}</span>;
  }
  return <span className="inline-flex min-w-0 max-w-full items-center gap-1 font-mono text-xs text-muted">{content}</span>;
}

function modelRouteLabel(route: JobModelRoute | null | undefined) {
  if (!route) return "n/a";
  if (route.model && route.thinking) return `${route.model} · ${route.thinking}`;
  if (route.model) return route.model;
  if (route.thinking) return `thinking ${route.thinking}`;
  return route.summary || "OpenClaw default";
}

function modelRouteModel(route: JobModelRoute | null | undefined) {
  return route?.model ?? "OpenClaw default";
}

function modelRouteThinking(route: JobModelRoute | null | undefined) {
  return route?.thinking ?? "OpenClaw default";
}

function modelRouteSource(route: JobModelRoute | null | undefined) {
  if (!route) return "n/a";
  return route.configured ? "configured" : route.summary;
}

function ModelRoutePill({ route }: { route: JobModelRoute | null | undefined }) {
  const label = modelRouteLabel(route);
  const title = route?.summary || label;
  return (
    <span className="inline-flex min-h-6 max-w-full items-center gap-1.5 rounded-md border border-border bg-white px-2 text-xs font-semibold text-muted" title={title}>
      <Brain className="h-3.5 w-3.5 shrink-0" aria-hidden />
      <span className="truncate font-mono">{label}</span>
    </span>
  );
}

function actionModeLabel(intent: string | null | undefined, actionMode?: string | null) {
  const mode = actionMode || (intent === "work_allowed" ? "fix_allowed" : "review_only");
  const isWork = mode === "fix_allowed" || (!actionMode && intent === "work_allowed");
  if (isWork) return { mode, intentLabel: "work_allowed", title: "Work allowed" };
  return { mode, intentLabel: "review_only", title: "Review only" };
}

function ActionModeBadge({ intent, actionMode, compact = false, display = "mode" }: { intent: string | null | undefined; actionMode?: string | null; compact?: boolean; display?: "mode" | "intent" }) {
  const mode = actionModeLabel(intent, actionMode);
  const Icon = mode.intentLabel === "work_allowed" ? Wrench : Eye;
  const text = display === "intent" ? mode.intentLabel : mode.mode;
  return (
    <span
      className={cn(
        "inline-flex min-h-6 max-w-full items-center gap-1.5 rounded-md border px-2 text-xs font-semibold",
        mode.intentLabel === "work_allowed"
          ? "border-blue-200 bg-blue-50 text-blue-700"
          : "border-violet-200 bg-violet-50 text-violet-700",
        compact && "min-h-5 px-1.5 text-[11px]",
      )}
      title={`${mode.title}: ${mode.mode}`}
      aria-label={`${mode.title}: ${text}`}
    >
      <Icon className={cn("h-3.5 w-3.5 shrink-0", compact && "h-3 w-3")} aria-hidden />
      <span className="truncate font-mono">{text}</span>
    </span>
  );
}

function JobDetail({ job, session, sessionEvents, transcript, now, compact = false }: { job: Job; session: SessionCorrelation | undefined; sessionEvents: SessionEvent[] | undefined; transcript: TranscriptEntry[] | undefined; now: number; compact?: boolean }) {
  const shareHref = jobPath(job.id);
  const eventRows = sessionEvents ?? [];
  const transcriptRows = transcript ?? [];
  const activityGroups = groupSessionEvents(eventRows);
  const transcriptGroups = groupTranscriptEntries(transcriptRows);
  const liveRuntime = jobRuntimeSeconds(job, now);
  const liveWait = queueWaitSeconds(job, now);
  return (
    <div className="grid min-w-0 gap-4">
      <div className="sticky top-0 z-20 -mx-3 -mt-3 grid gap-2 border-b border-border bg-panel/95 px-3 py-2 shadow-sm backdrop-blur sm:-mx-4 sm:-mt-4 sm:px-4" aria-label="Sticky job header">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <StatusBadge status={job.status} />
          <a className="inline-flex h-7 items-center gap-1 rounded-md border border-border bg-white px-2 text-xs font-semibold text-foreground hover:bg-slate-50" href={shareHref}>
            <Link className="h-3.5 w-3.5" aria-hidden />
            Job #{job.id}
          </a>
          <ActorLabel actor={job.trigger_actor} avatarUrl={job.trigger_actor_avatar_url} framed />
          <span className="min-w-0 break-words font-mono text-xs text-muted [overflow-wrap:anywhere]">{job.work_key}</span>
        </div>
        <div className="grid min-w-0 grid-cols-1 gap-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:items-start">
          <p className="min-w-0 break-words text-sm text-muted [overflow-wrap:anywhere]">{job.subject}</p>
          <div className="grid min-w-0 gap-1">
            <h3 className="text-xs font-semibold text-muted">GitHub links</h3>
            {job.github_urls.length > 0 ? <GitHubLinkList urls={job.github_urls} compact /> : <p className="text-xs text-muted">No links recorded.</p>}
          </div>
        </div>
      </div>
      <div className={cn("grid gap-2 text-sm sm:gap-3", compact ? "grid-cols-1" : "grid-cols-3")}>
        <MiniStat label="Queue wait" value={formatSeconds(liveWait)} />
        <MiniStat label={job.status === "running" ? "Running for" : "Runtime"} value={formatSeconds(liveRuntime)} />
        <MiniStat label="Coalesced" value={String(job.coalesced_count)} />
      </div>
      {job.queue_state === "serialized_by_work_key" ? (
        <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Serialized behind running job #{job.blocked_by_job_id} for this work key.
        </p>
      ) : null}
      <div className={cn("grid gap-2 text-sm sm:gap-3", compact ? "grid-cols-1" : "grid-cols-3")}>
        <MiniStat label="Model" value={modelRouteModel(job.model_route)} />
        <MiniStat label="Reasoning" value={modelRouteThinking(job.model_route)} />
        <MiniStat label="Route" value={modelRouteSource(job.model_route)} />
      </div>
      <IntentClassifierPanel job={job} compact={compact} />
      <div className={cn("grid gap-2 text-sm sm:gap-3", compact ? "grid-cols-1" : "grid-cols-2 xl:grid-cols-4")}>
        <MiniStat label="Created" value={<TimeText value={job.created_at} compact relative now={now} />} />
        <MiniStat label="Started" value={job.started_at ? <TimeText value={job.started_at} compact relative now={now} /> : "n/a"} />
        <MiniStat label="Updated" value={<TimeText value={job.updated_at} compact relative now={now} />} />
        <MiniStat label="Finished" value={job.finished_at ? <TimeText value={job.finished_at} compact relative now={now} /> : "n/a"} />
      </div>
      <div>
        <h3 className="mb-2 text-sm font-semibold">Timeline</h3>
        <div className="grid min-w-0 gap-3">
          {(job.worklog ?? []).length > 0 ? (
            job.worklog?.map((entry) => (
              <div key={entry.id} className="min-w-0 border-l-2 border-primary pl-3">
                <div className="text-sm font-semibold">{entry.phase}</div>
                <div className="font-mono text-xs text-muted"><TimeText value={entry.ts} relative now={now} /></div>
                <div className="break-words text-sm [overflow-wrap:anywhere]">{entry.summary}</div>
                {entry.detail ? <div className="mt-1 break-words font-mono text-xs text-muted [overflow-wrap:anywhere]">{entry.detail}</div> : null}
              </div>
            ))
          ) : (
            <EmptyState text="No worklog entries." />
          )}
        </div>
      </div>
      <div>
        <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold">
          <TerminalSquare className="h-4 w-4" aria-hidden />
          OpenClaw session
        </h3>
        {session ? (
          <div className="grid gap-3">
            <div className="grid gap-3 md:grid-cols-2">
              <MiniStat label="Session ID" value={session.id} />
              <MiniStat label="Source" value={session.source} />
            </div>
            <p className="break-words text-xs text-muted [overflow-wrap:anywhere]">{session.detail}</p>
          </div>
        ) : (
          <EmptyState text="Session correlation is loading." />
        )}
      </div>
      <div>
        <h3 className="mb-2 text-sm font-semibold">Agent activity</h3>
        <div className="grid max-h-[460px] min-w-0 gap-2 overflow-auto pr-1">
          {activityGroups.length > 0 ? (
            activityGroups.map((event, index) => (
              <SessionEventRow key={event.id} event={event} defaultOpen={defaultLogOpen(event.eventType, job.status === "running", index, activityGroups.length)} now={now} />
            ))
          ) : (
            <EmptyState text={job.status === "running" ? "Waiting for live agent output..." : "No agent activity has been recorded for this session."} />
          )}
        </div>
      </div>
      <div>
        <h3 className="mb-2 text-sm font-semibold">Session transcript</h3>
        <div className="grid max-h-[620px] min-w-0 gap-2 overflow-auto pr-1">
          {transcriptGroups.length > 0 ? (
            transcriptGroups.map((entry, index) => (
              <TranscriptRow key={entry.id} entry={entry} defaultOpen={defaultLogOpen(entry.kind, job.status === "running", index, transcriptGroups.length)} now={now} />
            ))
          ) : (
            <EmptyState text={job.status === "running" ? "Waiting for live transcript entries..." : "No OpenClaw transcript entries are available for this session."} />
          )}
        </div>
      </div>
    </div>
  );
}

function IntentClassifierPanel({ job, compact = false }: { job: Job; compact?: boolean }) {
  const classifier = job.intent_classifier ?? null;
  const llm = classifier?.llm ?? {};
  const parser = classifier?.parser ?? {};
  const confidence = typeof llm.confidence === "number" ? `${Math.round(llm.confidence * 100)}%` : "n/a";
  return (
    <div className="grid gap-2">
      <h3 className="text-sm font-semibold">Action mode</h3>
      <div className={cn("grid gap-2 text-sm sm:gap-3", compact ? "grid-cols-1" : "grid-cols-2 xl:grid-cols-4")}>
        <MiniStat label="Mode" value={<ActionModeBadge intent={job.intent} actionMode={job.action_mode} />} />
        <MiniStat label="Intent" value={job.intent} />
        <MiniStat label="Addressed" value={classifier ? yesNo(llm.addressed_to_agent) : "n/a"} />
        <MiniStat label="Write" value={classifier ? llm.write_permission ?? "none" : job.intent === "work_allowed" ? "allowed" : "none"} />
      </div>
      {classifier ? (
        <div className="grid gap-2 rounded-md border border-border bg-panel p-3 text-xs">
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <DetailPair label="Classifier" value={classifier.enabled ? "enabled" : "disabled"} />
            <DetailPair label="Applied" value={yesNo(llm.applied)} />
            <DetailPair label="Confidence" value={confidence} />
            <DetailPair label="Parser" value={`${parser.action ?? "n/a"} / ${parser.work_intent ?? "n/a"}`} />
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <DetailPair label="LLM" value={`${llm.action ?? "n/a"} / ${llm.work_intent ?? "n/a"}`} />
            <DetailPair label="Scope" value={llm.scope || "n/a"} />
          </div>
          {llm.main_request ? <DetailPair label="Main request" value={llm.main_request} /> : null}
          {llm.subordinate_reason ? <DetailPair label="Subordinate reason" value={llm.subordinate_reason} /> : null}
          {llm.reason ? <DetailPair label="Reason" value={llm.reason} /> : null}
          {classifier.error ? <DetailPair label="Error" value={classifier.error} tone="danger" /> : null}
        </div>
      ) : (
        <p className="text-xs text-muted">No intent classifier metadata recorded for this job.</p>
      )}
    </div>
  );
}

function yesNo(value: boolean | undefined) {
  if (value === true) return "yes";
  if (value === false) return "no";
  return "n/a";
}

function DetailPair({ label, value, tone = "neutral" }: { label: string; value: React.ReactNode; tone?: "neutral" | "danger" }) {
  return (
    <div className="min-w-0">
      <div className="text-[11px] font-semibold uppercase text-muted">{label}</div>
      <div className={cn("mt-0.5 min-w-0 break-words font-mono text-xs [overflow-wrap:anywhere]", tone === "danger" ? "text-red-700" : "text-foreground")}>{value}</div>
    </div>
  );
}

function TranscriptRow({ entry, defaultOpen, now }: { entry: TranscriptEntryGroup; defaultOpen?: boolean; now: number }) {
  return (
    <CollapsibleLogSection
      badge={entry.badge}
      meta={<TimeText value={entry.meta} relative now={now} />}
      count={entry.count}
      summary={entry.summary}
      defaultOpen={defaultOpen}
    >
      <pre className="max-h-72 max-w-full overflow-auto whitespace-pre-wrap break-words rounded bg-slate-950 px-2 py-1.5 font-mono text-xs leading-relaxed text-slate-100 [overflow-wrap:anywhere]">{entry.text}</pre>
    </CollapsibleLogSection>
  );
}

function SessionEventRow({ event, defaultOpen, now }: { event: SessionEventGroup; defaultOpen?: boolean; now: number }) {
  return (
    <CollapsibleLogSection badge={event.badge} meta={<TimeText value={event.meta} relative now={now} />} count={event.count} summary={event.summary} defaultOpen={defaultOpen}>
      {event.detail ? <pre className="max-h-56 max-w-full overflow-auto whitespace-pre-wrap break-words rounded bg-slate-950 px-2 py-1.5 font-mono text-xs leading-relaxed text-slate-100 [overflow-wrap:anywhere]">{event.detail}</pre> : null}
    </CollapsibleLogSection>
  );
}

function CollapsibleLogSection({
  badge,
  meta,
  count,
  summary,
  defaultOpen,
  children,
}: {
  badge: string;
  meta: React.ReactNode;
  count?: number;
  summary: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [isOpen, setIsOpen] = React.useState(Boolean(defaultOpen));
  return (
    <details className="group min-w-0 rounded border border-border bg-slate-50/60" open={isOpen} onToggle={(event) => setIsOpen(event.currentTarget.open)}>
      <summary className="grid cursor-pointer list-none gap-1 px-2 py-1.5 marker:hidden hover:bg-white">
        <div className="grid min-w-0 gap-1 sm:flex sm:items-center sm:justify-between sm:gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted transition-transform group-open:rotate-180" aria-hidden />
            <span className="truncate font-mono text-[11px] font-semibold text-muted">{badge}</span>
            {count && count > 1 ? <span className="rounded-sm border border-border px-1 font-mono text-[10px] text-muted">{count}</span> : null}
          </div>
          <span className="min-w-0 truncate pl-5 font-mono text-[11px] text-muted sm:shrink-0 sm:pl-0">{meta}</span>
        </div>
        <div className="min-w-0 break-words pl-5 text-xs text-foreground [overflow-wrap:anywhere] sm:truncate">{summary}</div>
      </summary>
      <div className="min-w-0 border-t border-border bg-white px-2 py-2">{children}</div>
    </details>
  );
}

function PercentileChart({ label, values }: { label: string; values: Percentiles | undefined }) {
  const data = [
    { name: "median", seconds: values?.median ?? 0 },
    { name: "p90", seconds: values?.p90 ?? 0 },
    { name: "p99", seconds: values?.p99 ?? 0 },
  ];
  return (
    <div className="h-56">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="name" />
          <YAxis tickFormatter={formatSeconds} />
          <Tooltip formatter={(value) => [formatSeconds(Number(value)), label]} />
          <Bar dataKey="seconds" fill="#0969da" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function RuntimeUsageChart({
  usage,
  jobsByCreatedDay,
  loading,
  totalJobs,
}: {
  usage: RuntimeUsage | undefined;
  jobsByCreatedDay: Record<string, number> | undefined;
  loading: boolean;
  totalJobs: number;
}) {
  const [grouping, setGrouping] = React.useState<keyof RuntimeUsage>("day");
  const rows = usage?.[grouping] ?? [];
  const data = runtimeUsageChartData(usage, jobsByCreatedDay, grouping);
  const totalSeconds = rows.reduce((total, row) => total + row.seconds, 0);
  const totalRuns = rows.reduce((total, row) => total + (row.runs ?? row.jobs), 0);
  if (loading && data.length === 0) return <EmptyState text="Loading runtime and job history..." />;
  if (data.length === 0) return <EmptyState text={totalJobs > 0 ? "No jobs have valid runtime or creation dates." : "No job history available."} />;
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm text-muted">
          <TimerReset className="h-4 w-4" aria-hidden />
          <span>{formatRuntimeUsageSeconds(totalSeconds)} consumed across {totalRuns} run{totalRuns === 1 ? "" : "s"}</span>
        </div>
        <div className="inline-flex h-8 rounded-md border border-border bg-white p-0.5" aria-label="Runtime grouping">
          {(["day", "month"] as const).map((value) => (
            <button
              key={value}
              className={cn("rounded px-2.5 text-xs font-semibold capitalize", grouping === value ? "bg-primary text-white" : "text-muted hover:bg-slate-50")}
              type="button"
              onClick={() => setGrouping(value)}
            >
              {value}
            </button>
          ))}
        </div>
      </div>
      <div className="h-64" role="img" aria-label="Runtime and jobs activity chart">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="label" minTickGap={16} tick={{ fontSize: 11 }} />
            <YAxis yAxisId="runtime" tickFormatter={(value) => formatRuntimeUsageSeconds(Number(value))} />
            <YAxis yAxisId="jobs" orientation="right" allowDecimals={false} />
            <Legend />
            <Tooltip
              formatter={(value, name) => {
                if (name === "Work") return [formatRuntimeUsageSeconds(Number(value)), "work"];
                if (name === "Review") return [formatRuntimeUsageSeconds(Number(value)), "review"];
                if (name === "Jobs") return [Number(value), "jobs"];
                return [Number(value), String(name)];
              }}
              labelFormatter={(label) => String(label)}
            />
            <Bar yAxisId="runtime" dataKey="work_seconds" name="Work" stackId="runtime" fill="#0969da" isAnimationActive={false} />
            <Bar yAxisId="runtime" dataKey="review_seconds" name="Review" stackId="runtime" fill="#8250df" radius={[4, 4, 0, 0]} isAnimationActive={false} />
            <Line yAxisId="jobs" type="monotone" dataKey="jobs" name="Jobs" stroke="#16a34a" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function runtimeUsageChartData(
  usage: RuntimeUsage | undefined,
  jobsByCreatedDay: Record<string, number> | undefined,
  grouping: keyof RuntimeUsage,
) {
  const rowsByBucket = new Map<string, RuntimeUsageBucket>();
  for (const row of usage?.[grouping] ?? []) rowsByBucket.set(row.bucket, { ...row });
  const jobsByBucket = new Map<string, number>();
  for (const [day, count] of Object.entries(jobsByCreatedDay ?? {})) {
    const bucket = grouping === "month" ? day.slice(0, 7) : day;
    jobsByBucket.set(bucket, (jobsByBucket.get(bucket) ?? 0) + count);
  }
  for (const bucket of jobsByBucket.keys()) {
    if (!rowsByBucket.has(bucket)) rowsByBucket.set(bucket, emptyRuntimeUsageBucket(bucket));
  }
  return [...rowsByBucket.values()]
    .sort((left, right) => left.bucket.localeCompare(right.bucket))
    .map((row) => ({
      ...row,
      jobs: jobsByBucket.get(row.bucket) ?? 0,
      label: runtimeBucketLabel(row.bucket, grouping),
    }));
}

function emptyRuntimeUsageBucket(bucket: string): RuntimeUsageBucket {
  return {
    bucket,
    seconds: 0,
    minutes: 0,
    runs: 0,
    jobs: 0,
    work_seconds: 0,
    review_seconds: 0,
    work_runs: 0,
    review_runs: 0,
    work_jobs: 0,
    review_jobs: 0,
  };
}

const runtimeWindows: Array<{ value: RuntimeWindow; label: string }> = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "all", label: "All time" },
];

const repositoryRuntimeOtherThresholdPercent = 2;
const repositoryRuntimeColors = ["#0969da", "#8250df", "#1a7f37", "#bf8700", "#cf222e", "#0550ae", "#6e40c9", "#0a7f68"];

function RuntimeByUserChart({
  usage,
  loading,
  totalJobs,
  window,
  onWindowChange,
}: {
  usage: RuntimeUsageActor[] | undefined;
  loading: boolean;
  totalJobs: number;
  window: RuntimeWindow;
  onWindowChange: (window: RuntimeWindow) => void;
}) {
  const data = usage ?? [];
  const totalSeconds = data.reduce((total, row) => total + row.seconds, 0);
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {data.length > 0 ? (
          <div className="flex items-center gap-2 text-sm text-muted">
            <UserCircle2 className="h-4 w-4" aria-hidden />
            <span>{formatRuntimeUsageSeconds(totalSeconds)} consumed across {data.length} user{data.length === 1 ? "" : "s"}</span>
          </div>
        ) : <span />}
        <div className="inline-flex h-8 rounded-md border border-border bg-white p-0.5" role="group" aria-label="Runtime by user window">
          {runtimeWindows.map((item) => (
            <button
              key={item.value}
              className={cn("rounded px-2.5 text-xs font-semibold", window === item.value ? "bg-primary text-white" : "text-muted hover:bg-slate-50")}
              type="button"
              aria-label={item.label}
              aria-pressed={window === item.value}
              onClick={() => onWindowChange(item.value)}
            >
              {item.value === "all" ? "All" : item.value}
            </button>
          ))}
        </div>
      </div>
      {loading && data.length === 0 ? <EmptyState text="Loading runtime by user..." /> : data.length === 0 ? (
        <EmptyState text={totalJobs > 0 ? "No jobs have recorded user runtime in this window." : "No job history available."} />
      ) : <div className="overflow-x-auto" role="img" aria-label="Runtime usage by user chart">
        <div className="h-64" style={{ minWidth: `${Math.max(720, data.length * 112)}px` }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="actor" interval={0} height={68} tick={<RuntimeActorAvatarTick usage={data} />} tickLine={false} />
              <YAxis tickFormatter={(value) => formatRuntimeUsageSeconds(Number(value))} />
              <Legend />
              <Tooltip
                formatter={(value, name) => [formatRuntimeUsageSeconds(Number(value)), String(name).toLowerCase()]}
                labelFormatter={(actor) => actor === "unknown" ? "unknown" : `@${String(actor)}`}
              />
              <Bar dataKey="work_seconds" name="Work" stackId="runtime" fill="#0969da" isAnimationActive={false} />
              <Bar dataKey="review_seconds" name="Review" stackId="runtime" fill="#8250df" radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>}
    </div>
  );
}

function RuntimeByRepositoryChart({
  usage,
  loading,
  totalJobs,
  window,
  onWindowChange,
}: {
  usage: RuntimeUsageRepository[] | undefined;
  loading: boolean;
  totalJobs: number;
  window: RuntimeWindow;
  onWindowChange: (window: RuntimeWindow) => void;
}) {
  const data = usage ?? [];
  const totalSeconds = data.reduce((total, row) => total + row.seconds, 0);
  const pieData = runtimeRepositoryPieData(data);
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {data.length > 0 ? (
          <div className="flex items-center gap-2 text-sm text-muted">
            <TimerReset className="h-4 w-4" aria-hidden />
            <span>{formatRuntimeUsageSeconds(totalSeconds)} consumed across {data.length} repositor{data.length === 1 ? "y" : "ies"}</span>
          </div>
        ) : <span />}
        <div className="inline-flex h-8 rounded-md border border-border bg-white p-0.5" role="group" aria-label="Runtime by repository window">
          {runtimeWindows.map((item) => (
            <button
              key={item.value}
              className={cn("rounded px-2.5 text-xs font-semibold", window === item.value ? "bg-primary text-white" : "text-muted hover:bg-slate-50")}
              type="button"
              aria-label={item.label}
              aria-pressed={window === item.value}
              onClick={() => onWindowChange(item.value)}
            >
              {item.value === "all" ? "All" : item.value}
            </button>
          ))}
        </div>
      </div>
      {loading && data.length === 0 ? <EmptyState text="Loading runtime by repository..." /> : data.length === 0 ? (
        <EmptyState text={totalJobs > 0 ? "No jobs have recorded repository runtime in this window." : "No job history available."} />
      ) : <div className="grid items-center gap-4 md:grid-cols-[minmax(0,1fr)_minmax(240px,0.8fr)]" role="img" aria-label="Runtime usage by repository chart">
        <div className="h-72 min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={pieData}
                dataKey="seconds"
                nameKey="repo"
                innerRadius="54%"
                outerRadius="86%"
                paddingAngle={1}
                stroke="#ffffff"
                strokeWidth={2}
                labelLine={false}
                label={({ percent }) => formatRuntimePercentage((percent ?? 0) * 100)}
                isAnimationActive={false}
              >
                {pieData.map((row, index) => (
                  <Cell key={row.repo} fill={row.repo === "Other" ? "#94a3b8" : repositoryRuntimeColors[index % repositoryRuntimeColors.length]} />
                ))}
              </Pie>
              <Tooltip content={<RuntimeRepositoryTooltip totalSeconds={totalSeconds} />} />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <ul className="grid min-w-0 gap-2" aria-label="Repository runtime percentages">
          {pieData.map((row, index) => (
            <li key={row.repo} className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 text-sm">
              <span
                className="h-3 w-3 rounded-sm"
                style={{ backgroundColor: row.repo === "Other" ? "#94a3b8" : repositoryRuntimeColors[index % repositoryRuntimeColors.length] }}
                aria-hidden
              />
              <span className="truncate font-mono text-xs" title={row.repo}>
                {row.repo === "Other" ? `Other (${row.repositories.length})` : row.repo}
              </span>
              <span className="font-semibold tabular-nums">{formatRuntimePercentage(row.percentage)}</span>
            </li>
          ))}
        </ul>
      </div>}
    </div>
  );
}

function runtimeRepositoryPieData(usage: RuntimeUsageRepository[]): RuntimeRepositoryPieDatum[] {
  const rows = usage.filter((row) => row.seconds > 0).sort((left, right) => right.seconds - left.seconds);
  const totalSeconds = rows.reduce((total, row) => total + row.seconds, 0);
  if (totalSeconds <= 0) return [];

  const visible: RuntimeRepositoryPieDatum[] = [];
  const other: RuntimeUsageRepository[] = [];
  for (const row of rows) {
    const percentage = row.seconds / totalSeconds * 100;
    if (percentage < repositoryRuntimeOtherThresholdPercent) {
      other.push(row);
    } else {
      visible.push({ ...row, percentage, repositories: [row] });
    }
  }
  if (other.length > 0) {
    const aggregate = other.reduce<RuntimeUsageRepository>((total, row) => ({
      repo: "Other",
      seconds: total.seconds + row.seconds,
      minutes: total.minutes + row.minutes,
      runs: total.runs + row.runs,
      work_seconds: total.work_seconds + row.work_seconds,
      review_seconds: total.review_seconds + row.review_seconds,
      work_runs: total.work_runs + row.work_runs,
      review_runs: total.review_runs + row.review_runs,
    }), { repo: "Other", seconds: 0, minutes: 0, runs: 0, work_seconds: 0, review_seconds: 0, work_runs: 0, review_runs: 0 });
    visible.push({ ...aggregate, percentage: aggregate.seconds / totalSeconds * 100, repositories: other });
  }
  return visible;
}

function RuntimeRepositoryTooltip({
  active,
  payload,
  totalSeconds,
}: {
  active?: boolean;
  payload?: Array<{ payload?: RuntimeRepositoryPieDatum }>;
  totalSeconds: number;
}) {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;
  return (
    <div className="min-w-56 rounded-md border border-border bg-white p-3 text-xs shadow-lg">
      <div className="font-mono font-semibold text-foreground">
        {row.repo === "Other" ? `Other (${row.repositories.length} repositor${row.repositories.length === 1 ? "y" : "ies"})` : row.repo}
      </div>
      <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-muted">
        <span>Total</span><span className="text-right font-semibold text-foreground">{formatRuntimeUsageSeconds(row.seconds)} · {formatRuntimePercentage(row.seconds / totalSeconds * 100)}</span>
        <span>Work</span><span className="text-right text-foreground">{formatRuntimeUsageSeconds(row.work_seconds)}</span>
        <span>Review</span><span className="text-right text-foreground">{formatRuntimeUsageSeconds(row.review_seconds)}</span>
        <span>Runs</span><span className="text-right text-foreground">{row.runs}</span>
      </div>
      {row.repo === "Other" ? (
        <div className="mt-2 max-h-40 overflow-auto border-t border-border pt-2">
          {row.repositories.map((repository) => (
            <div key={repository.repo} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-0.5">
              <span className="truncate font-mono" title={repository.repo}>{repository.repo}</span>
              <span className="tabular-nums text-muted">{formatRuntimePercentage(repository.seconds / totalSeconds * 100)} · {formatRuntimeUsageSeconds(repository.seconds)}</span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function formatRuntimePercentage(value: number) {
  return `${value.toFixed(1)}%`;
}

type RuntimeActorAvatarTickProps = {
  x?: number;
  y?: number;
  payload?: { value?: string | number };
  usage: RuntimeUsageActor[];
};

function RuntimeActorAvatarTick({ x = 0, y = 0, payload, usage }: RuntimeActorAvatarTickProps) {
  const actor = String(payload?.value ?? "unknown");
  const row = usage.find((candidate) => candidate.actor === actor);
  const avatarUrl = runtimeActorAvatarUrl(row);
  const label = actor === "unknown" ? "unknown user" : `@${actor}`;
  const axisLabel = actor === "unknown" ? "unknown" : `@${actor}`;
  const visibleAxisLabel = axisLabel.length > 18 ? `${axisLabel.slice(0, 17)}…` : axisLabel;
  const clipId = React.useId().replace(/:/g, "");
  return (
    <g transform={`translate(${x},${y})`}>
      <title>{label}</title>
      <defs>
        <clipPath id={clipId}>
          <circle cx="0" cy="18" r="14" />
        </clipPath>
      </defs>
      <circle cx="0" cy="18" r="14" fill="#f1f5f9" stroke="#cbd5e1" />
      {avatarUrl ? (
        <image
          x="-14"
          y="4"
          width="28"
          height="28"
          href={avatarUrl}
          clipPath={`url(#${clipId})`}
          preserveAspectRatio="xMidYMid slice"
          role="img"
          aria-label={`${label} avatar`}
        />
      ) : (
        <text x="0" y="22" textAnchor="middle" fontSize="12" fill="#64748b" aria-label={label}>?</text>
      )}
      <text
        x="0"
        y="49"
        textAnchor="middle"
        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
        fontSize="11"
        fontWeight="600"
        fill="#475569"
      >
        {visibleAxisLabel}
      </text>
    </g>
  );
}

function runtimeActorAvatarUrl(row: RuntimeUsageActor | undefined) {
  if (!row) return null;
  const explicitUrl = safeExternalUrl(row.avatar_url ?? "");
  if (explicitUrl !== "#") return explicitUrl;
  if (!row.actor || row.actor === "unknown") return null;
  return `https://github.com/${encodeURIComponent(row.actor)}.png?size=80`;
}

function runtimeBucketLabel(bucket: string, grouping: keyof RuntimeUsage) {
  if (grouping === "month") {
    const [year, month] = bucket.split("-").map(Number);
    if (!year || !month) return bucket;
    return new Intl.DateTimeFormat(undefined, { month: "short", year: "numeric" }).format(new Date(year, month - 1, 1));
  }
  const [year, month, day] = bucket.split("-").map(Number);
  if (!year || !month || !day) return bucket;
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(new Date(year, month - 1, day));
}

function formatRuntimeUsageSeconds(value: number) {
  const seconds = Math.max(0, Math.round(value));
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  if (remainingMinutes === 0) return `${hours}h`;
  return `${hours}h ${remainingMinutes}m`;
}

function totalJobs(counts: StatusCounts) {
  return Object.values(counts).reduce((total, value) => total + value, 0);
}

function SystemdUnits({ data, loading }: { data: SystemdResponse | undefined; loading: boolean }) {
  if (loading && !data) return <EmptyState text="Loading systemd units..." />;
  if (!data) return <EmptyState text="No systemd snapshot available." />;
  const units = data.units ?? [];
  const activeUnits = units.filter((unit) => unit.active_state === "active").length;
  const failedUnits = units.filter((unit) => unit.active_state === "failed" || unit.result === "failed").length;
  const timers = units.filter((unit) => unit.kind === "timer").length;
  return (
    <div className="grid min-w-0 gap-3">
      {data.errors.length > 0 ? <Banner tone="error" text={data.errors[0]} /> : null}
      {units.length === 0 ? (
        <EmptyState text="No configured bridge units found." />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <SystemdSummaryMetric label="Units" value={String(units.length)} />
            <SystemdSummaryMetric label="Active" value={String(activeUnits)} />
            <SystemdSummaryMetric label="Failed" value={String(failedUnits)} tone={failedUnits > 0 ? "bad" : "neutral"} />
            <SystemdSummaryMetric label="Timers" value={String(timers)} />
          </div>
          <div className="overflow-hidden rounded-md border border-border bg-white">
            <div className="hidden grid-cols-[minmax(0,1.35fr)_90px_120px_90px_minmax(0,1fr)] gap-3 border-b border-border bg-slate-50 px-3 py-2 text-[11px] font-semibold uppercase text-muted md:grid">
              <span>Unit</span>
              <span>Status</span>
              <span>State</span>
              <span>PID</span>
              <span>Schedule</span>
            </div>
            <div className="divide-y divide-border">
              {units.map((unit) => (
                <SystemdUnitRow key={unit.unit} unit={unit} />
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function SystemdSummaryMetric({ label, value, tone = "neutral" }: { label: string; value: string; tone?: "neutral" | "bad" }) {
  return (
    <div className={cn("min-w-0 rounded-md border bg-white px-3 py-2", tone === "bad" ? "border-red-200" : "border-border")}>
      <div className={cn("font-mono text-lg font-semibold", tone === "bad" ? "text-red-700" : "text-foreground")}>{value}</div>
      <div className="mt-0.5 text-[11px] font-semibold uppercase text-muted">{label}</div>
    </div>
  );
}

function SystemdUnitRow({ unit }: { unit: SystemdUnit }) {
  const [isOpen, setIsOpen] = React.useState(false);
  const active = unit.active_state === "active";
  const failed = unit.active_state === "failed" || unit.result === "failed";
  const schedule = unit.next_elapse || unit.last_trigger || "n/a";
  return (
    <details className="group min-w-0" open={isOpen} onToggle={(event) => setIsOpen(event.currentTarget.open)}>
      <summary className="grid min-w-0 cursor-pointer list-none grid-cols-2 gap-2 px-3 py-3 text-sm marker:hidden hover:bg-slate-50 md:grid-cols-[minmax(0,1.35fr)_90px_120px_90px_minmax(0,1fr)] md:items-center md:gap-3">
        <div className="col-span-2 min-w-0 md:col-span-1">
          <div className="flex min-w-0 items-center gap-2">
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted transition-transform group-open:rotate-180" aria-hidden />
            <span className="truncate font-mono text-xs font-semibold text-foreground">{unit.unit}</span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 pl-5 text-[11px] font-semibold uppercase text-muted">
            <span>{unit.role}</span>
            <span>{unit.kind}</span>
            <span>{unit.load_state}</span>
            <span>{isOpen ? "following log" : "expand log"}</span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 md:block">
          <span className="text-[11px] font-semibold uppercase text-muted md:hidden">Status</span>
          <span className={cn("inline-flex h-6 items-center rounded-full border px-2 text-xs font-semibold", failed ? "border-red-300 bg-red-50 text-red-700" : active ? "border-emerald-300 bg-emerald-50 text-emerald-700" : "border-slate-300 bg-slate-50 text-slate-700")}>
            {unit.active_state}
          </span>
        </div>
        <SystemdFact label="State" value={unit.sub_state} detail={unit.result || "unknown"} />
        <SystemdFact label="PID" value={unit.main_pid ? String(unit.main_pid) : "n/a"} detail={formatSeconds(unit.uptime_seconds)} />
        <div className="col-span-2 min-w-0 md:col-span-1">
          <div className="text-[11px] font-semibold uppercase text-muted md:hidden">Schedule</div>
          <div className="truncate font-mono text-[11px] text-foreground" title={schedule}>
            {unit.next_elapse ? `next ${unit.next_elapse}` : schedule}
          </div>
        </div>
      </summary>
      <div className="border-t border-border bg-slate-50 px-3 pb-3 pt-2">
        <LiveJournalTail unit={unit.unit} active={isOpen} />
      </div>
    </details>
  );
}

function SystemdFact({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div className="min-w-0">
      <div className="text-[11px] font-semibold uppercase text-muted md:hidden">{label}</div>
      <div className="truncate font-mono text-[11px] text-foreground">{value}</div>
      {detail ? <div className="truncate font-mono text-[11px] text-muted">{detail}</div> : null}
    </div>
  );
}

function LiveJournalTail({ unit, active }: { unit: string; active: boolean }) {
  const [lines, setLines] = React.useState<JournalLine[]>([]);
  const [error, setError] = React.useState("");
  const scrollRef = React.useRef<HTMLDivElement | null>(null);
  React.useEffect(() => {
    if (!active) {
      setLines([]);
      setError("");
      return;
    }
    setLines([]);
    setError("");
    const source = new EventSource(`/api/systemd/journal/stream?unit=${encodeURIComponent(unit)}`);
    source.addEventListener("journal_line", (message) => {
      const payload = parseSseData<JournalLine>(message);
      if (!payload) return;
      setLines((current) => [...current.slice(-199), payload]);
    });
    source.addEventListener("journal_error", (message) => {
      const payload = parseSseData<{ unit: string; error: string }>(message);
      setError(payload?.error ?? "journal stream failed");
    });
    source.onerror = () => undefined;
    return () => source.close();
  }, [active, unit]);

  React.useEffect(() => {
    const node = scrollRef.current;
    if (!node) return;
    node.scrollTop = node.scrollHeight;
  }, [lines]);

  return (
    <div className="grid min-w-0 gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] font-semibold uppercase text-muted">Live journal</div>
          <div className="mt-0.5 truncate font-mono text-[11px] text-muted">{lines.length > 0 ? `${lines.length} lines streamed` : "waiting for journal output"}</div>
        </div>
        <div className="font-mono text-[11px] text-muted">journalctl -f</div>
      </div>
      {error ? <Banner tone="error" text={error} /> : null}
      <div ref={scrollRef} className="h-72 overflow-auto rounded-md border border-slate-800 bg-slate-950 p-3 font-mono text-xs leading-relaxed text-slate-100">
        {lines.length > 0 ? (
          lines.map((item, index) => (
            <div key={`${item.unit}-${index}`} className="break-words [overflow-wrap:anywhere]">
              {item.line}
            </div>
          ))
        ) : (
          <div className="text-slate-400">No journal lines received yet.</div>
        )}
      </div>
    </div>
  );
}

function ProcessActivity({ data, loading }: { data: ProcessesResponse | undefined; loading: boolean }) {
  if (loading && !data) return <EmptyState text="Loading process activity..." />;
  if (!data) return <EmptyState text="No process snapshot available." />;
  const children = data.executor.children ?? [];
  const allProcesses = children.flatMap((process) => flattenProcessTree(process));
  const totalCpuTicks = allProcesses.reduce((total, process) => total + process.cpu_ticks, 0);
  const totalIoBytes = allProcesses.reduce((total, process) => total + totalIo(process), 0);
  const isActive = data.executor.service === "active";
  const currentChartData = allProcesses.slice(0, 8).map((process) => ({
    label: `pid ${process.pid}`,
    ticks: process.cpu_ticks,
  }));
  const sampleChartData = (data.samples ?? []).map((sample) => ({
    label: compactDate(sample.ts),
    ticks: sample.cpu_ticks,
    io: sample.io_bytes,
    active: sample.active_since_last_sample ? "active" : "quiet",
  }));
  const chartData = sampleChartData.length > 0 ? sampleChartData : currentChartData;
  const latestSample = data.samples?.[data.samples.length - 1];
  return (
    <div className="grid gap-4">
      <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className={cn("inline-flex h-6 items-center rounded-full border px-2 text-xs font-semibold", isActive ? "border-emerald-300 bg-emerald-50 text-emerald-700" : "border-slate-300 bg-white text-slate-600")}>
                {isActive ? "active" : "idle"}
              </span>
              <span className="font-mono text-xs text-muted">service {data.executor.service}</span>
            </div>
            <div className="mt-2 text-sm font-semibold text-foreground">
              {data.running_jobs.length > 0 ? `${data.running_jobs.length} running job${data.running_jobs.length === 1 ? "" : "s"}` : "No running jobs"}
            </div>
            {data.running_jobs.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {data.running_jobs.slice(0, 4).map((job) => (
                  <span key={job.id} className="inline-flex min-h-6 items-center gap-1.5 rounded-full border border-blue-200 bg-white px-2 font-mono text-[11px] font-semibold text-blue-700">
                    <span className="h-2 w-2 rounded-full bg-blue-600 animate-live-pulse" aria-hidden />
                    #{job.id} {formatSeconds(job.age_seconds)}
                  </span>
                ))}
              </div>
            ) : null}
            {latestSample ? (
              <p className="mt-1 text-xs text-muted">
                Last persisted sample {compactDate(latestSample.ts)} · {latestSample.active_since_last_sample ? "activity observed" : `quiet ${formatSeconds(latestSample.idle_seconds)}`}
              </p>
            ) : null}
            <p className="mt-1 text-xs text-muted">{data.detail}</p>
          </div>
          <div className="grid min-w-[190px] grid-cols-3 gap-2 text-center text-xs">
            <ProcessKpi label="PID" value={data.executor.pid ? String(data.executor.pid) : "n/a"} />
            <ProcessKpi label="Children" value={String(allProcesses.length)} />
            <ProcessKpi label="CPU ticks" value={String(totalCpuTicks)} />
          </div>
        </div>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <SignalTile label="Live process" value={data.signals?.live_process.state ?? (allProcesses.length > 0 ? "live" : "no_child_process")} detail={`${data.signals?.live_process.child_count ?? allProcesses.length} children`} />
        <SignalTile label="Process activity" value={data.signals?.process_activity.state ?? (latestSample?.active_since_last_sample ? "active" : "quiet")} detail={latestSample ? `sample ${compactDate(latestSample.ts)}` : "no sample"} />
        <SignalTile label="Semantic progress" value={data.signals?.semantic_progress.length ? "recent" : "none"} detail={latestProgressSummary(data.running_jobs, "semantic_progress")} />
        <SignalTile label="Visible progress" value={data.signals?.visible_progress.length ? "streaming" : "none"} detail={latestProgressSummary(data.running_jobs, "visible_progress")} />
      </div>
      {data.alerts.length > 0 ? <Banner tone="error" text={data.alerts[0]} /> : null}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="min-w-0 rounded-md border border-border p-3">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <Cpu className="h-4 w-4" aria-hidden />
              {sampleChartData.length > 0 ? "CPU history" : "CPU ticks"}
            </h3>
            <span className="font-mono text-xs text-muted">{formatBytes(totalIoBytes)} I/O</span>
          </div>
          {chartData.length > 0 ? (
            <div className="h-40">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="label" tick={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(value) => [Number(value), "cpu ticks"]} />
                  <Line type="monotone" dataKey="ticks" stroke="#0f766e" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState text="No executor CPU samples available." />
          )}
        </div>
        <div className="min-w-0">
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold">
            <Cpu className="h-4 w-4" aria-hidden />
            Executor children
          </h3>
          {children.length > 0 ? (
            <div className="grid gap-2">
              {children.map((child) => (
                <ProcessRow key={child.pid} process={child} />
              ))}
            </div>
          ) : (
            <EmptyState text="No child process detected for the executor." />
          )}
        </div>
      </div>
    </div>
  );
}

function AlertsPanel({ alerts, loading, now }: { alerts: AlertRecord[] | undefined; loading: boolean; now: number }) {
  if (loading && !alerts) return <EmptyState text="Loading monitor alerts..." />;
  const rows = alerts ?? [];
  if (rows.length === 0) return <EmptyState text="No active monitor alerts." />;
  return (
    <div className="grid gap-2">
      {rows.slice(0, 5).map((alert) => (
        <div key={alert.fingerprint} className="rounded-md border border-red-200 bg-red-50 p-2.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-red-700">
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden />
            <span>{alert.severity}</span>
            <span className="font-normal text-red-600">{formatRelativeTime(alert.last_seen, now)}</span>
            {alert.observations > 1 ? <span className="rounded-full border border-red-200 bg-white px-1.5">{alert.observations}x</span> : null}
          </div>
          <p className="mt-1 break-words text-sm font-medium text-red-950 [overflow-wrap:anywhere]">{alert.message}</p>
        </div>
      ))}
    </div>
  );
}

function ProcessRow({ process }: { process: ProcessSample }) {
  const read = process.io_bytes?.read_bytes ?? 0;
  const written = process.io_bytes?.write_bytes ?? 0;
  return (
    <div className="rounded-md border border-border bg-white p-2.5">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-mono">pid {process.pid}</span>
        <span className="rounded-full border border-border px-2 text-xs text-muted">state {process.state}</span>
        <span className="rounded-full border border-border px-2 text-xs text-muted">cpu {process.cpu_ticks}</span>
        <span className="rounded-full border border-border px-2 text-xs text-muted">I/O {formatBytes(read + written)}</span>
      </div>
      <div className="mt-2 break-words font-mono text-xs text-muted">{process.cmd || "unknown command"}</div>
      {process.children && process.children.length > 0 ? (
        <div className="mt-3 border-l-2 border-border pl-3">
          {process.children.map((child) => (
            <ProcessRow key={child.pid} process={child} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

function ProcessKpi({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-border bg-white px-2 py-2">
      <div className="font-mono text-sm font-semibold text-foreground">{value}</div>
      <div className="mt-0.5 text-[11px] font-semibold uppercase text-muted">{label}</div>
    </div>
  );
}

function SignalTile({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="min-w-0 rounded-md border border-border bg-white p-2.5">
      <div className="text-[11px] font-semibold uppercase text-muted">{label}</div>
      <div className="mt-1 truncate text-sm font-semibold text-foreground">{value}</div>
      <div className="mt-1 truncate font-mono text-[11px] text-muted">{detail}</div>
    </div>
  );
}

function latestProgressSummary(jobs: ProcessesResponse["running_jobs"], key: "semantic_progress" | "visible_progress") {
  const job = jobs.find((item) => item[key]);
  const progress = job?.[key];
  if (!job || !progress) return "no running heartbeat";
  return `#${job.id} ${progress.phase} ${formatSeconds(progress.age_seconds ?? null)}`;
}

function flattenProcessTree(process: ProcessSample): ProcessSample[] {
  return [process, ...(process.children ?? []).flatMap((child) => flattenProcessTree(child))];
}

function totalIo(process: ProcessSample) {
  return (process.io_bytes?.read_bytes ?? 0) + (process.io_bytes?.write_bytes ?? 0);
}

function formatBytes(value: number) {
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KiB`;
  return `${(value / (1024 * 1024)).toFixed(1)} MiB`;
}

function MiniStat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="min-w-0 rounded-md border border-border p-3">
      <div className="text-xs font-semibold text-muted">{label}</div>
      <div className="mt-1 min-w-0 break-words text-sm [overflow-wrap:anywhere]">{value}</div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const tone = statusTone(status);
  const isLive = status === "running" || status === "pending";
  return (
    <span className={cn("inline-flex min-h-6 items-center gap-1.5 rounded-full border px-2 text-xs font-semibold", tone.badge)}>
      <span className={cn("h-2.5 w-2.5 rounded-full", tone.dot, isLive && "animate-live-pulse")} aria-hidden />
      {status}
    </span>
  );
}

function EmptyState({ text }: { text: string }) {
  return <div className="rounded-md border border-dashed border-border p-6 text-center text-sm text-muted">{text}</div>;
}

function Banner({ tone, text }: { tone: "error" | "warning"; text: string }) {
  return <div className={cn("rounded-md border p-3 text-sm", tone === "error" && "border-red-300 bg-red-50 text-red-700", tone === "warning" && "border-amber-300 bg-amber-50 text-amber-800")}>{text}</div>;
}

function RefreshButton({ onClick, compactOnMobile = false }: { onClick: () => void; compactOnMobile?: boolean }) {
  return (
    <button
      className={cn(
        "inline-flex h-8 items-center justify-center gap-2 rounded-md border border-border text-sm font-semibold text-foreground hover:bg-slate-50",
        compactOnMobile ? "w-8 px-0 sm:w-auto sm:px-3" : "px-3",
      )}
      onClick={onClick}
      type="button"
      aria-label="Refresh"
    >
      <RefreshCw className="h-4 w-4" aria-hidden />
      <span className={cn(compactOnMobile && "hidden sm:inline")}>Refresh</span>
    </button>
  );
}

export {
  ActorFilter,
  App,
  AutoupdateNotice,
  Filters,
  JobDetail,
  JobDetailPage,
  JobsList,
  ProductMeta,
  RuntimeByUserChart,
  RuntimeByRepositoryChart,
  RuntimeRepositoryTooltip,
  RuntimeActorAvatarTick,
  SectionNav,
  SloDashboard,
  StatusBadge,
  SystemdUnits,
  ExecutorPauseControl,
  UserMenu,
  WebPushControl,
  WebhookDeliveryDetailPage,
  KnowledgePage,
  KnowledgeProposals,
  KnowledgeRules,
  McpPage,
  McpTokenList,
  buildJobQuery,
  buildKnowledgeQuery,
  changelogMarkdown,
  hasActionableAutoupdate,
  isKnowledgePath,
  isMcpPath,
  isSystemPath,
  isWebhooksPath,
  selectedWebhookHookIdFromPath,
  selectedWebhookDeliveryIdFromPath,
  isRetryableStatus,
  groupSessionEvents,
  groupTranscriptEntries,
  formatRuntimeUsageSeconds,
  metricsSummaryPath,
  runtimeRepositoryPieData,
  runtimeUsageChartData,
  runtimeBucketLabel,
  selectedJobIdFromPath,
  shouldRefreshJobForSessionEvent,
  urlBase64ToUint8Array,
  webhookDeliveriesPath,
  webhookHooksPath,
  webhookQuerySelection,
  webhookTimeseriesPath,
  WebhookPage,
  WebhookHookDetailPage,
  api,
  createUnauthorizedHandler,
};

const root = document.getElementById("root");

if (root) {
  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    </React.StrictMode>,
  );
}
