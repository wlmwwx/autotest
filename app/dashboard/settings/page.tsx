import { getDbUser } from "@/lib/clerk";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function SettingsPage() {
  const user = await getDbUser();
  if (!user) return null;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="text-muted-foreground">Manage your account settings</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Account</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Email</p>
              <p className="text-sm text-muted-foreground">{user.email}</p>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Credits</p>
              <p className="text-sm text-muted-foreground">
                {user.credits} remaining
              </p>
            </div>
            <Badge variant="outline">{user.credits} credits</Badge>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">GitHub</p>
              <p className="text-sm text-muted-foreground">
                {user.githubAccessToken ? "Connected" : "Not connected"}
              </p>
            </div>
            <Badge variant={user.githubAccessToken ? "default" : "outline"}>
              {user.githubAccessToken ? "Active" : "Inactive"}
            </Badge>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Credits Usage</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                Test case generation
              </span>
              <span>1 credit per generation</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Test execution</span>
              <span>5 credits per run</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
