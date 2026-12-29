const ISO_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/;

/** Turns ISO timestamps inside parsed JSON back into Date objects. */
export function reviveDates<T>(value: T): T {
  if (typeof value === "string") {
    return (ISO_DATE_TIME.test(value) ? new Date(value) : value) as T;
  }
  if (Array.isArray(value)) return value.map(reviveDates) as T;
  if (value !== null && typeof value === "object" && !(value instanceof Date)) {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, reviveDates(v)])
    ) as T;
  }
  return value;
}
