import { Octokit } from "octokit";

export function createOctokit(accessToken: string) {
  return new Octokit({ auth: accessToken });
}

export interface FileNode {
  path: string;
  type: string;
  size?: number;
}

const CODE_EXTENSIONS = new Set([
  ".js",
  ".jsx",
  ".ts",
  ".tsx",
  ".vue",
  ".svelte",
]);

function isCodeFile(path: string): boolean {
  const ext = path.slice(path.lastIndexOf("."));
  return CODE_EXTENSIONS.has(ext);
}

export async function getRepoTree(
  octokit: Octokit,
  owner: string,
  repo: string
): Promise<FileNode[]> {
  const { data: repoData } = await octokit.rest.repos.get({ owner, repo });
  const defaultBranch = repoData.default_branch;

  const { data: tree } = await octokit.rest.git.getTree({
    owner,
    repo,
    tree_sha: defaultBranch,
    recursive: "true",
  });

  return (tree.tree ?? [])
    .filter(
      (item) =>
        item.type === "blob" &&
        item.path !== undefined &&
        isCodeFile(item.path) &&
        !item.path.includes("node_modules") &&
        !item.path.includes("dist/") &&
        !item.path.includes(".next/") &&
        !item.path.includes("build/")
    )
    .map((item) => ({
      path: item.path!,
      type: item.type!,
      size: item.size,
    }));
}

export async function getFileContent(
  octokit: Octokit,
  owner: string,
  repo: string,
  path: string
): Promise<string> {
  const { data } = await octokit.rest.repos.getContent({
    owner,
    repo,
    path,
  });

  if (Array.isArray(data) || data.type !== "file" || !("content" in data)) {
    return "";
  }

  return Buffer.from(data.content, "base64").toString("utf-8");
}

export async function getUserRepos(octokit: Octokit) {
  const { data } = await octokit.rest.repos.listForAuthenticatedUser({
    sort: "updated",
    per_page: 100,
  });
  return data;
}
