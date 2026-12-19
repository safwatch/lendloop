"use client";

import Link from "next/link";
import { SignInButton, Show, UserButton } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import {
  Wrench,
  ArrowRight,
  ShieldCheck,
  CalendarRange,
  CheckCircle2,
  BellRing,
  Heart,
  Github,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DecorIcon } from "@/components/ui/decor-icon";
import { FullWidthDivider } from "@/components/ui/full-width-divider";
import { Empty } from "@/components/empty/empty";
import { EmptyImageInventory } from "@/components/empty/illustrations/EmptyImageInventory";
import { EmptyImagePickupPoints } from "@/components/empty/illustrations/EmptyImagePickupPoints";
import "@/components/empty/empty.css";

const CATEGORY_LABELS: Record<string, string> = {
  power_tools: "Power Tools",
  garden: "Garden",
  kitchen: "Kitchen",
  camping: "Camping",
  other: "Other",
};

const WORKFLOW_STEPS = [
  {
    title: "Browse & Request",
    description: "Pick available dates on neighbor-owned tools without sharing personal info publicly.",
    icon: CalendarRange,
  },
  {
    title: "Owner Approves",
    description: "Lenders approve or decline requests in one click and track active handoffs.",
    icon: CheckCircle2,
  },
  {
    title: "Automated Reminders",
    description: "Daily n8n workflows send signed notifications and idempotent overdue reminders.",
    icon: BellRing,
  },
];

const FALLBACK_PUBLIC_TOOLS = [
  { id: "sample-1", name: "Cordless Hammer Drill (18V)", category: "power_tools" },
  { id: "sample-2", name: "Electric Pressure Washer", category: "garden" },
  { id: "sample-3", name: "Stand Mixer (5 Qt)", category: "kitchen" },
  { id: "sample-4", name: "4-Person Dome Tent", category: "camping" },
];

function PublicToolsList({
  tools,
  subtitle,
  categoryLabels = CATEGORY_LABELS,
}: {
  tools: { id: string; name: string; category: string }[];
  subtitle: string;
  categoryLabels?: Record<string, string>;
}) {
  return (
    <section
      aria-labelledby="available-tools-heading"
      className="relative z-20 bg-[var(--bg)] px-6 py-10 lg:border-x lg:border-[var(--border)]"
    >
      <FullWidthDivider position="top" />
      <DecorIcon position="top-left" />
      <DecorIcon position="top-right" />

      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4">
        <h2 id="available-tools-heading" className="text-lg font-semibold tracking-tight">
          Available tools nearby
        </h2>
        <span className="font-mono text-xs text-[var(--ink-muted)] tabular-nums">
          {subtitle}
        </span>
      </div>

      {tools.length === 0 ? (
        <Empty
          image={<EmptyImageInventory />}
          title="No tools are currently available"
          description="Sign in to list the first tool in your neighborhood."
          accent="primary"
          className="rounded-lg border border-[var(--border)] bg-[var(--surface)]"
        >
          <Show when="signed-out">
            <SignInButton mode="modal">
              <Button size="sm">Sign in to list a tool</Button>
            </SignInButton>
          </Show>
          <Show when="signed-in">
            <Button asChild size="sm">
              <Link href="/dashboard">List a tool</Link>
            </Button>
          </Show>
        </Empty>
      ) : (
        <ul className="divide-y divide-[var(--border)] rounded-lg border border-[var(--border)] bg-[var(--surface)]">
          {tools.map((tool) => (
            <li
              key={tool.id}
              className="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors duration-150 hover:bg-[var(--surface-muted)]/50"
            >
              <span className="font-medium text-[var(--ink)]">{tool.name}</span>
              <Badge>{categoryLabels[tool.category] ?? tool.category}</Badge>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function PublicToolsSkeleton() {
  return (
    <section aria-labelledby="available-tools-heading" className="relative z-20 bg-[var(--bg)] px-6 py-10 lg:border-x lg:border-[var(--border)]">
      <FullWidthDivider position="top" />
      <DecorIcon position="top-left" />
      <DecorIcon position="top-right" />
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4">
        <h2 id="available-tools-heading" className="text-lg font-semibold tracking-tight">
          Available tools nearby
        </h2>
        <span className="skeleton-shimmer inline-block h-4 w-24 rounded" aria-hidden="true" />
      </div>
      <ul
        aria-busy="true"
        aria-label="Loading available tools"
        className="divide-y divide-[var(--border)] rounded-lg border border-[var(--border)] bg-[var(--surface)]"
      >
        {Array.from({ length: 4 }).map((_, i) => (
          <li key={i} className="flex items-center justify-between gap-4 px-5 py-3.5">
            <span className="skeleton-shimmer h-4 w-48 rounded" />
            <span className="skeleton-shimmer h-5 w-20 rounded-md" />
          </li>
        ))}
      </ul>
    </section>
  );
}

function LivePublicToolsBoard() {
  const liveTools = useQuery(api.tools.listPublic);
  const categories = useQuery(api.categories.list);
  if (liveTools === undefined) {
    return <PublicToolsSkeleton />;
  }
  const categoryLabels = {
    ...CATEGORY_LABELS,
    ...Object.fromEntries((categories ?? []).map((c) => [c.slug, c.label])),
  };
  return (
    <PublicToolsList
      tools={liveTools}
      subtitle={`${liveTools.length} available`}
      categoryLabels={categoryLabels}
    />
  );
}

export default function HomePage() {
  const hasConvex =
    typeof process.env.NEXT_PUBLIC_CONVEX_URL === "string" &&
    !process.env.NEXT_PUBLIC_CONVEX_URL.includes("your-deployment");

  return (
    <div className="min-h-screen overflow-x-clip bg-[var(--bg)]">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6 lg:border-x lg:border-[var(--border)]">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-[var(--accent)] text-[var(--accent-ink)]">
              <Wrench className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-base font-bold tracking-tight">LendLoop</span>
          </div>
          <div className="flex items-center gap-3">
            <Show when="signed-out">
              <SignInButton mode="modal">
                <Button size="sm">Sign in to lend or borrow</Button>
              </SignInButton>
            </Show>
            <Show when="signed-in">
              <Button asChild size="sm">
                <Link href="/dashboard">
                  Open board
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <UserButton />
            </Show>
          </div>
        </div>
      </header>

      {/* Main bordered frame */}
      <main className="mx-auto max-w-5xl">
        {/* Focused Hero */}
        <section className="relative z-10 bg-[var(--surface)] px-6 py-10 sm:py-12 lg:border-x lg:border-[var(--border)]">
          <FullWidthDivider position="top" />
          <FullWidthDivider position="bottom" />
          <DecorIcon position="top-left" />
          <DecorIcon position="top-right" />
          <DecorIcon position="bottom-left" />
          <DecorIcon position="bottom-right" />
          <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-12">
            <div className="md:col-span-7">
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Borrow what you need. Lend what you don&apos;t.
              </h1>
              <p className="mt-3 text-base leading-relaxed text-[var(--ink-muted)]">
                A neighborhood tool-lending board with clear borrowing dates, owner-approved
                handoffs, and automated overdue reminders.
              </p>
              <div className="mt-5 inline-flex items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs text-[var(--ink-muted)]">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
                <span>
                  Privacy-first public view: only tool names and categories are visible before
                  sign-in.
                </span>
              </div>
            </div>

            <div className="relative md:col-span-5">
              <svg
                aria-hidden="true"
                viewBox="0 0 900 900"
                className="pointer-events-none absolute top-1/2 left-1/2 z-0 h-[760px] w-[760px] -translate-x-1/2 -translate-y-1/2 overflow-visible"
              >
                {[110, 185, 265, 350, 440].map((r, i) => (
                  <circle
                    key={r}
                    cx="450"
                    cy="450"
                    r={r}
                    fill="none"
                    stroke="var(--accent)"
                    strokeOpacity={0.22 - i * 0.035}
                    strokeWidth="1"
                    className="empty__ring"
                    style={{ animationDelay: `${i * 0.4}s` }}
                  />
                ))}
              </svg>
              <Empty
                image={<EmptyImagePickupPoints className="empty-image-pickup-points--loop" />}
                backdrop="none"
                accent="primary"
                title="Local tool sharing"
                description="Power Tools · Garden · Kitchen · Camping"
                className="relative z-10 py-0 [&_.empty__image]:h-[280px]! [&_.empty__image]:mb-2"
              />
            </div>
          </div>
        </section>

        {/* 3-column hairline workflow strip */}
        <section
          aria-label="How LendLoop works"
          className="relative z-20 grid grid-cols-1 bg-[var(--surface)] md:grid-cols-3 lg:border-x lg:border-[var(--border)]"
        >
          <FullWidthDivider position="top" />
          <FullWidthDivider position="bottom" />
          <DecorIcon position="bottom-left" />
          <DecorIcon position="bottom-right" />
          {WORKFLOW_STEPS.map((step, index) => {
            const Icon = step.icon;
            return (
              <div
                key={step.title}
                className="relative px-6 py-6 after:pointer-events-none after:absolute after:inset-x-6 after:bottom-0 after:h-px after:bg-gradient-to-r after:from-transparent after:via-[var(--border)] after:to-transparent last:after:hidden md:after:inset-y-4 md:after:right-0 md:after:left-auto md:after:h-auto md:after:w-px md:after:bg-gradient-to-b md:after:from-transparent md:after:via-[var(--border)] md:after:to-transparent"
              >
                {index > 0 && (
                  <>
                    <DecorIcon position="top-left" className="hidden md:block" />
                    <DecorIcon position="bottom-left" className="hidden md:block" />
                  </>
                )}
                <Icon className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
                <h2 className="mt-3 text-sm font-semibold text-[var(--ink)]">{step.title}</h2>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
                  {step.description}
                </p>
              </div>
            );
          })}
        </section>

        {/* Live Public Tools Hairline Board */}
        {hasConvex ? (
          <LivePublicToolsBoard />
        ) : (
          <PublicToolsList
            tools={FALLBACK_PUBLIC_TOOLS}
            subtitle={`${FALLBACK_PUBLIC_TOOLS.length} listed (preview mode)`}
          />
        )}

        {/* Footer with full-width horizontal row dividers & fading bottom rails */}
        <footer className="relative z-20 mb-12 bg-[var(--surface)] px-6 py-5 lg:border-x lg:border-[var(--border)]">
          <FullWidthDivider position="top" />
          <FullWidthDivider position="bottom" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-full left-0 hidden h-10 w-px bg-gradient-to-b from-[var(--border)] to-transparent lg:block"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-full right-0 hidden h-10 w-px bg-gradient-to-b from-[var(--border)] to-transparent lg:block"
          />
          <DecorIcon position="top-left" />
          <DecorIcon position="top-right" />
          <DecorIcon position="bottom-left" />
          <DecorIcon position="bottom-right" />
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--ink-muted)]">
            <p className="inline-flex items-center gap-1.5">
              <span>&copy; 2026 LendLoop. Built with</span>
              <span className="relative inline-flex items-center justify-center">
                <span
                  aria-hidden="true"
                  className="heart-ripple pointer-events-none absolute inset-0 rounded-full border border-[var(--accent)]"
                />
                <span
                  aria-hidden="true"
                  className="heart-ripple-delayed pointer-events-none absolute inset-0 rounded-full border border-[var(--accent)]"
                />
                <Heart
                  className="heart-beat relative h-3.5 w-3.5 fill-[var(--accent)] text-[var(--accent)]"
                  aria-label="love"
                />
              </span>
              <span>by Safwat Chalit</span>
            </p>
            <a
              href="https://github.com/safwatch"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 font-mono transition-colors hover:text-[var(--ink)]"
            >
              <Github className="h-3.5 w-3.5" aria-hidden="true" />
              <span>github.com/safwatch</span>
            </a>
          </div>
        </footer>
      </main>
    </div>
  );
}
