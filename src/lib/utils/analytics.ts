export function failureCategory(
  status: number,
):
  | "validation"
  | "permission"
  | "not_found"
  | "rate_limit"
  | "server"
  | "other" {
  if (status === 400 || status === 409 || status === 422) return "validation";
  if (status === 401 || status === 403) return "permission";
  if (status === 404) return "not_found";
  if (status === 429) return "rate_limit";
  if (status >= 500) return "server";
  return "other";
}
