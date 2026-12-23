/**
 * Basic in-memory per-IP rate limiter for AI routes.
 * Note: In-memory limits reset across serverless cold starts and are only partial protection on Vercel.
 */

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();
const WINDOW_MS = 60_000;
const MAX_REQUESTS = 20;

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "local";
}

export function checkRateLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const existing = buckets.get(ip);

  if (!existing || now > existing.resetAt) {
    buckets.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true, retryAfterSec: 0 };
  }

  if (existing.count >= MAX_REQUESTS) {
    return { allowed: false, retryAfterSec: Math.ceil((existing.resetAt - now) / 1000) };
  }

  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

export async function readBoundedJson(
  req: Request,
  maxBytes = 32_768
): Promise<{ ok: true; data: unknown } | { ok: false; status: number; error: string }> {
  const contentLength = Number(req.headers.get("content-length") ?? "0");
  if (contentLength > maxBytes) {
    return { ok: false, status: 413, error: "Request body exceeds 32 KB limit." };
  }
  const text = await req.text();
  if (text.length > maxBytes) {
    return { ok: false, status: 413, error: "Request body exceeds 32 KB limit." };
  }
  try {
    return { ok: true, data: JSON.parse(text) };
  } catch {
    return { ok: false, status: 400, error: "Invalid JSON payload." };
  }
}
