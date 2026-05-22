import { NextResponse } from "next/server";
import { getDbUser } from "@/lib/clerk";
import { db } from "@/lib/db";
import { repositories, testCases } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getDbUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const repoId = parseInt(id, 10);

  // Verify repo ownership
  const [repo] = await db
    .select()
    .from(repositories)
    .where(and(eq(repositories.id, repoId), eq(repositories.userId, user.id)))
    .limit(1);

  if (!repo) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const cases = await db
    .select()
    .from(testCases)
    .where(eq(testCases.repositoryId, repoId));

  return NextResponse.json(cases);
}
