import { useNavigate } from "react-router";
import { fetchSeasons } from "../../api/f1";
import { useAsyncData } from "../../hooks/useAsyncData";

type Props = { season: number | "current"; basePath: string };

export default function SeasonPicker({ season, basePath }: Props) {
  const navigate = useNavigate();

  const { data, hasError, reload } = useAsyncData(fetchSeasons);
  const years = data ?? [];

  return (
    <div className="season-picker">
      <label>
        Season
        <select
          value={season}
          onChange={(event) => {
            const value = event.target.value;
            navigate(value === "current" ? basePath : `${basePath}/${value}`);
          }}
        >
          <option value="current">Current season</option>
          {season !== "current" && !years.includes(season) && (
            <option value={season}>{season}</option>
          )}
          {years.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </select>
      </label>
      {hasError && (
        <span role="alert">
          Couldn’t load season list.{" "}
          <button onClick={reload}>Retry seasons</button>
        </span>
      )}
    </div>
  );
}
