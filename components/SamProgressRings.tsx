import { UserRound } from "lucide-react";

interface Props {
  questionProgress: number;
  conceptualProgress: number;
  speaking: boolean;
}

interface ProgressCircleProps {
  value: number;
  radius: number;
  className: string;
  strokeWidth: number;
}

const VIEWBOX_SIZE = 120;
const CENTER = VIEWBOX_SIZE / 2;

function clamp(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function ProgressCircle({
  value,
  radius,
  className,
  strokeWidth,
}: ProgressCircleProps) {
  const circumference = 2 * Math.PI * radius;
  return (
    <circle
      cx={CENTER}
      cy={CENTER}
      r={radius}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeDasharray={circumference}
      strokeDashoffset={circumference * (1 - clamp(value))}
      className={`origin-center -rotate-90 transition-[stroke-dashoffset] duration-500 ease-out motion-reduce:transition-none ${className}`}
    />
  );
}

function AccessibleProgress({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <span
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamp(value) * 100)}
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
      className="relative flex size-32 items-center justify-center"
      role="group"
      aria-label="Sam's lesson progress"
    >
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${VIEWBOX_SIZE} ${VIEWBOX_SIZE}`}
        className="absolute inset-0 size-full"
      >
        <circle
          cx={CENTER}
          cy={CENTER}
          r={53}
          fill="none"
          stroke="currentColor"
          strokeWidth={7}
          className="text-white/10"
        />
        <circle
          cx={CENTER}
          cy={CENTER}
          r={43}
          fill="none"
          stroke="currentColor"
          strokeWidth={5}
          className="text-progress-question/15"
        />
        <ProgressCircle
          value={questionProgress}
          radius={43}
          strokeWidth={5}
          className="text-progress-question"
        />
        <circle
          cx={CENTER}
          cy={CENTER}
          r={34}
          fill="none"
          stroke="currentColor"
          strokeWidth={5}
          className="text-progress-concept/20"
        />
        <ProgressCircle
          value={conceptualProgress}
          radius={34}
          strokeWidth={5}
          className="text-progress-concept"
        />
      </svg>

      <div
        className={`flex size-16 items-center justify-center rounded-full border bg-white/[0.04] transition-[border-color,transform] duration-150 motion-reduce:transition-none ${
          speaking ? "scale-105 border-signal" : "border-white/15"
        }`}
      >
        <UserRound className="size-7 text-foreground/75" />
      </div>

      <span className="sr-only">
        <AccessibleProgress label="Worksheet progress" value={questionProgress} />
        <AccessibleProgress
          label="Conceptual understanding"
          value={conceptualProgress}
        />
      </span>
      <span aria-live="polite" className="sr-only">
        Worksheet {questionPercent} percent. Conceptual understanding{" "}
        {conceptualPercent} percent.
      </span>
    </div>
  );
}
