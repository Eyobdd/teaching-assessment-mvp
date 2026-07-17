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
  onStart,
  onToggleMute,
  onEnd,
}: Props) {
  const canStart =
    activity === "ready" || activity === "ended" || activity === "error";

  return (
    <div className="pointer-events-auto flex max-w-[calc(100vw-2rem)] items-center gap-1.5 rounded-full border border-white/12 bg-[#151514] p-1.5 text-foreground">
      {canStart ? (
        <Button
          size="lg"
          onClick={onStart}
          className="rounded-full px-4"
        >
          <Play />
          {activity === "error" ? "Try again" : "Start lesson"}
        </Button>
      ) : (
        <div className="flex h-9 items-center gap-2 px-3">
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
        </div>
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
              size={wrapUp ? "lg" : "icon-lg"}
              onClick={onEnd}
              disabled={assessing}
              className="rounded-full"
            />
          }
        >
          <PhoneOff />
          {wrapUp && (
            <span>{assessing ? "Scoring…" : "View feedback"}</span>
          )}
          <span className="sr-only">
            {assessing ? "Scoring session" : "End session"}
          </span>
        </TooltipTrigger>
        <TooltipContent>
          {assessing ? "Scoring session" : "End session"}
        </TooltipContent>
      </Tooltip>
    </div>
  );
}
