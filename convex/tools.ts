import { mutation, query } from "./_generated/server";
import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import { toolConditionValidator } from "./schema";
import { getAuthenticatedUser } from "./users";
import type { Doc } from "./_generated/dataModel";
import { canDeleteTool, canEditTool, toPublicToolSummary } from "./lib/rbac";

/**
 * Public `/` board: returns ONLY tool name and category for available tools.
 * Zero owner PII (ownerId, name, email) is ever returned.
 */
export const listPublic = query({
  args: {},
  handler: async (ctx) => {
    const available = await ctx.db
      .query("tools")
      .withIndex("by_isAvailable", (q: any) => q.eq("isAvailable", true))
      .collect();

    return available.map((t: any) => toPublicToolSummary(t));
  },
});

export const listAll = query({
  args: {
    category: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await getAuthenticatedUser(ctx);
    const tools = args.category
      ? await ctx.db
          .query("tools")
          .withIndex("by_category", (q: any) => q.eq("category", args.category!))
          .collect()
      : await ctx.db.query("tools").collect();

    return await Promise.all(
      tools.map(async (tool: any) => {
        const owner = (await ctx.db.get(tool.ownerId)) as Doc<"users"> | null;
        return {
          ...tool,
          ownerName: owner?.name ?? "Neighbor",
          ownerTrusted: owner?.trustedLender ?? false,
        };
      })
    );
  },
});

export const listAllPaginated = query({
  args: {
    category: v.optional(v.string()),
    paginationOpts: paginationOptsValidator,
  },
  handler: async (ctx, args) => {
    await getAuthenticatedUser(ctx);
    const page = args.category
      ? await ctx.db
          .query("tools")
          .withIndex("by_category", (q) => q.eq("category", args.category!))
          .order("desc")
          .paginate(args.paginationOpts)
      : await ctx.db.query("tools").order("desc").paginate(args.paginationOpts);

    return {
      ...page,
      page: await Promise.all(
        page.page.map(async (tool) => {
          const owner = (await ctx.db.get(tool.ownerId)) as Doc<"users"> | null;
          return {
            ...tool,
            ownerName: owner?.name ?? "Neighbor",
            ownerTrusted: owner?.trustedLender ?? false,
          };
        })
      ),
    };
  },
});

export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const user = await getAuthenticatedUser(ctx);
    return await ctx.db
      .query("tools")
      .withIndex("by_ownerId", (q: any) => q.eq("ownerId", user._id))
      .collect();
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    category: v.string(),
    condition: toolConditionValidator,
    shortDescription: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx);
    const now = Date.now();
    return await ctx.db.insert("tools", {
      ownerId: user._id,
      name: args.name.trim(),
      category: args.category.trim() || "other",
      condition: args.condition,
      shortDescription: args.shortDescription.trim(),
      isAvailable: true,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const update = mutation({
  args: {
    toolId: v.id("tools"),
    name: v.string(),
    category: v.string(),
    condition: toolConditionValidator,
    shortDescription: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx);
    const tool = await ctx.db.get(args.toolId);
    if (!tool) throw new Error("Tool not found");
    if (!canEditTool(user, tool)) {
      throw new Error("Forbidden: Only the owner can edit this listing");
    }
    await ctx.db.patch(args.toolId, {
      name: args.name.trim(),
      category: args.category.trim() || "other",
      condition: args.condition,
      shortDescription: args.shortDescription.trim(),
      updatedAt: Date.now(),
    });
  },
});

export const remove = mutation({
  args: {
    toolId: v.id("tools"),
  },
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx);
    const tool = await ctx.db.get(args.toolId);
    if (!tool) throw new Error("Tool not found");
    if (!canDeleteTool(user, tool)) {
      throw new Error("Forbidden: You cannot delete this listing");
    }
    await ctx.db.delete(args.toolId);
  },
});
