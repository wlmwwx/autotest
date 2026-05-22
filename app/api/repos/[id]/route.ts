import { NextRequest, NextResponse } from "next/server";
import { getDbUser } from "@/lib/clerk";
import { db } from "@/lib/db";
import { repositories } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";

// GET /api/repos/[id]
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getDbUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const repoId = parseInt(id, 10);

  const [repo] = await db
    .select()
    .from(repositories)
    .where(and(eq(repositories.id, repoId), eq(repositories.userId, user.id)))
    .limit(1);

  if (!repo) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json(repo);
}

// PUT /api/repos/[id]
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getDbUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const repoId = parseInt(id, 10);
  const body = await req.json();

  const [updated] = await db
    .update(repositories)
    .set({
      targetDomain: body.targetDomain,
      globalInstructions: body.globalInstructions,
    })
    .where(and(eq(repositories.id, repoId), eq(repositories.userId, user.id)))
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json(updated);
}
