import { notFound } from "next/navigation";
import { getDbUser } from "@/lib/clerk";
import { db } from "@/lib/db";
import { repositories, testCases } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LiveLog } from "@/components/test/live-log";
import { VideoPlayer } from "@/components/test/video-player";

export default async function RunPage({
  params,
  searchParams,
}: {
  params: Promise<{ repoId: string }>;
  searchParams: Promise<{ testId?: string }>;
}) {
  const user = await getDbUser();
  if (!user) return null;

  const { repoId } = await params;
  const { testId } = await searchParams;
  const id = parseInt(repoId, 10);

  const [repo] = await db
    .select()
    .from(repositories)
    .where(and(eq(repositories.id, id), eq(repositories.userId, user.id)))
    .limit(1);

  if (!repo) notFound();

  const cases = await db
    .select()
    .from(testCases)
    .where(eq(testCases.repositoryId, repo.id));

  const selectedCase = testId
    ? cases.find((c) => c.id === parseInt(testId, 10))
    : null;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Test Execution</h1>
        <p className="text-muted-foreground">{repo.fullName}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Test Cases List */}
        <Card>
          <CardHeader>
            <CardTitle>Test Cases</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {cases.map((tc) => (
                <a
                  key={tc.id}
                  href={`/dashboard/repos/${repoId}/run?testId=${tc.id}`}
                  className={`flex items-center justify-between rounded-md border p-3 hover:bg-muted transition-colors ${
                    selectedCase?.id === tc.id ? "bg-muted border-primary" : ""
                  }`}
                >
                  <span className="text-sm font-medium">{tc.title}</span>
                  <Badge
                    variant={
                      tc.status === "pass"
                        ? "default"
                        : tc.status === "fail"
                          ? "destructive"
                          : "outline"
                    }
                  >
                    {tc.status}
                  </Badge>
                </a>
              ))}
              {cases.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No test cases generated yet.
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Test Details */}
        {selectedCase ? (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>{selectedCase.title}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    Description
                  </p>
                  <p className="text-sm">
                    {selectedCase.description ?? "N/A"}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    Expected Result
                  </p>
                  <p className="text-sm">
                    {selectedCase.expectedResult ?? "N/A"}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    Status
                  </p>
                  <Badge
                    variant={
                      selectedCase.status === "pass"
                        ? "default"
                        : selectedCase.status === "fail"
                          ? "destructive"
                          : "outline"
                    }
                  >
                    {selectedCase.status}
                  </Badge>
                </div>
              </CardContent>
            </Card>

            {selectedCase.logs && (
              <Card>
                <CardHeader>
                  <CardTitle>Execution Logs</CardTitle>
                </CardHeader>
                <CardContent>
                  <LiveLog logs={selectedCase.logs} />
                </CardContent>
              </Card>
            )}

            {selectedCase.sessionUrl && (
              <Card>
                <CardHeader>
                  <CardTitle>Session Replay</CardTitle>
                </CardHeader>
                <CardContent>
                  <VideoPlayer sessionUrl={selectedCase.sessionUrl} />
                </CardContent>
              </Card>
            )}
          </div>
        ) : (
          <Card>
            <CardContent className="flex items-center justify-center py-16">
              <p className="text-muted-foreground">
                Select a test case to view details
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
