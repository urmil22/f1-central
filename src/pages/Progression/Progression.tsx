import { useCallback, useState } from "react";
import { Link, useOutletContext, useParams } from "react-router";
import { fetchProgression } from "../../api/f1";
import type { RoundPoints } from "../../api/types";
import SeasonPicker from "../../components/SeasonPicker/SeasonPicker";
import { useAsyncData } from "../../hooks/useAsyncData";
import type { useFavoriteDriver } from "../../hooks/useFavoriteDriver";
import GapChart, { formatGap } from "./GapChart";
import "./progression.css";

function DriverComparison({ history }: { history: RoundPoints[] }) {
  const { favoriteId } =
    useOutletContext<ReturnType<typeof useFavoriteDriver>>();

  // Use the most recent championship order first, retaining earlier entrants.
  const drivers = new Map<string, string>();
  for (const { standings } of [...history].reverse()) {
    for (const driver of standings) {
      if (!drivers.has(driver.id)) drivers.set(driver.id, driver.name);
    }
  }
  const [selection, setSelection] = useState(() => {
    const first =
      favoriteId && drivers.has(favoriteId)
        ? favoriteId
        : drivers.keys().next().value;
    return { first, second: [...drivers.keys()].find((id) => id !== first) };
  });

  const { first, second } = selection;

  if (!first || !second)
    return (
      <p>Two drivers with published standings are needed for a comparison.</p>
    );

  const driver = drivers.get(first)!;
  const rival = drivers.get(second)!;
  const rounds = history.map(({ race, standings }) => {
    const a = standings.find((row) => row.id === first)?.points;
    const b = standings.find((row) => row.id === second)?.points;
    return {
      race,
      first: a,
      second: b,
      gap: a === undefined || b === undefined ? null : a - b,
    };
  });

  return (
    <>
      <div className="compare-controls">
        {(["first", "second"] as const).map((side) => (
          <label key={side}>
            {side === "first" ? "Driver" : "Compare with"}
            <select
              value={selection[side]}
              onChange={(event) => {
                const id = event.target.value;
                const other = side === "first" ? "second" : "first";
                setSelection({
                  ...selection,
                  [side]: id,
                  [other]:
                    id === selection[other]
                      ? selection[side]
                      : selection[other],
                });
              }}
            >
              {[...drivers].map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <GapChart rounds={rounds} driver={driver} rival={rival} />
      <h2>Round standings</h2>
      <table
        className="points-rounds"
        aria-label="Championship points after each round"
      >
        <thead>
          <tr>
            <th scope="col">Race</th>
            <th scope="col">{driver}</th>
            <th scope="col">{rival}</th>
            <th scope="col">Gap</th>
          </tr>
        </thead>
        <tbody>
          {rounds.map(({ race, first, second, gap }) => (
            <tr key={race.round}>
              <td>
                <Link to={`/calendar/${race.season}/${race.round}`}>
                  R{race.round} · {race.raceName}
                </Link>
              </td>
              <td>{first ?? "—"}</td>
              <td>{second ?? "—"}</td>
              <td>{gap === null ? "—" : formatGap(gap)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {rounds.some((row) => row.gap === null) && (
        <p className="gap-note">
          A dash means the standings omit a driver or the round has no published
          standings.
        </p>
      )}
    </>
  );
}

function SeasonProgression({ season }: { season: number | "current" }) {
  const [progress, setProgress] = useState({ completed: 0, total: 0 });

  const fetcher = useCallback(
    (signal: AbortSignal) =>
      fetchProgression(season, signal, (completed, total) =>
        setProgress({ completed, total }),
      ),
    [season],
  );
  const { data, hasError, isLoading, reload } = useAsyncData(fetcher);

  return (
    <section className="progression-page">
      <header className="calendar-heading">
        <h1 className="section-title">Championship progression</h1>
        <SeasonPicker season={season} basePath="/drivers/progression" />
      </header>
      <Link
        className="compare-link"
        to={season === "current" ? "/calendar" : `/calendar/${season}`}
      >
        Season calendar
      </Link>
      {isLoading && (
        <p role="status">
          Loading round standings
          {progress.total
            ? ` · ${progress.completed} of ${progress.total}`
            : "…"}{" "}
        </p>
      )}
      {hasError && (
        <p role="alert">
          Couldn’t load the round standings.{" "}
          <button onClick={reload}>Retry standings</button>
        </p>
      )}
      {data &&
        (data.some((row) => row.standings.length) ? (
          <DriverComparison history={data} />
        ) : (
          <p>No round standings have been published for this season yet.</p>
        ))}
    </section>
  );
}

export default function Progression() {
  const { season } = useParams();

  if (season && !/^\d{4}$/.test(season))
    return (
      <p>
        Season not found.{" "}
        <Link to="/drivers/progression">Current championship</Link>
      </p>
    );
  return (
    <SeasonProgression
      key={season ?? "current"}
      season={season ? Number(season) : "current"}
    />
  );
}
