import { Router, type Request, type Response } from "express";
import { env } from "../config/env.js";
import { parseClientOrigins } from "../config/corsOrigins.js";
import { getLimiterRedis } from "../config/redis.js";
import { supabaseAdmin } from "../config/supabase.js";

const router = Router();

// Each check gets this long before it counts as down
const CHECK_TIMEOUT_MS = 3000;

type CheckResult = { status: "ok" } | { status: "down"; error: string };

const withTimeout = async (work: Promise<unknown>): Promise<CheckResult> => {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("No answer within 3 seconds")), CHECK_TIMEOUT_MS);
  });

  try {
    await Promise.race([work, timeout]);
    return { status: "ok" };
  } catch (err) {
    return { status: "down", error: err instanceof Error ? err.message : String(err) };
  } finally {
    clearTimeout(timer);
  }
};

/*
  This connection refuses commands until it is connected, and on a cold
  start the page is often the first thing to use it. Waiting for ready
  avoids a false "down"; the timeout still catches a Redis that is gone.
*/
const waitUntilReady = (redis: ReturnType<typeof getLimiterRedis>) =>
  new Promise<void>((resolve, reject) => {
    if (redis.status === "ready") {
      resolve();
      return;
    }
    const onReady = () => {
      redis.off("error", onError);
      resolve();
    };
    const onError = (err: Error) => {
      redis.off("ready", onReady);
      reject(err);
    };
    redis.once("ready", onReady);
    redis.once("error", onError);
  });

const checkRedis = () =>
  withTimeout(
    (async () => {
      const redis = getLimiterRedis();
      await waitUntilReady(redis);
      await redis.ping();
    })()
  );

const checkDatabase = () =>
  withTimeout(
    (async () => {
      const { error } = await supabaseAdmin.from("workspaces").select("id").limit(1);
      if (error) throw new Error(error.message);
    })()
  );

/*
  The API home page. Open the server URL in a browser to see at a
  glance whether it is up and whether it can reach Redis and the
  database. Answers 503 when a check fails, so uptime monitors notice.
  No secrets or user data are returned.
*/
router.get("/", async (_req: Request, res: Response) => {
  const [redis, database] = await Promise.all([checkRedis(), checkDatabase()]);
  const healthy = redis.status === "ok" && database.status === "ok";

  res.status(healthy ? 200 : 503).json({
    message: "Welcome to the Indoq API",
    status: healthy ? "ok" : "degraded",
    environment: env.NODE_ENV,
    // Sites allowed to call this API. Requests from any other site fail
    // in the browser with "Load failed" or "Failed to fetch".
    allowedSites: parseClientOrigins(env.CLIENT_URL).map((rule) => rule.source),
    checks: { redis, database },
    timestamp: new Date().toISOString(),
  });
});

export default router;
