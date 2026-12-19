const MAX_CLOCK_SKEW_MS = 5 * 60 * 1000;

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}

export async function signWebhookPayload(
  secret: string,
  timestamp: string,
  rawBody: string
): Promise<string> {
  if (!secret) {
    throw new Error("N8N_WEBHOOK_SECRET is required");
  }
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signatureBuffer = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(`${timestamp}.${rawBody}`)
  );
  return `sha256=${toHex(signatureBuffer)}`;
}

export async function verifyWebhookSignature(params: {
  secret: string;
  timestamp: string | null;
  signature: string | null;
  rawBody: string;
  nowMs?: number;
}): Promise<{ ok: true } | { ok: false; reason: string }> {
  const { secret, timestamp, signature, rawBody, nowMs = Date.now() } = params;
  if (!secret) {
    return { ok: false, reason: "Missing server webhook secret" };
  }
  if (!timestamp || !signature) {
    return { ok: false, reason: "Missing signature or timestamp header" };
  }
  const parsedTs = Number(timestamp);
  if (!Number.isFinite(parsedTs)) {
    return { ok: false, reason: "Invalid timestamp header" };
  }
  if (Math.abs(nowMs - parsedTs) > MAX_CLOCK_SKEW_MS) {
    return { ok: false, reason: "Expired webhook timestamp" };
  }
  const expected = await signWebhookPayload(secret, timestamp, rawBody);
  if (!timingSafeEqual(expected, signature)) {
    return { ok: false, reason: "Invalid HMAC signature" };
  }
  return { ok: true };
}

export function computeOverdueIdempotencyKey(
  loanId: string,
  utcDateYYYYMMDD: string
): string {
  return `overdue:${loanId}:${utcDateYYYYMMDD}`;
}
