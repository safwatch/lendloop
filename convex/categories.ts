import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { getAuthenticatedUser, requireAdmin } from "./users";

export const DEFAULT_CATEGORIES = [
  { slug: "power_tools", label: "Power Tools" },
  { slug: "garden", label: "Garden" },
  { slug: "kitchen", label: "Kitchen" },
  { slug: "camping", label: "Camping" },
  { slug: "other", label: "Other" },
] as const;

function toSlug(label: string): string {
  return label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

export const list = query({
  args: {},
  handler: async (ctx) => {
    const custom = await ctx.db.query("categories").collect();
    const seen = new Set<string>(DEFAULT_CATEGORIES.map((c) => c.slug));
    const merged: { _id?: string; slug: string; label: string; isDefault: boolean }[] =
      DEFAULT_CATEGORIES.map((c) => ({ ...c, isDefault: true }));

    for (const c of custom) {
      if (!seen.has(c.slug)) {
        seen.add(c.slug);
        merged.push({
          _id: c._id,
          slug: c.slug,
          label: c.label,
          isDefault: false,
        });
      }
    }
    return merged;
  },
});

export const create = mutation({
  args: { label: v.string() },
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx);
    const label = args.label.trim();
    if (!label) {
      throw new Error("Category name is required");
    }
    const slug = toSlug(label);
    if (!slug) {
      throw new Error("Category name must include letters or numbers");
    }

    const isDefault = DEFAULT_CATEGORIES.some((c) => c.slug === slug);
    if (isDefault) {
      return { slug, label: DEFAULT_CATEGORIES.find((c) => c.slug === slug)!.label };
    }

    const existing = await ctx.db
      .query("categories")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .unique();
    if (existing) {
      return { slug: existing.slug, label: existing.label };
    }

    await ctx.db.insert("categories", {
      slug,
      label,
      createdBy: user._id,
      createdAt: Date.now(),
    });
    return { slug, label };
  },
});

export const remove = mutation({
  args: { categoryId: v.id("categories") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await ctx.db.delete(args.categoryId);
  },
});
