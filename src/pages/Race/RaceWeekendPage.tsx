import { useCallback } from "react";
import { Link, Navigate, useParams } from "react-router";
import { fetchRaceResults, fetchRaceSchedule } from "../../api/f1";
import type { Race, RaceResult } from "../../api/types";
import {
  RaceHero,
  WeekendSchedule,
} from "../../components/RaceWeekend/RaceWeekend";
import { useAsyncData } from "../../hooks/useAsyncData";
import { useUpcoming } from "../../hooks/useUpcoming";

const fetchLatest = (signal: AbortSignal, refresh: boolean) =>
  fetchRaceResults("current", "last", signal, refresh);

export function LatestResult() {
  const { data, isLoading, hasError, reload } = useAsyncData(fetchLatest);
  if (data)
    return <Navigate replace to={`/calendar/${data.season}/${data.round}`} />;

  return (
    <section className="calendar-page">
      <h1 className="section-title">Latest result</h1>
      {isLoading && <p role="status">Finding the latest race result…</p>}
      {hasError && (
        <p role="alert">
          Couldn’t load the latest result.{" "}
          <button onClick={reload}>Retry results</button>
        </p>
      )}
      {data === null && (
        <p>No race results have been published for this season yet.</p>
      )}
      <Link to="/calendar">Season calendar</Link>
    </section>
  );
}

function Classification({ rows }: { rows: RaceResult[] }) {
  const podium = rows.filter((row) =>
    ["1", "2", "3"].includes(row.positionText),
  );

  return (
    <>
      {podium.length > 0 && (
        <section aria-label="Podium" className="podium">
          {podium.map((row) => (
            <div key={row.id} style={{ borderColor: row.color }}>
              <span>P{row.position}</span>
              <strong>{row.name}</strong>
              <small>{row.team}</small>
            </div>
          ))}
        </section>
      )}
      <table className="result-table" aria-label="Race classification">
        <thead>
          <tr>
            <th scope="col">Finish</th>
            <th scope="col">Driver / Team</th>
            <th scope="col">Grid</th>
            <th scope="col">Pts</th>
            <th className="status-col" scope="col">
              Time / Status
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const status =
              row.time && row.status === "Finished"
                ? row.time
                : (row.status ?? row.time ?? "—");
            return (
              <tr key={row.id}>
                <td>{row.position}</td>
                <td className="fc-driver-cell">
                  <div style={{ borderLeftColor: row.color }}>
                    <strong className="fc-driver-name">{row.name}</strong>
                    <small>{row.team}</small>
                    <small className="mobile-status">{status}</small>
                  </div>
                </td>
                <td>{row.grid === "0" ? "—" : (row.grid ?? "—")}</td>
                <td>{row.points}</td>
                <td className="status-col">{status}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </>
  );
}

function RoundResults({ race, upcoming }: { race: Race; upcoming: boolean }) {
  const fetcher = useCallback(
    (signal: AbortSignal, refresh: boolean) =>
      fetchRaceResults(
        Number(race.season),
        Number(race.round),
        signal,
        refresh,
      ),
    [race.season, race.round],
  );
  const { data, isLoading, hasError, reload } = useAsyncData(fetcher);

  return (
    <>
      {isLoading && <p role="status">Loading results…</p>}
      {hasError && <p role="alert">Couldn’t load the race results.</p>}
      {data && <Classification rows={data.rows} />}
      {data === null && !hasError && (
        <p>
          {upcoming
            ? "Results will appear here after the race."
            : "The classification hasn’t been published yet."}
        </p>
      )}
      <button disabled={isLoading} onClick={reload}>
        {hasError ? "Retry results" : "Refresh results"}
      </button>
    </>
  );
}

function Weekend({ race, finale }: { race: Race; finale: boolean }) {
  const upcoming = useUpcoming([race]).length > 0;

  return (
    <>
      <RaceHero
        race={race}
        completed={!upcoming}
        finale={finale}
        roundLabel={`Season ${race.season}`}
      />
      <div className="fc-grid weekend-grid">
        <section aria-label="Race results">
          <h2>Race results</h2>
          <RoundResults
            key={upcoming ? "scheduled" : "started"}
            race={race}
            upcoming={upcoming}
          />
        </section>
        <WeekendSchedule race={race} />
      </div>
    </>
  );
}

function RoundPage({ year, round }: { year: number; round: string }) {
  const fetcher = useCallback(
    (signal: AbortSignal, refresh: boolean) =>
      fetchRaceSchedule(year, signal, refresh),
    [year],
  );
  const { data, isLoading, hasError, reload } = useAsyncData(fetcher);
  const race = data?.find((entry) => entry.round === round);

  return (
    <div className="round-page">
      <Link className="back-calendar" to={`/calendar/${year}`}>
        {year} season calendar
      </Link>
      {isLoading && <p role="status">Loading race weekend…</p>}
      {hasError && (
        <p role="alert">
          Couldn’t load the race weekend.{" "}
          <button onClick={reload}>Retry weekend</button>
        </p>
      )}
      {data && !race && (
        <p>
          Round {round} isn’t on the {year} calendar.
        </p>
      )}
      {race && (
        <Weekend race={race} finale={race === data?.[data.length - 1]} />
      )}
    </div>
  );
}

export function RaceWeekendPage() {
  const { season = "", round = "" } = useParams();
  if (!/^\d{4}$/.test(season) || !/^[1-9]\d*$/.test(round))
    return (
      <p>
        Race weekend not found. <Link to="/calendar">Season calendar</Link>
      </p>
    );
  return (
    <RoundPage key={season + "/" + round} year={Number(season)} round={round} />
  );
}
