type Props = { path: string; label?: string };

export default function CircuitMap({ path, label }: Props) {
  return (
    <svg
      className="circuit-map"
      viewBox="0 0 380 187"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      <path
        d={path}
        fill="none"
        stroke="currentColor"
        strokeWidth="4.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}
