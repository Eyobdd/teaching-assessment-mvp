import { LogOut, Mic, MicOff, PhoneOff, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { LiveActivity } from "@/lib/live/useLiveSession";

interface Props {
  activity: LiveActivity;
  connected: boolean;
  muted: boolean;
  assessing: boolean;
  wrapUp: boolean;
  sessionStarted: boolean;
  sessionFinished: boolean;
  endLabel: string;
  onStart: () => void;
  onToggleMute: () => void;
  onEnd: () => void;
}

export function VoiceControlBar({
  activity,
  connected,
  muted,
  assessing,
  wrapUp,
  sessionStarted,
  sessionFinished,
  endLabel,
  onStart,
  onToggleMute,
  onEnd,
}: Props) {
  const canStart =
    activity === "ready" ||
    (!sessionStarted && (activity === "ended" || activity === "error"));
  const connection = {
    ready: { label: "Not connected", dot: "bg-white/30" },
    connecting: { label: "Connecting…", dot: "animate-pulse bg-signal" },
    listening: { label: "Connected", dot: "bg-signal" },
    thinking: { label: "Connected", dot: "bg-signal" },
    speaking: { label: "Connected", dot: "bg-signal" },
    ended: { label: "Disconnected", dot: "bg-white/30" },
    error: { label: "Connection unavailable", dot: "bg-destructive" },
  }[activity];

  return (
    <div className="flex w-full flex-col gap-3">
      <div className="flex items-center gap-2">
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                size="icon"
                disabled={!connected}
                onClick={onToggleMute}
                className="size-10 shrink-0 rounded-full bg-white/8 text-foreground hover:bg-white/12 hover:text-foreground disabled:opacity-40"
              />
            }
          >
            {muted ? <MicOff className="size-4" /> : <Mic className="size-4" />}
            <span className="sr-only">{muted ? "Unmute" : "Mute"}</span>
          </TooltipTrigger>
          <TooltipContent>
            {muted ? "Unmute microphone" : "Mute microphone"}
          </TooltipContent>
        </Tooltip>

        <div
          aria-live="polite"
          className="flex h-10 min-w-0 flex-1 items-center gap-2 px-1"
        >
          <span className={`size-1.5 shrink-0 rounded-full ${connection.dot}`} />
          <span className="truncate text-xs text-foreground/65">
            {connection.label}
            {sessionFinished ? " · score ready" : ""}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {canStart ? (
          <Button
            size="lg"
            onClick={onStart}
            className="h-11 rounded-xl px-3 text-sm"
          >
            <Play className="size-4" />
            {activity === "error" ? "Try again" : "Start lesson"}
          </Button>
        ) : (
          <div className="flex h-11 items-center justify-center rounded-xl bg-white/8 px-3 text-sm text-foreground/70">
            {sessionFinished
              ? "Lesson complete"
              : activity === "connecting"
                ? "Connecting…"
                : "In session"}
          </div>
        )}

        <Button
          variant={
            wrapUp || sessionFinished
              ? "default"
              : sessionStarted
                ? "destructive"
                : "secondary"
          }
          size="lg"
          onClick={onEnd}
          disabled={assessing}
          className="h-11 rounded-xl px-3 text-sm"
        >
          {sessionStarted ? (
            <PhoneOff className="size-4" />
          ) : (
            <LogOut className="size-4" />
          )}
          <span className="truncate">{endLabel}</span>
        </Button>
      </div>
    </div>
  );
}
