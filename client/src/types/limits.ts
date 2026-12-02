export interface Allowance {
  limit: number;
  used: number;
  remaining: number;
  resetsInMs: number;
}

// Mirrors GET /api/limits on the server
export interface UsageLimits {
  upload: {
    maxFileSizeBytes: number;
    maxFilesPerWorkspace: number;
    maxWorkspaceStorageBytes: number;
    uploadsPerHour: number;
    allowedExtensions: string[];
  };
  workspaces: {
    maxPerUser: number;
  };
  allowances: {
    embedding: Allowance;
    chat: Allowance;
  };
}
