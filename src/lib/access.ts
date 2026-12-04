import type { User } from "./db";

export type AccessState = {
  hasAccess: boolean;
  phase: "trial" | "active" | "canceled" | "expired" | "admin";
  trialDaysLeft: number;
  periodEnd: Date | null;
};

export function accessState(user: User, now = new Date()): AccessState {
  if (user.role === "ADMIN") return { hasAccess: true, phase: "admin", trialDaysLeft: 0, periodEnd: null };

  const periodEnd = user.subscription.currentPeriodEnd ? new Date(user.subscription.currentPeriodEnd) : null;
  const trialEnd = new Date(user.trialEndsAt);
  const trialDaysLeft = Math.max(0, Math.ceil((trialEnd.getTime() - now.getTime()) / 86_400_000));

  if (user.subscription.status === "ACTIVE") {
    // Mock auto-renewal: an active, non-cancelled subscription is considered renewed.
    return { hasAccess: true, phase: "active", trialDaysLeft, periodEnd };
  }
  if (user.subscription.status === "CANCELED" && periodEnd && periodEnd > now) {
    return { hasAccess: true, phase: "canceled", trialDaysLeft, periodEnd };
  }
  if (trialEnd > now) return { hasAccess: true, phase: "trial", trialDaysLeft, periodEnd };
  return { hasAccess: false, phase: "expired", trialDaysLeft: 0, periodEnd };
}
