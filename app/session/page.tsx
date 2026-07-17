import { Suspense } from "react";
import { SessionShell } from "@/components/SessionShell";

export default function SessionPage() {
  return (
    <Suspense>
      <SessionShell />
    </Suspense>
  );
}
