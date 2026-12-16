import { DEFAULT_TEAM_COLOR, F1_TEAM_COLORS } from "../constants";
import { raceCutoff } from "../utils/race";
import { sessionNames } from "./types";
import type {
  Classification,
  PointsStanding,
  RoundPoints,
  RaceResult,
  Race,
  Session,
  Standing,
  Standings,
} from "./types";

const baseUrl = (
  import.meta.env.VITE_F1_API_URL ?? "https://api.jolpi.ca/ergast/f1"
).replace(/\/$/, "");

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Unexpected F1 API object");
  }
  return value as Record<string, unknown>;
}

function list(value: unknown): unknown[] {
  if (!Array.isArray(value)) throw new Error("Unexpected F1 API list");
  return value;
}

function field(row: Record<string, unknown>, key: string): string {
  const value = row[key];
  if (typeof value !== "string" || !value.trim())
    throw new Error(`Missing F1 API field: ${key}`);
  return value;
}

async function fetchTable(path: string, key: string, signal: AbortSignal) {
  const response = await fetch(baseUrl + path, { signal });
  if (!response.ok)
    throw new Error(`F1 API request failed (${response.status})`);
  const body = record(await response.json());
  return record(record(body.MRData)[key]);
}

type Championship = "DriverStandings" | "ConstructorStandings";

function parseStanding(value: unknown, championship: Championship): Standing {
  const row = record(value);
  const totals = {
    position: field(row, "position"),
    wins: field(row, "wins"),
    points: field(row, "points"),
  };
  if (championship === "ConstructorStandings") {
    const team = record(row.Constructor);
    const id = field(team, "constructorId");
    return {
      ...totals,
      id,
      name: field(team, "name"),
      color: F1_TEAM_COLORS[id] ?? DEFAULT_TEAM_COLOR,
    };
  }

  const driver = record(row.Driver);
  const teams = row.Constructors === undefined ? [] : list(row.Constructors);
  const team = teams.length ? record(teams[0]) : undefined;
  return {
    ...totals,
    id: field(driver, "driverId"),
    name: [field(driver, "givenName"), field(driver, "familyName")].join(" "),
    team: team ? field(team, "name") : undefined,
    color:
      (team && F1_TEAM_COLORS[field(team, "constructorId")]) ??
      DEFAULT_TEAM_COLOR,
  };
}

function standingsFetcher(championship: Championship) {
  let cache: { data: Standings; expires: number } | undefined;
  return async (signal: AbortSignal, refresh = false): Promise<Standings> => {
    if (!refresh && cache && cache.expires > Date.now()) return cache.data;
    const table = await fetchTable(
      `/current/${championship.toLowerCase()}.json?limit=100`,
      "StandingsTable",
      signal,
    );
    const lists = list(table.StandingsLists);
    const standings = lists.length ? record(lists[0]) : undefined;
    const data = {
      season: field(standings ?? table, "season"),
      round: standings ? field(standings, "round") : undefined,
      rows: standings
        ? list(standings[championship]).map((row) =>
            parseStanding(row, championship),
          )
        : [],
    };
    if (!signal.aborted) cache = { data, expires: Date.now() + 5 * 60_000 };
    return data;
  };
}

export const fetchDriverStandings = standingsFetcher("DriverStandings");
export const fetchConstructorStandings = standingsFetcher(
  "ConstructorStandings",
);

function parseSession(row: Record<string, unknown>): Session {
  const date = field(row, "date");
  const time = row.time == null ? undefined : field(row, "time");
  if (
    !/^\d{4}-\d\d-\d\d$/.test(date) ||
    !Number.isFinite(Date.parse(date)) ||
    (time && !/^([01]\d|2[0-3]):[0-5]\d:[0-5]\dZ?$/.test(time))
  ) {
    throw new Error("Unexpected F1 session date or time");
  }
  return { date, time };
}

const schedules = new Map<
  number | "current",
  { races: Race[]; expires: number }
>();

export async function fetchRaceSchedule(
  season: number | "current",
  signal: AbortSignal,
  refresh = false,
): Promise<Race[]> {
  const cached = schedules.get(season);
  if (!refresh && cached && cached.expires > Date.now()) return cached.races;
  const table = await fetchTable(`/${season}.json`, "RaceTable", signal);
  const races = list(table.Races).map((value) => {
    const row = record(value);
    const circuit = record(row.Circuit);
    const location = record(circuit.Location);
    const race: Race = {
      ...parseSession(row),
      season: field(row, "season"),
      round: field(row, "round"),
      raceName: field(row, "raceName"),
      url:
        typeof row.url === "string" && /^https?:\/\//.test(row.url)
          ? row.url
          : undefined,
      Circuit: {
        circuitId:
          typeof circuit.circuitId === "string" ? circuit.circuitId : undefined,
        circuitName: field(circuit, "circuitName"),
        Location: {
          locality: field(location, "locality"),
          country: field(location, "country"),
        },
      },
    };
    for (const key of Object.keys(
      sessionNames,
    ) as (keyof typeof sessionNames)[]) {
      if (row[key] != null) race[key] = parseSession(record(row[key]));
    }
    return race;
  });
  if (!signal.aborted && races.length) {
    const entry = { races, expires: Date.now() + 5 * 60_000 };
    schedules.set(season, entry);
    schedules.set(Number(races[0].season), entry);
  }
  return races;
}

export const fetchCurrentSchedule = (signal: AbortSignal, refresh = false) =>
  fetchRaceSchedule("current", signal, refresh);

function parseResult(value: unknown): RaceResult {
  const row = record(value);
  const driver = record(row.Driver);
  const team = row.Constructor == null ? undefined : record(row.Constructor);
  return {
    id: field(driver, "driverId"),
    name: [field(driver, "givenName"), field(driver, "familyName")].join(" "),
    team: team && field(team, "name"),
    color:
      (team && F1_TEAM_COLORS[field(team, "constructorId")]) ??
      DEFAULT_TEAM_COLOR,
    position: field(row, "position"),
    positionText: field(row, "positionText"),
    points: field(row, "points"),
    grid: typeof row.grid === "string" ? row.grid : undefined,
    status: typeof row.status === "string" ? row.status : undefined,
    time: row.Time == null ? undefined : field(record(row.Time), "time"),
  };
}

const classifications = new Map<
  string,
  { result: Classification; expires: number }
>();

export async function fetchRaceResults(
  season: number | "current",
  round: number | "last",
  signal: AbortSignal,
  refresh = false,
): Promise<Classification | null> {
  const key = `${season}/${round}`;
  const cached = classifications.get(key);
  if (!refresh && cached && cached.expires > Date.now()) return cached.result;
  const table = await fetchTable(
    `/${key}/results.json?limit=100`,
    "RaceTable",
    signal,
  );
  const races = list(table.Races);
  if (!races.length) return null;
  const race = record(races[0]);
  const result = {
    season: field(race, "season"),
    round: field(race, "round"),
    rows: list(race.Results).map(parseResult),
  };
  if (!result.rows.length) return null;
  if (!signal.aborted) {
    const entry = { result, expires: Date.now() + 5 * 60_000 };
    classifications.set(key, entry);
    classifications.set(`${result.season}/${result.round}`, entry);
  }
  return result;
}

let seasonCache: { years: number[]; expires: number } | undefined;

export async function fetchSeasons(signal: AbortSignal): Promise<number[]> {
  if (seasonCache && seasonCache.expires > Date.now()) return seasonCache.years;
  const table = await fetchTable(
    "/seasons.json?limit=100",
    "SeasonTable",
    signal,
  );
  const years = list(table.Seasons)
    .map((value) => {
      const year = field(record(value), "season");
      if (!/^\d{4}$/.test(year)) throw new Error("Invalid F1 season");
      return Number(year);
    })
    .sort((a, b) => b - a);
  if (!signal.aborted) seasonCache = { years, expires: Date.now() + 3_600_000 };
  return years;
}

const pointsCache = new Map<
  string,
  { standings: PointsStanding[]; expires: number }
>();

async function roundPoints(race: Race, signal: AbortSignal) {
  const key = `${race.season}/${race.round}`;
  const cached = pointsCache.get(key);
  if (cached && cached.expires > Date.now()) return cached.standings;
  const standings: PointsStanding[] = [];
  for (let offset = 0; ; offset += 100) {
    // Pace uncached rounds and pages below the provider's burst limit.
    await new Promise((resolve) => setTimeout(resolve, 500));
    signal.throwIfAborted();
    const table = await fetchTable(
      `/${key}/driverstandings.json?limit=100&offset=${offset}`,
      "StandingsTable",
      signal,
    );
    const lists = list(table.StandingsLists);
    if (!lists.length) break;
    const snapshot = record(lists[0]);
    const rows = list(snapshot.DriverStandings);
    if (
      field(snapshot, "round") !== race.round ||
      field(snapshot, "season") !== race.season
    )
      throw new Error("Standings belong to a different round");
    for (const value of rows) {
      const row = record(value);
      const driver = record(row.Driver);
      const points = Number(field(row, "points"));
      if (!Number.isFinite(points))
        throw new Error("Invalid championship points");
      standings.push({
        id: field(driver, "driverId"),
        name: [field(driver, "givenName"), field(driver, "familyName")].join(
          " ",
        ),
        points,
      });
    }
    if (rows.length < 100) break;
  }
  if (standings.length && !signal.aborted)
    pointsCache.set(key, { standings, expires: Date.now() + 3_600_000 });
  return standings;
}

export async function fetchProgression(
  season: number | "current",
  signal: AbortSignal,
  // eslint-disable-next-line no-unused-vars -- progress callback parameter names
  onRound: (completed: number, total: number) => void,
): Promise<RoundPoints[]> {
  const schedule = await fetchRaceSchedule(season, signal);
  signal.throwIfAborted();
  const rounds = schedule.filter((race) => raceCutoff(race) <= Date.now());
  const history: RoundPoints[] = [];
  onRound(0, rounds.length);
  for (const race of rounds) {
    const standings = await roundPoints(race, signal);
    signal.throwIfAborted();
    history.push({ race, standings });
    onRound(history.length, rounds.length);
  }
  return history;
}
