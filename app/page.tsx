import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { DEFAULT_LESSON, PERSONA_OPTIONS } from "@/content";

export default function Lobby() {
  return (
    <main className="min-h-dvh bg-canvas px-5 py-5 text-foreground sm:px-8 sm:py-7">
      <div className="mx-auto flex min-h-[calc(100dvh-3.5rem)] max-w-6xl flex-col">
        <p className="text-sm font-medium tracking-tight">Chalk / Assessment</p>

        <div className="grid flex-1 items-center gap-12 py-12 lg:grid-cols-[1fr_0.9fr] lg:gap-20">
          <section className="max-w-xl">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-foreground/65">
              Teaching assessment 01
            </p>
            <h1 className="mt-5 text-5xl font-medium leading-[0.98] tracking-[-0.045em] sm:text-7xl">
              Prove it by
              <br />
              teaching it.
            </h1>
            <p className="mt-7 max-w-md text-base leading-7 text-foreground/68">
              {DEFAULT_LESSON.lobby.summary}
            </p>
          </section>

          <section className="bg-paper p-6 text-paper-ink sm:p-8">
            <div className="flex items-start justify-between gap-6">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-paper-ink/65">
                  Today&rsquo;s lesson
                </p>
                <h2 className="mt-3 text-2xl font-medium tracking-[-0.025em]">
                  {DEFAULT_LESSON.title}
                </h2>
              </div>
              <p className="font-mono text-xs text-paper-ink/65">
                ~{DEFAULT_LESSON.lobby.durationMinutes} min
              </p>
            </div>
            <p className="mt-2 text-sm text-paper-ink/68">
              {DEFAULT_LESSON.subject} · {DEFAULT_LESSON.problems.length} problems
              · Voice session
            </p>

            <Separator className="my-7" />

            <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-paper-ink/65">
              Choose Sam&rsquo;s learning pace
            </p>
            <div className="mt-3">
              {PERSONA_OPTIONS.map((persona) => (
                <Link
                  key={persona.id}
                  href={`/session?persona=${persona.id}`}
                  className="group flex items-center justify-between gap-5 border-b border-paper-line py-4 outline-none transition-colors duration-150 first:border-t hover:text-paper-ink/60 focus-visible:bg-black/[0.05] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-paper-ink/70"
                >
                  <span>
                    <span className="block text-sm font-medium">
                      {persona.name}
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-paper-ink/68">
                      {persona.blurb}
                    </span>
                  </span>
                  <ArrowUpRight className="size-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>
              ))}
            </div>
          </section>
        </div>

        <p className="text-xs text-foreground/60">
          Voice and microphone access are required for the assessment.
        </p>
      </div>
    </main>
  );
}
