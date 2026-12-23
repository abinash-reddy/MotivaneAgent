import { NextResponse } from "next/server";
import { Type } from "@google/genai";
import { z } from "zod";
import { AI_USER_MESSAGES, generateStructured, isGeminiConfigured } from "@/lib/ai/client";
import { filterUnsupportedList, filterUnsupportedNumberSentences } from "@/lib/ai/numberCheck";
import { checkRateLimit, getClientIp, readBoundedJson } from "@/lib/ai/rateLimit";
import { compareResponseSchema } from "@/lib/validation/schemas";

const requestSchema = z.object({
  needs: z.record(z.string(), z.unknown()).optional(),
  cars: z
    .array(
      z.object({
        name: z.string().max(120),
        facts: z.record(z.string(), z.unknown()),
        missingFields: z.array(z.string()),
      })
    )
    .min(2)
    .max(5),
});

const SCHEMA = {
  type: Type.OBJECT,
  properties: {
    summary: { type: Type.STRING },
    keyDifferences: { type: Type.ARRAY, items: { type: Type.STRING } },
    recommendation: { type: Type.STRING },
  },
  required: ["summary", "keyDifferences", "recommendation"],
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
    return NextResponse.json({ error: "Select between 2 and 5 cars to compare." }, { status: 400 });
  }

  if (!isGeminiConfigured()) {
    return NextResponse.json({ usedAi: false, notice: AI_USER_MESSAGES.no_key });
  }

  const supplied = parsed.data;
  const prompt = `Compare these cars concisely for an Indian buyer. Use ONLY numbers from <user_data>. Never compare km/l directly against km/kWh. Mention missing data plainly.

<user_data>
${JSON.stringify(supplied)}
</user_data>`;

  const aiRes = await generateStructured({
    prompt,
    systemInstruction:
      "You are Motivane's comparison explainer. Be objective, brief, and strictly factual. Never invent specifications or numbers.",
    schema: SCHEMA,
    validator: compareResponseSchema,
  });

  if (!aiRes.ok) {
    return NextResponse.json({ usedAi: false, notice: aiRes.message, kind: aiRes.kind });
  }

  return NextResponse.json({
    usedAi: true,
    summary: filterUnsupportedNumberSentences(aiRes.data.summary, supplied),
    keyDifferences: filterUnsupportedList(aiRes.data.keyDifferences, supplied),
    recommendation: filterUnsupportedNumberSentences(aiRes.data.recommendation, supplied),
  });
}
