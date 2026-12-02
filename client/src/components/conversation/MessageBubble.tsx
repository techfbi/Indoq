import React from "react";
import LogoMark from "@/components/brand/LogoMark";
import { brand } from "@/config/brand";

/*
  The look of every chat bubble, shared by saved messages, the question
  waiting to be sent and the answer being streamed, so all three match.

  Neutral colours only. Depth comes from the rounded shape, a hairline
  border and a very soft shadow on answers. The tighter corner points
  at the speaker: bottom right for the user, top left for Indoq, where
  it meets the logo.
*/

const formatTime = (iso?: string): string => {
  if (!iso) return "";
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

// The line under a bubble: its time, plus any actions such as copy
const MessageMeta = ({
  iso,
  align,
  actions,
}: {
  iso?: string;
  align: "start" | "end";
  actions?: React.ReactNode;
}) => {
  const time = formatTime(iso);
  if (!time && !actions) return null;
  return (
    <div
      className={`mt-1 flex items-center gap-2 px-1 ${
        align === "end" ? "self-end" : "self-start"
      }`}
    >
      {time && <span className="text-[10px] text-text-disabled">{time}</span>}
      {actions}
    </div>
  );
};

export const UserBubble = ({
  children,
  createdAt,
}: {
  children: React.ReactNode;
  createdAt?: string;
}) => (
  <div className="flex flex-col items-end py-2">
    <span className="sr-only">You said</span>
    <div className="max-w-[85%] sm:max-w-xl rounded-2xl rounded-br-md border border-border bg-surface-raised px-4 py-2.5 text-sm leading-relaxed text-text-primary">
      {children}
    </div>
    <MessageMeta iso={createdAt} align="end" />
  </div>
);

export const AssistantBubble = ({
  children,
  createdAt,
  wide = false,
  actions,
}: {
  children: React.ReactNode;
  createdAt?: string;
  // Diagrams need the full width to draw into
  wide?: boolean;
  // Buttons shown beside the time, such as copy
  actions?: React.ReactNode;
}) => (
  <div className="flex items-start gap-3 py-2">
    <span className="mt-0.5 shrink-0" aria-hidden="true">
      <LogoMark className="h-7 w-7" />
    </span>
    <div className={`flex min-w-0 flex-col ${wide ? "flex-1" : "max-w-[calc(100%-2.5rem)] sm:max-w-2xl"}`}>
      <span className="sr-only">{brand.name} said</span>
      <div className="rounded-2xl rounded-tl-md border border-border bg-surface px-4 py-3 text-sm text-text-primary shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_-12px_rgba(0,0,0,0.12)]">
        {children}
      </div>
      <MessageMeta iso={createdAt} align="start" actions={actions} />
    </div>
  </div>
);
