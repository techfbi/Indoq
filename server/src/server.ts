import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import morgan from "morgan";
import { env } from "./config/env.js";
import { isAllowedOrigin, parseClientOrigins } from "./config/corsOrigins.js";
import { ForbiddenError } from "./utils/errors.js";
import { logger } from "./utils/logger.js";
import { errorHandler } from "./middleware/errorHandler.js";
import workspaceRoutes from "./routes/workspaces.js";
import { getRedis } from "./config/redis.js";
import documentRoutes from "./routes/documents.js";
import { startIngestionWorker } from "./jobs/ingestion.worker.js";
import queryRoutes from "./routes/query.js";
import limitsRoutes from "./routes/limits.js";
import statusRoutes from "./routes/status.js";
import authRoutes from "./routes/auth.js";
import { workspaceConversationRouter, conversationRouter } from "./routes/conversations.js";

const app = express();

// Sites allowed to call the API, from CLIENT_URL (comma separated, * allowed)
const clientOrigins = parseClientOrigins(env.CLIENT_URL);

/*
  In production the API sits behind Vercel's proxy, so the socket address
  is the proxy, not the visitor. Trusting one hop makes req.ip the real
  visitor IP from X-Forwarded-For, which the signed out rate limits key
  by. Without it every visitor would share a single limit.
*/
if (env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

// Security headers
app.use(helmet());

/*
  CORS policy allows the configured CLIENT_URL in all environments,
  and additionally allows any localhost port during local development
  when Next.js selects a fallback port such as 3001 or 3002.
*/
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || isAllowedOrigin(clientOrigins, origin)) {
        callback(null, true);
        return;
      }

      if (
        env.NODE_ENV === "development" &&
        /^http:\/\/localhost:\d+$/.test(origin)
      ) {
        callback(null, true);
        return;
      }

      /*
        Logged so a blocked site shows up in the server logs by name.
        In the browser this only looks like "Load failed".
      */
      logger.warn("CORS blocked origin", {
        origin,
        allowed: clientOrigins.map((rule) => rule.source),
      });
      callback(new ForbiddenError("This site is not allowed to call the Indoq API"));
    },
    credentials: true,
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    exposedHeaders: ["X-Conversation-Id"],
  })
);

// Body parsing
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

// Compression
app.use(compression()); // reduces response size for workspace and document lists

// HTTP logging (skip in test)
if (env.NODE_ENV !== "test") {
  app.use(morgan("combined"));
}

// API home page with dependency checks, no auth required
app.use("/", statusRoutes);

// Health check no auth required
app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// API routes
app.use("/api/workspaces", workspaceRoutes);
app.use("/api/workspaces/:workspaceId/documents", documentRoutes);
app.use("/api/workspaces/:workspaceId/query", queryRoutes);
app.use("/api/workspaces/:workspaceId/conversations", workspaceConversationRouter);
app.use("/api/conversations", conversationRouter);
app.use("/api/limits", limitsRoutes);
app.use("/api/auth", authRoutes);

// 404 handler, must come after all routes
app.use((_req, res) => {
  res.status(404).json({ error: { code: "NOT_FOUND", message: "Route not found" } });
});

// Global error handler, must be last, must have 4 params
app.use(errorHandler);

// Connect Redis on startup then start listening
const start = async () => {
  getRedis(); // establish connection early so first request isn't slow
  /*
    An always running worker, unless uploads are processed per request
    (serverless hosts, see INGESTION_MODE). There a frozen worker would
    only hold Redis connections and leave jobs half done.
  */
  if (env.INGESTION_MODE === "worker") {
    startIngestionWorker();
  } else {
    logger.info("Uploads are processed per request", { mode: env.INGESTION_MODE });
  }

  app.listen(env.PORT, () => {
    console.log(`Indoq API running on port ${env.PORT} [${env.NODE_ENV}]`);
  });
};

start();
