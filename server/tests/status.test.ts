import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import express from "express";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";

// Redis and the database are faked so each test picks their behaviour
const fakes = vi.hoisted(() => ({
  ping: vi.fn(),
  dbResult: vi.fn(),
}));

vi.mock("../src/config/redis.js", () => ({
  getLimiterRedis: () => ({ status: "ready", ping: fakes.ping }),
}));

vi.mock("../src/config/supabase.js", () => ({
  supabaseAdmin: {
    from: () => ({ select: () => ({ limit: () => fakes.dbResult() }) }),
  },
}));

import statusRoutes from "../src/routes/status.js";

let server: Server;
let base = "";

beforeAll(async () => {
  const app = express();
  app.use("/", statusRoutes);
  app.use((_req, res) => res.status(404).json({ error: "not found" }));
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(() => new Promise((resolve) => server.close(resolve)));

beforeEach(() => {
  fakes.ping.mockReset().mockResolvedValue("PONG");
  fakes.dbResult.mockReset().mockResolvedValue({ error: null });
});

describe("GET /", () => {
  it("welcomes and reports ok when everything answers", async () => {
    const res = await fetch(`${base}/`);
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.message).toBe("Welcome to the Indoq API");
    expect(body.status).toBe("ok");
    expect(body.checks).toEqual({ redis: { status: "ok" }, database: { status: "ok" } });
  });

  it("answers 503 and names the failing check", async () => {
    fakes.dbResult.mockResolvedValue({ error: { message: "permission denied" } });

    const res = await fetch(`${base}/`);
    const body = await res.json();

    expect(res.status).toBe(503);
    expect(body.status).toBe("degraded");
    expect(body.checks.database).toEqual({ status: "down", error: "permission denied" });
    expect(body.checks.redis).toEqual({ status: "ok" });
  });

  it("counts a check that hangs as down instead of hanging the page", async () => {
    fakes.ping.mockReturnValue(new Promise(() => undefined));

    const started = Date.now();
    const res = await fetch(`${base}/`);
    const body = await res.json();

    expect(res.status).toBe(503);
    expect(body.checks.redis.status).toBe("down");
    expect(Date.now() - started).toBeLessThan(5000);
  }, 10_000);

  it("only answers the root, other paths still reach the 404", async () => {
    const res = await fetch(`${base}/nope`);
    expect(res.status).toBe(404);
  });
});
