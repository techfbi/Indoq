import type { Request, Response, NextFunction } from "express";
import { ragStream } from "../services/rag/rag.service.js";
import { conversationRepo } from "../repositories/conversation.repo.js";
import { workspaceRepo } from "../repositories/workspace.repo.js";
import type { QueryBody } from "../validators/query.schema.js";
import type { ConversationMessage } from "../services/ai/groqProvider.js";
import type { Citation } from "../types/database.js";
import { logger } from "../utils/logger.js";
import { LIMITS } from "../config/limits.js";
import { DailyLimitError } from "../utils/errors.js";
import {
  formatTokens,
  formatWait,
  getAllowance,
  recordUsage,
} from "../services/usage/usageAllowance.js";

export const queryController = {
  query: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { workspaceId } = req.params as { workspaceId: string };
    const { question, conversationId, documentId } = req.body as QueryBody;
    const userId = req.user!.id;
    const accessToken = req.accessToken!;

    try {
      //Security check if user actually own this workspace
      await workspaceRepo.verifyOwnership(workspaceId, userId);

      /*
        Refuse before anything is saved or sent to the model when the
        daily question allowance cannot cover a typical answer.
      */
      const allowance = await getAllowance("chat", userId);
      if (allowance.remaining < LIMITS.MIN_CHAT_TOKENS_TO_ASK) {
        throw new DailyLimitError(
          `You have used today's question allowance (${formatTokens(allowance.limit)} tokens). It resets ${formatWait(allowance.resetsInMs)}. Long conversations use more, so start a new chat when you are back.`
        );
      }

      /*
        Resolve or create conversation.
        If conversationId is provided, verify it belongs to this workspace.
        If not provided, create a new conversation.
      */
      let activeConversationId = conversationId;

      if (activeConversationId) {
        const conversation = await conversationRepo.findById(
          activeConversationId,
          accessToken
        );
        if (conversation.workspace_id !== workspaceId) {
          res.status(403).json({
            error: { code: "FORBIDDEN", message: "Access denied" },
          });
          return;
        }
      } else {
        const newConversation = await conversationRepo.create(workspaceId);
        activeConversationId = newConversation.id;
      }

      /*
        Load conversation history for context.
        Limit to last 10 messages to avoid exceeding token budget.
      */
      const allMessages = await conversationRepo.getMessages(
        activeConversationId,
        accessToken
      );

      const history: ConversationMessage[] = allMessages
        .slice(-10)
        .filter((m) => m.role === "user" || m.role === "assistant")
        .map((m) => ({
          role: m.role as "user" | "assistant",
          content: m.content,
        }));

      /*
        Save the user message immediately before streaming starts.
      */
      await conversationRepo.addMessage(
        activeConversationId,
        "user",
        question
      );

      /*
        Set SSE headers. The client receives a stream of events
        rather than a single JSON response.
      */
      res.setHeader("Content-Type", "text/event-stream");
      /*
        no-transform stops the compression middleware from holding
        tokens back until the answer is complete. X-Accel-Buffering
        asks proxies in front of the server to do the same.
      */
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("X-Accel-Buffering", "no");
      res.setHeader("Connection", "keep-alive");
      res.setHeader("X-Conversation-Id", activeConversationId);
      res.flushHeaders();

      const startMs = Date.now();
      let fullText = "";

      await ragStream({
        query: question,
        workspaceId,
        documentId,
        conversationHistory: history,
        onToken: (token) => {
          /*
            Send each token as an SSE data event.
            The client accumulates these into the full response.
          */
          res.write(`data: ${JSON.stringify({ type: "token", token })}\n\n`);
        },
        onComplete: async (
          text: string,
          citations: Citation[],
          model: string,
          tokensUsed: number
        ) => {
          fullText = text;

          // model records which model actually answered, primary or fallback
          const queryMetadata = {
            generation_ms: Date.now() - startMs,
            chunks_used: citations.length,
            model,
            estimated_tokens: tokensUsed,
          };

          /*
            Auto-title the conversation from the first user question
            if it does not already have a title.
          */
          const isFirstMessage = allMessages.length === 0;
          const title = question.slice(0, 60) + (question.length > 60 ? "..." : "");

          /*
            The writes do not depend on each other, and the client keeps
            its caret blinking until the done event below, so they run
            together instead of one after another.
          */
          await Promise.all([
            recordUsage("chat", userId, tokensUsed),
            conversationRepo.addMessage(
              activeConversationId!,
              "assistant",
              fullText,
              citations,
              queryMetadata
            ),
            isFirstMessage
              ? conversationRepo.updateTitle(activeConversationId!, title)
              : Promise.resolve(),
          ]);

          /*
            Send the final event with citations and conversation ID
            so the client can update its state after streaming ends.
          */
          res.write(
            `data: ${JSON.stringify({
              type: "done",
              conversationId: activeConversationId,
              citations,
            })}\n\n`
          );

          res.end();
        },
      });
    } catch (err) {
      logger.error("Query controller error", {
        workspaceId,
        error: err instanceof Error ? err.message : String(err),
      });

      /*
        If headers have already been sent (streaming started),
        we cannot send a normal error response. Send an SSE error
        event instead so the client knows something went wrong.
      */
      if (res.headersSent) {
        res.write(
          `data: ${JSON.stringify({ type: "error", message: "Something went wrong" })}\n\n`
        );
        res.end();
        return;
      }

      next(err);
    }
  },
};