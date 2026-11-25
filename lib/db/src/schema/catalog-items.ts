import { createInsertSchema } from "drizzle-zod";
import { boolean, index, integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { z } from "zod/v4";

export const catalogItemsTable = pgTable(
  "catalog_items",
  {
    id: serial("id").primaryKey(),
    title: text("title").notNull(),
    sourceUrl: text("source_url").notNull(),
    category: text("category").notNull(),
    imageUrl: text("image_url"),
    description: text("description"),
    contributor: text("contributor"),
    tags: text("tags").array().notNull().default([]),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("catalog_items_category_idx").on(table.category),
    index("catalog_items_created_at_idx").on(table.createdAt),
  ],
);

export const catalogStateTable = pgTable("catalog_state", {
  id: integer("id").primaryKey().default(1),
  initialDataLoaded: boolean("initial_data_loaded").notNull().default(false),
});

export const insertCatalogItemSchema = createInsertSchema(catalogItemsTable).omit({
  id: true,
  createdAt: true,
});

export type InsertCatalogItem = z.infer<typeof insertCatalogItemSchema>;
export type CatalogItem = typeof catalogItemsTable.$inferSelect;
