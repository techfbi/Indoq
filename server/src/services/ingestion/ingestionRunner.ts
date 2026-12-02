import { waitUntil } from "@vercel/functions";
import { env } from "../../config/env.js";
import { drainIngestionQueue } from "../../jobs/ingestion.worker.js";
import { logger } from "../../utils/logger.js";

/*
  Makes sure a job that was just queued gets processed. With an always
  running worker there is nothing to do. In per-request mode the queue
  is processed after the response is sent, and waitUntil tells the
  host to keep the function alive until that is finished. Outside
  Vercel waitUntil does nothing and the work simply runs on.
*/
export const processQueuedIngestion = (): void => {
  if (env.INGESTION_MODE !== "per-request") return;

  const run = drainIngestionQueue().catch((err) => {
    logger.error("Ingestion run failed", {
      error: err instanceof Error ? err.message : String(err),
    });
  });
  waitUntil(run);
};
