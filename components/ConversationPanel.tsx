import type { Ref, UIEventHandler } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { TranscriptEntry } from "@/lib/live/useLiveSession";

interface Props {
  transcript: TranscriptEntry[];
  connected: boolean;
  error: string | null;
  viewportRef: Ref<HTMLDivElement>;
  onViewportScroll: UIEventHandler<HTMLDivElement>;
}

export function ConversationPanel({
  transcript,
  connected,
  error,
  viewportRef,
  onViewportScroll,
}: Props) {
  return (
    <section className="flex min-h-0 flex-col overflow-hidden rounded-sm border border-white/8 bg-rail">
      <div className="border-b border-white/8 px-4 py-3">
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-foreground/60">
          Conversation
        </p>
      </div>

      <ScrollArea
        viewportRef={viewportRef}
        onViewportScroll={onViewportScroll}
        className="min-h-0 flex-1"
      >
        <div aria-live="polite" className="px-4 py-5">
          {transcript.length === 0 ? (
            <p className="max-w-[15rem] text-sm leading-6 text-foreground/65">
              {connected
                ? "Sam is joining the conversation."
                : "Start when you are ready. Your conversation will appear here."}
            </p>
          ) : (
            <div className="space-y-6">
              {transcript.map((entry, index) => (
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

      {error && (
        <div className="mx-4 mb-4 border-l-2 border-destructive px-3 py-1 text-sm text-foreground/70">
          {error}
        </div>
      )}
    </section>
  );
}
