"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

interface GithubRepo {
  id: number;
  full_name: string;
  html_url: string;
  description: string | null;
}

interface Props {
  githubRepos: GithubRepo[];
  connectedRepoIds: number[];
}

export function GithubRepoPicker({
  githubRepos,
  connectedRepoIds,
}: Props) {
  const [search, setSearch] = useState("");
  const [connecting, setConnecting] = useState<number | null>(null);

  const filtered = githubRepos.filter((r) =>
    r.full_name.toLowerCase().includes(search.toLowerCase())
  );

  async function handleConnect(repo: GithubRepo) {
    setConnecting(repo.id);
    try {
      const res = await fetch("/api/repos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          githubRepoId: repo.id,
          fullName: repo.full_name,
        }),
      });
      if (!res.ok) throw new Error("Failed to connect");
      toast.success(`Connected ${repo.full_name}`);
      window.location.reload();
    } catch {
      toast.error("Failed to connect repository");
    } finally {
      setConnecting(null);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Available GitHub Repositories</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Input
          placeholder="Search repositories..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="space-y-2 max-h-96 overflow-auto">
          {filtered.map((repo) => {
            const isConnected = connectedRepoIds.includes(repo.id);
            return (
              <div
                key={repo.id}
                className="flex items-center justify-between rounded-md border p-3"
              >
                <div className="min-w-0">
                  <p className="font-medium truncate">{repo.full_name}</p>
                  {repo.description && (
                    <p className="text-sm text-muted-foreground truncate">
                      {repo.description}
                    </p>
                  )}
                </div>
                {isConnected ? (
                  <Badge variant="secondary">Connected</Badge>
                ) : (
                  <Button
                    size="sm"
                    onClick={() => handleConnect(repo)}
                    disabled={connecting === repo.id}
                  >
                    {connecting === repo.id ? "Connecting..." : "Connect"}
                  </Button>
                )}
              </div>
            );
          })}
          {filtered.length === 0 && (
            <p className="text-muted-foreground text-sm py-4 text-center">
              No repositories found.
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
