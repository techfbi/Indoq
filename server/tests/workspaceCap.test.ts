import { beforeEach, describe, expect, it, vi } from "vitest";

const countByUser = vi.fn();
const create = vi.fn(async () => ({ id: "w-new" }));

vi.mock("../src/repositories/workspace.repo.js", () => ({
  workspaceRepo: { countByUser, create },
}));
vi.mock("../src/repositories/document.repo.js", () => ({ documentRepo: {} }));
vi.mock("../src/services/document/documentStorage.js", () => ({ removeFiles: vi.fn() }));
vi.mock("../src/services/ingestion/ingestionJobs.js", () => ({ cancelIngestion: vi.fn() }));

const { workspaceService } = await import("../src/services/workspace/workspace.service.js");

// MAX_WORKSPACES_PER_USER is 5 in vitest.config.ts
describe("workspace cap", () => {
  beforeEach(() => {
    countByUser.mockReset();
    create.mockClear();
  });

  it("creates a workspace while under the cap", async () => {
    countByUser.mockResolvedValue(4);
    await expect(workspaceService.create("u1", { name: "Notes" })).resolves.toEqual({ id: "w-new" });
    expect(create).toHaveBeenCalledOnce();
  });

  it("refuses at the cap with a message that says what to do", async () => {
    countByUser.mockResolvedValue(5);
    await expect(workspaceService.create("u1", { name: "Notes" })).rejects.toMatchObject({
      statusCode: 400,
      message: "You already have 5 of 5 workspaces. Delete one you no longer need, then create a new one.",
    });
    expect(create).not.toHaveBeenCalled();
  });
});
