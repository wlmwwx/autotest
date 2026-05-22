import { NextRequest, NextResponse } from "next/server";
import { getDbUser } from "@/lib/clerk";
import { db } from "@/lib/db";
import { repositories } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { createOctokit, getUserRepos } from "@/lib/github";

// GET /api/repos — list connected repos + available GitHub repos
export async function GET() {
  const user = await getDbUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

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

  if (user.githubAccessToken) {
    const octokit = createOctokit(user.githubAccessToken);
    const repos = await getUserRepos(octokit);
    githubRepos = repos.map((r) => ({
      id: r.id,
      full_name: r.full_name,
      html_url: r.html_url,
      description: r.description,
    }));
  }

  return NextResponse.json({ connected, githubRepos });
}

// POST /api/repos — connect a GitHub repo
export async function POST(req: NextRequest) {
  const user = await getDbUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!user.githubAccessToken) {
    return NextResponse.json(
      { error: "GitHub not connected" },
      { status: 400 }
    );
  }

  const body = await req.json();
  const { githubRepoId, fullName } = body;

  if (!githubRepoId || !fullName) {
    return NextResponse.json(
      { error: "Missing githubRepoId or fullName" },
      { status: 400 }
    );
  }

  // Check if already connected
  const existing = await db
    .select()
    .from(repositories)
    .where(eq(repositories.githubRepoId, githubRepoId));

  if (existing.length > 0 && existing[0].userId === user.id) {
    return NextResponse.json(existing[0]);
  }

  const [repo] = await db
    .insert(repositories)
    .values({
      userId: user.id,
      githubRepoId,
      fullName,
    })
    .returning();

  return NextResponse.json(repo);
}
