import { UserRound } from "lucide-react";

interface Props {
  questionProgress: number;
  conceptualProgress: number;
  speaking: boolean;
}

const VIEWBOX_SIZE = 96;
const CENTER = VIEWBOX_SIZE / 2;
/** One shared ring radius — buffer track + both progress colors live here. */
const RING_RADIUS = 36;
const STROKE = 5;

function clamp(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function ProgressArc({
  value,
  className,
}: {
  value: number;
  className: string;
}) {
  const progress = clamp(value);
  if (progress <= 0) return null;

  const circumference = 2 * Math.PI * RING_RADIUS;
  return (
    <circle
      cx={CENTER}
      cy={CENTER}
      r={RING_RADIUS}
      fill="none"
      stroke="currentColor"
      strokeWidth={STROKE}
      strokeLinecap="round"
      strokeDasharray={circumference}
      strokeDashoffset={circumference * (1 - progress)}
      className={`origin-center -rotate-90 transition-[stroke-dashoffset] duration-500 ease-out motion-reduce:transition-none ${className}`}
    />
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
      {/* Soft pulsing shadow behind the avatar — not a progress ring. */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute size-24 rounded-full bg-[radial-gradient(circle,rgba(200,216,182,0.34)_0%,rgba(200,216,182,0.12)_42%,transparent_70%)] ${
          speaking
            ? "sam-halo-pulse-strong"
            : "sam-halo-pulse"
        } motion-reduce:animate-none motion-reduce:opacity-40`}
      />

      <svg
        aria-hidden="true"
        viewBox={`0 0 ${VIEWBOX_SIZE} ${VIEWBOX_SIZE}`}
        className="absolute inset-0 size-full"
      >
        {/* Layer A: light buffer track — the only empty ring. */}
        <circle
          cx={CENTER}
          cy={CENTER}
          r={RING_RADIUS}
          fill="none"
          stroke="currentColor"
          strokeWidth={STROKE}
          className="text-white/28"
        />
        {/* Layer B: brighter worksheet progress on the same path. */}
        <ProgressArc
          value={questionProgress}
          className="text-progress-question"
        />
        {/* Layer C: darker conceptual progress on the same path. */}
        <ProgressArc
          value={conceptualProgress}
          className="text-progress-concept"
        />
      </svg>

      {/* One avatar disc — no border that reads as another ring. */}
      <div
        className={`relative z-10 flex size-16 items-center justify-center rounded-full bg-[#323230] transition-transform duration-150 motion-reduce:transition-none ${
          speaking ? "scale-105" : "scale-100"
        }`}
      >
        <UserRound
          className={`size-7 transition-colors duration-150 ${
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
