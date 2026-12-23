import type { CounterMemberRole, DashboardMemberRole } from "$lib/db/schema";
import { counterRoleRank, dashboardRoleRank } from "$lib/roles";
import { tokensEqual } from "$lib/server/crypto";

/**
 * True only for private resources whose stored token matches the provided one.
 * Tokens on public resources are ignored so a stale link never changes semantics.
 */
export function hasValidShareToken(
  resource: { visibilityMode: string; shareToken: string | null | undefined },
  provided: string | null | undefined,
): boolean {
  return (
    resource.visibilityMode === "private" &&
    !!provided &&
    !!resource.shareToken &&
    tokensEqual(resource.shareToken, provided)
  );
}

type ShareAccess<Role> = {
  canManage: boolean;
  effectiveRole: Role | null;
  isSaved: boolean;
};

/**
 * Whether the page may hand out the private counter link including its token.
 * The token lets anyone count, so view-only members must not receive it. People who
 * saved the counter without having a role got in through that link already.
 */
export function canShareFullCounterLink(
  access: ShareAccess<CounterMemberRole>,
): boolean {
  if (access.canManage) return true;
  if (!access.effectiveRole) return access.isSaved;
  return counterRoleRank(access.effectiveRole) >= counterRoleRank("incrementer");
}

/** Dashboard counterpart of `canShareFullCounterLink`; only viewers are view-only. */
export function canShareFullDashboardLink(
  access: ShareAccess<DashboardMemberRole>,
): boolean {
  if (access.canManage) return true;
  if (!access.effectiveRole) return access.isSaved;
  return dashboardRoleRank(access.effectiveRole) >= dashboardRoleRank("editor");
}
