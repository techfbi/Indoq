import { workspaceRepo } from "../../repositories/workspace.repo.js";
import { documentRepo } from "../../repositories/document.repo.js";
import { removeFiles } from "../document/documentStorage.js";
import { cancelIngestion } from "../ingestion/ingestionJobs.js";
import { LIMITS } from "../../config/limits.js";
import { ValidationError } from "../../utils/errors.js";
import type { CreateWorkspaceInput, UpdateWorkspaceInput } from "../../validators/workspace.schema.js";

// As the app grows, business logic accumulates here, workspace usage limits, storage quota checks before creation, cascade cleanup logic. 
// Controllers don't know about the database; services do. Right now it's a thin wrapper, intentionally

export const workspaceService = {
  getAll: (userId: string, accessToken: string) =>
    workspaceRepo.findAllByUser(accessToken),

  getById: (workspaceId: string, userId: string, accessToken: string) =>
    workspaceRepo.findById(workspaceId, accessToken),

  /*
    Each workspace can hold documents up to its own limits, so without
    a cap on workspaces those limits could be multiplied freely.
  */
  create: async (userId: string, input: CreateWorkspaceInput) => {
    const owned = await workspaceRepo.countByUser(userId);
    const max = LIMITS.MAX_WORKSPACES_PER_USER;
    if (owned >= max) {
      throw new ValidationError(
        `You already have ${owned} of ${max} workspaces. Delete one you no longer need, then create a new one.`
      );
    }
    return workspaceRepo.create(userId, input);
  },

  update: (workspaceId: string, userId: string, input: UpdateWorkspaceInput) =>
    workspaceRepo.update(workspaceId, userId, input),

  /*
    Deleting the row cascades to documents, chunks and conversations,
    but not to Storage or the job queue. Those go first because the
    cascade removes the only record of them.
  */
  delete: async (workspaceId: string, userId: string): Promise<void> => {
    await workspaceRepo.verifyOwnership(workspaceId, userId);
    const files = await documentRepo.findFilesByWorkspace(workspaceId);

    await Promise.all(files.map((f) => cancelIngestion(f.id)));
    await removeFiles(files.map((f) => f.storage_path));
    await workspaceRepo.delete(workspaceId, userId);
  },
};