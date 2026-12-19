"use client";

import Link from "next/link";
import { UserButton, useUser } from "@clerk/nextjs";
import {
  useConvexAuth,
  useMutation,
  usePaginatedQuery,
  useQuery,
} from "convex/react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { useEffect, useState } from "react";
import {
  Wrench,
  Plus,
  Pencil,
  Trash2,
  Check,
  X,
  RotateCcw,
  Shield,
  ShieldCheck,
  Clock,
  AlertCircle,
  LayoutGrid,
  Package,
  Send,
  Inbox,
  Menu,
  ChevronRight,
  Heart,
  Github,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DecorIcon } from "@/components/ui/decor-icon";
import { FullWidthDivider } from "@/components/ui/full-width-divider";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Empty } from "@/components/empty/empty";
import { EmptyImageInventory } from "@/components/empty/illustrations/EmptyImageInventory";
import { EmptyImageListings } from "@/components/empty/illustrations/EmptyImageListings";
import { EmptyImageTray } from "@/components/empty/illustrations/EmptyImageTray";
import { EmptyImageBell } from "@/components/empty/illustrations/EmptyImageBell";
import { EmptyImageAllClear } from "@/components/empty/illustrations/EmptyImageAllClear";
import "@/components/empty/empty.css";
import { BarSparkline } from "@/components/charts/sparkline";
import { BoardAnalytics } from "@/components/charts/board-analytics";
import { cn } from "@/lib/utils";

type Category = string;
type Condition = "new" | "good" | "fair";
type Tab = "all" | "my_listings" | "my_requests" | "incoming" | "admin";

const DEFAULT_CATEGORIES: { slug: string; label: string; isDefault: boolean; _id?: string }[] = [
  { slug: "power_tools", label: "Power Tools", isDefault: true },
  { slug: "garden", label: "Garden", isDefault: true },
  { slug: "kitchen", label: "Kitchen", isDefault: true },
  { slug: "camping", label: "Camping", isDefault: true },
  { slug: "other", label: "Other", isDefault: true },
];

const CONDITION_LABELS: Record<string, string> = {
  new: "New",
  good: "Good",
  fair: "Fair",
};

const TAB_LABELS: Record<Tab, string> = {
  all: "All Tools",
  my_listings: "My Listings",
  my_requests: "My Requests",
  incoming: "Incoming Requests",
  admin: "Admin Moderation",
};

function todayYYYYMMDD(): string {
  return new Date().toISOString().slice(0, 10);
}

function ListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading items"
      className="mt-4 divide-y divide-[var(--border)] rounded-lg border border-[var(--border)] bg-[var(--surface)]"
    >
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center justify-between gap-4 px-5 py-4">
          <div className="space-y-2">
            <div className="skeleton-shimmer h-4 w-44 rounded" />
            <div className="skeleton-shimmer h-3 w-64 rounded" />
          </div>
          <div className="skeleton-shimmer h-8 w-24 rounded-md" />
        </div>
      ))}
    </div>
  );
}

function ToolGridSkeleton({ cards = 4 }: { cards?: number }) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading tools"
      className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2"
    >
      {Array.from({ length: cards }).map((_, i) => (
        <div
          key={i}
          className="flex flex-col justify-between rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5"
        >
          <div>
            <div className="flex items-start justify-between gap-2">
              <div className="skeleton-shimmer h-5 w-44 rounded" />
              <div className="skeleton-shimmer h-5 w-16 rounded-md" />
            </div>
            <div className="skeleton-shimmer mt-2.5 h-3.5 w-full rounded" />
            <div className="skeleton-shimmer mt-1.5 h-3.5 w-2/3 rounded" />
            <div className="skeleton-shimmer mt-3 h-3 w-40 rounded" />
          </div>
          <div className="skeleton-shimmer mt-4 h-8 w-32 rounded-md" />
        </div>
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const { isSignedIn, user: clerkUser } = useUser();
  const { isAuthenticated, isLoading: isConvexAuthLoading } = useConvexAuth();
  const syncUser = useMutation(api.users.syncCurrentUser);
  const me = useQuery(api.users.currentUser, isAuthenticated ? {} : "skip");

  const [tab, setTab] = useState<Tab>("all");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<Category | "">("");
  const [searchQuery, setSearchQuery] = useState("");

  const ready = Boolean(isAuthenticated && me);
  const categoriesQuery = useQuery(api.categories.list, ready ? {} : "skip");
  const categories = categoriesQuery ?? DEFAULT_CATEGORIES;
  const categoryLabels: Record<string, string> = Object.fromEntries(
    categories.map((c) => [c.slug, c.label])
  );
  const allTools = useQuery(
    api.tools.listAll,
    ready ? (categoryFilter ? { category: categoryFilter } : {}) : "skip"
  );
  const {
    results: pagedTools,
    status: toolsPageStatus,
    loadMore: loadMoreTools,
  } = usePaginatedQuery(
    api.tools.listAllPaginated,
    ready ? (categoryFilter ? { category: categoryFilter } : {}) : "skip",
    { initialNumItems: 6 }
  );
  const myListings = useQuery(api.tools.listMine, ready ? {} : "skip");
  const myRequests = useQuery(api.loans.listMyRequests, ready ? {} : "skip");
  const incoming = useQuery(api.loans.listIncoming, ready ? {} : "skip");
  const adminLoans = useQuery(
    api.loans.listAllLoans,
    me?.role === "admin" ? {} : "skip"
  );
  const {
    results: pagedAdminLoans,
    status: loansPageStatus,
    loadMore: loadMoreLoans,
  } = usePaginatedQuery(
    api.loans.listAllLoansPaginated,
    me?.role === "admin" ? {} : "skip",
    { initialNumItems: 10 }
  );
  const adminLenders = useQuery(
    api.users.listLendersForAdmin,
    me?.role === "admin" ? {} : "skip"
  );

  const createTool = useMutation(api.tools.create);
  const updateTool = useMutation(api.tools.update);
  const removeTool = useMutation(api.tools.remove);
  const createCategory = useMutation(api.categories.create);
  const removeCategory = useMutation(api.categories.remove);
  const requestLoan = useMutation(api.loans.requestLoan);
  const approveLoan = useMutation(api.loans.approveLoan);
  const declineLoan = useMutation(api.loans.declineLoan);
  const markReturned = useMutation(api.loans.markReturned);
  const setTrustedLender = useMutation(api.users.setTrustedLender);

  const [newName, setNewName] = useState("");
  const [newCat, setNewCat] = useState<Category>("power_tools");
  const [newCond, setNewCond] = useState<Condition>("good");
  const [newDesc, setNewDesc] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [addingCategoryFor, setAddingCategoryFor] = useState<
    "create" | "edit" | null
  >(null);
  const [customCategoryName, setCustomCategoryName] = useState("");
  const [adminCategoryName, setAdminCategoryName] = useState("");

  const [editTarget, setEditTarget] = useState<{
    id: Id<"tools">;
    name: string;
    category: Category;
    condition: Condition;
    shortDescription: string;
  } | null>(null);

  const [borrowTarget, setBorrowTarget] = useState<{
    id: Id<"tools">;
    name: string;
  } | null>(null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [borrowNote, setBorrowNote] = useState("");

  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (isSignedIn && isAuthenticated && me === null) {
      void syncUser().catch((err) => {
        setErrorMsg(
          err instanceof Error ? err.message : "Failed to sync user profile."
        );
      });
    }
  }, [isSignedIn, isAuthenticated, me, syncUser]);

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 4000);
    return () => clearTimeout(timer);
  }, [feedback]);

  const runAction = async (
    key: string,
    fn: () => Promise<unknown>,
    successMessage?: string
  ) => {
    setBusyId(key);
    setErrorMsg(null);
    try {
      await fn();
      if (successMessage) setFeedback(successMessage);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateTool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    await runAction(
      "create-tool",
      async () => {
        await createTool({
          name: newName,
          category: newCat,
          condition: newCond,
          shortDescription: newDesc,
        });
        setNewName("");
        setNewDesc("");
        setCreateOpen(false);
      },
      "Tool listing published."
    );
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget || !editTarget.name.trim()) return;
    await runAction(
      `edit-${editTarget.id}`,
      async () => {
        await updateTool({
          toolId: editTarget.id,
          name: editTarget.name,
          category: editTarget.category,
          condition: editTarget.condition,
          shortDescription: editTarget.shortDescription,
        });
        setEditTarget(null);
      },
      "Tool listing updated."
    );
  };

  const handleBorrowSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!borrowTarget || !startDate || !endDate) return;
    await runAction(
      `borrow-${borrowTarget.id}`,
      async () => {
        await requestLoan({
          toolId: borrowTarget.id,
          startDate,
          endDate,
          note: borrowNote || undefined,
        });
        setBorrowTarget(null);
        setStartDate("");
        setEndDate("");
        setBorrowNote("");
      },
      "Borrow request sent."
    );
  };

  const availableCount = (allTools ?? []).filter((t: any) => t.isAvailable).length;
  const toolsSource = pagedTools.length > 0 || toolsPageStatus !== "LoadingFirstPage"
    ? pagedTools
    : (allTools ?? []);
  const filteredTools = toolsSource.filter((t: any) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      t.name.toLowerCase().includes(q) ||
      t.shortDescription.toLowerCase().includes(q) ||
      t.ownerName.toLowerCase().includes(q)
    );
  });
  const pendingIncomingCount = (incoming ?? []).filter(
    (l: any) => l.status === "pending"
  ).length;
  const today = todayYYYYMMDD();

  const categoryChartData = categories.map((c) => {
    const items = (allTools ?? []).filter((t: any) => t.category === c.slug);
    return {
      category: c.label,
      available: items.filter((t: any) => t.isAvailable).length,
      borrowed: items.filter((t: any) => !t.isAvailable).length,
    };
  });

  const handleAddInlineCategory = async (target: "create" | "edit") => {
    if (!customCategoryName.trim()) return;
    await runAction(
      "create-cat",
      async () => {
        const created = await createCategory({ label: customCategoryName });
        if (target === "create") {
          setNewCat(created.slug);
        } else if (editTarget) {
          setEditTarget({ ...editTarget, category: created.slug });
        }
        setCustomCategoryName("");
        setAddingCategoryFor(null);
      },
      "Category added."
    );
  };

  const handleAdminAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminCategoryName.trim()) return;
    await runAction(
      "admin-create-cat",
      async () => {
        await createCategory({ label: adminCategoryName });
        setAdminCategoryName("");
      },
      "Category added."
    );
  };

  const conditionSparkData = (["new", "good", "fair"] as const).map((cond) => ({
    label: cond,
    count: (myListings ?? []).filter((t: any) => t.condition === cond).length,
  }));

  const incomingSparkData = (["pending", "approved", "returned", "declined"] as const).map(
    (st) => ({
      label: st,
      count: (incoming ?? []).filter((l: any) => l.status === st).length,
    })
  );

  const navGroups = [
    {
      label: "Board",
      items: [
        { key: "all" as Tab, label: "All Tools", icon: LayoutGrid, badge: 0 },
        { key: "my_listings" as Tab, label: "My Listings", icon: Package, badge: 0 },
      ],
    },
    {
      label: "Activity",
      items: [
        { key: "my_requests" as Tab, label: "My Requests", icon: Send, badge: 0 },
        {
          key: "incoming" as Tab,
          label: "Incoming Requests",
          icon: Inbox,
          badge: pendingIncomingCount,
        },
      ],
    },
    ...(me?.role === "admin"
      ? [
          {
            label: "Moderation",
            items: [{ key: "admin" as Tab, label: "Admin", icon: Shield, badge: 0 }],
          },
        ]
      : []),
  ];

  const selectTab = (next: Tab) => {
    setTab(next);
    setMobileNavOpen(false);
  };

  return (
    <div className="min-h-screen overflow-x-clip bg-[var(--bg)]">
      {/* Main bordered app frame */}
      <div className="relative mx-auto flex min-h-screen w-full max-w-5xl flex-col lg:border-x lg:border-[var(--border)] md:flex-row">
        <FullWidthDivider className="bottom-14 z-[5]" />
        {/* Desktop Sidebar */}
        <aside className="hidden w-60 shrink-0 flex-col border-r border-[var(--border)] bg-[var(--surface)] md:flex">
          <div className="flex h-14 items-center justify-between border-b border-[var(--border)] px-4">
            <Link href="/" className="flex items-center gap-2 font-bold tracking-tight">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[var(--accent)] text-[var(--accent-ink)]">
                <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span className="text-sm">LendLoop</span>
            </Link>
            {me?.role === "admin" && (
              <Badge>
                <Shield className="h-3 w-3 text-[var(--accent)]" aria-hidden="true" />
                admin
              </Badge>
            )}
          </div>

          <nav aria-label="Dashboard navigation" className="flex-1 space-y-5 p-3">
            {navGroups.map((group) => (
              <div key={group.label}>
                <p className="px-2.5 pb-1.5 text-[11px] font-medium text-[var(--ink-muted)]">
                  {group.label}
                </p>
                <ul className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = tab === item.key;
                    return (
                      <li key={item.key}>
                        <button
                          type="button"
                          aria-current={active ? "page" : undefined}
                          onClick={() => selectTab(item.key)}
                          className={cn(
                            "flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-sm transition-colors duration-150",
                            active
                              ? "bg-[var(--surface-muted)] font-medium text-[var(--ink)]"
                              : "text-[var(--ink-muted)] hover:bg-[var(--surface-muted)]/60 hover:text-[var(--ink)]"
                          )}
                        >
                          <span className="flex items-center gap-2.5">
                            <Icon
                              className={cn(
                                "h-4 w-4",
                                active ? "text-[var(--accent)]" : "text-[var(--ink-muted)]"
                              )}
                              aria-hidden="true"
                            />
                            {item.label}
                          </span>
                          {item.badge > 0 && (
                            <span className="rounded bg-[var(--accent)] px-1.5 py-0.5 font-mono text-[11px] leading-none text-[var(--accent-ink)] tabular-nums">
                              {item.badge}
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>

          <div className="relative flex h-14 shrink-0 items-center justify-between gap-2 px-4">
            <DecorIcon position="top-left" />
            {me === undefined ? (
              <div className="space-y-1.5">
                <div className="skeleton-shimmer h-3.5 w-24 rounded" />
                <div className="skeleton-shimmer h-2.5 w-12 rounded" />
              </div>
            ) : (
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-[var(--ink)]">
                  {me?.name ?? clerkUser?.fullName ?? "Neighbor"}
                </p>
                <p className="truncate font-mono text-[11px] text-[var(--ink-muted)]">
                  {me?.role ?? "user"}
                </p>
              </div>
            )}
            <UserButton />
          </div>
        </aside>

        {/* Main Content Inset */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Sticky Breadcrumb Header */}
          <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-4 md:px-6">
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label="Toggle navigation"
                aria-expanded={mobileNavOpen}
                onClick={() => setMobileNavOpen((v) => !v)}
                className="px-2 md:hidden"
              >
                <Menu className="h-4 w-4" aria-hidden="true" />
              </Button>
              <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm">
                <Link
                  href="/"
                  className="font-medium text-[var(--ink-muted)] hover:text-[var(--ink)]"
                >
                  LendLoop
                </Link>
                <ChevronRight className="h-3.5 w-3.5 text-[var(--ink-muted)]" aria-hidden="true" />
                <span className="font-semibold text-[var(--ink)]">{TAB_LABELS[tab]}</span>
              </nav>
            </div>

            <div className="flex items-center gap-2">
              <Button size="sm" onClick={() => setCreateOpen(true)}>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                List a tool
              </Button>
              <div className="md:hidden">
                <UserButton />
              </div>
            </div>
          </header>

          {/* Mobile Drawer Nav */}
          {mobileNavOpen && (
            <nav
              aria-label="Mobile navigation"
              className="border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3 md:hidden"
            >
              <div className="flex flex-wrap gap-2">
                {navGroups.flatMap((g) => g.items).map((item) => (
                  <Button
                    key={item.key}
                    variant={tab === item.key ? "default" : "outline"}
                    size="sm"
                    onClick={() => selectTab(item.key)}
                  >
                    {item.label}
                    {item.badge > 0 && (
                      <span className="ml-1 font-mono text-[11px] tabular-nums">
                        ({item.badge})
                      </span>
                    )}
                  </Button>
                ))}
              </div>
            </nav>
          )}

          <main className="flex-1 p-4 md:p-6">
            {/* 3-col KPI strip with vertical | dividers & intersection tick */}
            <div className="mb-6 rounded-lg border border-[var(--border)] bg-[var(--surface)]">
              <div className="grid grid-cols-1 divide-y divide-[var(--border)] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                <div className="px-5 py-4">
                  <p className="text-xs text-[var(--ink-muted)]">Available Tools</p>
                  {allTools === undefined ? (
                    <div className="skeleton-shimmer mt-2 h-7 w-10 rounded" />
                  ) : (
                    <div className="mt-1 flex items-end justify-between gap-3">
                      <p className="font-mono text-2xl font-semibold tabular-nums">
                        {availableCount}
                      </p>
                      <div className="w-24">
                        <BarSparkline
                          data={categoryChartData}
                          dataKey="available"
                          height={28}
                          color="var(--chart-1)"
                          barRadius={2}
                          aria-label="Available tools by category"
                        />
                      </div>
                    </div>
                  )}
                </div>
                <div className="relative px-5 py-4">
                  <DecorIcon position="top-left" className="hidden sm:block" />
                  <DecorIcon position="bottom-left" className="hidden sm:block" />
                  <p className="text-xs text-[var(--ink-muted)]">My Listings</p>
                  {myListings === undefined ? (
                    <div className="skeleton-shimmer mt-2 h-7 w-10 rounded" />
                  ) : (
                    <div className="mt-1 flex items-end justify-between gap-3">
                      <p className="font-mono text-2xl font-semibold tabular-nums">
                        {myListings.length}
                      </p>
                      <div className="w-20">
                        <BarSparkline
                          data={conditionSparkData}
                          dataKey="count"
                          height={28}
                          color="var(--chart-2)"
                          barRadius={2}
                          aria-label="My listings by condition"
                        />
                      </div>
                    </div>
                  )}
                </div>
                <div className="relative px-5 py-4">
                  <DecorIcon position="top-left" className="hidden sm:block" />
                  <DecorIcon position="bottom-left" className="hidden sm:block" />
                  <p className="text-xs text-[var(--ink-muted)]">Pending Incoming</p>
                  {incoming === undefined ? (
                    <div className="skeleton-shimmer mt-2 h-7 w-10 rounded" />
                  ) : (
                    <div className="mt-1 flex items-end justify-between gap-3">
                      <p className="font-mono text-2xl font-semibold tabular-nums">
                        {pendingIncomingCount}
                      </p>
                      <div className="w-20">
                        <BarSparkline
                          data={incomingSparkData}
                          dataKey="count"
                          height={28}
                          color="var(--chart-4)"
                          barRadius={2}
                          aria-label="Incoming requests by status"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mb-4 flex items-center justify-between gap-3 rounded-md border border-[var(--border)] bg-[var(--danger-bg)] px-4 py-2.5 text-sm text-[var(--danger-ink)]"
              >
                <span className="inline-flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {errorMsg}
                </span>
                <Button variant="ghost" size="sm" onClick={() => setErrorMsg(null)}>
                  Dismiss
                </Button>
              </div>
            )}

            {feedback && (
              <div
                role="status"
                className="mb-5 flex items-center justify-between rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm"
              >
                <span>{feedback}</span>
                <Button variant="ghost" size="sm" onClick={() => setFeedback(null)}>
                  Dismiss
                </Button>
              </div>
            )}

            {/* Add New Tool Dialog */}
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>List a new tool</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleCreateTool} className="mt-3 space-y-3">
                  <label className="block space-y-1 text-xs font-medium text-[var(--ink-muted)]">
                    <span>Tool name</span>
                    <Input
                      type="text"
                      required
                      aria-label="Tool name"
                      placeholder="e.g. Makita Jigsaw"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="block space-y-1 text-xs font-medium text-[var(--ink-muted)]">
                      <span>Category</span>
                      <Select
                        aria-label="Tool category"
                        value={newCat}
                        onChange={(e) => {
                          if (e.target.value === "__add_new__") {
                            setAddingCategoryFor("create");
                            return;
                          }
                          setAddingCategoryFor(null);
                          setNewCat(e.target.value);
                        }}
                      >
                        {categories.map((c) => (
                          <option key={c.slug} value={c.slug}>
                            {c.label}
                          </option>
                        ))}
                        <option value="__add_new__">+ Add new category...</option>
                      </Select>
                    </label>
                    <label className="block space-y-1 text-xs font-medium text-[var(--ink-muted)]">
                      <span>Condition</span>
                      <Select
                        aria-label="Tool condition"
                        value={newCond}
                        onChange={(e) => setNewCond(e.target.value as Condition)}
                      >
                        <option value="new">New</option>
                        <option value="good">Good</option>
                        <option value="fair">Fair</option>
                      </Select>
                    </label>
                  </div>
                  {addingCategoryFor === "create" && (
                    <div className="flex items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--bg)] p-2">
                      <Input
                        type="text"
                        aria-label="New category name"
                        placeholder="New category (e.g. Automotive)"
                        value={customCategoryName}
                        onChange={(e) => setCustomCategoryName(e.target.value)}
                      />
                      <Button
                        type="button"
                        size="sm"
                        disabled={busyId === "create-cat"}
                        onClick={() => void handleAddInlineCategory("create")}
                      >
                        Add
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setAddingCategoryFor(null)}
                      >
                        Cancel
                      </Button>
                    </div>
                  )}
                  <label className="block space-y-1 text-xs font-medium text-[var(--ink-muted)]">
                    <span>Short description &amp; pickup notes</span>
                    <Input
                      type="text"
                      required
                      aria-label="Short description"
                      placeholder="e.g. Includes 2 batteries and carry case"
                      value={newDesc}
                      onChange={(e) => setNewDesc(e.target.value)}
                    />
                  </label>
                  <div className="flex justify-end gap-2 pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setCreateOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={busyId === "create-tool"}>
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      {busyId === "create-tool" ? "Publishing..." : "Publish listing"}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>

            {/* Borrow Request Dialog */}
            <Dialog
              open={borrowTarget !== null}
              onOpenChange={(open) => {
                if (!open) setBorrowTarget(null);
              }}
            >
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Request to borrow: {borrowTarget?.name}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleBorrowSubmit} className="mt-3 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <label className="space-y-1 text-xs font-medium text-[var(--ink-muted)]">
                      <span>Start date</span>
                      <Input
                        type="date"
                        required
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                      />
                    </label>
                    <label className="space-y-1 text-xs font-medium text-[var(--ink-muted)]">
                      <span>Return date</span>
                      <Input
                        type="date"
                        required
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                      />
                    </label>
                  </div>
                  <label className="block space-y-1 text-xs font-medium text-[var(--ink-muted)]">
                    <span>Pickup note (optional)</span>
                    <Input
                      type="text"
                      placeholder="e.g. Saturday morning pickup"
                      value={borrowNote}
                      onChange={(e) => setBorrowNote(e.target.value)}
                    />
                  </label>
                  <div className="flex justify-end gap-2 pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setBorrowTarget(null)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={busyId?.startsWith("borrow-")}>
                      {busyId?.startsWith("borrow-") ? "Sending..." : "Send request"}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>

            {/* Edit Listing Dialog */}
            <Dialog
              open={editTarget !== null}
              onOpenChange={(open) => {
                if (!open) setEditTarget(null);
              }}
            >
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Edit tool listing</DialogTitle>
                </DialogHeader>
                {editTarget && (
                  <form onSubmit={handleEditSubmit} className="mt-3 space-y-3">
                    <label className="block space-y-1 text-xs font-medium text-[var(--ink-muted)]">
                      <span>Tool name</span>
                      <Input
                        type="text"
                        required
                        value={editTarget.name}
                        onChange={(e) =>
                          setEditTarget({ ...editTarget, name: e.target.value })
                        }
                      />
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <label className="block space-y-1 text-xs font-medium text-[var(--ink-muted)]">
                        <span>Category</span>
                        <Select
                          aria-label="Tool category"
                          value={editTarget.category}
                          onChange={(e) => {
                            if (e.target.value === "__add_new__") {
                              setAddingCategoryFor("edit");
                              return;
                            }
                            setAddingCategoryFor(null);
                            setEditTarget({
                              ...editTarget,
                              category: e.target.value,
                            });
                          }}
                        >
                          {categories.map((c) => (
                            <option key={c.slug} value={c.slug}>
                              {c.label}
                            </option>
                          ))}
                          <option value="__add_new__">+ Add new category...</option>
                        </Select>
                      </label>
                      <label className="block space-y-1 text-xs font-medium text-[var(--ink-muted)]">
                        <span>Condition</span>
                        <Select
                          aria-label="Tool condition"
                          value={editTarget.condition}
                          onChange={(e) =>
                            setEditTarget({
                              ...editTarget,
                              condition: e.target.value as Condition,
                            })
                          }
                        >
                          <option value="new">New</option>
                          <option value="good">Good</option>
                          <option value="fair">Fair</option>
                        </Select>
                      </label>
                    </div>
                    {addingCategoryFor === "edit" && (
                      <div className="flex items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--bg)] p-2">
                        <Input
                          type="text"
                          aria-label="New category name"
                          placeholder="New category (e.g. Automotive)"
                          value={customCategoryName}
                          onChange={(e) => setCustomCategoryName(e.target.value)}
                        />
                        <Button
                          type="button"
                          size="sm"
                          disabled={busyId === "create-cat"}
                          onClick={() => void handleAddInlineCategory("edit")}
                        >
                          Add
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setAddingCategoryFor(null)}
                        >
                          Cancel
                        </Button>
                      </div>
                    )}
                    <label className="block space-y-1 text-xs font-medium text-[var(--ink-muted)]">
                      <span>Short description</span>
                      <Input
                        type="text"
                        required
                        value={editTarget.shortDescription}
                        onChange={(e) =>
                          setEditTarget({
                            ...editTarget,
                            shortDescription: e.target.value,
                          })
                        }
                      />
                    </label>
                    <div className="flex justify-end gap-2 pt-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setEditTarget(null)}
                      >
                        Cancel
                      </Button>
                      <Button type="submit" disabled={busyId?.startsWith("edit-")}>
                        {busyId?.startsWith("edit-") ? "Saving..." : "Save changes"}
                      </Button>
                    </div>
                  </form>
                )}
              </DialogContent>
            </Dialog>

            {tab === "all" && (
              <section>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h1 className="text-lg font-semibold">All neighborhood tools</h1>
                  <div className="flex flex-wrap items-center gap-2">
                    <Input
                      type="search"
                      aria-label="Search tools"
                      placeholder="Search tools or neighbors..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="h-9 w-52"
                    />
                    <Select
                      aria-label="Filter by category"
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value as Category | "")}
                    >
                      <option value="">All categories</option>
                      {categories.map((c) => (
                        <option key={c.slug} value={c.slug}>
                          {c.label}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>

                {toolsPageStatus === "LoadingFirstPage" && allTools === undefined ? (
                  <ToolGridSkeleton cards={4} />
                ) : filteredTools.length === 0 ? (
                  <div className="mt-4">
                    <Empty
                      image={<EmptyImageInventory />}
                      title={
                        searchQuery.trim()
                          ? "No matching tools found"
                          : "No tools listed yet"
                      }
                      description={
                        searchQuery.trim()
                          ? "Try clearing your search or switching category filters."
                          : "Be the first neighbor to share a tool on the board."
                      }
                      accent="primary"
                      className="rounded-lg border border-[var(--border)] bg-[var(--surface)]"
                    >
                      {searchQuery.trim() ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSearchQuery("");
                            setCategoryFilter("");
                          }}
                        >
                          Clear filters
                        </Button>
                      ) : (
                        <Button size="sm" onClick={() => setCreateOpen(true)}>
                          <Plus className="h-4 w-4" aria-hidden="true" />
                          List a tool
                        </Button>
                      )}
                    </Empty>
                  </div>
                ) : (
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {filteredTools.map((tool: any) => (
                      <div
                        key={tool._id}
                        className="flex flex-col justify-between rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h2 className="font-semibold">{tool.name}</h2>
                            <Badge variant={tool.isAvailable ? "available" : "borrowed"}>
                              {tool.isAvailable ? "Available" : "Borrowed"}
                            </Badge>
                          </div>
                          <p className="mt-1.5 text-sm text-[var(--ink-muted)]">
                            {tool.shortDescription}
                          </p>
                          <div className="mt-2.5 flex flex-wrap items-center gap-2 font-mono text-xs text-[var(--ink-muted)]">
                            <span>
                              {categoryLabels[tool.category] ?? tool.category} ·{" "}
                              {CONDITION_LABELS[tool.condition] ?? tool.condition} ·{" "}
                              {tool.ownerName}
                            </span>
                            {tool.ownerTrusted && (
                              <Badge variant="accent">
                                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                                Trusted Lender
                              </Badge>
                            )}
                          </div>
                        </div>
                        <div className="mt-4 flex items-center gap-2">
                          {tool.isAvailable && me?._id !== tool.ownerId && (
                            <Button
                              size="sm"
                              onClick={() =>
                                setBorrowTarget({ id: tool._id, name: tool.name })
                              }
                            >
                              Request to borrow
                            </Button>
                          )}
                          {me?.role === "admin" && (
                            <Button
                              variant="destructive"
                              size="sm"
                              disabled={busyId === `rm-${tool._id}`}
                              onClick={() =>
                                void runAction(
                                  `rm-${tool._id}`,
                                  () => removeTool({ toolId: tool._id }),
                                  "Listing removed."
                                )
                              }
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Remove
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {(toolsPageStatus === "CanLoadMore" || toolsPageStatus === "LoadingMore") && (
                  <div className="mt-4 flex justify-center">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={toolsPageStatus === "LoadingMore"}
                      onClick={() => loadMoreTools(6)}
                    >
                      {toolsPageStatus === "LoadingMore" ? "Loading..." : "Load more tools"}
                    </Button>
                  </div>
                )}
              </section>
            )}

            {tab === "my_listings" && (
              <section className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h1 className="text-lg font-semibold">My tool listings</h1>
                  <Button size="sm" onClick={() => setCreateOpen(true)}>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Add new
                  </Button>
                </div>

                {myListings === undefined ? (
                  <ListSkeleton rows={2} />
                ) : myListings.length === 0 ? (
                  <Empty
                    image={<EmptyImageListings />}
                    title="You haven't listed any tools"
                    description="Add a tool so neighbors can request to borrow it."
                    className="rounded-lg border border-[var(--border)] bg-[var(--surface)]"
                  >
                    <Button size="sm" onClick={() => setCreateOpen(true)}>
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      Add new tool
                    </Button>
                  </Empty>
                ) : (
                  <ul className="divide-y divide-[var(--border)] rounded-lg border border-[var(--border)] bg-[var(--surface)]">
                    {myListings.map((tool: any) => (
                      <li
                        key={tool._id}
                        className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5"
                      >
                        <div>
                          <p className="font-medium">{tool.name}</p>
                          <p className="font-mono text-xs text-[var(--ink-muted)]">
                            {categoryLabels[tool.category] ?? tool.category} ·{" "}
                            {CONDITION_LABELS[tool.condition] ?? tool.condition} ·{" "}
                            {tool.isAvailable ? "Available" : "Borrowed"}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              setEditTarget({
                                id: tool._id,
                                name: tool.name,
                                category: tool.category,
                                condition: tool.condition,
                                shortDescription: tool.shortDescription,
                              })
                            }
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            Edit
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            disabled={busyId === `rm-${tool._id}`}
                            onClick={() =>
                              void runAction(
                                `rm-${tool._id}`,
                                () => removeTool({ toolId: tool._id }),
                                "Listing deleted."
                              )
                            }
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Delete
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}

            {tab === "my_requests" && (
              <section>
                <h1 className="text-lg font-semibold">My borrow requests</h1>
                {myRequests === undefined ? (
                  <ListSkeleton rows={3} />
                ) : myRequests.length === 0 ? (
                  <div className="mt-4">
                    <Empty
                      image={<EmptyImageTray />}
                      title="No borrow requests yet"
                      description="Browse available tools in your neighborhood and request dates."
                      className="rounded-lg border border-[var(--border)] bg-[var(--surface)]"
                    >
                      <Button size="sm" variant="outline" onClick={() => selectTab("all")}>
                        Browse tools
                      </Button>
                    </Empty>
                  </div>
                ) : (
                  <ul className="mt-4 divide-y divide-[var(--border)] rounded-lg border border-[var(--border)] bg-[var(--surface)]">
                    {myRequests.map((loan: any) => {
                      const overdue = loan.status === "approved" && loan.endDate < today;
                      return (
                        <li
                          key={loan._id}
                          className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-medium">{loan.toolName}</p>
                              {overdue && <Badge variant="overdue">Overdue</Badge>}
                            </div>
                            <p className="font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                              {loan.startDate} to {loan.endDate} · status: {loan.status}
                            </p>
                            {loan.recentAutomation?.[0] && (
                              <p className="mt-1 inline-flex items-center gap-1 text-xs text-[var(--accent)]">
                                <Clock className="h-3 w-3" aria-hidden="true" />
                                {loan.recentAutomation[0].summary}
                              </p>
                            )}
                          </div>
                          {loan.status === "approved" && (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={busyId === `ret-${loan._id}`}
                              onClick={() =>
                                void runAction(
                                  `ret-${loan._id}`,
                                  () => markReturned({ loanId: loan._id }),
                                  "Marked as returned."
                                )
                              }
                            >
                              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                              Mark returned
                            </Button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            )}

            {tab === "incoming" && (
              <section>
                <h1 className="text-lg font-semibold">Incoming borrow requests</h1>
                {incoming === undefined ? (
                  <ListSkeleton rows={3} />
                ) : incoming.length === 0 ? (
                  <div className="mt-4">
                    <Empty
                      image={<EmptyImageBell />}
                      title="No incoming requests"
                      description="When a neighbor asks to borrow one of your tools, it will appear here."
                      className="rounded-lg border border-[var(--border)] bg-[var(--surface)]"
                    />
                  </div>
                ) : (
                  <ul className="mt-4 divide-y divide-[var(--border)] rounded-lg border border-[var(--border)] bg-[var(--surface)]">
                    {incoming.map((loan: any) => {
                      const overdue = loan.status === "approved" && loan.endDate < today;
                      return (
                        <li
                          key={loan._id}
                          className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-medium">
                                {loan.toolName} · requested by {loan.borrowerName}
                              </p>
                              {overdue && <Badge variant="overdue">Overdue</Badge>}
                            </div>
                            <p className="font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                              {loan.startDate} to {loan.endDate} · status: {loan.status}
                            </p>
                            {loan.recentAutomation?.[0] && (
                              <p className="mt-1 inline-flex items-center gap-1 text-xs text-[var(--accent)]">
                                <Clock className="h-3 w-3" aria-hidden="true" />
                                {loan.recentAutomation[0].summary}
                              </p>
                            )}
                          </div>
                          <div className="flex gap-2">
                            {loan.status === "pending" && (
                              <>
                                <Button
                                  size="sm"
                                  disabled={busyId === `app-${loan._id}`}
                                  onClick={() =>
                                    void runAction(
                                      `app-${loan._id}`,
                                      () => approveLoan({ loanId: loan._id }),
                                      "Request approved."
                                    )
                                  }
                                >
                                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                  Approve
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  disabled={busyId === `dec-${loan._id}`}
                                  onClick={() =>
                                    void runAction(
                                      `dec-${loan._id}`,
                                      () => declineLoan({ loanId: loan._id }),
                                      "Request declined."
                                    )
                                  }
                                >
                                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                                  Decline
                                </Button>
                              </>
                            )}
                            {loan.status === "approved" && (
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={busyId === `ret-${loan._id}`}
                                onClick={() =>
                                  void runAction(
                                    `ret-${loan._id}`,
                                    () => markReturned({ loanId: loan._id }),
                                    "Marked as returned."
                                  )
                                }
                              >
                                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                                Mark returned
                              </Button>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            )}

            {tab === "admin" && me?.role === "admin" && (
              <section className="space-y-4">
                <Tabs defaultValue="overview" className="w-full">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h1 className="text-lg font-semibold">Admin Moderation</h1>
                      <p className="text-xs text-[var(--ink-muted)]">
                        Inventory analytics, RBAC trust badges, categories, and loan ledger
                      </p>
                    </div>
                    <TabsList aria-label="Admin moderation sections">
                      <TabsTrigger value="overview">Overview</TabsTrigger>
                      <TabsTrigger value="lenders">
                        Lenders ({(adminLenders ?? []).length})
                      </TabsTrigger>
                      <TabsTrigger value="categories">
                        Categories ({categories.length})
                      </TabsTrigger>
                      <TabsTrigger value="loans">
                        All Loans ({(adminLoans ?? []).length})
                      </TabsTrigger>
                    </TabsList>
                  </div>

                  <TabsContent value="overview" className="mt-4">
                    <BoardAnalytics
                      data={categoryChartData}
                      loading={allTools === undefined}
                    />
                  </TabsContent>

                  <TabsContent value="lenders" className="mt-4">
                    <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)]">
                      <div className="border-b border-[var(--border)] px-5 py-4">
                        <h2 className="text-base font-semibold">
                          RBAC: Lenders &amp; Trust Badges
                        </h2>
                        <p className="text-xs text-[var(--ink-muted)]">
                          Server-enforced roles and community trust verification
                        </p>
                      </div>
                      {adminLenders === undefined ? (
                        <ListSkeleton rows={2} />
                      ) : (
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="pl-5">Neighbor</TableHead>
                              <TableHead>Role</TableHead>
                              <TableHead>Trust Status</TableHead>
                              <TableHead className="pr-5 text-right">Action</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {adminLenders.map((u: any) => (
                              <TableRow key={u._id}>
                                <TableCell className="pl-5 font-medium">{u.name}</TableCell>
                                <TableCell>
                                  <Badge variant={u.role === "admin" ? "accent" : "default"}>
                                    {u.role === "admin" && (
                                      <Shield className="h-3 w-3" aria-hidden="true" />
                                    )}
                                    {u.role}
                                  </Badge>
                                </TableCell>
                                <TableCell>
                                  {u.trustedLender ? (
                                    <Badge variant="available">
                                      <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                                      Trusted Lender
                                    </Badge>
                                  ) : (
                                    <span className="text-xs text-[var(--ink-muted)]">
                                      Standard
                                    </span>
                                  )}
                                </TableCell>
                                <TableCell className="pr-5 text-right">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={busyId === `trust-${u._id}`}
                                    onClick={() =>
                                      void runAction(
                                        `trust-${u._id}`,
                                        () =>
                                          setTrustedLender({
                                            targetUserId: u._id,
                                            trusted: !u.trustedLender,
                                          }),
                                        u.trustedLender
                                          ? "Trusted Lender badge revoked."
                                          : "Marked as Trusted Lender."
                                      )
                                    }
                                  >
                                    {u.trustedLender ? "Revoke badge" : "Mark Trusted Lender"}
                                  </Button>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      )}
                    </div>
                  </TabsContent>

                  <TabsContent value="categories" className="mt-4">
                    <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)]">
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-4">
                        <div>
                          <h2 className="text-base font-semibold">Categories</h2>
                          <p className="text-xs text-[var(--ink-muted)]">
                            Manage tool categories available across the neighborhood board
                          </p>
                        </div>
                        <form onSubmit={handleAdminAddCategory} className="flex items-center gap-2">
                          <Input
                            type="text"
                            aria-label="New category"
                            placeholder="Add category..."
                            value={adminCategoryName}
                            onChange={(e) => setAdminCategoryName(e.target.value)}
                            className="h-8 w-44"
                          />
                          <Button
                            type="submit"
                            size="sm"
                            disabled={busyId === "admin-create-cat"}
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            Add
                          </Button>
                        </form>
                      </div>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="pl-5">Label</TableHead>
                            <TableHead>Slug</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead className="pr-5 text-right">Action</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {categories.map((c) => (
                            <TableRow key={c.slug}>
                              <TableCell className="pl-5 font-medium">{c.label}</TableCell>
                              <TableCell className="font-mono text-xs text-[var(--ink-muted)]">
                                {c.slug}
                              </TableCell>
                              <TableCell>
                                <Badge variant={c.isDefault ? "default" : "accent"}>
                                  {c.isDefault ? "Default" : "Custom"}
                                </Badge>
                              </TableCell>
                              <TableCell className="pr-5 text-right">
                                {c._id ? (
                                  <Button
                                    variant="destructive"
                                    size="sm"
                                    disabled={busyId === `rm-cat-${c._id}`}
                                    onClick={() =>
                                      void runAction(
                                        `rm-cat-${c._id}`,
                                        () =>
                                          removeCategory({
                                            categoryId: c._id as Id<"categories">,
                                          }),
                                        "Category removed."
                                      )
                                    }
                                  >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                    Remove
                                  </Button>
                                ) : (
                                  <span className="text-xs text-[var(--ink-muted)]">
                                    Built-in
                                  </span>
                                )}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </TabsContent>

                  <TabsContent value="loans" className="mt-4">
                    <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)]">
                      <div className="border-b border-[var(--border)] px-5 py-4">
                        <h2 className="text-base font-semibold">All Neighborhood Loans</h2>
                        <p className="text-xs text-[var(--ink-muted)]">
                          Complete borrow ledger across lenders and borrowers
                        </p>
                      </div>
                      {loansPageStatus === "LoadingFirstPage" && adminLoans === undefined ? (
                        <ListSkeleton rows={2} />
                      ) : pagedAdminLoans.length === 0 ? (
                        <div className="p-4">
                          <Empty
                            image={<EmptyImageAllClear />}
                            title="No loans recorded yet"
                            description="Borrow requests and active loans across the neighborhood will appear here."
                          />
                        </div>
                      ) : (
                        <>
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead className="pl-5">Tool</TableHead>
                                <TableHead>Lender → Borrower</TableHead>
                                <TableHead>Dates</TableHead>
                                <TableHead className="pr-5 text-right">Status</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {pagedAdminLoans.map((loan: any) => {
                                const overdue = loan.status === "approved" && loan.endDate < today;
                                const badgeVariant = overdue
                                  ? "overdue"
                                  : loan.status === "returned"
                                    ? "available"
                                    : loan.status === "approved"
                                      ? "borrowed"
                                      : "default";
                                return (
                                  <TableRow key={loan._id}>
                                    <TableCell className="pl-5 font-medium">
                                      {loan.toolName}
                                    </TableCell>
                                    <TableCell className="text-[var(--ink-muted)]">
                                      {loan.lenderName} → {loan.borrowerName}
                                    </TableCell>
                                    <TableCell className="font-mono text-xs text-[var(--ink-muted)] tabular-nums whitespace-nowrap">
                                      {loan.startDate}..{loan.endDate}
                                    </TableCell>
                                    <TableCell className="pr-5 text-right">
                                      <Badge variant={badgeVariant}>
                                        {overdue ? "Overdue" : loan.status}
                                      </Badge>
                                    </TableCell>
                                  </TableRow>
                                );
                              })}
                            </TableBody>
                          </Table>
                          {(loansPageStatus === "CanLoadMore" ||
                            loansPageStatus === "LoadingMore") && (
                            <div className="flex justify-center border-t border-[var(--border)] p-3">
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={loansPageStatus === "LoadingMore"}
                                onClick={() => loadMoreLoans(10)}
                              >
                                {loansPageStatus === "LoadingMore"
                                  ? "Loading..."
                                  : "Load more loans"}
                              </Button>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </TabsContent>
                </Tabs>
              </section>
            )}
          </main>

          <footer className="relative flex h-14 shrink-0 items-center bg-[var(--surface)] px-4 md:px-6">
            <DecorIcon position="top-left" />
            <DecorIcon position="top-right" />
            <div className="flex w-full flex-wrap items-center justify-between gap-3 text-xs text-[var(--ink-muted)]">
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
        </div>
      </div>
    </div>
  );
}
