import { describe, expect, it } from "vitest";
import {
  computeOverdueIdempotencyKey,
  signWebhookPayload,
  verifyWebhookSignature,
} from "../convex/lib/hmac";
import {
  canApproveOrDeclineLoan,
  canDeleteTool,
  canEditTool,
  canMarkLoanReturned,
  isLoanOverdue,
  toPublicToolSummary,
} from "../convex/lib/rbac";

describe("LendLoop Bidirectional HMAC Security", () => {
  const secret = "super-secret-test-key";

  it("verifies a valid timestamped HMAC signature", async () => {
    const now = 1_760_000_000_000;
    const timestamp = String(now);
    const rawBody = JSON.stringify({ loanId: "loan_1", status: "pending" });
    const signature = await signWebhookPayload(secret, timestamp, rawBody);

    const res = await verifyWebhookSignature({
      secret,
      timestamp,
      signature,
      rawBody,
      nowMs: now + 1000,
    });
    expect(res).toEqual({ ok: true });
  });

  it("rejects tampered payloads and expired timestamps", async () => {
    const now = 1_760_000_000_000;
    const timestamp = String(now);
    const signature = await signWebhookPayload(secret, timestamp, '{"a":1}');

    const tampered = await verifyWebhookSignature({
      secret,
      timestamp,
      signature,
      rawBody: '{"a":2}',
      nowMs: now + 1000,
    });
    expect(tampered.ok).toBe(false);

    const expired = await verifyWebhookSignature({
      secret,
      timestamp,
      signature,
      rawBody: '{"a":1}',
      nowMs: now + 6 * 60 * 1000,
    });
    expect(expired.ok).toBe(false);
  });

  it("generates deterministic daily idempotency keys", () => {
    expect(computeOverdueIdempotencyKey("loan_42", "2026-12-19")).toBe(
      "overdue:loan_42:2026-12-19"
    );
  });
});

describe("LendLoop RBAC & Data Minimization", () => {
  const admin = { _id: "u_admin", role: "admin" as const };
  const owner = { _id: "u_owner", role: "user" as const };
  const stranger = { _id: "u_stranger", role: "user" as const };

  const tool = {
    _id: "t_1",
    ownerId: "u_owner",
    name: "Cordless Drill",
    category: "power_tools",
    isAvailable: true,
  };

  it("strips ownerId and internal flags from public tool summaries", () => {
    const pub = toPublicToolSummary(tool);
    expect(pub).toEqual({
      id: "t_1",
      name: "Cordless Drill",
      category: "power_tools",
    });
    expect("ownerId" in pub).toBe(false);
  });

  it("enforces owner-only edits and admin/owner deletes", () => {
    expect(canEditTool(owner, tool)).toBe(true);
    expect(canEditTool(stranger, tool)).toBe(false);
    expect(canEditTool(admin, tool)).toBe(false);

    expect(canDeleteTool(owner, tool)).toBe(true);
    expect(canDeleteTool(admin, tool)).toBe(true);
    expect(canDeleteTool(stranger, tool)).toBe(false);
  });

  it("enforces loan approval and return permissions", () => {
    const pending = {
      _id: "l_1",
      lenderId: "u_owner",
      borrowerId: "u_stranger",
      status: "pending" as const,
    };
    expect(canApproveOrDeclineLoan(owner, pending)).toBe(true);
    expect(canApproveOrDeclineLoan(stranger, pending)).toBe(false);

    const approved = { ...pending, status: "approved" as const };
    expect(canMarkLoanReturned(owner, approved)).toBe(true);
    expect(canMarkLoanReturned(stranger, approved)).toBe(true);
    expect(canMarkLoanReturned(admin, approved)).toBe(false);
  });

  it("detects overdue approved loans accurately", () => {
    expect(isLoanOverdue({ status: "approved", endDate: "2026-12-18" }, "2026-12-19")).toBe(true);
    expect(isLoanOverdue({ status: "approved", endDate: "2026-12-19" }, "2026-12-19")).toBe(false);
    expect(isLoanOverdue({ status: "returned", endDate: "2026-12-10" }, "2026-12-19")).toBe(false);
  });
});
