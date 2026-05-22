"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

interface TestCase {
  id: number;
  title: string;
  description: string | null;
  targetRoute: string | null;
  status: string;
  expectedResult: string | null;
}

interface Props {
  testCases: TestCase[];
  repoId: number;
}

function StatusBadge({ status }: { status: string }) {
  const variant =
    status === "pass"
      ? "default"
      : status === "fail"
        ? "destructive"
        : status === "running"
          ? "secondary"
          : "outline";

  return <Badge variant={variant}>{status}</Badge>;
}

export function TestCaseTable({ testCases, repoId }: Props) {
  const router = useRouter();
  const [running, setRunning] = useState<number | null>(null);

  async function handleRun(testCaseId: number) {
    setRunning(testCaseId);
    try {
      const res = await fetch("/api/test-cases/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ testCaseId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Run failed");
      toast.success("Test completed");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Test failed");
    } finally {
      setRunning(null);
    }
  }

  if (testCases.length === 0) {
    return (
      <p className="text-muted-foreground text-sm py-8 text-center">
        No test cases yet. Click &quot;Generate Test Cases&quot; to get started.
      </p>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Title</TableHead>
          <TableHead>Route</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="w-[100px]">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {testCases.map((tc) => (
          <TableRow key={tc.id}>
            <TableCell className="font-medium">{tc.title}</TableCell>
            <TableCell className="text-muted-foreground">
              {tc.targetRoute ?? "—"}
            </TableCell>
            <TableCell>
              <StatusBadge status={tc.status} />
            </TableCell>
            <TableCell>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleRun(tc.id)}
                disabled={running === tc.id}
              >
                {running === tc.id ? "Running..." : "Run"}
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
