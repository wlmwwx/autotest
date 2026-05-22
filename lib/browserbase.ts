import { chromium, type Browser, type Page } from "playwright-core";

interface BrowserbaseSession {
  id: string;
  connectUrl: string;
  sessionUrl: string;
}

export async function createBrowserbaseSession(): Promise<BrowserbaseSession> {
  const apiKey = process.env.BROWSERBASE_API_KEY!;
  const projectId = process.env.BROWSERBASE_PROJECT_ID!;

  const res = await fetch("https://api.browserbase.com/v1/sessions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-BB-API-Key": apiKey,
    },
    body: JSON.stringify({
      projectId,
      browserSettings: {
        viewport: { width: 1280, height: 720 },
      },
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Browserbase session creation failed: ${text}`);
  }

  const data = await res.json();
  return {
    id: data.id,
    connectUrl: data.connectUrl,
    sessionUrl: data.sessionUrl ?? `https://browserbase.com/sessions/${data.id}`,
  };
}

export async function executeWithSession(
  session: BrowserbaseSession,
  script: string
): Promise<{ logs: string[]; passed: boolean; error?: string }> {
  const logs: string[] = [];
  let browser: Browser | null = null;

  try {
    browser = await chromium.connectOverCDP(session.connectUrl);
    const context = browser.contexts()[0] ?? (await browser.newContext());
    const page = context.pages()[0] ?? (await context.newPage());

    // Capture console output
    page.on("console", (msg) => {
      logs.push(`[console] ${msg.type()}: ${msg.text()}`);
    });

    page.on("pageerror", (err) => {
      logs.push(`[page-error] ${err.message}`);
    });

    // Execute the script
    const moduleExports: { run?: (page: Page) => Promise<void> } = {};
    const fn = new Function(
      "page",
      "console",
      "require",
      "module",
      "exports",
      script
    );
    await fn(page, console, require, { exports: moduleExports }, moduleExports);

    if (moduleExports.run) {
      await moduleExports.run(page);
    }

    logs.push("[result] Test PASSED");
    return { logs, passed: true };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    logs.push(`[error] ${msg}`);
    return { logs, passed: false, error: msg };
  } finally {
    if (browser) {
      await browser.close().catch(() => {});
    }
  }
}
