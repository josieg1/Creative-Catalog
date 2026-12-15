import { createInsertSchema } from "drizzle-zod";
import { check, index, integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { z } from "zod/v4";
import { catalogItemsTable } from "./catalog-items";

export const catalogSubmissionsTable = pgTable(
  "catalog_submissions",
  {
    id: serial("id").primaryKey(),
    title: text("title").notNull(),
    sourceUrl: text("source_url").notNull(),
    category: text("category").notNull(),
    extraCategories: text("extra_categories").array().notNull().default([]),
    imageUrl: text("image_url"),
    description: text("description"),
    contributor: text("contributor").notNull(),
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
    status: text("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    approvedCatalogItemId: integer("approved_catalog_item_id").references(() => catalogItemsTable.id, { onDelete: "set null" }),
  },
  (table) => [
    index("catalog_submissions_status_created_at_idx").on(table.status, table.createdAt),
    index("catalog_submissions_approved_catalog_item_id_idx").on(table.approvedCatalogItemId),
    check("catalog_submissions_status_check", sql`${table.status} in ('pending', 'approved', 'declined')`),
  ],
);

export const insertCatalogSubmissionSchema = createInsertSchema(catalogSubmissionsTable).omit({
  id: true,
  status: true,
  createdAt: true,
  reviewedAt: true,
  approvedCatalogItemId: true,
});

export type InsertCatalogSubmission = z.infer<typeof insertCatalogSubmissionSchema>;
export type CatalogSubmission = typeof catalogSubmissionsTable.$inferSelect;
