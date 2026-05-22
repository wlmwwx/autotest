"use client";

import { useEffect, useRef } from "react";

interface Props {
  logs: string;
}

export function LiveLog({ logs }: Props) {
  const containerRef = useRef<HTMLPreElement>(null);

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [logs]);

  return (
    <pre
      ref={containerRef}
      className="h-64 overflow-auto rounded-md bg-muted p-4 text-xs font-mono whitespace-pre-wrap"
    >
      {logs || "No logs available"}
    </pre>
  );
}
