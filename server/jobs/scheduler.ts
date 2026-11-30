/**
 * In-process job scheduler (replaces Manus Heartbeat).
 *
 * - Reminders: every 15 minutes.
 * - Event status: every hour (the job is idempotent).
 *
 * Set DISABLE_SCHEDULER=true to turn the timers off, e.g. when running more
 * than one server instance and triggering jobs externally instead via
 * POST /api/jobs/:name with header `Authorization: Bearer $CRON_SECRET`.
 */
import { timingSafeEqual } from "crypto";
import type { Express, Request, Response } from "express";
import { ENV } from "../_core/env";
import { runEventStatusJob } from "./eventStatus";
import { sendDueReminders } from "./reminders";

const JOBS = {
  reminders: { everyMs: 15 * 60 * 1000, run: () => sendDueReminders() },
  "event-status": { everyMs: 60 * 60 * 1000, run: () => runEventStatusJob() },
} as const;

type JobName = keyof typeof JOBS;
const running = new Set<JobName>();

async function runJob(name: JobName) {
  if (running.has(name)) return { skipped: "already-running" };
  running.add(name);
  try {
    const result = await JOBS[name].run();
    console.log(`[Jobs] ${name}:`, JSON.stringify(result));
    return result;
  } finally {
    running.delete(name);
  }
}

export function startScheduler() {
  if (process.env.DISABLE_SCHEDULER === "true" || process.env.NODE_ENV === "test") return;
  for (const name of Object.keys(JOBS) as JobName[]) {
    const tick = () => runJob(name).catch(err => console.error(`[Jobs] ${name} failed:`, err));
    setTimeout(tick, 30_000).unref();
    setInterval(tick, JOBS[name].everyMs).unref();
  }
  console.log("[Jobs] Scheduler started");
}

function hasCronSecret(req: Request): boolean {
  if (!ENV.cronSecret) return false;
  const given = Buffer.from((req.headers.authorization ?? "").replace(/^Bearer\s+/i, ""));
  const expected = Buffer.from(ENV.cronSecret);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export function registerJobRoutes(app: Express) {
  app.post("/api/jobs/:name", async (req: Request, res: Response) => {
    if (!hasCronSecret(req)) return res.status(403).json({ error: "forbidden" });
    const name = req.params.name as JobName;
    if (!(name in JOBS)) return res.status(404).json({ error: "unknown job" });
    try {
      res.json({ ok: true, result: await runJob(name) });
    } catch (err) {
      console.error(`[Jobs] ${name} failed:`, err);
      res.status(500).json({ error: "job failed" });
    }
  });
}
