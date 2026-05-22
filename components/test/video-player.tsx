"use client";

import { buttonVariants } from "@/components/ui/button";

interface Props {
  sessionUrl: string;
}

export function VideoPlayer({ sessionUrl }: Props) {
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        View the full session replay on Browserbase.
      </p>
      <a
        href={sessionUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonVariants()}
      >
        Open Session Replay
      </a>
    </div>
  );
}
