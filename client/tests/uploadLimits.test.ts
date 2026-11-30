import { describe, expect, it } from "vitest";
import { checkUpload, formatBytes } from "../src/lib/uploadLimits";

const MB = 1024 * 1024;
const limits = {
  maxFileSizeBytes: 2 * MB,
  maxFilesPerWorkspace: 3,
  maxWorkspaceStorageBytes: 5 * MB,
  uploadsPerHour: 4,
  allowedExtensions: [".pdf", ".docx", ".txt", ".md"],
};
const empty = { documentCount: 0, usedBytes: 0 };

describe("formatBytes", () => {
  it("shows whole and decimal megabytes and small files in KB", () => {
    expect(formatBytes(2 * MB)).toBe("2 MB");
    expect(formatBytes(1.5 * MB)).toBe("1.5 MB");
    expect(formatBytes(300 * 1024)).toBe("300 KB");
    expect(formatBytes(0)).toBe("0 MB");
  });
});

describe("checkUpload", () => {
  it("accepts a file within every limit", () => {
    expect(checkUpload({ name: "cv.PDF", size: MB }, limits, empty)).toBeNull();
  });

  it("rejects unsupported types", () => {
    expect(checkUpload({ name: "photo.png", size: 10 }, limits, empty)).toMatch(/not supported/);
  });

  it("names the file size and the limit when too large", () => {
    const message = checkUpload({ name: "big.pdf", size: 3.4 * MB }, limits, empty);
    expect(message).toMatch(/3\.4 MB/);
    expect(message).toMatch(/limit is 2 MB/);
  });

  it("rejects when the workspace already has the maximum documents", () => {
    const message = checkUpload({ name: "a.pdf", size: 10 }, limits, { documentCount: 3, usedBytes: MB });
    expect(message).toMatch(/3 of 3 documents/);
  });

  it("rejects when the file does not fit in the storage left", () => {
    const message = checkUpload({ name: "a.pdf", size: 1.5 * MB }, limits, { documentCount: 2, usedBytes: 4 * MB });
    expect(message).toMatch(/1 MB of its 5 MB left/);
  });
});
