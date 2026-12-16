import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import type { Race } from "../../api/types";

export type ComparisonRound = {
  race: Race;
  first?: number;
  second?: number;
  gap: number | null;
};

const signedPoints = new Intl.NumberFormat("en", {
  signDisplay: "exceptZero",
  maximumFractionDigits: 6,
});

export const formatGap = (value: number) => signedPoints.format(value);

export default function GapChart({
  rounds,
  driver,
  rival,
}: {
  rounds: ComparisonRound[];
  driver: string;
  rival: string;
}) {
  const figure = useRef<HTMLElement>(null);
  const [width, setWidth] = useState(700);
  const gaps = rounds.flatMap(({ gap }) => (gap === null ? [] : [gap]));
  const hasPoints = gaps.length > 0;
  useEffect(() => {
    if (!figure.current) return;
    const observer = new ResizeObserver(([entry]) =>
      setWidth(Math.max(160, entry.contentRect.width)),
    );
    observer.observe(figure.current);
    return () => observer.disconnect();
  }, [hasPoints]);

  if (!hasPoints)
    return <p>These drivers have no shared published round standings.</p>;
  const low = Math.min(0, ...gaps);
  const high = Math.max(0, ...gaps);
  const left = 49,
    right = width - 22,
    top = 18,
    bottom = 180;
  const firstRound = Number(rounds[0].race.round);

  const lastRound = Number(rounds[rounds.length - 1].race.round);

  const x = (round: string) =>
    firstRound === lastRound
      ? (left + right) / 2
      : left +
        ((Number(round) - firstRound) / (lastRound - firstRound)) *
          (right - left);

  const y = (value: number) =>
    high === low
      ? (bottom + top) / 2
      : bottom - ((value - low) / (high - low)) * (bottom - top);

  const ticks = [...new Set([low, 0, high])];

  const labelEvery = Math.max(
    1,
    Math.ceil(rounds.length / (width < 480 ? 5 : 10)),
  );

  const path = rounds
    .map(({ race, gap }, i) =>
      gap === null
        ? ""
        : `${i === 0 || rounds[i - 1].gap === null ? "M" : "L"}${x(race.round)},${y(gap)}`,
    )
    .join(" ");

  return (
    <figure ref={figure} className="gap-figure">
      <figcaption>
        <strong>Points gap by round</strong>
        <small>
          Positive values favor {driver}. Negative values favor {rival}.
        </small>
      </figcaption>
      <svg
        width="100%"
        height="218"
        viewBox={`0 0 ${width} 218`}
        aria-label={`Championship points gap for ${driver} versus ${rival}. Each point links to its race.`}
      >
        {ticks.map((value) => (
          <g key={value}>
            <line
              x1={left}
              x2={right}
              y1={y(value)}
              y2={y(value)}
              className={value === 0 ? "zero-line" : "grid-line"}
            />
            <text x={left - 7} y={y(value) + 4} textAnchor="end">
              {formatGap(value)}
            </text>
          </g>
        ))}
        <path
          d={path}
          fill="none"
          stroke="var(--signal)"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {rounds.map(({ race, gap }, i) => (
          <g key={race.round}>
            {gap !== null && (
              <Link
                to={`/calendar/${race.season}/${race.round}`}
                aria-label={`${race.raceName}, gap ${formatGap(gap)} points. Open race weekend.`}
              >
                <title>
                  {race.raceName} · {formatGap(gap)} pts
                </title>
                <circle
                  cx={x(race.round)}
                  cy={y(gap)}
                  r="7"
                  fill="transparent"
                />
                <circle
                  cx={x(race.round)}
                  cy={y(gap)}
                  r="3.5"
                  fill="var(--paper)"
                />
              </Link>
            )}
            {((i % labelEvery === 0 &&
              i < rounds.length - Math.max(1, labelEvery / 2)) ||
              i === rounds.length - 1) && (
              <text x={x(race.round)} y={bottom + 25} textAnchor="middle">
                R{race.round}
              </text>
            )}
          </g>
        ))}
      </svg>
    </figure>
  );
}
