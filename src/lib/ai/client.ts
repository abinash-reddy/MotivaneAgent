import { GoogleGenAI } from "@google/genai";
import type { z } from "zod";

export type AiErrorKind = "no_key" | "invalid_key" | "rate_limit" | "timeout" | "invalid_output" | "error";

export const AI_USER_MESSAGES: Record<AiErrorKind, string> = {
  no_key: "AI explanations are off. Search, ranking and calculators still work.",
  invalid_key: "The Gemini key was not accepted. Check GEMINI_API_KEY on the server.",
  rate_limit: "The free AI limit has been reached. Your results are still here. Try the explanation again in a minute.",
  timeout: "The explanation took too long. Try again.",
  invalid_output: "AI returned an unreadable reply. Showing the code-based result instead.",
  error: "Could not reach AI right now. Your results are still here.",
};

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key.length > 10);
}

export function getModels(): { primary: string; fallback: string } {
  return {
    primary: process.env.GEMINI_MODEL?.trim() || "gemini-3.8-flash",
    fallback: process.env.GEMINI_FALLBACK_MODEL?.trim() || "gemini-3.5-flash-lite",
  };
}

function getClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
}

function classifyError(err: unknown): AiErrorKind {
  const msg = String((err as { message?: string })?.message ?? err ?? "").toLowerCase();
  const status = (err as { status?: number })?.status;
  if (status === 429 || msg.includes("429") || msg.includes("quota") || msg.includes("rate limit") || msg.includes("resource_exhausted")) {
    return "rate_limit";
  }
  if (status === 401 || status === 403 || msg.includes("api key") || msg.includes("unauthenticated") || msg.includes("invalid key")) {
    return "invalid_key";
  }
  if (msg.includes("timeout") || msg.includes("aborted")) {
    return "timeout";
  }
  return "error";
}

async function withTimeout<T>(promise: Promise<T>, ms = 20_000): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new Error("timeout")), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function generateStructured<T>(options: {
  prompt: string;
  systemInstruction: string;
  schema: Record<string, unknown>;
  validator: z.ZodType<T>;
}): Promise<
  | { ok: true; data: T; model: string }
  | { ok: false; kind: AiErrorKind; message: string }
> {
  const client = getClient();
  if (!client) {
    return { ok: false, kind: "no_key", message: AI_USER_MESSAGES.no_key };
  }

  const { primary, fallback } = getModels();
  const attempts: Array<{ model: string; extraPrompt?: string; delayMs?: number }> = [
    { model: primary },
    { model: primary, delayMs: 800 },
    { model: fallback },
  ];

  let lastKind: AiErrorKind = "error";

  for (let i = 0; i < attempts.length; i++) {
    const attempt = attempts[i];
    if (attempt.delayMs) await sleep(attempt.delayMs);

    try {
      const contents = attempt.extraPrompt
        ? `${options.prompt}\n\nFix this JSON error from your previous reply: ${attempt.extraPrompt}`
        : options.prompt;

      const response = await withTimeout(
        client.models.generateContent({
          model: attempt.model,
          contents,
          config: {
            systemInstruction: options.systemInstruction,
            responseMimeType: "application/json",
            responseJsonSchema: options.schema,
          },
        }),
        20_000
      );

      const text = response.text;
      if (!text) {
        lastKind = "invalid_output";
        continue;
      }

      const parsedJson = JSON.parse(text);
      const validated = options.validator.safeParse(parsedJson);
      if (validated.success) {
        return { ok: true, data: validated.data, model: attempt.model };
      }

      lastKind = "invalid_output";
      if (i + 1 < attempts.length) {
        attempts[i + 1].extraPrompt = validated.error.message.slice(0, 300);
      }
    } catch (err) {
      lastKind = classifyError(err);
      if (lastKind === "invalid_key") {
        return { ok: false, kind: "invalid_key", message: AI_USER_MESSAGES.invalid_key };
      }
      // Continue to retry or fallback model on rate_limit / timeout / transient errors
    }
  }

  return { ok: false, kind: lastKind, message: AI_USER_MESSAGES[lastKind] };
}

export async function generateStream(options: {
  prompt: string;
  systemInstruction: string;
}): Promise<
  | { ok: true; stream: ReadableStream<Uint8Array>; model: string }
  | { ok: false; kind: AiErrorKind; message: string }
> {
  const client = getClient();
  if (!client) {
    return { ok: false, kind: "no_key", message: AI_USER_MESSAGES.no_key };
  }

  const { primary, fallback } = getModels();
  for (const model of [primary, fallback]) {
    try {
      const responseStream = await withTimeout(
        client.models.generateContentStream({
          model,
          contents: options.prompt,
          config: {
            systemInstruction: options.systemInstruction,
          },
        }),
        20_000
      );

      const encoder = new TextEncoder();
      const stream = new ReadableStream<Uint8Array>({
        async start(controller) {
          try {
            for await (const chunk of responseStream) {
              if (chunk.text) {
                controller.enqueue(encoder.encode(chunk.text));
              }
            }
            controller.close();
          } catch {
            controller.close();
          }
        },
      });

      return { ok: true, stream, model };
    } catch (err) {
      const kind = classifyError(err);
      if (kind === "invalid_key") {
        return { ok: false, kind: "invalid_key", message: AI_USER_MESSAGES.invalid_key };
      }
      if (model === fallback) {
        return { ok: false, kind, message: AI_USER_MESSAGES[kind] };
      }
    }
  }

  return { ok: false, kind: "error", message: AI_USER_MESSAGES.error };
}
