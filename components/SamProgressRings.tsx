import { UserRound } from "lucide-react";

interface Props {
  questionProgress: number;
  conceptualProgress: number;
  speaking: boolean;
}

/** Compact activity-style badge: one circular mark, two overlapping progress rings. */
const VIEWBOX_SIZE = 108;
const CENTER = VIEWBOX_SIZE / 2;
const OUTER_RADIUS = 40;
const INNER_RADIUS = 29;
const STROKE = 9;

function clamp(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function Ring({
  value,
  radius,
  trackClass,
  fillClass,
}: {
  value: number;
  radius: number;
  trackClass: string;
  fillClass: string;
}) {
  const circumference = 2 * Math.PI * radius;
  const progress = clamp(value);
  return (
    <g>
      <circle
        cx={CENTER}
        cy={CENTER}
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth={STROKE}
        className={trackClass}
      />
      {progress > 0 ? (
        <circle
          cx={CENTER}
          cy={CENTER}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - progress)}
          className={`origin-center -rotate-90 transition-[stroke-dashoffset] duration-500 ease-out motion-reduce:transition-none ${fillClass}`}
        />
      ) : null}
    </g>
  );
}

export function SamProgressRings({
  questionProgress,
  conceptualProgress,
  speaking,
}: Props) {
  const questionPercent = Math.round(clamp(questionProgress) * 100);
  const conceptualPercent = Math.round(clamp(conceptualProgress) * 100);

  return (
    <div
      className="relative flex size-28 items-center justify-center"
      role="group"
      aria-label="Sam's lesson progress"
    >
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${VIEWBOX_SIZE} ${VIEWBOX_SIZE}`}
        className="absolute inset-0 size-full overflow-visible"
      >
        <Ring
          value={questionProgress}
          radius={OUTER_RADIUS}
          trackClass="text-white/14"
          fillClass="text-progress-question"
        />
        <Ring
          value={conceptualProgress}
          radius={INNER_RADIUS}
          trackClass="text-white/12"
          fillClass="text-progress-concept"
        />
      </svg>

      <div
        className={`relative z-10 flex size-12 items-center justify-center rounded-full bg-sam-surface transition-transform duration-150 motion-reduce:transition-none ${
          speaking ? "scale-105" : "scale-100"
        }`}
      >
        <UserRound
          className={`size-5 transition-colors duration-150 ${
            speaking ? "text-signal" : "text-foreground/80"
          }`}
        />
      </div>

      <span className="sr-only">
        <span
          role="progressbar"
          aria-label="Worksheet progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={questionPercent}
        />
        <span
          role="progressbar"
          aria-label="Conceptual understanding"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={conceptualPercent}
        />
      </span>
      <span aria-live="polite" className="sr-only">
        Worksheet {questionPercent} percent. Conceptual understanding{" "}
        {conceptualPercent} percent.
      </span>
    </div>
  );
}
