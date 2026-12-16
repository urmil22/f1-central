import { useCallback, type ReactNode } from "react";
import { Link } from "react-router";
import { fetchCurrentSchedule, fetchRaceSchedule } from "../../api/f1";
import type { Race } from "../../api/types";
import {
  RaceHero,
  WeekendSchedule,
} from "../../components/RaceWeekend/RaceWeekend";
import Standings from "../../components/Standings/Standings";
import { useUpcoming } from "../../hooks/useUpcoming";
import { useAsyncData } from "../../hooks/useAsyncData";
import { dayLabel, timeLabel } from "../../utils/race";

function Dashboard({
  race,
  remaining = [],
  completed = false,
  notice,
}: {
  race?: Race;
  remaining?: Race[];
  completed?: boolean;
  notice?: ReactNode;
}) {
  return (
    <>
      {race && (
        <RaceHero
          race={race}
          finale={remaining.length === 1}
          completed={completed}
        />
      )}
      <div className="race-links">
        {race && (
          <Link to={`/calendar/${race.season}/${race.round}`}>
            Race weekend
          </Link>
        )}
        <Link to="/results/latest">Latest result</Link>
        <Link to="/calendar">Full season calendar</Link>
      </div>
      {notice}
      <div className="fc-grid">
        <Standings championship="drivers" preview />
        {race && <WeekendSchedule race={race} />}
      </div>
      {remaining.length > 1 && (
        <details className="remaining-races">
          <summary>Upcoming Grands Prix</summary>
          <ul>
            {remaining.slice(1, 4).map((event) => (
              <li key={event.round}>
                <Link to={`/calendar/${event.season}/${event.round}`}>
                  {event.raceName}
                </Link>
                <span>
                  {dayLabel(event)} · {timeLabel(event)} local time
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}

function NextSeason({ year, lastRace }: { year: number; lastRace?: Race }) {
  const fetchNext = useCallback(
    (signal: AbortSignal, refresh: boolean) =>
      fetchRaceSchedule(year, signal, refresh),
    [year],
  );

  const { data, hasError, isLoading, reload } = useAsyncData(fetchNext);
  const upcoming = useUpcoming(data);

  if (upcoming.length)
    return <Dashboard race={upcoming[0]} remaining={upcoming} />;
  const notice = hasError ? (
    <p role="alert">
      Couldn’t load the {year} calendar.{" "}
      <button onClick={reload}>Retry calendar</button>
    </p>
  ) : (
    <p role="status">
      {isLoading
        ? `Loading the ${year} calendar…`
        : `The ${year} calendar has no upcoming races yet.`}
    </p>
  );
  return <Dashboard race={lastRace} completed notice={notice} />;
}

export default function Home() {
  const { data, isLoading, hasError, reload } =
    useAsyncData(fetchCurrentSchedule);
  const upcoming = useUpcoming(data);
  if (hasError)
    return (
      <Dashboard
        notice={
          <p role="alert">
            Couldn’t load the race calendar.{" "}
            <button onClick={reload}>Retry calendar</button>
          </p>
        }
      />
    );

  if (isLoading || !data)
    return (
      <Dashboard notice={<p role="status">Loading the race calendar…</p>} />
    );

  if (!data.length)
    return (
      <Dashboard
        notice={
          <p role="status">
            This season’s calendar hasn’t been published yet.{" "}
            <button onClick={reload}>Refresh calendar</button>
          </p>
        }
      />
    );

  if (upcoming.length)
    return <Dashboard race={upcoming[0]} remaining={upcoming} />;

  const lastRace = data[data.length - 1];
  return <NextSeason year={Number(lastRace.season) + 1} lastRace={lastRace} />;
}
