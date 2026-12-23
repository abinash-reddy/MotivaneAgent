"use client";

import React, { useState } from "react";
import { CheckCircle2, HelpCircle, Info, UserCheck, AlertTriangle, ExternalLink } from "lucide-react";
import { DATA_STATUS_LABEL, isFactStale, type Fact } from "@/lib/types/car";
import { cn } from "@/lib/utils";

interface FactBadgeProps<T> {
  fact: Fact<T>;
  className?: string;
}

export function FactBadge<T>({ fact, className }: FactBadgeProps<T>) {
  const [open, setOpen] = useState(false);
  const label = DATA_STATUS_LABEL[fact.status];
  const stale = isFactStale(fact.checkedOn, 90);

  const icon = () => {
    switch (fact.status) {
      case "official":
        return <CheckCircle2 className="w-3.5 h-3.5 text-go" aria-hidden="true" />;
      case "public":
        return <Info className="w-3.5 h-3.5 text-route" aria-hidden="true" />;
      case "user":
        return <UserCheck className="w-3.5 h-3.5 text-ink" aria-hidden="true" />;
      case "estimated":
        return <AlertTriangle className="w-3.5 h-3.5 text-caution" aria-hidden="true" />;
      default:
        return <HelpCircle className="w-3.5 h-3.5 text-muted" aria-hidden="true" />;
    }
  };

  const colorClasses = {
    official: "text-go border-go/25 bg-go/5",
    public: "text-route border-route/25 bg-route/5",
    user: "text-ink border-ink/20 bg-ink/5",
    estimated: "text-caution border-caution/30 bg-caution/5",
    unavailable: "text-muted border-line bg-day",
  }[fact.status];

  return (
    <span className={cn("relative inline-flex items-center", className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "inline-flex items-center gap-1 rounded-[6px] border px-1.5 py-0.5 text-[11px] font-medium transition-opacity hover:opacity-85",
          colorClasses
        )}
        title="Show source details"
      >
        {icon()}
        <span>{label}</span>
      </button>
      {open && (
        <span
          role="dialog"
          aria-label="Source details"
          className="absolute z-30 left-0 top-full mt-1.5 w-64 rounded-[10px] border border-line bg-surface p-3 text-left text-[12px] text-ink shadow-md"
        >
          <div className="font-semibold mb-1">{label}</div>
          {fact.sourceName ? (
            <div className="text-muted mb-1">Source: {fact.sourceName}</div>
          ) : (
            <div className="text-muted mb-1">No external source recorded.</div>
          )}
          {fact.checkedOn && (
            <div className={cn("mb-1", stale ? "text-caution font-medium" : "text-muted")}>
              Checked on: {fact.checkedOn}
              {stale ? " (older than 90 days)" : ""}
            </div>
          )}
          {fact.sourceUrl && (
            <a
              href={fact.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-route underline mt-1"
            >
              Visit source <ExternalLink className="w-3 h-3" />
            </a>
          )}
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="block mt-2 text-[11px] font-medium text-muted hover:text-ink underline"
          >
            Close
          </button>
        </span>
      )}
    </span>
  );
}
