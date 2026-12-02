import { Router, type Request, type Response, type NextFunction } from "express";
import { requireAuth } from "../middleware/auth.js";
import { LIMITS } from "../config/limits.js";
import { getAllowance } from "../services/usage/usageAllowance.js";

const router = Router();

router.use(requireAuth);

/*
  The limits the client shows in the upload pane, plus how much of
  today's token allowances the user has left. Served from here so the
  client never hardcodes a number that disagrees with the server.
*/
router.get("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;
    const [embedding, chat] = await Promise.all([
      getAllowance("embedding", userId),
      getAllowance("chat", userId),
    ]);

    res.json({
      upload: {
        maxFileSizeBytes: LIMITS.MAX_FILE_SIZE_BYTES,
        maxFilesPerWorkspace: LIMITS.MAX_FILES_PER_WORKSPACE,
        maxWorkspaceStorageBytes: LIMITS.MAX_WORKSPACE_STORAGE_BYTES,
        uploadsPerHour: LIMITS.UPLOAD_RATE_LIMIT_PER_HOUR,
        allowedExtensions: LIMITS.ALLOWED_EXTENSIONS,
      },
      workspaces: { maxPerUser: LIMITS.MAX_WORKSPACES_PER_USER },
      allowances: { embedding, chat },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
