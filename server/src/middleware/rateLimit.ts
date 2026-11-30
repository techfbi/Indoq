import type { Request, Response, NextFunction } from "express";
import { RateLimiterRedis, RateLimiterMemory } from "rate-limiter-flexible";
import { getLimiterRedis } from "../config/redis.js";
import { LIMITS } from "../config/limits.js";
import { RateLimitError } from "../utils/errors.js";
import { logger } from "../utils/logger.js";
import { formatWait } from "../services/usage/usageAllowance.js";

// In-memory fallback limiters, used when Redis is unavailable.
// These are per-process only (not distributed across instances)
// but they prevent the API from being completely unprotected
// during a Redis outage.
const memoryFallbacks = {
  login: new RateLimiterMemory({
    keyPrefix: "mem:login",
    points: LIMITS.LOGIN_RATE_LIMIT_PER_15MIN,
    duration: 15 * 60,
  }),
  upload: new RateLimiterMemory({
    keyPrefix: "mem:upload",
    points: LIMITS.UPLOAD_RATE_LIMIT_PER_HOUR,
    duration: 60 * 60,
  }),
  retry: new RateLimiterMemory({
    keyPrefix: "mem:retry",
    points: LIMITS.RETRY_RATE_LIMIT_PER_HOUR,
    duration: 60 * 60,
  }),
  query: new RateLimiterMemory({
    keyPrefix: "mem:query",
    points: LIMITS.QUERY_RATE_LIMIT_PER_HOUR,
    duration: 60 * 60,
  }),
};

const makeLimiter = (keyPrefix: string, points: number, durationSecs: number) =>
  new RateLimiterRedis({
    storeClient: getLimiterRedis(),
    keyPrefix,
    points,
    duration: durationSecs,
    insuranceLimiter: memoryFallbacks[keyPrefix.replace("rl:", "") as keyof typeof memoryFallbacks],
  });

const limiters = {
  login: makeLimiter("rl:login", LIMITS.LOGIN_RATE_LIMIT_PER_15MIN, 15 * 60),
  upload: makeLimiter("rl:upload", LIMITS.UPLOAD_RATE_LIMIT_PER_HOUR, 60 * 60),
  retry: makeLimiter("rl:retry", LIMITS.RETRY_RATE_LIMIT_PER_HOUR, 60 * 60),
  query: makeLimiter("rl:query", LIMITS.QUERY_RATE_LIMIT_PER_HOUR, 60 * 60),
};

type LimiterKey = keyof typeof limiters;

// What each limit allows, and what to do when it is reached
const limitMessage = (operation: LimiterKey, wait: string): string => {
  switch (operation) {
    case "upload":
      return `You can upload ${LIMITS.UPLOAD_RATE_LIMIT_PER_HOUR} files per hour. Try again ${wait}.`;
    case "retry":
      return `You can retry ${LIMITS.RETRY_RATE_LIMIT_PER_HOUR} times per hour. Try again ${wait}.`;
    case "query":
      return `You can ask ${LIMITS.QUERY_RATE_LIMIT_PER_HOUR} questions per hour. Try again ${wait}.`;
    case "login":
      return `Too many sign in attempts. Try again ${wait}.`;
  }
};

export const rateLimit = (operation: LimiterKey) => {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    const key = req.user?.id ?? req.ip ?? "unknown";

    try {
      await limiters[operation].consume(key);
      next();
    } catch (err) {
      // rate-limiter-flexible throws a RateLimiterRes object when the
      // limit is exceeded. it is NOT an Error instance.
      // If it IS an Error instance, Redis itself failed.
      if (err instanceof Error) {
        logger.error("Rate limiter Redis failure, failing open", {
          operation,
          error: err.message,
        });
        // Fail open: allow the request through rather than blocking
        // all traffic during a Redis outage. The in-memory insurance
        // limiter inside RateLimiterRedis already handled the fallback.
        next();
        return;
      }

      // Not an Error, this is the RateLimiterRes object = limit exceeded
      const msBeforeNext = (err as { msBeforeNext?: number }).msBeforeNext ?? 60_000;
      next(new RateLimitError(limitMessage(operation, formatWait(msBeforeNext))));
    }
  };
};