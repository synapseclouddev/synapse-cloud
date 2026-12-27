export const VISITOR = "x-synapse-visitor";

/** The address the proxy in front of the dashboard saw: the last entry, because a visitor can write the others. */
export function visitor(headers: Headers): string {
  return headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "";
}
