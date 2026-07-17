import { SamProgressRings } from "./SamProgressRings";

interface Props {
  speaking: boolean;
  activityLabel: string;
  activityDotClass: string;
  personaLabel: string;
  questionProgress: number;
  conceptualProgress: number;
}

export function SamPresence({
  speaking,
  activityLabel,
  activityDotClass,
  personaLabel,
  questionProgress,
  conceptualProgress,
}: Props) {
  return (
    <section className="relative flex aspect-[5/4] max-h-56 min-h-44 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-sam-surface">
      <div className="relative flex items-center justify-center pb-10 pt-2">
        <SamProgressRings
          speaking={speaking}
          questionProgress={questionProgress}
          conceptualProgress={conceptualProgress}
        />
      </div>

      <div className="absolute inset-x-0 bottom-0 z-10 flex items-end justify-between gap-3 p-3">
        <div>
          <p className="text-sm font-medium">Sam</p>
          <p className="mt-0.5 text-[11px] text-foreground/60">
            {personaLabel.replace(/^Sam · /, "")}
          </p>
        </div>
        <p
          aria-live="polite"
          className="flex items-center gap-1.5 rounded-full bg-black/25 px-2 py-1 text-[11px] text-foreground/75"
        >
          <span className={`size-1.5 rounded-full ${activityDotClass}`} />
          {activityLabel}
        </p>
      </div>
    </section>
  );
}
