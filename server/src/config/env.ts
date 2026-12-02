import { z } from "zod";
import dotenv from "dotenv";

dotenv.config();

// A positive number read from .env, decimals allowed (1.5 MB)
const requiredLimit = z
  .string({ error: "Missing. Set it in .env, see .env.example" })
  .trim()
  .min(1, "Empty. Set it in .env, see .env.example")
  .transform(Number)
  .pipe(z.number({ error: "Must be a number" }).positive("Must be greater than 0"));

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.string().default("4000").transform(Number),

  SUPABASE_URL: z.string().url(),
  SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  SUPABASE_JWT_SECRET: z.string().min(1),

  REDIS_URL: z.string().min(1),

  GROQ_API_KEY: z.string().min(1),
  OPENAI_API_KEY: z.string().min(1),
  ANTHROPIC_API_KEY: z.string().optional(), // dormant, kept for future upgrade to paid Claude  OPENAI_API_KEY: z.string().min(1),

  AXIOM_TOKEN: z.string().optional(),
  AXIOM_DATASET: z.string().optional(),

  // One or more site addresses, comma separated, one * allowed per address
  CLIENT_URL: z.string().min(1).default("http://localhost:3000"),

  /*
    How uploads get processed.
    worker: an always running worker takes jobs from the queue. Needs a
      server that stays up (local dev, Render, Railway, Fly.io).
    per-request: the upload or retry request processes the queue until
      it is empty, then stops. For serverless hosts such as Vercel,
      which freeze the server once a response is sent.
    Left unset, Vercel gets per-request and everything else worker.
  */
  INGESTION_MODE: z.enum(["worker", "per-request"]).optional(),

  /*
    Usage limits. All required, with no fallback in code, so the values
    live in one place (.env) and a missing one stops the server at
    startup instead of silently using a number nobody chose.
    See .env.example for every name.
  */
  MAX_FILE_SIZE_MB: requiredLimit,
  MAX_FILES_PER_WORKSPACE: requiredLimit,
  MAX_WORKSPACE_STORAGE_MB: requiredLimit,
  MAX_WORKSPACES_PER_USER: requiredLimit,

  UPLOAD_RATE_LIMIT_PER_HOUR: requiredLimit,
  RETRY_RATE_LIMIT_PER_HOUR: requiredLimit,
  QUERY_RATE_LIMIT_PER_HOUR: requiredLimit,
  LOGIN_RATE_LIMIT_PER_15MIN: requiredLimit,

  // Daily token allowances per user. Embedding tokens are paid (OpenAI),
  // chat tokens count against the Groq free quota.
  DAILY_EMBEDDING_TOKENS_PER_USER: requiredLimit,
  DAILY_CHAT_TOKENS_PER_USER: requiredLimit,
  // A question is refused when less than this is left today
  MIN_CHAT_TOKENS_TO_ASK: requiredLimit,
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment variables:");
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = {
  ...parsed.data,
  INGESTION_MODE:
    parsed.data.INGESTION_MODE ?? (process.env.VERCEL ? "per-request" : "worker"),
} as const;
export type Env = typeof env;