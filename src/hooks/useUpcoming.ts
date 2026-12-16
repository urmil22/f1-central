import { useEffect, useState } from "react";
import type { Race } from "../api/types";
import { raceCutoff } from "../utils/race";

export function useUpcoming(races?: Race[]) {
  const [now, setNow] = useState(Date.now);

  const remaining = races?.filter((race) => raceCutoff(race) > now) ?? [];
  const nextStart = remaining.length ? raceCutoff(remaining[0]) : undefined;

  useEffect(() => {
    if (nextStart === undefined) return;
    const update = () => setNow(Date.now());
    // Browsers cap timers at a signed 32-bit delay. Recheck daily between seasons.
    const timer = window.setTimeout(
      update,
      Math.max(0, Math.min(nextStart - Date.now(), 86_400_000)),
    );
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, [nextStart, now]);
  return remaining;
}
