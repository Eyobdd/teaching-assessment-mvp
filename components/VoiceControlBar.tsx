import { Mic, MicOff, PhoneOff, Play } from "lucide-react";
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
  endLabel,
  onStart,
  onToggleMute,
  onEnd,
}: Props) {
  const canStart =
    activity === "ready" || activity === "ended" || activity === "error";

  return (
    <div className="pointer-events-auto flex h-14 w-full items-center justify-between gap-2 rounded-[1.75rem] bg-control-surface px-2.5 text-foreground shadow-[0_12px_35px_rgba(0,0,0,0.28)] sm:w-[clamp(30rem,65%,40rem)] sm:px-3">
      <div className="hidden min-w-0 flex-1 items-center gap-2 px-2 sm:flex">
        {canStart ? (
          <span className="truncate text-sm text-foreground/65">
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
          <span className="hidden text-xs text-foreground/65 sm:inline">
            {activity === "connecting" ? "Connecting…" : activityLabel}
          </span>
          </>
        )}
      </div>

      <div className="ml-auto flex items-center gap-1">
        {canStart && (
          <Button size="lg" onClick={onStart} className="rounded-full px-4">
            <Play />
            {activity === "error" ? "Try again" : "Start lesson"}
          </Button>
        )}

        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                size="icon-lg"
                disabled={!connected}
                onClick={onToggleMute}
                className="rounded-full text-foreground hover:bg-white/10 hover:text-foreground"
              />
            }
          >
            {muted ? <MicOff /> : <Mic />}
            <span className="sr-only">{muted ? "Unmute" : "Mute"}</span>
          </TooltipTrigger>
          <TooltipContent>
            {muted ? "Unmute microphone" : "Mute microphone"}
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant={wrapUp ? "default" : "destructive"}
                size="lg"
                onClick={onEnd}
                disabled={assessing}
                className="rounded-full px-3 sm:px-4"
              />
            }
          >
            <PhoneOff />
            <span>{endLabel}</span>
          </TooltipTrigger>
          <TooltipContent>{endLabel}</TooltipContent>
        </Tooltip>
      </div>
    </div>
  );
}
