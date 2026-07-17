"use client";

import {
  BookOpen,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  PhoneOff,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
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
import type { SessionState } from "@/lib/domain/types";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  session: SessionState;
  studentLabel: string;
  onRestart: () => void;
  restartDisabled: boolean;
  onEnd: () => void;
  endDisabled: boolean;
  endLabel: string;
  leaveOnly: boolean;
}

function SidebarDetails({
  session,
  studentLabel,
  onRestart,
  restartDisabled,
  onEnd,
  endDisabled,
  endLabel,
  leaveOnly,
}: Omit<Props, "open" | "onOpenChange">) {
  return (
    <>
      <div className="flex items-center gap-2">
        <span className="flex size-7 items-center justify-center rounded-sm bg-signal text-xs font-semibold text-primary-foreground">
          C
        </span>
        <span className="text-sm font-medium">Chalk</span>
      </div>

      <div className="mt-8">
        <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-foreground/60">
          Current assessment
        </p>
        <div className="mt-3 flex gap-3">
          <BookOpen className="mt-0.5 size-4 shrink-0 text-foreground/60" />
          <div>
            <p className="text-sm font-medium">{session.content.title}</p>
            <p className="mt-1 text-xs leading-5 text-foreground/60">
              {session.content.subject}
            </p>
          </div>
        </div>
      </div>

      <div className="h-8" />

      <dl className="space-y-5 text-xs">
        <div>
          <dt className="text-foreground/60">Phase</dt>
          <dd className="mt-1 capitalize">
            {session.phase.replace("_", " ")}
          </dd>
        </div>
        <div>
          <dt className="text-foreground/60">Student</dt>
          <dd className="mt-1">{studentLabel}</dd>
        </div>
      </dl>

      <div className="mt-auto space-y-1 pt-8">
        <button
          type="button"
          onClick={onRestart}
          disabled={restartDisabled}
          className="flex h-9 w-full items-center gap-2 rounded-md px-2 text-sm text-foreground/75 transition-colors duration-150 hover:bg-white/8 hover:text-foreground disabled:pointer-events-none disabled:opacity-45"
        >
          <RotateCcw className="size-4" />
          Restart lesson
        </button>
        <button
          type="button"
          onClick={onEnd}
          disabled={endDisabled}
          className="flex h-9 items-center gap-2 rounded-md px-2 text-sm text-foreground/75 transition-colors duration-150 hover:bg-white/8 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/70 disabled:pointer-events-none disabled:opacity-45"
        >
          {leaveOnly ? (
            <LogOut className="size-4" />
          ) : (
            <PhoneOff className="size-4" />
          )}
          {endLabel}
        </button>
      </div>
    </>
  );
}

export function SessionSidebar({
  open,
  onOpenChange,
  session,
  studentLabel,
  onRestart,
  restartDisabled,
  onEnd,
  endDisabled,
  endLabel,
  leaveOnly,
}: Props) {
  return (
    <>
      <aside
        className={`hidden h-dvh shrink-0 flex-col overflow-hidden bg-sidebar-surface transition-[width] duration-200 lg:flex ${
          open ? "w-60 p-4" : "w-14 items-center py-3"
        }`}
      >
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onOpenChange(!open)}
                className="shrink-0 text-foreground hover:bg-white/8 hover:text-foreground"
              />
            }
          >
            {open ? <PanelLeftClose /> : <PanelLeftOpen />}
            <span className="sr-only">
              {open ? "Collapse sidebar" : "Expand sidebar"}
            </span>
          </TooltipTrigger>
          <TooltipContent side="right">
            {open ? "Collapse sidebar" : "Expand sidebar"}
          </TooltipContent>
        </Tooltip>

        {open ? (
          <div className="mt-5 flex min-h-0 flex-1 flex-col">
            <SidebarDetails
              session={session}
              studentLabel={studentLabel}
              onRestart={onRestart}
              restartDisabled={restartDisabled}
              onEnd={onEnd}
              endDisabled={endDisabled}
              endLabel={endLabel}
              leaveOnly={leaveOnly}
            />
          </div>
        ) : (
          <div className="mt-auto flex flex-col gap-2">
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={onRestart}
                    disabled={restartDisabled}
                    className="text-foreground/70 hover:bg-white/8 hover:text-foreground"
                  />
                }
              >
                <RotateCcw />
                <span className="sr-only">Restart lesson</span>
              </TooltipTrigger>
              <TooltipContent side="right">Restart lesson</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={onEnd}
                    disabled={endDisabled}
                    className="text-foreground/70 hover:bg-white/8 hover:text-foreground"
                  />
                }
              >
                {leaveOnly ? <LogOut /> : <PhoneOff />}
                <span className="sr-only">{endLabel}</span>
              </TooltipTrigger>
              <TooltipContent side="right">{endLabel}</TooltipContent>
            </Tooltip>
          </div>
        )}
      </aside>

      <div className="absolute left-2 top-2 z-30 lg:hidden">
        <Sheet>
          <SheetTrigger
            render={
              <Button
                variant="ghost"
                size="icon"
                className="text-foreground hover:bg-white/8 hover:text-foreground"
              />
            }
          >
            <Menu />
            <span className="sr-only">Open session sidebar</span>
          </SheetTrigger>
          <SheetContent
            side="left"
            className="w-[280px] border-0 bg-sidebar-surface text-foreground sm:max-w-[280px]"
          >
            <SheetHeader>
              <SheetTitle className="text-foreground">
                Session details
              </SheetTitle>
              <SheetDescription className="text-foreground/60">
                Lesson controls and assessment context.
              </SheetDescription>
            </SheetHeader>
            <div className="flex min-h-0 flex-1 flex-col px-4 pb-4">
              <SidebarDetails
                session={session}
                studentLabel={studentLabel}
                onRestart={onRestart}
                restartDisabled={restartDisabled}
                onEnd={onEnd}
                endDisabled={endDisabled}
                endLabel={endLabel}
                leaveOnly={leaveOnly}
              />
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </>
  );
}
