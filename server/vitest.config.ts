import { defineConfig } from "vitest/config";

/*
  Tests never touch the network. The env values below only let the
  config module load, no real service is ever contacted.
*/
export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    env: {
      NODE_ENV: "test",
      SUPABASE_URL: "http://localhost:54321",
      SUPABASE_ANON_KEY: "test-anon",
      SUPABASE_SERVICE_ROLE_KEY: "test-service",
      SUPABASE_JWT_SECRET: "test-secret",
      REDIS_URL: "redis://localhost:6379",
      GROQ_API_KEY: "test-groq",
      OPENAI_API_KEY: "test-openai",
      MAX_FILE_SIZE_MB: "2",
      MAX_FILES_PER_WORKSPACE: "3",
      MAX_WORKSPACE_STORAGE_MB: "5",
      MAX_WORKSPACES_PER_USER: "5",
      UPLOAD_RATE_LIMIT_PER_HOUR: "4",
      RETRY_RATE_LIMIT_PER_HOUR: "30",
      QUERY_RATE_LIMIT_PER_HOUR: "60",
      LOGIN_RATE_LIMIT_PER_15MIN: "10",
      DAILY_EMBEDDING_TOKENS_PER_USER: "300000",
      DAILY_CHAT_TOKENS_PER_USER: "150000",
      MIN_CHAT_TOKENS_TO_ASK: "3000",
    },
  },
});
