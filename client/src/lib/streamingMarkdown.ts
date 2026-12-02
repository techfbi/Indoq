/*
  Tidies the end of an answer that is still streaming, so half typed
  markdown never shows as raw symbols. The reveal adds a few characters
  per frame, which meant answers opened with an empty bullet and a
  blinking caret, then a literal "**Upload", or an empty code box while
  "```mermaid" was still arriving.

  Only the unfinished tail changes. A finished answer is never passed
  through here, so saved messages render exactly as written.
*/
import { stripCitationMarkers } from "./citationText";

const FENCE_LINE = /^[ \t]*```/;
// A fence still being typed: ``` or ```merm, but not a whole ```mermaid
const PARTIAL_FENCE = /^[ \t]*`{1,3}[\w-]*$/;
const MERMAID_FENCE = /^[ \t]*```[ \t]*mermaid$/i;
// An opener with nothing after it yet: "**", "*", "`" or "_"
const DANGLING_OPENER = /(^|\s)(\*{1,2}|`|_{1,2})$/;
// A line holding only a list, heading or quote marker so far
const BARE_MARKER_LINE = /(^|\n)[ \t]*(?:[-*+]|\d{1,3}[.)]|#{1,6}|>)[ \t]*$/;
// A table needs its |---| row before markdown draws it as a table
const TABLE_SEPARATOR = /^[ \t]*\|?[ \t]*:?-{3,}/m;

const countOf = (text: string, token: string): number =>
  text.split(token).length - 1;

export const hideUnfinishedMarkdown = (text: string): string => {
  let out = text;

  let lineStart = out.lastIndexOf("\n") + 1;
  const lastLine = out.slice(lineStart);
  if (PARTIAL_FENCE.test(lastLine) && !MERMAID_FENCE.test(lastLine)) {
    out = out.slice(0, lineStart);
  }

  // Inside an open code block every character is literal, leave it
  const fences = out.split("\n").filter((line) => FENCE_LINE.test(line)).length;
  if (fences % 2 === 1) return out;

  out = out.replace(DANGLING_OPENER, "$1");
  out = out.replace(BARE_MARKER_LINE, "$1");

  // Close bold and inline code that are open on the last line
  lineStart = out.lastIndexOf("\n") + 1;
  const line = out.slice(lineStart);
  if (countOf(line, "**") % 2 === 1) out += "**";
  if (countOf(line.replace(/\*\*/g, ""), "`") % 2 === 1) out += "`";

  // Hold back a table until its header row is complete
  const blockStart = out.lastIndexOf("\n\n") + 1;
  const block = out.slice(blockStart).replace(/^\n/, "");
  if (block.trimStart().startsWith("|") && !TABLE_SEPARATOR.test(block)) {
    out = out.slice(0, blockStart);
  }

  return out;
};

// The streaming text as it will be drawn: no citation markers, no raw syntax
export const visibleStreamingText = (text: string): string =>
  hideUnfinishedMarkdown(stripCitationMarkers(text, true));
