import { NextResponse } from "next/server";
import { Type } from "@google/genai";
import { z } from "zod";
import { AI_USER_MESSAGES, generateStructured, isGeminiConfigured } from "@/lib/ai/client";
import { filterUnsupportedList, filterUnsupportedNumberSentences } from "@/lib/ai/numberCheck";
import { checkRateLimit, getClientIp, readBoundedJson } from "@/lib/ai/rateLimit";
import { explainResponseSchema } from "@/lib/validation/schemas";

const requestSchema = z.object({
  needs: z.record(z.string(), z.unknown()),
  carName: z.string().max(120),
  score: z.number(),
  confidence: z.number(),
  facts: z.record(z.string(), z.unknown()),
  missingFields: z.array(z.string()),
});

const SCHEMA = {
  type: Type.OBJECT,
  properties: {
    summary: { type: Type.STRING },
    advantages: { type: Type.ARRAY, items: { type: Type.STRING } },
    tradeOffs: { type: Type.ARRAY, items: { type: Type.STRING } },
  },
  required: ["summary", "advantages", "tradeOffs"],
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
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  if (!isGeminiConfigured()) {
    return NextResponse.json({ usedAi: false, notice: AI_USER_MESSAGES.no_key });
  }

  const supplied = parsed.data;
  const prompt = `Explain why this car matches (or misses) the buyer's needs using ONLY the facts provided.
Do NOT invent any numbers, prices, mileage, crash ratings, or features. Do not mention "best car" — say "best match for what you told us" if referring to top fit.
Missing fields (do not guess them): ${supplied.missingFields.join(", ") || "none"}.

<user_data>
Car: ${supplied.carName}
Score: ${supplied.score}/100 (Data confidence: ${supplied.confidence}%)
Facts: ${JSON.stringify(supplied.facts)}
Buyer needs: ${JSON.stringify(supplied.needs)}
</user_data>`;

  const aiRes = await generateStructured({
    prompt,
    systemInstruction:
      "You explain car ranking results clearly and concisely in plain English for buyers in India. Only cite numbers present in <user_data>.",
    schema: SCHEMA,
    validator: explainResponseSchema,
  });

  if (!aiRes.ok) {
    return NextResponse.json({ usedAi: false, notice: aiRes.message, kind: aiRes.kind });
  }

  return NextResponse.json({
    usedAi: true,
    summary: filterUnsupportedNumberSentences(aiRes.data.summary, supplied),
    advantages: filterUnsupportedList(aiRes.data.advantages, supplied),
    tradeOffs: filterUnsupportedList(aiRes.data.tradeOffs, supplied),
  });
}
