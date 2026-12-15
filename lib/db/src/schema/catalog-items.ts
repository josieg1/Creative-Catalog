import { createInsertSchema } from "drizzle-zod";
import { boolean, check, index, integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { z } from "zod/v4";

export const catalogItemsTable = pgTable(
  "catalog_items",
  {
    id: serial("id").primaryKey(),
    title: text("title").notNull(),
    sourceUrl: text("source_url").notNull(),
    category: text("category").notNull(),
    /** Further shelves the item also appears on, besides its main shelf (category). */
    extraCategories: text("extra_categories").array().notNull().default([]),
    imageUrl: text("image_url"),
    description: text("description"),
    contributor: text("contributor"),
    tags: text("tags").array().notNull().default([]),
    topics: text("topics").array().notNull().default([]),
    mediums: text("mediums").array().notNull().default([]),
    formats: text("formats").array().notNull().default([]),
    periods: text("periods").array().notNull().default([]),
    dateStart: integer("date_start"),
    dateEnd: integer("date_end"),
    places: text("places").array().notNull().default([]),
    creators: text("creators").array().notNull().default([]),
    sourceType: text("source_type"),
    collectionType: text("collection_type"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("catalog_items_category_idx").on(table.category),
    index("catalog_items_extra_categories_idx").using("gin", table.extraCategories),
    index("catalog_items_created_at_idx").on(table.createdAt),
    index("catalog_items_source_type_idx").on(table.sourceType),
    index("catalog_items_collection_type_idx").on(table.collectionType),
    check("catalog_items_date_range_check", sql`${table.dateStart} is null or ${table.dateEnd} is null or ${table.dateStart} <= ${table.dateEnd}`),
  ],
);

export const catalogStateTable = pgTable("catalog_state", {
  id: integer("id").primaryKey().default(1),
  initialDataLoaded: boolean("initial_data_loaded").notNull().default(false),
  toolboxDataLoaded: boolean("toolbox_data_loaded").notNull().default(false),
  internetGeneratorsDataLoaded: boolean("internet_generators_data_loaded").notNull().default(false),
});

export const insertCatalogItemSchema = createInsertSchema(catalogItemsTable).omit({
  id: true,
  createdAt: true,
});

export type InsertCatalogItem = z.infer<typeof insertCatalogItemSchema>;
export type CatalogItem = typeof catalogItemsTable.$inferSelect;
