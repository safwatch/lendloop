import {
  internalAction,
  internalMutation,
  internalQuery,
  mutation,
  query,
} from "./_generated/server";
import { paginationOptsValidator } from "convex/server";
import type { Doc } from "./_generated/dataModel";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import { getAuthenticatedUser, requireAdmin } from "./users";
import {
  canApproveOrDeclineLoan,
  canMarkLoanReturned,
  isLoanOverdue,
} from "./lib/rbac";
import { computeOverdueIdempotencyKey, signWebhookPayload } from "./lib/hmac";

export const requestLoan = mutation({
  args: {
    toolId: v.id("tools"),
    startDate: v.string(),
    endDate: v.string(),
    note: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const borrower = await getAuthenticatedUser(ctx);
    const tool = await ctx.db.get(args.toolId);
    if (!tool) throw new Error("Tool not found");
    if (tool.ownerId === borrower._id) {
      throw new Error("You cannot borrow your own tool");
    }
    if (!tool.isAvailable) {
      throw new Error("Tool is currently borrowed");
    }
    if (args.endDate < args.startDate) {
      throw new Error("End date must be on or after start date");
    }

    const now = Date.now();
    const loanId = await ctx.db.insert("loans", {
      toolId: tool._id,
      lenderId: tool.ownerId,
      borrowerId: borrower._id,
      startDate: args.startDate,
      endDate: args.endDate,
      status: "pending",
      note: args.note?.trim(),
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("automationEvents", {
      loanId,
      eventType: "request_created",
      idempotencyKey: `created:${loanId}`,
      summary: "Borrow request submitted; notification queued",
      createdAt: now,
    });

    await ctx.scheduler.runAfter(0, internal.loans.dispatchN8nNotification, {
      loanId,
      event: "request_created",
      toolName: tool.name,
      status: "pending",
      startDate: args.startDate,
      endDate: args.endDate,
    });

    return loanId;
  },
});

export const approveLoan = mutation({
  args: { loanId: v.id("loans") },
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx);
    const loan = await ctx.db.get(args.loanId);
    if (!loan) throw new Error("Loan not found");
    if (!canApproveOrDeclineLoan(user, loan)) {
      throw new Error("Forbidden: Only the tool owner can approve pending requests");
    }
    const tool = await ctx.db.get(loan.toolId);
    if (!tool || !tool.isAvailable) {
      throw new Error("Tool is no longer available");
    }

    const now = Date.now();
    await ctx.db.patch(loan._id, { status: "approved", updatedAt: now });
    await ctx.db.patch(tool._id, { isAvailable: false, updatedAt: now });

    await ctx.db.insert("automationEvents", {
      loanId: loan._id,
      eventType: "status_changed",
      idempotencyKey: `status:${loan._id}:approved:${now}`,
      summary: "Loan approved by lender",
      createdAt: now,
    });

    await ctx.scheduler.runAfter(0, internal.loans.dispatchN8nNotification, {
      loanId: loan._id,
      event: "status_changed",
      toolName: tool.name,
      status: "approved",
      startDate: loan.startDate,
      endDate: loan.endDate,
    });
  },
});

export const declineLoan = mutation({
  args: { loanId: v.id("loans") },
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx);
    const loan = await ctx.db.get(args.loanId);
    if (!loan) throw new Error("Loan not found");
    if (!canApproveOrDeclineLoan(user, loan)) {
      throw new Error("Forbidden: Only the tool owner can decline pending requests");
    }
    const tool = await ctx.db.get(loan.toolId);
    const now = Date.now();

    await ctx.db.patch(loan._id, { status: "declined", updatedAt: now });
    await ctx.db.insert("automationEvents", {
      loanId: loan._id,
      eventType: "status_changed",
      idempotencyKey: `status:${loan._id}:declined:${now}`,
      summary: "Loan request declined",
      createdAt: now,
    });

    await ctx.scheduler.runAfter(0, internal.loans.dispatchN8nNotification, {
      loanId: loan._id,
      event: "status_changed",
      toolName: tool?.name ?? "Tool",
      status: "declined",
      startDate: loan.startDate,
      endDate: loan.endDate,
    });
  },
});

export const markReturned = mutation({
  args: { loanId: v.id("loans") },
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx);
    const loan = await ctx.db.get(args.loanId);
    if (!loan) throw new Error("Loan not found");
    if (!canMarkLoanReturned(user, loan)) {
      throw new Error("Forbidden: Only lender or borrower can mark an active loan returned");
    }
    const tool = await ctx.db.get(loan.toolId);
    const now = Date.now();

    await ctx.db.patch(loan._id, {
      status: "returned",
      returnedAt: now,
      updatedAt: now,
    });
    if (tool) {
      await ctx.db.patch(tool._id, { isAvailable: true, updatedAt: now });
    }
    await ctx.db.insert("automationEvents", {
      loanId: loan._id,
      eventType: "status_changed",
      idempotencyKey: `status:${loan._id}:returned:${now}`,
      summary: "Tool marked as returned",
      createdAt: now,
    });
  },
});

async function hydrateLoans(ctx: any, loans: any[]) {
  return await Promise.all(
    loans.map(async (loan) => {
      const [tool, lender, borrower, events] = await Promise.all([
        ctx.db.get(loan.toolId),
        ctx.db.get(loan.lenderId),
        ctx.db.get(loan.borrowerId),
        ctx.db
          .query("automationEvents")
          .withIndex("by_loanId", (q: any) => q.eq("loanId", loan._id))
          .order("desc")
          .take(3),
      ]);
      return {
        ...loan,
        toolName: tool?.name ?? "Removed tool",
        toolCategory: tool?.category ?? "other",
        lenderName: lender?.name ?? "Neighbor",
        borrowerName: borrower?.name ?? "Neighbor",
        recentAutomation: events,
      };
    })
  );
}

export const listMyRequests = query({
  args: {},
  handler: async (ctx) => {
    const user = await getAuthenticatedUser(ctx);
    const loans = await ctx.db
      .query("loans")
      .withIndex("by_borrowerId", (q: any) => q.eq("borrowerId", user._id))
      .order("desc")
      .collect();
    return await hydrateLoans(ctx, loans);
  },
});

export const listIncoming = query({
  args: {},
  handler: async (ctx) => {
    const user = await getAuthenticatedUser(ctx);
    const loans = await ctx.db
      .query("loans")
      .withIndex("by_lenderId", (q: any) => q.eq("lenderId", user._id))
      .order("desc")
      .collect();
    return await hydrateLoans(ctx, loans);
  },
});

export const listAllLoans = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const loans = await ctx.db.query("loans").order("desc").collect();
    return await hydrateLoans(ctx, loans);
  },
});

export const listAllLoansPaginated = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const page = await ctx.db
      .query("loans")
      .order("desc")
      .paginate(args.paginationOpts);
    return {
      ...page,
      page: await hydrateLoans(ctx, page.page),
    };
  },
});

export const listOverdueInternal = internalQuery({
  args: { todayYYYYMMDD: v.string() },
  handler: async (ctx, args) => {
    const approved = await ctx.db
      .query("loans")
      .withIndex("by_status", (q: any) => q.eq("status", "approved"))
      .collect();

    const overdue = approved.filter((l: any) => isLoanOverdue(l, args.todayYYYYMMDD));
    return await Promise.all(
      overdue.map(async (loan: any) => {
        const [tool, borrower] = (await Promise.all([
          ctx.db.get(loan.toolId),
          ctx.db.get(loan.borrowerId),
        ])) as [Doc<"tools"> | null, Doc<"users"> | null];
        return {
          loanId: loan._id,
          toolName: tool?.name ?? "Tool",
          borrowerFirstName: (borrower?.name ?? "Neighbor").split(" ")[0],
          endDate: loan.endDate,
          idempotencyKey: computeOverdueIdempotencyKey(
            loan._id,
            args.todayYYYYMMDD
          ),
        };
      })
    );
  },
});

export const recordReminderWritebackInternal = internalMutation({
  args: {
    loanId: v.id("loans"),
    idempotencyKey: v.string(),
    summary: v.string(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("automationEvents")
      .withIndex("by_idempotencyKey", (q: any) =>
        q.eq("idempotencyKey", args.idempotencyKey)
      )
      .unique();

    if (existing) {
      return { deduplicated: true, eventId: existing._id };
    }

    const eventId = await ctx.db.insert("automationEvents", {
      loanId: args.loanId,
      eventType: "overdue_reminder_sent",
      idempotencyKey: args.idempotencyKey,
      summary: args.summary,
      createdAt: Date.now(),
    });
    return { deduplicated: false, eventId };
  },
});

export const dispatchN8nNotification = internalAction({
  args: {
    loanId: v.id("loans"),
    event: v.string(),
    toolName: v.string(),
    status: v.string(),
    startDate: v.string(),
    endDate: v.string(),
  },
  handler: async (_ctx, args) => {
    const url = process.env.N8N_REQUEST_NOTIFICATION_WEBHOOK_URL;
    const secret = process.env.N8N_WEBHOOK_SECRET;
    if (!url || !secret) {
      console.warn("Skipping n8n notification: webhook URL or secret not set");
      return;
    }
    const rawBody = JSON.stringify({
      loanId: args.loanId,
      event: args.event,
      toolName: args.toolName,
      status: args.status,
      startDate: args.startDate,
      endDate: args.endDate,
    });
    const timestamp = String(Date.now());
    const signature = await signWebhookPayload(secret, timestamp, rawBody);

    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-LendLoop-Timestamp": timestamp,
        "X-LendLoop-Signature": signature,
      },
      body: rawBody,
    });
    if (!res.ok) {
      throw new Error(`n8n webhook failed with status ${res.status}`);
    }
  },
});
