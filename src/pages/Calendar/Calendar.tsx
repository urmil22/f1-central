import { useCallback } from "react";
import { Link, useParams } from "react-router";
import SeasonPicker from "../../components/SeasonPicker/SeasonPicker";
import { fetchRaceSchedule } from "../../api/f1";
import type { Race } from "../../api/types";
import CircuitMap from "../../components/CircuitMap/CircuitMap";
import { getCircuit } from "../../data/circuits";
import { useAsyncData } from "../../hooks/useAsyncData";
import { useUpcoming } from "../../hooks/useUpcoming";
import { dayLabel, sessionDate, timeLabel } from "../../utils/race";

function SeasonCalendar({ season }: { season: number | "current" }) {
  const fetcher = useCallback(
    (signal: AbortSignal, refresh: boolean) =>
      fetchRaceSchedule(season, signal, refresh),
    [season],
  );

  const { data, isLoading, hasError, reload } = useAsyncData(fetcher);
  const [nextRace] = useUpcoming(data);
  const months = new Map<string, Race[]>();

  for (const race of data ?? []) {
    const month = sessionDate(race).toLocaleDateString("en-GB", {
      month: "long",
      timeZone: race.time ? undefined : "UTC",
    });
    if (!months.has(month)) months.set(month, []);
    months.get(month)!.push(race);
  }

  return (
    <section className="calendar-page">
      <header className="calendar-heading">
        <h1 className="section-title">Season calendar</h1>
        <span>
          {data?.[0]?.season ?? (season === "current" ? "" : season)}
          {data?.length ? ` · ${data.length} rounds · Your time` : ""}
        </span>
        <SeasonPicker season={season} basePath="/calendar" />
      </header>
      {data && data.length > 0 && (
        <Link
          className="compare-link"
          to={`/drivers/progression/${data[0].season}`}
        >
          Compare championship points
        </Link>
      )}
      {isLoading && <p role="status">Loading the race calendar…</p>}
      {hasError && (
        <p role="alert">
          Couldn’t load the calendar.{" "}
          <button onClick={reload}>Retry calendar</button>
        </p>
      )}
      {data?.length === 0 && (
        <p>The calendar hasn’t been published for this season yet.</p>
      )}
      {Array.from(months, ([month, races]) => (
        <section className="calendar-month" key={month}>
          <h2>{month}</h2>
          <ul>
            {races.map((race) => {
              const circuit = getCircuit(race.Circuit.circuitId);
              return (
                <li key={race.round}>
                  <Link
                    className="calendar-race"
                    to={`/calendar/${race.season}/${race.round}`}
                  >
                    <span className="round-number">
                      <small>Round</small>
                      {race.round.padStart(2, "0")}
                    </span>
                    <span className="race-summary">
                      <strong>{race.raceName}</strong>
                      <small>{race.Circuit.circuitName}</small>
                    </span>
                    {circuit && <CircuitMap path={circuit.path} />}
                    <span className="calendar-time">
                      <b>{dayLabel(race)}</b>
                      <small>
                        {timeLabel(race)}
                        {race === nextRace && <em> · Next race</em>}
                      </small>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </section>
  );
}

export default function Calendar() {
  const { season } = useParams();
  if (season && !/^\d{4}$/.test(season))
    return (
      <p>
        Season not found. <Link to="/calendar">Current calendar</Link>
      </p>
    );
  return (
    <SeasonCalendar
      key={season ?? "current"}
      season={season ? Number(season) : "current"}
    />
  );
}
