"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Menu,
  Mic,
  MicOff,
  PhoneOff,
  Play,
  RotateCcw,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { PERSONAS } from "@/content/power-rule";
import { SCORECARD_STORAGE_KEY } from "@/lib/client/storage";
import type { PersonaId } from "@/lib/domain/types";
import { useLiveSession } from "@/lib/live/useLiveSession";
import { LessonWorkspace } from "./Worksheet";

const ACTIVITY_COPY = {
  ready: {
    label: "Ready",
    dot: "bg-white/25",
  },
  connecting: {
    label: "Connecting",
    dot: "animate-pulse bg-signal",
  },
  listening: {
    label: "Listening",
    dot: "bg-signal",
  },
  thinking: {
    label: "Thinking",
    dot: "animate-pulse bg-signal/70",
  },
  speaking: {
    label: "Speaking",
    dot: "animate-pulse bg-signal",
  },
  ended: {
    label: "Ended",
    dot: "bg-white/25",
  },
  error: {
    label: "Unavailable",
    dot: "bg-destructive",
  },
} as const;

function asPersonaId(value: string | null): PersonaId {
  return value === "quick" || value === "struggling" ? value : "average";
}

export function SessionShell() {
  const params = useSearchParams();
  const persona = asPersonaId(params.get("persona"));
  const studentLabel = PERSONAS[persona].displayName;

  const router = useRouter();
  const live = useLiveSession(persona);
  const [assessing, setAssessing] = useState(false);
  const transcriptRef = useRef<HTMLDivElement>(null);
  const keepTranscriptPinnedRef = useRef(true);
  const activity = ACTIVITY_COPY[live.activity];
  const connected =
    live.activity === "listening" ||
    live.activity === "thinking" ||
    live.activity === "speaking";

  async function endSession() {
    live.stop();
    if (live.transcript.length === 0) {
      router.push("/");
      return;
    }
    setAssessing(true);
    try {
      const res = await fetch("/api/assess", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transcript: live.transcript,
          session: live.sessionState,
        }),
      });
      const body = await res.json();
      sessionStorage.setItem(
        SCORECARD_STORAGE_KEY,
        JSON.stringify(res.ok ? { assessment: body } : { error: body.error }),
      );
    } catch (e) {
      sessionStorage.setItem(
        SCORECARD_STORAGE_KEY,
        JSON.stringify({ error: e instanceof Error ? e.message : String(e) }),
      );
    }
    router.push("/scorecard");
  }

  useLayoutEffect(() => {
    const transcript = transcriptRef.current;
    if (!transcript || !keepTranscriptPinnedRef.current) return;
    transcript.scrollTop = transcript.scrollHeight;
  }, [live.transcript]);

  function updateTranscriptPin() {
    const transcript = transcriptRef.current;
    if (!transcript) return;
    const distanceFromBottom =
      transcript.scrollHeight - transcript.scrollTop - transcript.clientHeight;
    keepTranscriptPinnedRef.current = distanceFromBottom < 80;
  }

  return (
    <main className="min-h-dvh overflow-x-hidden bg-canvas text-foreground lg:h-dvh lg:overflow-hidden">
      <div className="grid min-h-dvh gap-3 p-3 lg:h-full lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="relative min-h-[68dvh] min-w-0 overflow-hidden rounded-sm bg-paper text-paper-ink lg:min-h-0">
          <div className="absolute left-3 top-3 z-10">
            <Sheet>
              <SheetTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    className="bg-paper/85 text-paper-ink hover:bg-paper-line"
                  />
                }
              >
                <Menu />
                <span className="sr-only">Open session details</span>
              </SheetTrigger>
              <SheetContent side="left" className="w-[300px] sm:max-w-[300px]">
                <SheetHeader>
                  <SheetTitle>Session details</SheetTitle>
                  <SheetDescription>
                    The controls kept outside your teaching workspace.
                  </SheetDescription>
                </SheetHeader>
                <div className="px-4">
                  <Separator />
                  <dl className="space-y-5 py-6 text-sm">
                    <div>
                      <dt className="text-muted-foreground">Lesson</dt>
                      <dd className="mt-1 font-medium">
                        {live.sessionState.content.title}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Phase</dt>
                      <dd className="mt-1 capitalize">
                        {live.sessionState.phase.replace("_", " ")}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Student</dt>
                      <dd className="mt-1">{studentLabel}</dd>
                    </div>
                  </dl>
                  <Separator />
                  <div className="space-y-2 py-6">
                    <Button
                      variant="ghost"
                      className="w-full justify-start border border-border"
                      onClick={live.restart}
                      disabled={live.activity === "connecting"}
                    >
                      <RotateCcw />
                      Restart lesson
                    </Button>
                    <Link
                      href="/"
                      className={buttonVariants({
                        variant: "ghost",
                        className: "w-full justify-start",
                      })}
                    >
                      Exit to lobby
                    </Link>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>

          <div className="h-full">
            <LessonWorkspace
              session={live.sessionState}
              onContinue={live.continueToWorksheet}
              onAdvanceProblem={live.advanceToNextProblem}
              connected={connected}
            />
          </div>
          <div
            aria-hidden="true"
            data-camera-anchor
            className="pointer-events-none absolute bottom-4 left-4"
          />
        </section>

        <aside className="flex min-h-[560px] min-w-0 flex-col bg-rail lg:min-h-0">
          <div className="flex items-start justify-end px-4 pb-5 pt-4">
            <div className="text-center">
              <div
                className={`relative mx-auto flex size-14 items-center justify-center rounded-full border bg-white/[0.04] text-lg font-medium transition-[border-color,transform] duration-150 ${
                  live.studentSpeaking
                    ? "scale-105 border-signal"
                    : "border-white/12"
                }`}
              >
                S
                <span
                  className={`absolute bottom-0 right-0 size-3 rounded-full border-2 border-rail ${activity.dot}`}
                />
              </div>
              <p className="mt-2 text-sm font-medium">Sam</p>
              <p
                aria-live="polite"
                className="mt-0.5 text-xs text-foreground/65"
              >
                {activity.label}
              </p>
            </div>
          </div>

          <ScrollArea
            viewportRef={transcriptRef}
            onViewportScroll={updateTranscriptPin}
            className="min-h-0 flex-1"
          >
            <div aria-live="polite" className="px-4 pb-6">
              {live.transcript.length === 0 ? (
                <p className="max-w-[15rem] text-sm leading-6 text-foreground/65">
                  {connected
                    ? "Sam is joining the conversation."
                    : "Start when you are ready. Your conversation will appear here."}
                </p>
              ) : (
                <div className="space-y-6">
                  {live.transcript.map((entry, index) => (
                    <div key={index}>
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-foreground/65">
                        {entry.role === "student" ? "Sam" : "You"}
                      </p>
                      <p
                        className={`mt-1.5 text-sm leading-6 ${
                          entry.role === "student"
                            ? "text-foreground/88"
                            : "text-foreground/68"
                        }`}
                      >
                        {entry.text}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </ScrollArea>

          {live.error && (
            <div className="mx-4 mb-3 border-l-2 border-destructive px-3 py-1 text-sm text-foreground/65">
              {live.error}
            </div>
          )}

          <div className="border-t border-white/10 p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs text-foreground/65">
                {live.muted ? "Microphone off" : "Your microphone"}
              </span>
              <div className="flex h-4 items-end gap-0.5" aria-hidden="true">
                {[1, 2, 3, 4, 5].map((bar) => (
                  <span
                    key={bar}
                    className={`w-0.5 transition-colors duration-150 ${
                      !live.muted && live.micLevel >= bar
                        ? "bg-signal"
                        : "bg-white/15"
                    }`}
                    style={{ height: `${3 + bar * 2}px` }}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {live.activity === "ready" ||
              live.activity === "ended" ||
              live.activity === "error" ? (
                <Button className="flex-1" onClick={live.start}>
                  <Play />
                  {live.activity === "error" ? "Try again" : "Start lesson"}
                </Button>
              ) : (
                <Button className="flex-1" disabled>
                  {live.activity === "connecting"
                    ? "Connecting…"
                    : activity.label}
                </Button>
              )}

              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      variant="outline"
                      size="icon"
                      disabled={!connected}
                      onClick={live.toggleMute}
                      className="border-white/15 bg-transparent text-foreground hover:bg-white/8 hover:text-foreground"
                    />
                  }
                >
                  {live.muted ? <MicOff /> : <Mic />}
                  <span className="sr-only">
                    {live.muted ? "Unmute" : "Mute"}
                  </span>
                </TooltipTrigger>
                <TooltipContent>
                  {live.muted ? "Unmute microphone" : "Mute microphone"}
                </TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={endSession}
                      disabled={assessing}
                      className="border-white/15 bg-transparent text-foreground hover:border-destructive/70 hover:bg-destructive/10 hover:text-foreground"
                    />
                  }
                >
                  <PhoneOff />
                  <span className="sr-only">End session</span>
                </TooltipTrigger>
                <TooltipContent>
                  {assessing ? "Scoring session" : "End session"}
                </TooltipContent>
              </Tooltip>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
