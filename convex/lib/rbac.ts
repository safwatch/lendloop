export type Role = "user" | "admin";

export interface AuthUserLike {
  _id: string;
  role: Role;
}

export interface ToolRecordLike {
  _id: string;
  ownerId: string;
  name: string;
  category: string;
  isAvailable: boolean;
}

export interface LoanRecordLike {
  _id: string;
  lenderId: string;
  borrowerId: string;
  status: "pending" | "approved" | "declined" | "returned";
}

export interface PublicToolSummary {
  id: string;
  name: string;
  category: string;
}

/**
 * Public `/` board MUST only expose tool name and category (no owner details).
 */
export function toPublicToolSummary(tool: ToolRecordLike): PublicToolSummary {
  return {
    id: tool._id,
    name: tool.name,
    category: tool.category,
  };
}

export function isAdmin(user: AuthUserLike): boolean {
  return user.role === "admin";
}

export function canEditTool(user: AuthUserLike, tool: ToolRecordLike): boolean {
  return tool.ownerId === user._id;
}

export function canDeleteTool(user: AuthUserLike, tool: ToolRecordLike): boolean {
  return isAdmin(user) || tool.ownerId === user._id;
}

export function canApproveOrDeclineLoan(
  user: AuthUserLike,
  loan: LoanRecordLike
): boolean {
  return loan.lenderId === user._id && loan.status === "pending";
}

export function canMarkLoanReturned(
  user: AuthUserLike,
  loan: LoanRecordLike
): boolean {
  return (
    loan.status === "approved" &&
    (loan.lenderId === user._id || loan.borrowerId === user._id)
  );
}

export function isLoanOverdue(
  loan: { status: string; endDate: string },
  todayYYYYMMDD: string
): boolean {
  return loan.status === "approved" && loan.endDate < todayYYYYMMDD;
}
