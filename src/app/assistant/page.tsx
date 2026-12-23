"use client";

import React, { useMemo, useState } from "react";
import { Send, Sparkles } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/components/providers/AppProvider";
import { carDisplayName } from "@/lib/types/car";

interface Message {
  role: "user" | "assistant";
  content: string;
}

export default function AssistantPage() {
  const { allCars, savedCars, aiConfigured } = useApp();
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    savedCars.length > 0 ? savedCars.slice(0, 3).map((s) => s.carId) : allCars.slice(0, 2).map((c) => c.id)
  );
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const selectedCars = useMemo(
    () => selectedIds.map((id) => allCars.find((c) => c.id === id)).filter((c): c is NonNullable<typeof c> => Boolean(c)),
    [selectedIds, allCars]
  );

  const suggestedQuestions = useMemo(() => {
    if (selectedCars.length >= 2) {
      return [
        `Compare boot space and airbags between ${selectedCars[0].model} and ${selectedCars[1].model}.`,
        `Which of these is safer based only on verified ratings?`,
        `What important data is missing before I decide?`,
      ];
    }
    return [
      "What questions should I ask a dealer about on-road pricing?",
      "Which specs are missing for my selected car?",
      "Is automatic worth it for heavy city traffic?",
    ];
  }, [selectedCars]);

  const toggleCar = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 5 ? [...prev, id] : prev
    );
  };

  const sendQuestion = async (text: string) => {
    const q = text.trim();
    if (!q || loading) return;
    setError("");
    const nextHistory: Message[] = [...messages, { role: "user", content: q }];
    setMessages(nextHistory);
    setQuestion("");
    setLoading(true);

    try {
      const payload = {
        question: q,
        cars: selectedCars.map((c) => ({
          id: c.id,
          name: carDisplayName(c),
          facts: {
            priceINR: c.price.value,
            fuel: c.fuel,
            transmission: c.transmission.value,
            powerPs: c.powerPs.value,
            torqueNm: c.torqueNm.value,
            efficiency: c.efficiency.value !== null ? `${c.efficiency.value} ${c.efficiencyUnit}` : null,
            bootLitres: c.bootLitres.value,
            seats: c.seats.value,
            airbags: c.airbags.value,
            crashRating: c.crashRating.value ? `${c.crashRating.value.stars}★ ${c.crashRating.value.body}` : null,
          },
          missingFields: [
            c.efficiency.value === null ? "efficiency" : null,
            c.crashRating.value === null ? "crashRating" : null,
            c.bootLitres.value === null ? "bootLitres" : null,
          ].filter(Boolean) as string[],
        })),
        history: messages.slice(-8),
      };

      const res = await fetch("/api/ai/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "AI assistant is unavailable right now.");
        setLoading(false);
        return;
      }

      const reader = res.body?.getReader();
      if (!reader) {
        setError("Could not read streamed response.");
        setLoading(false);
        return;
      }

      const decoder = new TextDecoder();
      let acc = "";
      setMessages([...nextHistory, { role: "assistant", content: "" }]);
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        setMessages([...nextHistory, { role: "assistant", content: acc }]);
      }
    } catch {
      setError("Could not reach the assistant. Check your connection or API configuration.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-[30px] sm:text-[44px] font-extrabold leading-[1.08] text-ink">
            Buying assistant
          </h1>
          <p className="mt-1 text-[15px] text-muted">
            Answers are split into <strong>From the car data</strong> and <strong>General guidance</strong>.
          </p>
        </div>

        {aiConfigured === false && (
          <div className="rounded-[8px] border border-caution/40 bg-caution/5 px-4 py-3 text-[14px] text-caution">
            AI explanations are off. Add GEMINI_API_KEY on the server to use the assistant. Search, ranking and calculators still work.
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-12 items-start">
          <aside className="lg:col-span-4 rounded-[10px] border border-line bg-surface p-4 space-y-3">
            <h2 className="font-display text-[17px] font-bold">Cars in context (max 5)</h2>
            <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
              {allCars.map((c) => {
                const checked = selectedIds.includes(c.id);
                return (
                  <label
                    key={c.id}
                    className={`flex items-center gap-2 rounded-[6px] border px-2.5 py-2 text-[13px] cursor-pointer ${
                      checked ? "border-ink bg-day font-medium" : "border-line hover:bg-day/40"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleCar(c.id)}
                      className="h-4 w-4 accent-[#12202B]"
                    />
                    <span className="truncate">{carDisplayName(c)}</span>
                  </label>
                );
              })}
            </div>
          </aside>

          <section className="lg:col-span-8 rounded-[10px] border border-line bg-surface p-5 flex flex-col gap-4 min-h-[420px]">
            <div className="flex flex-wrap gap-2">
              {suggestedQuestions.map((sq, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => void sendQuestion(sq)}
                  className="inline-flex items-center gap-1 rounded-[6px] border border-line bg-day px-3 py-1.5 text-[13px] text-ink hover:border-ink"
                >
                  <Sparkles className="w-3.5 h-3.5 text-route shrink-0" />
                  <span className="text-left">{sq}</span>
                </button>
              ))}
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto max-h-[460px] pr-1">
              {messages.length === 0 ? (
                <p className="text-[15px] text-muted py-6">
                  Pick up to 5 cars on the left and ask a question about their data, missing specs, or dealer checks.
                </p>
              ) : (
                messages.map((m, idx) => (
                  <div
                    key={idx}
                    className={`rounded-[8px] p-3.5 text-[14px] whitespace-pre-wrap ${
                      m.role === "user"
                        ? "bg-night text-night-text ml-8"
                        : "bg-day text-ink border border-line mr-4"
                    }`}
                  >
                    {m.content || "Thinking…"}
                  </div>
                ))
              )}
            </div>

            {error && <p className="text-[14px] text-stop">{error}</p>}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendQuestion(question);
              }}
              className="flex gap-2 border-t border-line pt-4"
            >
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                maxLength={2000}
                placeholder="Ask about your selected cars..."
                aria-label="Ask a question"
                className="flex-1 min-h-[44px] rounded-[6px] border border-field-line px-3 text-[15px]"
              />
              <button
                type="submit"
                disabled={loading || !question.trim()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-[6px] bg-marker px-5 font-semibold text-ink disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                Ask
              </button>
            </form>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
