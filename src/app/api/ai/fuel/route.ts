import { NextResponse } from "next/server";
import { Type } from "@google/genai";
import { z } from "zod";
import { AI_USER_MESSAGES, generateStructured, isGeminiConfigured } from "@/lib/ai/client";
import { filterUnsupportedNumberSentences } from "@/lib/ai/numberCheck";
import { checkRateLimit, getClientIp, readBoundedJson } from "@/lib/ai/rateLimit";
import { fuelExplainResponseSchema } from "@/lib/validation/schemas";

const requestSchema = z.object({
  usage: z.record(z.string(), z.unknown()),
  recommendation: z.record(z.string(), z.unknown()),
});

const SCHEMA = {
  type: Type.OBJECT,
  properties: {
    explanation: { type: Type.STRING },
    watchOut: { type: Type.STRING },
  },
  required: ["explanation", "watchOut"],
};

export async function POST(req: Request) {
  const rl = checkRateLimit(getClientIp(req));
  if (!rl.allowed) {
    return NextResponse.json(
      { error: AI_USER_MESSAGES.rate_limit, kind: "rate_limit" },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  const bounded = await readBoundedJson(req);
  if (!bounded.ok) {
    return NextResponse.json({ error: bounded.error }, { status: bounded.status });
  }

  const parsed = requestSchema.safeParse(bounded.data);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid fuel guide payload." }, { status: 400 });
  }

  if (!isGeminiConfigured()) {
    return NextResponse.json({ usedAi: false, notice: AI_USER_MESSAGES.no_key });
  }

  const supplied = parsed.data;
  const prompt = `Explain the code-calculated fuel recommendation below in plain words for a car buyer in India. Do NOT change the recommended fuel and do NOT invent any numbers.

<user_data>
${JSON.stringify(supplied)}
</user_data>`;

  const aiRes = await generateStructured({
    prompt,
    systemInstruction:
      "You explain pre-calculated fuel cost results clearly and concisely. Never invent numbers or override the recommendation.",
    schema: SCHEMA,
    validator: fuelExplainResponseSchema,
  });

  if (!aiRes.ok) {
    return NextResponse.json({ usedAi: false, notice: aiRes.message, kind: aiRes.kind });
  }

  return NextResponse.json({
    usedAi: true,
    explanation: filterUnsupportedNumberSentences(aiRes.data.explanation, supplied),
    watchOut: filterUnsupportedNumberSentences(aiRes.data.watchOut, supplied),
  });
}
