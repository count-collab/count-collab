import type {
  CounterMemberRole,
  CounterMode,
  CounterVisibilityMode,
  DashboardVisibilityMode,
} from "$lib/db/schema";
import { counterRoleRank } from "$lib/roles";

export const COLLECTION_TABS = ["counters", "dashboards", "teams"] as const;
export type CollectionTab = (typeof COLLECTION_TABS)[number];

/** "all", "owned", "shared", "saved", or the ID of one of the user's teams. */
export type CollectionFilter = string;

export type CollectionLabel = {
  kind: "owned" | "team" | "person" | "saved";
  text: string;
};

export type CollectionCounter = {
  id: string;
  title: string;
  count: number;
  visibilityMode: CounterVisibilityMode;
  counterMode: CounterMode;
  label: CollectionLabel;
  canCount: boolean;
};

export type CollectionDashboard = {
  id: string;
  title: string;
  counterCount: number;
  visibilityMode: DashboardVisibilityMode;
  label: CollectionLabel;
};

export function parseCollectionTab(value: string | null): CollectionTab {
  return COLLECTION_TABS.find((tab) => tab === value) ?? "counters";
}

export function parseCollectionFilter(
  value: string | null,
  teamIds: string[],
): CollectionFilter {
  if (value === "owned" || value === "shared" || value === "saved") {
    return value;
  }
  return teamIds.find((id) => id === value) ?? "all";
}

export function collectionParams(
  tab: CollectionTab,
  filter: CollectionFilter = "all",
): Record<string, string> {
  return {
    ...(tab !== "counters" ? { tab } : {}),
    ...(filter !== "all" ? { filter } : {}),
  };
}

export function collectionHref(
  tab: CollectionTab,
  filter: CollectionFilter = "all",
): string {
  const query = new URLSearchParams(collectionParams(tab, filter)).toString();
  return query ? `/home?${query}` : "/home";
}

/** The first reason that applies explains why an item is in the collection. */
export function collectionLabel(access: {
  isOwned: boolean;
  hasRole: boolean;
  teamName: string | null;
  ownerUsername: string | null;
}): CollectionLabel {
  if (access.isOwned) return { kind: "owned", text: "Owned" };
  if (access.teamName) return { kind: "team", text: access.teamName };
  if (access.ownerUsername) {
    return { kind: "person", text: `@${access.ownerUsername}` };
  }
  // There is no owner to name
  return access.hasRole
    ? { kind: "person", text: "Shared" }
    : { kind: "saved", text: "Saved" };
}

/** Mirrors the increment API so the button is only offered when counting would succeed. */
export function canCountFromCollection(access: {
  visibilityMode: CounterVisibilityMode;
  isOwned: boolean;
  role: CounterMemberRole | null;
  isSaved: boolean;
  canEditAny: boolean;
}): boolean {
  if (access.visibilityMode === "public") return true;
  if (access.isOwned || access.canEditAny) return true;
  if (access.role) {
    return counterRoleRank(access.role) >= counterRoleRank("incrementer");
  }
  return access.visibilityMode === "private" && access.isSaved;
}
