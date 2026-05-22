import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import { Separator } from "@/components/ui/separator";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="w-64 border-r bg-muted/30 flex flex-col">
        <div className="p-6">
          <Link href="/dashboard" className="text-xl font-bold">
            AutoTest
          </Link>
        </div>
        <Separator />
        <nav className="flex-1 p-4 space-y-1">
          <Link
            href="/dashboard"
            className="block rounded-md px-3 py-2 text-sm hover:bg-muted transition-colors"
          >
            Dashboard
          </Link>
          <Link
            href="/dashboard/repos"
            className="block rounded-md px-3 py-2 text-sm hover:bg-muted transition-colors"
          >
            Repositories
          </Link>
          <Link
            href="/dashboard/settings"
            className="block rounded-md px-3 py-2 text-sm hover:bg-muted transition-colors"
          >
            Settings
          </Link>
        </nav>
        <div className="p-4 border-t">
          <UserButton />
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-auto">
        <div className="p-8">{children}</div>
      </main>
    </div>
  );
}
