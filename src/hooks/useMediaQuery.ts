import { useSyncExternalStore } from "react";

export const useMediaQuery = (query: string) =>
  useSyncExternalStore(
    (notify) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", notify);
      return () => list.removeEventListener("change", notify);
    },
    () => window.matchMedia(query).matches
  );

/** Wide enough for the sidebar and for grids with a column per day. */
export const useIsDesktop = () => useMediaQuery("(min-width: 1024px) and (min-aspect-ratio: 1/1)");
