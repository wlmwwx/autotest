import { getDbUser } from "@/lib/clerk";
import { db } from "@/lib/db";
import { repositories } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import Link from "next/link";
import { GithubRepoPicker } from "@/components/repo/github-repo-picker";
import { createOctokit, getUserRepos } from "@/lib/github";

export default async function ReposPage() {
  const user = await getDbUser();
  if (!user) return null;

  const connected = await db
    .select()
    .from(repositories)
    .where(eq(repositories.userId, user.id));

  let githubRepos: Array<{
    id: number;
    full_name: string;
    html_url: string;
    description: string | null;
  }> = [];

  const isGithubConnected = !!user.githubAccessToken;

  if (isGithubConnected) {
    const octokit = createOctokit(user.githubAccessToken!);
    const repos = await getUserRepos(octokit);
    githubRepos = repos.map((r) => ({
      id: r.id,
      full_name: r.full_name,
      html_url: r.html_url,
      description: r.description,
    }));
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Repositories</h1>
        <p className="text-muted-foreground">
          Connect and manage your GitHub repositories
        </p>
      </div>

      {/* GitHub Connection */}
      {!isGithubConnected ? (
        <Card>
          <CardHeader>
            <CardTitle>Connect GitHub</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground mb-4">
              Authorize access to your GitHub repositories.
            </p>
            <a href="/api/github/connect" className={buttonVariants()}>
              Connect GitHub Account
            </a>
          </CardContent>
        </Card>
      ) : (
        <GithubRepoPicker
          githubRepos={githubRepos}
          connectedRepoIds={connected.map((r) => r.githubRepoId)}
        />
      )}

      {/* Connected Repos */}
      {connected.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Connected Repositories</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {connected.map((repo) => (
                <Link
                  key={repo.id}
                  href={`/dashboard/repos/${repo.id}`}
                  className="flex items-center justify-between rounded-md border p-4 hover:bg-muted transition-colors"
                >
                  <div>
                    <p className="font-medium">{repo.fullName}</p>
                    <p className="text-sm text-muted-foreground">
                      {repo.targetDomain ?? "No target URL configured"}
                    </p>
                  </div>
                  <Button variant="outline" size="sm">
                    Configure
                  </Button>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
