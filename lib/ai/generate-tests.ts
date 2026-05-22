import { GoogleGenerativeAI } from "@google/generative-ai";
import { createOctokit, getRepoTree, getFileContent, type FileNode } from "../github";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

const MAX_TOKEN_BUDGET = 24000; // ~30K tokens of source code

interface GeneratedTestCase {
  title: string;
  description: string;
  targetRoute: string;
  expectedResult: string;
}

export async function generateTestCases(
  fullName: string,
  accessToken: string,
  globalInstructions: string | null
): Promise<GeneratedTestCase[]> {
  const [owner, repo] = fullName.split("/");
  const octokit = createOctokit(accessToken);

  // 1. Get file tree
  const files = await getRepoTree(octokit, owner, repo);

  // 2. Prioritize important files
  const prioritized = prioritizeFiles(files);

  // 3. Read files within token budget
  let totalChars = 0;
  const fileContents: { path: string; content: string }[] = [];

  for (const file of prioritized) {
    if (totalChars > MAX_TOKEN_BUDGET * 4) break; // rough char-to-token ratio
    try {
      const content = await getFileContent(octokit, owner, repo, file.path);
      if (content.length > 0) {
        fileContents.push({ path: file.path, content: content.slice(0, 4000) });
        totalChars += Math.min(content.length, 4000);
      }
    } catch {
      // Skip files that can't be read
    }
  }

  // 4. Build prompt
  const codeContext = fileContents
    .map((f) => `--- ${f.path} ---\n${f.content}`)
    .join("\n\n");

  const prompt = `You are an expert QA engineer. Analyze the following source code and generate comprehensive test cases.

${globalInstructions ? `Global instructions: ${globalInstructions}\n` : ""}
Source code:
${codeContext}

Generate a JSON array of test cases. Each test case should have:
- "title": short descriptive title
- "description": what the test verifies
- "targetRoute": the URL path to test (e.g. "/login", "/dashboard")
- "expectedResult": what should happen if the test passes

Cover these areas:
1. UI rendering and layout
2. User authentication flows
3. Form validation
4. Navigation and routing
5. API integration points
6. Error handling

Return ONLY a valid JSON array, no markdown, no explanation.`;

  // 5. Call Gemini
  const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
  const result = await model.generateContent(prompt);
  const response = result.response.text();

  // 6. Parse response
  try {
    const cleaned = response.replace(/```json?\n?/g, "").replace(/```/g, "").trim();
    return JSON.parse(cleaned);
  } catch {
    console.error("Failed to parse Gemini response:", response);
    throw new Error("AI returned invalid JSON. Please try again.");
  }
}

function prioritizeFiles(files: FileNode[]): FileNode[] {
  // Prioritize: pages/routes > components > utils > everything else
  const priority: [RegExp, number][] = [
    [/page\.(tsx?|jsx?)$/, 1],
    [/route\.(tsx?|jsx?)$/, 1],
    [/layout\.(tsx?|jsx?)$/, 2],
    [/(index|app)\.(tsx?|jsx?)$/, 2],
    [/components?\//, 3],
    [/hooks?\//, 4],
    [/lib\//, 5],
    [/utils?\//, 5],
    [/\.(tsx?|jsx?)$/, 6],
  ];

  return [...files].sort((a, b) => {
    const aScore = priority.find(([re]) => re.test(a.path))?.[1] ?? 10;
    const bScore = priority.find(([re]) => re.test(b.path))?.[1] ?? 10;
    return aScore - bScore;
  });
}
