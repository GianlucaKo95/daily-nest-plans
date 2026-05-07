import { useState, useEffect, useRef } from "react";

export function useLocalStorage<T>(key: string, initialValue: T) {
  // Use a ref for initialValue to avoid re-renders when caller passes array/object literals
  const initialValueRef = useRef(initialValue);

  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item = window.localStorage.getItem(key);
      if (item) {
        return reviveDates(JSON.parse(item)) as T;
      }
      return initialValueRef.current;
    } catch (error) {
      console.warn(`Error reading localStorage key "${key}":`, error);
      return initialValueRef.current;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(storedValue));
    } catch (error) {
      console.warn(`Error setting localStorage key "${key}":`, error);
    }
  }, [key, storedValue]);

  return [storedValue, setStoredValue] as const;
}

// ISO date regex — matches full datetime strings only
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/;

// Known fields that are intentionally stored as strings (not Date objects)
const STRING_DATE_FIELDS = new Set(["createdAt_sticky", "date_star"]); // not used - just for docs

function reviveDates<T>(obj: T): T {
  if (obj === null || obj === undefined) return obj;

  if (typeof obj === "string") {
    if (ISO_DATE_REGEX.test(obj)) {
      return new Date(obj) as unknown as T;
    }
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map(reviveDates) as unknown as T;
  }

  if (typeof obj === "object") {
    const result: Record<string, unknown> = {};
    for (const [k, value] of Object.entries(obj as Record<string, unknown>)) {
      // StickyNote.createdAt is intentionally a string — don't convert it
      if (k === "createdAt" && typeof value === "string" && !ISO_DATE_REGEX.test(value)) {
        result[k] = value;
      } else {
        result[k] = reviveDates(value);
      }
    }
    return result as T;
  }

  return obj;
}
