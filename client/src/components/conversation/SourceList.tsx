"use client";

import React, { useId, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, FileText } from "lucide-react";
import type { Citation } from "@/types/conversation";
import { EASE_OUT } from "@/lib/motion";

interface SourceListProps {
  citations: Citation[];
  onSelectCitation: (citation: Citation) => void;
}

/*
  The sources an answer used, closed until the reader asks for them, so
  the answer itself stays clean. Each source opens in the inspector.
*/
export const SourceList = ({ citations, onSelectCitation }: SourceListProps) => {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const label = citations.length === 1 ? "1 source" : `${citations.length} sources`;

  return (
    <div className="mt-3 border-t border-border pt-2.5">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={listId}
        className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 -ml-2 text-xs font-medium text-text-secondary transition-colors hover:bg-surface-raised hover:text-text-primary"
      >
        <FileText className="h-3.5 w-3.5" aria-hidden="true" />
        {label}
        <ChevronDown
          className={`h-3.5 w-3.5 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.ul
            id={listId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: EASE_OUT }}
            className="overflow-hidden"
          >
            {citations.map((citation) => (
              <li key={citation.index} className="pt-1.5 first:pt-2">
                <button
                  type="button"
                  onClick={() => onSelectCitation(citation)}
                  className="flex w-full items-center gap-2.5 rounded-lg border border-border bg-surface-raised px-3 py-2 text-left transition-colors hover:border-border-strong"
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-surface text-[10px] font-medium text-text-secondary">
                    {citation.index}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-medium text-text-primary">
                      {citation.document_title}
                    </span>
                    {(citation.section_title || citation.page_number !== null) && (
                      <span className="block truncate text-[11px] text-text-secondary">
                        {[
                          citation.section_title,
                          citation.page_number !== null ? `Page ${citation.page_number}` : null,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
};
