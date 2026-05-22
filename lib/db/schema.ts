import {
  pgTable,
  text,
  integer,
  timestamp,
  serial,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: text("id").primaryKey(), // Clerk user ID
  email: text("email").notNull(),
  credits: integer("credits").notNull().default(100),
  githubAccessToken: text("github_access_token"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const repositories = pgTable("repositories", {
  id: serial("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  githubRepoId: integer("github_repo_id").notNull(),
  fullName: text("full_name").notNull(), // e.g. "owner/repo"
  targetDomain: text("target_domain"),
  globalInstructions: text("global_instructions"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const testCases = pgTable("test_cases", {
  id: serial("id").primaryKey(),
  repositoryId: integer("repository_id")
    .notNull()
    .references(() => repositories.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  targetRoute: text("target_route"),
  expectedResult: text("expected_result"),
  script: text("script"),
  status: text("status").notNull().default("pending"), // pending | running | pass | fail
  sessionUrl: text("session_url"),
  logs: text("logs"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Repository = typeof repositories.$inferSelect;
export type NewRepository = typeof repositories.$inferInsert;
export type TestCase = typeof testCases.$inferSelect;
export type NewTestCase = typeof testCases.$inferInsert;
