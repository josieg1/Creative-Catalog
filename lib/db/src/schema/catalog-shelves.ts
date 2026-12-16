import { createInsertSchema } from "drizzle-zod";
import { index, pgTable, text, timestamp, unique } from "drizzle-orm/pg-core";
import { z } from "zod/v4";

export const catalogShelvesTable = pgTable(
  "catalog_shelves",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    normalizedName: text("normalized_name").notNull(),
    iconId: text("icon_id").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique("catalog_shelves_normalized_name_unique").on(table.normalizedName),
    index("catalog_shelves_created_at_idx").on(table.createdAt),
  ],
);

export const insertCatalogShelfSchema = createInsertSchema(catalogShelvesTable).omit({ createdAt: true });
export type InsertCatalogShelf = z.infer<typeof insertCatalogShelfSchema>;
export type CatalogShelf = typeof catalogShelvesTable.$inferSelect;
