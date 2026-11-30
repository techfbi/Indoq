import type { UsageLimits } from "@/types/limits";

const MB = 1024 * 1024;

// 2097152 becomes "2 MB", 1572864 becomes "1.5 MB", small files show KB
export const formatBytes = (bytes: number): string => {
  if (bytes <= 0) return "0 MB";
  if (bytes < MB) return `${Math.max(1, Math.ceil(bytes / 1024))} KB`;
  const mb = bytes / MB;
  return `${Number.isInteger(mb) ? mb : mb.toFixed(1)} MB`;
};

export interface WorkspaceUsage {
  documentCount: number;
  usedBytes: number;
}

/*
  Checks a chosen file against the server limits before uploading, so
  the user gets the reason right away instead of after a wasted upload.
  The server checks the same things again, this is only a convenience.
  Returns the message to show, or null when the file can be uploaded.
*/
export const checkUpload = (
  file: { name: string; size: number },
  limits: UsageLimits["upload"],
  workspace: WorkspaceUsage
): string | null => {
  const name = file.name.toLowerCase();
  if (!limits.allowedExtensions.some((ext) => name.endsWith(ext))) {
    return "This file type is not supported. Upload a PDF, DOCX, TXT or MD file.";
  }

  if (file.size > limits.maxFileSizeBytes) {
    return `This file is ${formatBytes(file.size)}. The limit is ${formatBytes(limits.maxFileSizeBytes)} per file. Compress it or split it into smaller files, then try again.`;
  }

  if (workspace.documentCount >= limits.maxFilesPerWorkspace) {
    return `This workspace already has ${workspace.documentCount} of ${limits.maxFilesPerWorkspace} documents. Delete one to make room, then upload again.`;
  }

  const left = Math.max(0, limits.maxWorkspaceStorageBytes - workspace.usedBytes);
  if (file.size > left) {
    return `This file needs ${formatBytes(file.size)} but the workspace has ${formatBytes(left)} of its ${formatBytes(limits.maxWorkspaceStorageBytes)} left. Delete a document or choose a smaller file.`;
  }

  return null;
};
