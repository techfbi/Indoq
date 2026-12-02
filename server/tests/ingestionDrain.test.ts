import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/*
  Per-request mode: the request runs a worker until the queue has
  nothing left, then lets go. BullMQ and Redis are replaced here.
*/
const workers: { close: ReturnType<typeof vi.fn> }[] = [];
const counts = vi.fn();

vi.mock("bullmq", () => ({
  UnrecoverableError: class extends Error {},
  Worker: class {
    close = vi.fn(async () => undefined);
    constructor() {
      workers.push(this);
    }
    on() {
      return this;
    }
  },
}));
vi.mock("../src/config/redis.js", () => ({ getRedis: () => ({}), getLimiterRedis: () => ({}) }));
vi.mock("../src/config/queue.js", () => ({
  QUEUE_NAMES: { DOCUMENT_INGESTION: "document-ingestion" },
  getIngestionQueue: () => ({ getJobCounts: counts }),
}));

const { drainIngestionQueue } = await import("../src/jobs/ingestion.worker.js");

const empty = { waiting: 0, delayed: 0, prioritized: 0 };

describe("drainIngestionQueue", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    workers.length = 0;
    counts.mockReset();
  });
  afterEach(() => vi.useRealTimers());

  it("stops once nothing is waiting and closes the worker gently", async () => {
    counts.mockResolvedValue(empty);
    const run = drainIngestionQueue();
    await vi.advanceTimersByTimeAsync(2_000);
    await run;
    expect(workers).toHaveLength(1);
    expect(workers[0].close).toHaveBeenCalledWith(false);
  });

  it("keeps going while jobs wait, including retries in backoff", async () => {
    counts
      .mockResolvedValueOnce({ waiting: 1, delayed: 0, prioritized: 0 })
      .mockResolvedValueOnce({ waiting: 0, delayed: 1, prioritized: 0 })
      .mockResolvedValue(empty);
    let finished = false;
    const run = drainIngestionQueue().then(() => (finished = true));
    await vi.advanceTimersByTimeAsync(4_000);
    expect(finished).toBe(false);
    await vi.advanceTimersByTimeAsync(2_000);
    await run;
    expect(counts).toHaveBeenCalledTimes(3);
  });

  it("shares one run between requests that arrive together", async () => {
    counts.mockResolvedValue(empty);
    const first = drainIngestionQueue();
    const second = drainIngestionQueue();
    expect(second).toBe(first);
    await vi.advanceTimersByTimeAsync(2_000);
    await first;
    expect(workers).toHaveLength(1);
  });

  it("lets go of the job at the time limit so another run can take it", async () => {
    counts.mockResolvedValue({ waiting: 1, delayed: 0, prioritized: 0 });
    const run = drainIngestionQueue();
    await vi.advanceTimersByTimeAsync(242_000);
    await run;
    expect(workers[0].close).toHaveBeenCalledWith(true);
  });
});
