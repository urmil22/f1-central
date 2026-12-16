import { Link, useOutletContext } from "react-router";
import { fetchConstructorStandings, fetchDriverStandings } from "../../api/f1";
import { useAsyncData } from "../../hooks/useAsyncData";
import type { useFavoriteDriver } from "../../hooks/useFavoriteDriver";

type Props = { championship: "drivers" | "constructors"; preview?: boolean };

export default function Standings({ championship, preview = false }: Props) {
  const drivers = championship === "drivers";

  const { favoriteId, saveFavorite } =
    useOutletContext<ReturnType<typeof useFavoriteDriver>>();

  const { data, isLoading, hasError, reload } = useAsyncData(
    drivers ? fetchDriverStandings : fetchConstructorStandings,
  );

  const title = drivers ? "Driver standings" : "Constructor standings";
  const Heading = preview ? "h2" : "h1";
  const allRows = data?.rows ?? [];

  const favorite =
    drivers && favoriteId
      ? allRows.find((row) => row.id === favoriteId)
      : undefined;

  const rows = preview ? allRows.slice(0, 5) : allRows;
  if (preview && favorite && !rows.includes(favorite)) rows.push(favorite);

  return (
    <section className="fc-classification" aria-label={title}>
      <div className="fc-heading">
        <Heading className="section-title">{title}</Heading>
        {data && (
          <span className="fc-round">
            {data.season}
            {data.round && ` · After round ${data.round}`}
          </span>
        )}
      </div>
      {hasError && (
        <p role="alert">
          Couldn’t load the standings.
          {data && " Showing the last successful update."}
        </p>
      )}
      {isLoading && !data && <p role="status">Loading standings…</p>}
      {data && !data.rows.length && (
        <p>Standings haven’t been published for this season yet.</p>
      )}
      {drivers && favoriteId && data && !favorite && data.rows.length > 0 && (
        <p>
          Your favorite driver has no standing this season.{" "}
          <button type="button" onClick={() => saveFavorite(null)}>
            Clear favorite
          </button>
        </p>
      )}
      {rows.length > 0 && (
        <table aria-label={title}>
          <thead>
            <tr>
              <th scope="col">Pos</th>
              <th scope="col">{drivers ? "Driver / Team" : "Constructor"}</th>
              <th scope="col">Wins</th>
              <th scope="col">Pts</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>{row.position.padStart(2, "0")}</td>
                <td className={drivers ? "fc-driver-cell" : undefined}>
                  <div
                    className={drivers ? "entry driver-entry" : "entry"}
                    style={{ borderLeftColor: row.color }}
                  >
                    <div>
                      <strong
                        className={drivers ? "fc-driver-name" : undefined}
                      >
                        {row.name}
                      </strong>
                      {row.team && <small>{row.team}</small>}
                      {drivers && row.id === favoriteId && (
                        <small className="favorite-label">Your favorite</small>
                      )}
                    </div>
                    {drivers && (
                      <button
                        type="button"
                        className="favorite-toggle"
                        aria-label={`Favorite driver: ${row.name}`}
                        aria-pressed={row.id === favoriteId}
                        title={
                          row.id === favoriteId
                            ? `Remove ${row.name} from favorites`
                            : `Choose ${row.name} as your favorite`
                        }
                        onClick={() =>
                          saveFavorite(row.id === favoriteId ? null : row.id)
                        }
                      >
                        <span aria-hidden="true">
                          {row.id === favoriteId ? "★" : "☆"}
                        </span>
                      </button>
                    )}
                  </div>
                </td>
                <td>{row.wins}</td>
                <td>{row.points}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <div className="standings-actions">
        {preview && <Link to="/drivers">All drivers</Link>}
        <button type="button" onClick={reload} disabled={isLoading}>
          {isLoading
            ? "Refreshing…"
            : hasError
              ? "Retry standings"
              : "Refresh standings"}
        </button>
      </div>
    </section>
  );
}
