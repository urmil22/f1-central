import dayjs from "dayjs";
import type { Race, Session } from "../api/types";

export function raceStartIso(session: Session): string | undefined {
  if (!session.time) return undefined;
  return `${session.date}T${session.time.replace(/Z$/, "")}Z`;
}

export function raceStartsAt(race: Race) {
  const start = dayjs(raceStartIso(race) ?? race.date);
  return start.isValid() ? start : null;
}

// A date-only fixture stays on the calendar for its entire published day.
export function raceCutoff(race: Race) {
  const start = raceStartIso(race);
  return start ? Date.parse(start) : Date.parse(race.date) + 86_400_000;
}

export function sessionDate(session: Session) {
  return new Date(raceStartIso(session) ?? session.date);
}

export function dayLabel(session: Session, long = false, zone?: string) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: session.time ? zone : "UTC",
    weekday: long ? "long" : "short",
    day: "numeric",
    month: long ? "long" : "short",
    year: long ? "numeric" : undefined,
  }).format(sessionDate(session));
}

export function timeLabel(session: Session, timeZone?: string) {
  if (!session.time) return "TBA";
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone,
  }).format(sessionDate(session));
}
