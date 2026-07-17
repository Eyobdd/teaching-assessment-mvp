"use client";

import Link from "next/link";
import {
  BookOpen,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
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
import type { SessionState } from "@/lib/domain/types";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  session: SessionState;
  studentLabel: string;
  onRestart: () => void;
  restartDisabled: boolean;
}

function SidebarDetails({
  session,
  studentLabel,
  onRestart,
  restartDisabled,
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

      <Separator className="my-6 bg-white/10" />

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
        <Link
          href="/"
          className="flex h-9 items-center gap-2 rounded-md px-2 text-sm text-foreground/75 transition-colors duration-150 hover:bg-white/8 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/70"
        >
          <LogOut className="size-4" />
          Exit to lobby
        </Link>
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
}: Props) {
  return (
    <>
      <aside
        className={`hidden h-full shrink-0 flex-col overflow-hidden rounded-sm border border-white/8 bg-rail transition-[width] duration-200 lg:flex ${
          open ? "w-60 p-4" : "w-12 items-center py-3"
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
                  <Link
                    href="/"
                    className="flex size-8 items-center justify-center rounded-md text-foreground/70 transition-colors duration-150 hover:bg-white/8 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/70"
                  />
                }
              >
                <LogOut className="size-4" />
                <span className="sr-only">Exit to lobby</span>
              </TooltipTrigger>
              <TooltipContent side="right">Exit to lobby</TooltipContent>
            </Tooltip>
          </div>
        )}
      </aside>

      <div className="absolute left-0 top-0 z-30 lg:hidden">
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
            className="w-[280px] border-white/10 bg-rail text-foreground sm:max-w-[280px]"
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
              />
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </>
  );
}
