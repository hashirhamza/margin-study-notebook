import { integer, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

// A notebook is saved atomically so merged citations and study history cannot
// become partially updated. Optimistic revisions reject cross-device overwrites.
export const notebooksTable = pgTable("margin_notebooks", {
  userId: text("user_id").primaryKey(),
  revision: integer("revision").notNull().default(0),
  data: jsonb("data").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertNotebookSchema = createInsertSchema(notebooksTable);
export type InsertNotebook = z.infer<typeof insertNotebookSchema>;
export type Notebook = typeof notebooksTable.$inferSelect;
