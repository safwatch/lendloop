import { internalMutation } from "./_generated/server";

/**
 * Idempotent demo seed for local evaluation (`npx convex run seed:demo`).
 * Attaches sample listings to the first existing user (admin) and a sample neighbor.
 */
export const demo = internalMutation({
  args: {},
  handler: async (ctx) => {
    const existingTools = await ctx.db.query("tools").take(1);
    if (existingTools.length > 0) {
      return { seeded: false, reason: "Tools already exist" };
    }

    const now = Date.now();
    const existingUsers = await ctx.db.query("users").collect();
    const adminUser =
      existingUsers.find((u) => u.role === "admin") ??
      existingUsers[0] ??
      (await ctx.db.get(
        await ctx.db.insert("users", {
          clerkId: "demo_admin_seed",
          name: "Alex Rivera",
          email: "alex@example.com",
          role: "admin",
          trustedLender: true,
          createdAt: now,
        })
      ));

    if (!adminUser) {
      throw new Error("Could not resolve primary user");
    }

    let neighbor = existingUsers.find((u) => u._id !== adminUser._id);
    if (!neighbor) {
      const neighborId = await ctx.db.insert("users", {
        clerkId: "demo_neighbor_seed",
        name: "Maya Lin",
        email: "maya@example.com",
        role: "user",
        trustedLender: true,
        createdAt: now,
      });
      neighbor = (await ctx.db.get(neighborId))!;
    }

    const drillId = await ctx.db.insert("tools", {
      ownerId: adminUser._id,
      name: "Cordless Hammer Drill (18V)",
      category: "power_tools",
      condition: "good",
      shortDescription: "Includes two 5.0Ah batteries, charger, and masonry bit case.",
      isAvailable: true,
      createdAt: now,
      updatedAt: now,
    });

    const washerId = await ctx.db.insert("tools", {
      ownerId: neighbor._id,
      name: "Electric Pressure Washer (2000 PSI)",
      category: "garden",
      condition: "new",
      shortDescription: "Great for driveways and patio decks. Standard garden hose fitting.",
      isAvailable: true,
      createdAt: now,
      updatedAt: now,
    });

    const mixerId = await ctx.db.insert("tools", {
      ownerId: neighbor._id,
      name: "Stand Mixer (5 Qt)",
      category: "kitchen",
      condition: "good",
      shortDescription: "Dough hook, whisk, and flat beater included. Porch pickup after 5pm.",
      isAvailable: false,
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("tools", {
      ownerId: adminUser._id,
      name: "4-Person Dome Tent",
      category: "camping",
      condition: "fair",
      shortDescription: "Clean rainfly and stakes included. Dry out before returning.",
      isAvailable: true,
      createdAt: now,
      updatedAt: now,
    });

    // 1. Pending incoming request for admin's drill (ready to Approve/Decline)
    const pendingLoanId = await ctx.db.insert("loans", {
      toolId: drillId,
      lenderId: adminUser._id,
      borrowerId: neighbor._id,
      startDate: "2026-12-20",
      endDate: "2026-12-22",
      status: "pending",
      note: "Installing garage shelves on Sunday morning.",
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("automationEvents", {
      loanId: pendingLoanId,
      eventType: "request_created",
      idempotencyKey: `created:${pendingLoanId}`,
      summary: "Borrow request submitted; notification queued",
      createdAt: now,
    });

    // 2. Overdue approved loan (admin borrowed Maya's Stand Mixer, due 2026-12-17)
    const overdueLoanId = await ctx.db.insert("loans", {
      toolId: mixerId,
      lenderId: neighbor._id,
      borrowerId: adminUser._id,
      startDate: "2026-12-14",
      endDate: "2026-12-17",
      status: "approved",
      note: "Holiday baking batch.",
      createdAt: now - 5 * 86400_000,
      updatedAt: now - 4 * 86400_000,
    });

    await ctx.db.insert("automationEvents", {
      loanId: overdueLoanId,
      eventType: "overdue_reminder_sent",
      idempotencyKey: `overdue:${overdueLoanId}:2026-12-18`,
      summary: "Overdue reminder sent 1 day ago",
      createdAt: now - 86400_000,
    });

    return {
      seeded: true,
      toolsCreated: 4,
      loansCreated: 2,
      neighborId: neighbor._id,
      washerId,
    };
  },
});
