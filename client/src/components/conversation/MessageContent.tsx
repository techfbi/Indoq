"use client";

import React, { useDeferredValue, useMemo } from "react";
import { stripCitationMarkers } from "@/lib/citationText";
import { parseContentSegments } from "@/lib/diagram";
import { visibleStreamingText } from "@/lib/streamingMarkdown";
import {
  DiagramPlaceholder,
  MermaidDiagram,
} from "@/components/diagrams/MermaidDiagram";
import { MarkdownText } from "./MarkdownText";

interface MessageContentProps {
  content: string;
  isStreaming?: boolean;
}

/*
  Renders assistant content as an ordered list of text and diagram
  segments. A diagram still streaming in shows a placeholder. Once
  streaming ends, an unclosed diagram (for example a response cut
  off by the token limit) is still attempted, and falls back to
  showing its source if mermaid cannot parse it.
  [Doc N] markers are removed here; the sources are listed under the
  answer instead, so the text reads and copies cleanly. While streaming,
  half typed markdown at the end is held back so no raw symbols show.
*/
export const MessageContent = ({
  content,
  isStreaming = false,
}: MessageContentProps) => {
  // Lets typing and scrolling stay smooth while tokens pour in
  const deferredContent = useDeferredValue(content);
  const segments = useMemo(
    () =>
      parseContentSegments(
        isStreaming
          ? visibleStreamingText(deferredContent)
          : stripCitationMarkers(deferredContent)
      ),
    [deferredContent, isStreaming]
  );

  return (
    <div className="space-y-3">
      {segments.map((segment, i) => {
        if (segment.type === "text") {
          return (
            <MarkdownText
              key={i}
              content={segment.content}
              showCaret={isStreaming && i === segments.length - 1}
            />
          );
        }

        if (!segment.complete && isStreaming) {
          return <DiagramPlaceholder key={i} />;
        }

        return <MermaidDiagram key={i} code={segment.code} />;
      })}
    </div>
  );
};
