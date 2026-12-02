import { env } from "./env.js";

// All limits live here, not scattered across handlers. 
// If we decide to raise the file size cap from 50MB to 100MB, we change one env var nothing else. 
// The as const makes these values readonly so nothing can accidentally mutate them at runtime.

export const LIMITS = {
  MAX_FILE_SIZE_BYTES: env.MAX_FILE_SIZE_MB * 1024 * 1024,
  MAX_FILES_PER_WORKSPACE: env.MAX_FILES_PER_WORKSPACE,
  MAX_WORKSPACE_STORAGE_BYTES: env.MAX_WORKSPACE_STORAGE_MB * 1024 * 1024,
  MAX_WORKSPACES_PER_USER: env.MAX_WORKSPACES_PER_USER,

  ALLOWED_MIME_TYPES: [
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "text/plain",
    "text/markdown",
  ] as const,

  ALLOWED_EXTENSIONS: [".pdf", ".docx", ".txt", ".md"] as const,

  CHUNK_SIZE_TOKENS: 512,
  CHUNK_OVERLAP_TOKENS: 128,
  MAX_CHUNKS_PER_DOCUMENT: 2000,

  //This controls your RAG pipeline. 
  RETRIEVAL_TOP_K: 20, //how many matching chunks w want back.
  CONTEXT_TOP_K: 10,
  // Cosine similarity of the best vector match, 0 to 1. Not an RRF score, which never exceeds about 0.033.
  // Measured 2026-11-25 on two documents: valid questions scored 0.14 to 0.47, unrelated ones 0.04 to 0.16.
  // The ranges overlap, so this is only a first filter. The system prompt does the final refusing.
  MIN_RELEVANCE_SCORE: 0.12,

  MAX_CONTEXT_TOKENS: 8000, //These prevent from dumping unlimited material into the LLM.
  MAX_RESPONSE_TOKENS: 2000,
  MAX_PAGES_PER_DOCUMENT: 800,

  UPLOAD_RATE_LIMIT_PER_HOUR: env.UPLOAD_RATE_LIMIT_PER_HOUR,
  RETRY_RATE_LIMIT_PER_HOUR: env.RETRY_RATE_LIMIT_PER_HOUR, // separate from uploads, a retry stores no new file
  QUERY_RATE_LIMIT_PER_HOUR: env.QUERY_RATE_LIMIT_PER_HOUR,
  LOGIN_RATE_LIMIT_PER_15MIN: env.LOGIN_RATE_LIMIT_PER_15MIN,

  // Rolling 24 hour token allowances per user, see services/usage
  DAILY_EMBEDDING_TOKENS_PER_USER: env.DAILY_EMBEDDING_TOKENS_PER_USER,
  DAILY_CHAT_TOKENS_PER_USER: env.DAILY_CHAT_TOKENS_PER_USER,
  // A question is refused when less than this is left, a typical answer uses 3,000 to 10,000 tokens
  MIN_CHAT_TOKENS_TO_ASK: env.MIN_CHAT_TOKENS_TO_ASK,

  INGESTION_TIMEOUT_MS: 5 * 60 * 1000,
  EMBEDDING_BATCH_SIZE: 100,
} as const;