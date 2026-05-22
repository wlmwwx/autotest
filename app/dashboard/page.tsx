import { getDbUser } from "@/lib/clerk";
import { db } from "@/lib/db";
import { repositories, testCases } from "@/lib/db/schema";
import { eq, count } from "drizzle-orm";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default async function DashboardPage() {
  const user = await getDbUser();
  if (!user) return null;

  const userRepos = await db
    .select()
    .from(repositories)
    .where(eq(repositories.userId, user.id));

  const repoIds = userRepos.map((r) => r.id);

  let totalTests = 0;
  let passedTests = 0;

  if (repoIds.length > 0) {
    const [total] = await db
      .select({ value: count() })
      .from(testCases);
    totalTests = total?.value ?? 0;

    const [passed] = await db
      .select({ value: count() })
      .from(testCases)
      .where(eq(testCases.status, "pass"));
    passedTests = passed?.value ?? 0;
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">
            Welcome back, {user.email}
          </p>
        </div>
        <Link href="/dashboard/repos" className={buttonVariants()}>
          View Repositories
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Credits Remaining
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{user.credits}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Connected Repos
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{userRepos.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Tests
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{totalTests}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pass Rate
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {totalTests > 0
                ? `${Math.round((passedTests / totalTests) * 100)}%`
                : "—"}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Repos */}
      {userRepos.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recent Repositories</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {userRepos.slice(0, 5).map((repo) => (
                <Link
                  key={repo.id}
                  href={`/dashboard/repos/${repo.id}`}
                  className="flex items-center justify-between rounded-md border p-3 hover:bg-muted transition-colors"
                >
                  <span className="font-medium">{repo.fullName}</span>
                  <span className="text-sm text-muted-foreground">
                    {repo.targetDomain ?? "No target URL set"}
                  </span>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
