import { NextResponse } from "next/server";
import { isGeminiConfigured } from "@/lib/ai/client";

export async function GET() {
  return NextResponse.json({
    configured: isGeminiConfigured(),
  });
}
