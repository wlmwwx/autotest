import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";

export default async function Home() {
  const { userId } = await auth();
  if (userId) {
    redirect("/dashboard");
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6">
      <div className="text-center space-y-4">
        <h1 className="text-5xl font-bold tracking-tight">AutoTest</h1>
        <p className="text-xl text-muted-foreground max-w-md">
          AI-powered test automation. Connect your repo, generate tests, and run
          them in cloud browsers.
        </p>
      </div>
      <div className="flex gap-4">
        <Link href="/sign-up" className={buttonVariants({ size: "lg" })}>
          Get Started
        </Link>
        <Link
          href="/sign-in"
          className={buttonVariants({ variant: "outline", size: "lg" })}
        >
          Sign In
        </Link>
      </div>
    </div>
  );
}
