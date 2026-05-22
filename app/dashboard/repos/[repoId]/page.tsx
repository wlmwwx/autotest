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
import { ConfigForm } from "@/components/repo/config-form";
import { TestCaseTable } from "@/components/dashboard/test-case-table";
import { GenerateButton } from "./generate-button";

export default async function RepoDetailPage({
  params,
}: {
  params: Promise<{ repoId: string }>;
}) {
  const user = await getDbUser();
  if (!user) return null;

  const { repoId } = await params;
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

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">{repo.fullName}</h1>
        <p className="text-muted-foreground">
          Configure and manage tests for this repository
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Configuration</CardTitle>
          </CardHeader>
          <CardContent>
            <ConfigForm
              repoId={repo.id}
              initialTargetDomain={repo.targetDomain}
              initialGlobalInstructions={repo.globalInstructions}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Test Generation</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              AI will analyze your source code and generate test cases covering
              UI, authentication, API endpoints, and more.
            </p>
            <GenerateButton repoId={repo.id} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Test Cases ({cases.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <TestCaseTable testCases={cases} repoId={repo.id} />
        </CardContent>
      </Card>
    </div>
  );
}
