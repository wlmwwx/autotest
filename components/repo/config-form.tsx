"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

interface Props {
  repoId: number;
  initialTargetDomain: string | null;
  initialGlobalInstructions: string | null;
}

export function ConfigForm({
  repoId,
  initialTargetDomain,
  initialGlobalInstructions,
}: Props) {
  const [targetDomain, setTargetDomain] = useState(
    initialTargetDomain ?? ""
  );
  const [globalInstructions, setGlobalInstructions] = useState(
    initialGlobalInstructions ?? ""
  );
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    setSaving(true);
    try {
      const res = await fetch(`/api/repos/${repoId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetDomain, globalInstructions }),
      });
      if (!res.ok) throw new Error("Failed to save");
      toast.success("Configuration saved");
    } catch {
      toast.error("Failed to save configuration");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="targetDomain">Target Domain</Label>
        <Input
          id="targetDomain"
          placeholder="https://example.com"
          value={targetDomain}
          onChange={(e) => setTargetDomain(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          The base URL where tests will run
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="globalInstructions">Global Instructions</Label>
        <Textarea
          id="globalInstructions"
          placeholder="Demo credentials, common setup steps, etc."
          rows={4}
          value={globalInstructions}
          onChange={(e) => setGlobalInstructions(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          Context the AI will use for all test cases (e.g. login credentials,
          test data)
        </p>
      </div>

      <Button onClick={handleSave} disabled={saving}>
        {saving ? "Saving..." : "Save Configuration"}
      </Button>
    </div>
  );
}
