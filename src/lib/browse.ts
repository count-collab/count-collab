import type { CounterSort } from "$lib/server/counters";

export const BROWSE_TYPES = ["all", "counters", "dashboards"] as const;
export type BrowseType = (typeof BROWSE_TYPES)[number];

export const BROWSE_SORTS: readonly CounterSort[] = [
  "popular",
  "newest",
  "updated",
];

export function parseBrowseType(value: string | null): BrowseType {
  return BROWSE_TYPES.find((type) => type === value) ?? "all";
}

export function parseBrowseSort(value: string | null): CounterSort {
  return BROWSE_SORTS.find((sort) => sort === value) ?? "popular";
}

/** Query parameters without default values; only counters can be sorted. */
export function browseParams(options: {
  type: BrowseType;
  query?: string;
  sort?: CounterSort;
}): Record<string, string> {
  const { type, query, sort = "popular" } = options;
  return {
    ...(type !== "all" ? { type } : {}),
    ...(query ? { q: query } : {}),
    ...(type === "counters" && sort !== "popular" ? { sort } : {}),
  };
}

export function browseHref(options: Parameters<typeof browseParams>[0]) {
  const params = new URLSearchParams(browseParams(options)).toString();
  return params ? `/browse?${params}` : "/browse";
}
