"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { useDocuments, useUploadDocument } from "@/hooks/useDocuments";
import { useLimits } from "@/hooks/useLimits";
import { checkUpload, formatBytes } from "@/lib/uploadLimits";
import { useUIStore } from "@/store/ui.store";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";

interface DocumentUploadModalProps {
  workspaceId: string;
}

// Used only until the server limits have loaded
const ALLOWED_EXTENSIONS = [".pdf", ".docx", ".txt", ".md"];

export const DocumentUploadModal = ({
  workspaceId,
}: DocumentUploadModalProps) => {
  const open = useUIStore((s) => s.uploadModalOpen);
  const setOpen = useUIStore((s) => s.setUploadModalOpen);
  const shouldReduceMotion = useReducedMotion();

  const [file, setFile] = useState<File | null>(null);
  // Names this upload, kept across retries and replaced with the file
  const [documentId, setDocumentId] = useState("");
  const [uploadFailed, setUploadFailed] = useState(false);
  const [title, setTitle] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { mutate: uploadDoc, isPending } = useUploadDocument(workspaceId);

  /*
    Limits come from the server so the pane always matches what the
    server enforces. Usage is worked out from the documents list.
  */
  const { data: limits } = useLimits(open);
  const { data: documents = [] } = useDocuments(workspaceId);
  const workspaceUsage = {
    documentCount: documents.length,
    usedBytes: documents.reduce((sum, doc) => sum + doc.file_size, 0),
  };
  const workspaceFull = limits
    ? workspaceUsage.documentCount >= limits.upload.maxFilesPerWorkspace
    : false;
  const storagePercent = limits
    ? Math.min(100, (workspaceUsage.usedBytes / limits.upload.maxWorkspaceStorageBytes) * 100)
    : 0;

  /*
    Resets local form state and closes the modal without synchronous setState in useEffect
  */
  const handleClose = useCallback(() => {
    if (isPending) return;
    setFile(null);
    setTitle("");
    setErrorMessage(null);
    setUploadFailed(false);
    setDragActive(false);
    setOpen(false);
  }, [isPending, setOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleClose();
      }
    };
    if (open) window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, handleClose]);

  const validateSelectedFile = (selectedFile: File): boolean => {
    const lowerName = selectedFile.name.toLowerCase();
    const problem = limits
      ? checkUpload(selectedFile, limits.upload, workspaceUsage)
      : ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext))
        ? null
        : "This file type is not supported. Upload a PDF, DOCX, TXT or MD file.";

    if (problem) {
      setErrorMessage(problem);
      setUploadFailed(false);
      return false;
    }

    setErrorMessage(null);
    setUploadFailed(false);
    setDocumentId(crypto.randomUUID());
    return true;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected && validateSelectedFile(selected)) {
      setFile(selected);
      const cleanName = selected.name.replace(/\.[^/.]+$/, "");
      setTitle(cleanName);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const dropped = e.dataTransfer.files?.[0];
    if (dropped && validateSelectedFile(dropped)) {
      setFile(dropped);
      const cleanName = dropped.name.replace(/\.[^/.]+$/, "");
      setTitle(cleanName);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setErrorMessage("Please select a file to upload");
      return;
    }

    setErrorMessage(null);
    setUploadFailed(false);
    uploadDoc(
      { file, title, documentId },
      {
        onSuccess: () => {
          setFile(null);
          setTitle("");
          setDocumentId("");
          setErrorMessage(null);
          setDragActive(false);
          setOpen(false);
        },
        onError: (err: Error) => {
          setErrorMessage(err.message || "Failed to upload document");
          setUploadFailed(true);
        },
      }
    );
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.15 }}
            className="fixed inset-0 bg-black/30 z-40"
            onClick={handleClose}
            aria-hidden="true"
          />

          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: shouldReduceMotion ? 0 : 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: shouldReduceMotion ? 0 : 8 }}
              transition={{
                duration: shouldReduceMotion ? 0 : 0.18,
                ease: "easeOut",
              }}
              className="w-full max-w-md bg-surface border border-border rounded-lg p-6"
              role="dialog"
              aria-modal="true"
              aria-labelledby="upload-modal-title"
            >
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2
                    id="upload-modal-title"
                    className="font-display font-bold text-lg text-text-primary"
                  >
                    Upload Document
                  </h2>
                  <p className="text-xs text-text-secondary mt-0.5">
                    Add documents to build this workspace knowledge base
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleClose}
                  className="w-6 h-6 flex items-center justify-center rounded-md text-text-disabled hover:text-text-primary hover:bg-surface-raised transition-colors"
                  aria-label="Close"
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M18 6L6 18M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Drag and Drop Zone */}
                <div
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
                    dragActive
                      ? "border-accent bg-accent-muted"
                      : "border-border hover:border-border-strong bg-surface-raised"
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.docx,.txt,.md"
                    onChange={handleFileChange}
                    className="hidden"
                  />

                  <div className="w-10 h-10 mx-auto rounded-md border border-border flex items-center justify-center text-text-secondary mb-3 bg-surface">
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="17 8 12 3 7 8" />
                      <line x1="12" y1="3" x2="12" y2="15" />
                    </svg>
                  </div>

                  {file ? (
                    <div>
                      <p className="text-sm font-medium text-text-primary truncate">
                        {file.name}
                      </p>
                      <p className="text-xs text-text-secondary mt-1">
                        {(file.size / (1024 * 1024)).toFixed(2)} MB
                      </p>
                    </div>
                  ) : (
                    <div>
                      <p className="text-sm font-medium text-text-primary">
                        Click or drag a file to upload
                      </p>
                      <p className="text-xs text-text-secondary mt-1">
                        PDF, DOCX, TXT or MD
                        {limits &&
                          `, up to ${formatBytes(limits.upload.maxFileSizeBytes)}`}
                      </p>
                    </div>
                  )}
                </div>

                {/* Limits and what this workspace has used */}
                {limits && (
                  <div className="rounded-md border border-border bg-surface-raised px-3 py-2.5 text-xs text-text-secondary space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span>Documents in this workspace</span>
                      <span
                        className={
                          workspaceFull ? "text-danger font-medium" : "text-text-primary"
                        }
                      >
                        {workspaceUsage.documentCount} of{" "}
                        {limits.upload.maxFilesPerWorkspace}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Storage used</span>
                      <span className="text-text-primary">
                        {formatBytes(workspaceUsage.usedBytes)} of{" "}
                        {formatBytes(limits.upload.maxWorkspaceStorageBytes)}
                      </span>
                    </div>
                    <div
                      className="h-1 rounded-full bg-border overflow-hidden"
                      role="progressbar"
                      aria-label="Workspace storage used"
                      aria-valuenow={Math.round(storagePercent)}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <div
                        className={storagePercent >= 90 ? "h-full bg-danger" : "h-full bg-accent"}
                        style={{ width: `${storagePercent}%` }}
                      />
                    </div>
                    <p className="text-text-disabled">
                      Up to {limits.upload.uploadsPerHour} uploads per hour.{" "}
                      {limits.allowances.embedding.remaining.toLocaleString("en-US")} of{" "}
                      {limits.allowances.embedding.limit.toLocaleString("en-US")} processing
                      tokens left today.
                    </p>
                  </div>
                )}

                {workspaceFull && !errorMessage && limits && (
                  <p role="status" className="text-xs text-danger">
                    This workspace already has {workspaceUsage.documentCount} of{" "}
                    {limits.upload.maxFilesPerWorkspace} documents. Delete one to make
                    room, then upload again.
                  </p>
                )}

                {file && (
                  <div>
                    <label className="block text-xs font-medium text-text-secondary mb-1">
                      Document Title
                    </label>
                    <Input
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Title for this document"
                    />
                  </div>
                )}

                {errorMessage && (
                  <div
                    role="alert"
                    className="flex items-center justify-between gap-3 text-xs text-danger"
                  >
                    <p>{errorMessage}</p>
                    {uploadFailed && (
                      <button
                        type="submit"
                        disabled={isPending}
                        title="Retry upload"
                        aria-label="Retry upload"
                        className="group/retry shrink-0 w-7 h-7 flex items-center justify-center rounded-md text-accent hover:bg-accent-muted active:scale-90 transition-all"
                      >
                        <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  className={"transition-transform duration-300 group-hover/retry:rotate-90"}
                >
                  <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                  <path d="M21 3v6h-6" />
                </svg>
                      </button>
                    )}
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={handleClose}
                    disabled={isPending}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={!file || isPending || workspaceFull}
                    className="w-auto px-5 whitespace-nowrap"
                  >
                    {isPending
                      ? "Uploading..."
                      : uploadFailed
                        ? "Try again"
                        : "Upload document"}
                  </Button>
                </div>
              </form>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
};
