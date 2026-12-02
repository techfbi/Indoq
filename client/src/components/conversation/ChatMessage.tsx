"use client";

import React, { useRef } from "react";
import { motion } from "framer-motion";
import type { Message, Citation } from "@/types/conversation";
import { containsDiagram } from "@/lib/diagram";
import { EASE_OUT } from "@/lib/motion";
import { MessageContent } from "./MessageContent";
import { AssistantBubble, UserBubble } from "./MessageBubble";
import { SourceList } from "./SourceList";
import { CopyAnswerButton } from "./CopyAnswerButton";

interface ChatMessageProps {
  message: Message;
  onSelectCitation: (citation: Citation) => void;
  index?: number;
}

export const ChatMessage = ({
  message,
  onSelectCitation,
  index = 0,
}: ChatMessageProps) => {
  const isUser = message.role === "user";
  const citations = message.citations ?? [];
  // The answer text only, so copying leaves out the sources list
  const answerRef = useRef<HTMLDivElement>(null);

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
          actions={<CopyAnswerButton targetRef={answerRef} />}
        >
          <div ref={answerRef}>
            <MessageContent content={message.content} />
          </div>
          {citations.length > 0 && (
            <SourceList citations={citations} onSelectCitation={onSelectCitation} />
          )}
        </AssistantBubble>
      )}
    </motion.div>
  );
};
