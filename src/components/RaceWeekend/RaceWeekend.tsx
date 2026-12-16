import { useEffect, useState } from "react";
import { sessionNames } from "../../api/types";
import type { Race, Session } from "../../api/types";
import CircuitMap from "../CircuitMap/CircuitMap";
import { getCircuit } from "../../data/circuits";
import {
  dayLabel,
  raceStartIso,
  sessionDate,
  timeLabel,
} from "../../utils/race";

function Countdown({ start }: { start: string }) {
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const seconds = Math.max(0, Math.ceil((Date.parse(start) - now) / 1000));
  const days = Math.floor(seconds / 86400);
  const clock = [
    Math.floor(seconds / 3600) % 24,
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");

  return (
    <span className="countdown" role="timer">
      {days > 0 && `${days}d `}
      {clock} to start
    </span>
  );
}

export function RaceHero({
  race,
  finale,
  completed,
  roundLabel,
}: {
  race: Race;
  finale: boolean;
  completed: boolean;
  roundLabel?: string;
}) {
  const { circuitId, circuitName, Location } = race.Circuit;
  const circuit = getCircuit(circuitId);
  const start = raceStartIso(race);
  const archive = Number(race.season) < new Date().getFullYear();
  const gp = / Grand Prix$/.test(race.raceName);

  return (
    <section aria-label="Featured race">
      <div className="fc-poster">
        <div className="fc-race-name">
          <div className="fc-roundline">
            Round {race.round} <span />{" "}
            {roundLabel ??
              (completed
                ? "Last race"
                : finale
                  ? "Season finale"
                  : `Season ${race.season}`)}
          </div>
          <h1>
            {gp ? (
              <>
                {race.raceName.slice(0, -11)}
                <br />
                Grand Prix
              </>
            ) : (
              race.raceName
            )}
          </h1>
          <p>{dayLabel(race, true, circuit ? circuit.timeZone : "UTC")}</p>
        </div>
        <figure className="fc-drawing">
          {circuit ? (
            <CircuitMap
              path={circuit.path}
              label={`${archive ? "Modern layout" : "Outline"} of ${circuitName}`}
            />
          ) : (
            <p>
              {Location.locality}, {Location.country}
            </p>
          )}
          <figcaption>
            <b>{circuitName}</b>
            {circuit && (
              <span>
                {archive && "Modern layout · "}
                {circuit.lengthKm} km
              </span>
            )}
          </figcaption>
        </figure>
      </div>
      <div className="fc-times">
        <span>Lights out</span>
        <strong>
          {timeLabel(race)}{" "}
          <small>
            Your time
            {start &&
              dayLabel(race) !==
                dayLabel(race, false, circuit ? circuit.timeZone : "UTC") &&
              ` · ${dayLabel(race)}`}
          </small>
        </strong>
        <strong>
          {timeLabel(race, circuit ? circuit.timeZone : "UTC")}{" "}
          <small>{circuit ? Location.locality : "UTC"}</small>
        </strong>
        {!completed && start && <Countdown start={start} />}
      </div>
    </section>
  );
}

export function WeekendSchedule({ race }: { race: Race }) {
  const sessions: { name: string; session: Session }[] = [];
  for (const key of Object.keys(
    sessionNames,
  ) as (keyof typeof sessionNames)[]) {
    const session = race[key];
    if (session) sessions.push({ name: sessionNames[key], session });
  }
  sessions.push({ name: "Grand Prix", session: race });
  sessions.sort(
    (a, b) =>
      sessionDate(a.session).getTime() - sessionDate(b.session).getTime(),
  );
  const groups = new Map<string, typeof sessions>();
  for (const entry of sessions) {
    const day = dayLabel(entry.session);
    if (!groups.has(day)) groups.set(day, []);
    groups.get(day)!.push(entry);
  }
  return (
    <aside aria-label="Weekend schedule">
      <div className="fc-heading">
        <h2>Weekend schedule</h2>
        <span className="fc-round">Your time</span>
      </div>
      {Array.from(groups, ([day, entries]) => (
        <section key={day}>
          <h3>{day}</h3>
          {entries.map(({ name, session }) => (
            <p
              key={name + session.date + session.time}
              className={name === "Grand Prix" ? "fc-raceline" : undefined}
            >
              {name}
              <time dateTime={raceStartIso(session) ?? session.date}>
                {timeLabel(session)}
              </time>
            </p>
          ))}
        </section>
      ))}
    </aside>
  );
}
