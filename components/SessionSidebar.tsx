"use client";

import {
  BookOpen,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  UserRound,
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
}

function SidebarDetails({
  session,
  studentLabel,
}: Pick<Props, "session" | "studentLabel">) {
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
    </>
  );
}

export function SessionSidebar({
  open,
  onOpenChange,
  session,
  studentLabel,
}: Props) {
  return (
    <>
      <aside
        className={`hidden h-dvh shrink-0 flex-col overflow-hidden bg-sidebar-glass shadow-[inset_-1px_0_0_rgba(255,255,255,0.09),12px_0_40px_rgba(0,0,0,0.14)] backdrop-blur-2xl backdrop-saturate-150 transition-[width] duration-200 lg:flex ${
          open ? "w-60" : "w-14"
        }`}
      >
        <div className="flex h-12 shrink-0 items-center justify-end px-3">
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
        </div>

        {open && (
          <div className="flex min-h-0 flex-1 flex-col px-4 pb-4">
            <SidebarDetails session={session} studentLabel={studentLabel} />
          </div>
        )}

        <div
          className={`mt-auto flex h-14 shrink-0 items-center ${
            open ? "px-4" : "justify-center"
          }`}
        >
          <div
            aria-label="Profile"
            className="flex items-center gap-2 text-foreground/70"
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/8">
              <UserRound className="size-4" />
            </span>
            {open && <span className="text-sm">Profile</span>}
          </div>
        </div>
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
            className="w-[280px] border-0 bg-sidebar-glass text-foreground shadow-[inset_-1px_0_0_rgba(255,255,255,0.09),12px_0_40px_rgba(0,0,0,0.18)] backdrop-blur-2xl backdrop-saturate-150 sm:max-w-[280px]"
          >
            <SheetHeader>
              <SheetTitle className="text-foreground">
                Session details
              </SheetTitle>
              <SheetDescription className="text-foreground/60">
                Assessment context for this lesson.
              </SheetDescription>
            </SheetHeader>
            <div className="flex min-h-0 flex-1 flex-col px-4 pb-4">
              <SidebarDetails session={session} studentLabel={studentLabel} />
              <div
                aria-label="Profile"
                className="mt-auto flex items-center gap-2 text-foreground/70"
              >
                <span className="flex size-8 items-center justify-center rounded-full bg-white/8">
                  <UserRound className="size-4" />
                </span>
                <span className="text-sm">Profile</span>
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </>
  );
}
