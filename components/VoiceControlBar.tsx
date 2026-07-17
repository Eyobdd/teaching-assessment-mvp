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
  activityLabel: string;
  connected: boolean;
  muted: boolean;
  micLevel: number;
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
  activityLabel,
  connected,
  muted,
  micLevel,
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

        <div className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-full bg-white/8 px-3">
          {sessionFinished ? (
            <span
              aria-live="polite"
              className="truncate text-xs font-medium text-foreground/75"
            >
              Score ready
            </span>
          ) : canStart ? (
            <span className="truncate text-xs text-foreground/65">
              Ready when you are
            </span>
          ) : (
            <>
              <div className="flex h-4 items-end gap-0.5" aria-hidden="true">
                {[1, 2, 3, 4, 5].map((bar) => (
                  <span
                    key={bar}
                    className={`w-0.5 transition-colors duration-150 ${
                      !muted && micLevel >= bar ? "bg-signal" : "bg-white/18"
                    }`}
                    style={{ height: `${3 + bar * 2}px` }}
                  />
                ))}
              </div>
              <span className="truncate text-xs text-foreground/65">
                {activity === "connecting" ? "Connecting…" : activityLabel}
              </span>
            </>
          )}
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
