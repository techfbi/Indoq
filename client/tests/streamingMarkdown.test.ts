import { describe, expect, it } from "vitest";
import { hideUnfinishedMarkdown as tidy } from "@/lib/streamingMarkdown";

describe("hideUnfinishedMarkdown", () => {
  it("hides a list marker with nothing after it", () => {
    expect(tidy("-")).toBe("");
    expect(tidy("- ")).toBe("");
    expect(tidy("Intro\n\n- ")).toBe("Intro\n\n");
    expect(tidy("1.")).toBe("");
    expect(tidy("##")).toBe("");
  });

  it("hides a bold opener that has no text yet", () => {
    expect(tidy("- **")).toBe("");
    expect(tidy("- *")).toBe("");
    expect(tidy("The tool is **")).toBe("The tool is ");
  });

  it("closes bold that is still being typed", () => {
    expect(tidy("- **Upl")).toBe("- **Upl**");
    expect(tidy("- **Upload** – when")).toBe("- **Upload** – when");
  });

  it("closes inline code that is still being typed", () => {
    expect(tidy("Run `npm i")).toBe("Run `npm i`");
    expect(tidy("Run `npm i` now")).toBe("Run `npm i` now");
  });

  it("hides a fence until it is known to be a diagram", () => {
    expect(tidy("```")).toBe("");
    expect(tidy("```mer")).toBe("");
    expect(tidy("Here it is:\n```merm")).toBe("Here it is:\n");
    expect(tidy("```mermaid")).toBe("```mermaid");
  });

  it("leaves the inside of an open code block alone", () => {
    expect(tidy("```mermaid\nmindmap\n  root\n    - **")).toBe("```mermaid\nmindmap\n  root\n    - **");
  });

  it("holds back a table until its header row is complete", () => {
    expect(tidy("Compared:\n\n| A | B |\n| -")).toBe("Compared:\n");
    expect(tidy("| A | B |\n|---|---|\n| 1")).toBe("| A | B |\n|---|---|\n| 1");
  });

  it("does not change finished prose", () => {
    const text = "Mammoth extracts DOCX text.\n\n- **Upload** – stored.\n- **Extract** – read.";
    expect(tidy(text)).toBe(text);
  });
});
