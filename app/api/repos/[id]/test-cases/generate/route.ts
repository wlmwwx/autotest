import { NextResponse } from "next/server";
import { getDbUser } from "@/lib/clerk";
import { db } from "@/lib/db";
import { repositories, testCases, users } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { generateTestCases } from "@/lib/ai/generate-tests";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getDbUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Check credits
  if (user.credits < 1) {
    return NextResponse.json(
      { error: "Insufficient credits" },
      { status: 402 }
    );
  }

  if (!user.githubAccessToken) {
    return NextResponse.json(
      { error: "GitHub not connected" },
      { status: 400 }
    );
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

  try {
    // Generate test cases
    const generated = await generateTestCases(
      repo.fullName,
      user.githubAccessToken,
      repo.globalInstructions
    );

    // Save to DB
    const inserted = await db
      .insert(testCases)
      .values(
        generated.map((tc) => ({
          repositoryId: repo.id,
          title: tc.title,
          description: tc.description,
          targetRoute: tc.targetRoute,
          expectedResult: tc.expectedResult,
        }))
      )
      .returning();

    // Deduct credit
    await db
      .update(users)
      .set({ credits: user.credits - 1 })
      .where(eq(users.id, user.id));

    return NextResponse.json({ testCases: inserted });
  } catch (error) {
    console.error("Test generation error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Generation failed" },
      { status: 500 }
    );
  }
}
