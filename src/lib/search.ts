export const SEARCH_LIMIT = 12;
export const SEARCH_QUERY_MAX = 80;

export type SearchType = "counters" | "dashboards";

type SearchItem = {
  id: string;
  title: string;
  description: string | null;
  isAccessible: boolean;
};

export type CounterSearchResult = SearchItem & { count: number };
export type DashboardSearchResult = SearchItem & { counterCount: number };

export type CombinedSearchResponse = {
  type: "all";
  counters: CounterSearchResult[];
  dashboards: DashboardSearchResult[];
};

export type SearchResponse =
  | CombinedSearchResponse
  | { type: "counters"; items: CounterSearchResult[] }
  | { type: "dashboards"; items: DashboardSearchResult[] };
