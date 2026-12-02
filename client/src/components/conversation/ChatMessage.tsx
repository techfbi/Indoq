"use client";

import React from "react";
import { motion } from "framer-motion";
import type { Message, Citation } from "@/types/conversation";
import { containsDiagram } from "@/lib/diagram";
import { EASE_OUT } from "@/lib/motion";
import { MessageContent } from "./MessageContent";
import { AssistantBubble, UserBubble } from "./MessageBubble";

interface ChatMessageProps {
  message: Message;
  onSelectCitation: (citation: Citation) => void;
  index?: number;
}

// The sources an answer was built from, as small pills under the text
const SourceChips = ({
  citations,
  onSelectCitation,
}: {
  citations: Citation[];
  onSelectCitation: (citation: Citation) => void;
}) => (
  <div className="mt-4 border-t border-border pt-3">
    <p className="mb-2 text-[11px] font-medium text-text-secondary">
      {citations.length === 1 ? "1 source" : `${citations.length} sources`}
    </p>
    <div className="flex flex-wrap gap-1.5">
      {citations.map((c) => (
        <button
          key={c.index}
          type="button"
          onClick={() => onSelectCitation(c)}
          className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-border bg-surface-raised px-2.5 py-1 text-left text-xs text-text-secondary transition-colors hover:border-border-strong hover:text-text-primary"
        >
          <span className="font-mono text-[10px] text-accent">{c.index}</span>
          <span className="max-w-40 truncate font-medium">{c.document_title}</span>
          {c.page_number !== null && (
            <span className="text-[10px] text-text-disabled">p.{c.page_number}</span>
          )}
        </button>
      ))}
    </div>
  </div>
);

export const ChatMessage = ({
  message,
  onSelectCitation,
  index = 0,
}: ChatMessageProps) => {
  const isUser = message.role === "user";
  const citations = message.citations ?? [];

  return (
    <motion.div
      /*
        An answer that just finished streaming is already on screen,
        so it takes over in place without a second entrance.
      */
      initial={
        message.id.startsWith("temp_assistant")
          ? false
          : { opacity: 0, y: 12, scale: isUser ? 0.98 : 1 }
      }
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        duration: 0.35,
        delay: Math.min(index * 0.04, 0.2),
        ease: EASE_OUT,
      }}
    >
      {isUser ? (
        <UserBubble createdAt={message.created_at}>
          <p className="whitespace-pre-wrap">{message.content}</p>
        </UserBubble>
      ) : (
        <AssistantBubble
          createdAt={message.created_at}
          wide={containsDiagram(message.content)}
        >
          <MessageContent
            content={message.content}
            citations={citations}
            onSelectCitation={onSelectCitation}
          />
          {citations.length > 0 && (
            <SourceChips citations={citations} onSelectCitation={onSelectCitation} />
          )}
        </AssistantBubble>
      )}
    </motion.div>
  );
};
