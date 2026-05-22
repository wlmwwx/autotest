import { NextRequest, NextResponse } from "next/server";
import { getDbUser } from "@/lib/clerk";
import { db } from "@/lib/db";
import { testCases, repositories, users } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { generatePlaywrightScript } from "@/lib/ai/generate-script";
import {
  createBrowserbaseSession,
  executeWithSession,
} from "@/lib/browserbase";

export async function POST(req: NextRequest) {
  const user = await getDbUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Check credits
  if (user.credits < 5) {
    return NextResponse.json(
      { error: "Insufficient credits (need 5)" },
      { status: 402 }
    );
  }

  const { testCaseId } = await req.json();
  if (!testCaseId) {
    return NextResponse.json(
      { error: "Missing testCaseId" },
      { status: 400 }
    );
  }

  // Fetch test case with repo
  const [tc] = await db
    .select()
    .from(testCases)
    .innerJoin(repositories, eq(testCases.repositoryId, repositories.id))
    .where(
      and(eq(testCases.id, testCaseId), eq(repositories.userId, user.id))
    )
    .limit(1);

  if (!tc) {
    return NextResponse.json({ error: "Test case not found" }, { status: 404 });
  }

  try {
    // Mark as running
    await db
      .update(testCases)
      .set({ status: "running" })
      .where(eq(testCases.id, testCaseId));

    // Generate script if not exists
    let script = tc.test_cases.script;
    if (!script) {
      script = await generatePlaywrightScript(
        tc.test_cases.title,
        tc.test_cases.description,
        tc.test_cases.targetRoute,
        tc.test_cases.expectedResult,
        tc.repositories.targetDomain,
        tc.repositories.globalInstructions
      );

      await db
        .update(testCases)
        .set({ script })
        .where(eq(testCases.id, testCaseId));
    }

    // Create Browserbase session and execute
    const session = await createBrowserbaseSession();
    const result = await executeWithSession(session, script);

    // Update test case with results
    const newStatus = result.passed ? "pass" : "fail";
    await db
      .update(testCases)
      .set({
        status: newStatus,
        logs: result.logs.join("\n"),
        sessionUrl: session.sessionUrl,
      })
      .where(eq(testCases.id, testCaseId));

    // Deduct credits
    await db
      .update(users)
      .set({ credits: user.credits - 5 })
      .where(eq(users.id, user.id));

    return NextResponse.json({
      status: newStatus,
      logs: result.logs,
      sessionUrl: session.sessionUrl,
      error: result.error,
    });
  } catch (error) {
    // Mark as failed
    await db
      .update(testCases)
      .set({
        status: "fail",
        logs: error instanceof Error ? error.message : "Unknown error",
      })
      .where(eq(testCases.id, testCaseId));

    console.error("Test execution error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Execution failed" },
      { status: 500 }
    );
  }
}
