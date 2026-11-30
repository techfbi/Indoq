import { RateLimiterMemory, RateLimiterRedis } from "rate-limiter-flexible";
import { getLimiterRedis } from "../../config/redis.js";
import { LIMITS } from "../../config/limits.js";
import { logger } from "../../utils/logger.js";

/*
  Daily token allowances per user, so one person cannot run up the
  OpenAI bill or use up the Groq free quota.

  embedding: tokens sent to OpenAI to index documents (paid)
  chat:      tokens sent to and received from Groq for answers

  Each allowance is a rolling 24 hour window that starts with the
  first use, stored in Redis through rate-limiter-flexible, with an
  in-memory fallback while Redis is unreachable.
*/
export type AllowanceKind = "embedding" | "chat";

const DAY_SECONDS = 24 * 60 * 60;

const LIMIT_BY_KIND: Record<AllowanceKind, number> = {
  embedding: LIMITS.DAILY_EMBEDDING_TOKENS_PER_USER,
  chat: LIMITS.DAILY_CHAT_TOKENS_PER_USER,
};

const makeCounter = (kind: AllowanceKind) =>
  new RateLimiterRedis({
    storeClient: getLimiterRedis(),
    keyPrefix: `usage:${kind}`,
    points: LIMIT_BY_KIND[kind],
    duration: DAY_SECONDS,
    insuranceLimiter: new RateLimiterMemory({
      keyPrefix: `mem:usage:${kind}`,
      points: LIMIT_BY_KIND[kind],
      duration: DAY_SECONDS,
    }),
  });

const counters: Record<AllowanceKind, ReturnType<typeof makeCounter>> = {
  embedding: makeCounter("embedding"),
  chat: makeCounter("chat"),
};

export interface Allowance {
  limit: number;
  used: number;
  remaining: number;
  // Milliseconds until the window resets and the full allowance is back
  resetsInMs: number;
}

export const getAllowance = async (
  kind: AllowanceKind,
  userId: string
): Promise<Allowance> => {
  const limit = LIMIT_BY_KIND[kind];

  try {
    const state = await counters[kind].get(userId);
    const used = state?.consumedPoints ?? 0;
    return {
      limit,
      used,
      remaining: Math.max(0, limit - used),
      resetsInMs: state?.msBeforeNext ?? DAY_SECONDS * 1000,
    };
  } catch (err) {
    // Counting is a safeguard, a storage hiccup should not block the user
    logger.warn("Could not read usage allowance, allowing", {
      kind,
      error: err instanceof Error ? err.message : String(err),
    });
    return { limit, used: 0, remaining: limit, resetsInMs: DAY_SECONDS * 1000 };
  }
};

// Adds tokens that were actually used. Never throws.
export const recordUsage = async (
  kind: AllowanceKind,
  userId: string,
  tokens: number
): Promise<void> => {
  const points = Math.ceil(tokens);
  if (points <= 0) return;

  try {
    await counters[kind].penalty(userId, points);
  } catch (err) {
    logger.warn("Could not record usage", {
      kind,
      error: err instanceof Error ? err.message : String(err),
    });
  }
};

// "in about 3 hours", "in about 20 minutes", for messages shown to users
export const formatWait = (ms: number): string => {
  const minutes = Math.max(1, Math.ceil(ms / 60_000));
  if (minutes < 60) return `in about ${minutes} minute${minutes === 1 ? "" : "s"}`;
  const hours = Math.round(minutes / 60);
  return `in about ${hours} hour${hours === 1 ? "" : "s"}`;
};

// 150000 becomes "150,000"
export const formatTokens = (tokens: number): string =>
  Math.round(tokens).toLocaleString("en-US");
