import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { verifyWebhookSignature } from "./lib/hmac";
import type { Id } from "./_generated/dataModel";

const http = httpRouter();

http.route({
  path: "/api/overdue-loans",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    const secret = process.env.N8N_WEBHOOK_SECRET ?? "";
    const timestamp = request.headers.get("X-LendLoop-Timestamp");
    const signature = request.headers.get("X-LendLoop-Signature");
    const today = new Date().toISOString().slice(0, 10);

    const check = await verifyWebhookSignature({
      secret,
      timestamp,
      signature,
      rawBody: `GET:/api/overdue-loans:${today}`,
    });
    if (!check.ok) {
      return new Response(JSON.stringify({ error: check.reason }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }

    const overdue = await ctx.runQuery(internal.loans.listOverdueInternal, {
      todayYYYYMMDD: today,
    });
    return new Response(JSON.stringify({ date: today, overdue }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }),
});

http.route({
  path: "/api/reminder-writeback",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const secret = process.env.N8N_WEBHOOK_SECRET ?? "";
    const rawBody = await request.text();
    const check = await verifyWebhookSignature({
      secret,
      timestamp: request.headers.get("X-LendLoop-Timestamp"),
      signature: request.headers.get("X-LendLoop-Signature"),
      rawBody,
    });
    if (!check.ok) {
      return new Response(JSON.stringify({ error: check.reason }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }

    const payload = JSON.parse(rawBody) as {
      loanId: string;
      idempotencyKey: string;
      summary?: string;
    };

    const result = await ctx.runMutation(
      internal.loans.recordReminderWritebackInternal,
      {
        loanId: payload.loanId as Id<"loans">,
        idempotencyKey: payload.idempotencyKey,
        summary: payload.summary ?? "Overdue reminder sent",
      }
    );

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }),
});

export default http;
