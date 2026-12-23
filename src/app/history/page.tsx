"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { RotateCcw, Trash2, ArrowRight } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/components/providers/AppProvider";
import type { SearchHistoryEntry } from "@/lib/types/needs";

export default function HistoryPage() {
  const router = useRouter();
  const { history, deleteHistory, restoreHistory, clearHistory } = useApp();
  const [undoEntry, setUndoEntry] = useState<SearchHistoryEntry | null>(null);

  const handleOpen = (entry: SearchHistoryEntry) => {
    try {
      sessionStorage.setItem(
        "motivane:restoreSearch",
        JSON.stringify({
          prompt: entry.prompt,
          needs: entry.needs,
          weights: entry.weights,
        })
      );
    } catch {
      // ignore
    }
    router.push("/discover");
  };

  const handleDelete = async (entry: SearchHistoryEntry) => {
    await deleteHistory(entry.id);
    setUndoEntry(entry);
  };

  const handleUndo = async () => {
    if (!undoEntry) return;
    await restoreHistory(undoEntry);
    setUndoEntry(null);
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-[30px] sm:text-[44px] font-extrabold leading-[1.08] text-ink">
              Search history
            </h1>
            <p className="mt-1 text-[15px] text-muted">
              Reopen any past search to restore your needs, weights, and shortlist.
            </p>
          </div>
          {history.length > 0 && (
            <button
              type="button"
              onClick={() => void clearHistory()}
              className="min-h-[42px] rounded-[6px] border border-stop/40 px-4 text-[14px] font-medium text-stop hover:bg-stop/5"
            >
              Delete all
            </button>
          )}
        </div>

        {undoEntry && (
          <div className="flex items-center justify-between gap-3 rounded-[8px] border border-line bg-surface px-4 py-3 text-[14px]">
            <span>Deleted search from history.</span>
            <button
              type="button"
              onClick={() => void handleUndo()}
              className="inline-flex items-center gap-1 font-semibold text-route hover:underline"
            >
              <RotateCcw className="w-4 h-4" />
              Undo
            </button>
          </div>
        )}

        {history.length === 0 ? (
          <div className="rounded-[10px] border border-line bg-surface p-10 text-center">
            <p className="font-display text-[20px] font-bold">No past searches yet</p>
            <p className="mt-1 text-muted">Complete a shortlist in Discover to save it here automatically.</p>
            <Link
              href="/discover"
              className="mt-5 inline-flex min-h-[44px] items-center rounded-[6px] bg-marker px-5 font-semibold text-ink"
            >
              Start discovery
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-line rounded-[10px] border border-line bg-surface">
            {history.map((entry) => (
              <div key={entry.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <p className="font-display text-[17px] font-bold text-ink truncate">
                    {entry.prompt}
                  </p>
                  <p className="mt-1 text-[13px] text-muted tabular-nums">
                    {entry.resultCount} cars matched
                    {entry.topScore !== null ? ` · Top score ${entry.topScore}/100` : ""}
                    {` · ${new Date(entry.createdAt).toLocaleString("en-IN")}`}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleOpen(entry)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[6px] border border-field-line bg-surface px-3.5 text-[14px] font-medium hover:border-ink"
                  >
                    Open
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(entry)}
                    aria-label="Delete search"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-[6px] border border-line text-muted hover:text-stop hover:border-stop"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
