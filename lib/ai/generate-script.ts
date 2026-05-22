import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export async function generatePlaywrightScript(
  title: string,
  description: string | null,
  targetRoute: string | null,
  expectedResult: string | null,
  targetDomain: string | null,
  globalInstructions: string | null
): Promise<string> {
  const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

  const prompt = `You are an expert Playwright test automation engineer. Write a Playwright script for the following test case.

Test Title: ${title}
Description: ${description ?? "N/A"}
Target Route: ${targetRoute ?? "/"}
Expected Result: ${expectedResult ?? "N/A"}
Target Domain: ${targetDomain ?? "http://localhost:3000"}
${globalInstructions ? `Global Instructions: ${globalInstructions}` : ""}

Requirements:
1. Use playwright-core (not @playwright/test)
2. The script receives a Page object as parameter: async function run(page) { ... }
3. Use page.goto() to navigate, page.locator() for selectors
4. Add page.waitForLoadState('networkidle') after navigation
5. Use console.log() to report progress
6. Throw an Error if the test fails
7. Use robust selectors (data-testid, role, text content) — avoid fragile CSS selectors
8. Add appropriate waits (page.waitForSelector, page.waitForTimeout)
9. Export the function as: module.exports = { run };

Return ONLY the JavaScript code, no markdown, no explanation. The code must be valid and executable.`;

  const result = await model.generateContent(prompt);
  const response = result.response.text();

  // Clean up response
  const cleaned = response
    .replace(/```(?:javascript|js|typescript|ts)?\n?/g, "")
    .replace(/```/g, "")
    .trim();

  // Basic validation
  if (!cleaned.includes("module.exports") && !cleaned.includes("exports")) {
    // Try to wrap if AI didn't include exports
    return `module.exports = { run: async function(page) {\n${cleaned}\n} };`;
  }

  return cleaned;
}
