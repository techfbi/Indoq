import { z } from "zod";
import dotenv from "dotenv";

dotenv.config();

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

  CLIENT_URL: z.string().url().default("http://localhost:3000"),

  MAX_FILE_SIZE_MB: z.string().default("2").transform(Number),
  MAX_FILES_PER_WORKSPACE: z.string().default("3").transform(Number),
  MAX_WORKSPACE_STORAGE_MB: z.string().default("5").transform(Number),

  UPLOAD_RATE_LIMIT_PER_HOUR: z.string().default("4").transform(Number),
  QUERY_RATE_LIMIT_PER_HOUR: z.string().default("60").transform(Number),
  LOGIN_RATE_LIMIT_PER_15MIN: z.string().default("10").transform(Number),

  // Daily token allowances per user. Embedding tokens are paid (OpenAI),
  // chat tokens count against the Groq free quota.
  DAILY_EMBEDDING_TOKENS_PER_USER: z.string().default("300000").transform(Number),
  DAILY_CHAT_TOKENS_PER_USER: z.string().default("150000").transform(Number),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment variables:");
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
export type Env = typeof env;