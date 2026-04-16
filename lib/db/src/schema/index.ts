import {
  pgTable,
  serial,
  varchar,
  text,
  timestamp,
  integer,
  decimal,
  date,
  pgEnum,
  smallint,
} from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const roleEnum = pgEnum("user_role", ["farmer", "admin"]);

export const usersTable = pgTable("users", {
  farmer_id: serial("farmer_id").primaryKey(),
  username: varchar("username", { length: 50 }).unique().notNull(),
  full_name: varchar("full_name", { length: 100 }).notNull(),
  email: varchar("email", { length: 100 }).unique().notNull(),
  phone: varchar("phone", { length: 20 }),
  password_hash: varchar("password_hash", { length: 255 }).notNull(),
  role: roleEnum("role").default("farmer").notNull(),
  is_active: smallint("is_active").default(1).notNull(),
  last_login: timestamp("last_login"),
  created_at: timestamp("created_at").defaultNow().notNull(),
  updated_at: timestamp("updated_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(usersTable).omit({
  farmer_id: true,
  created_at: true,
  updated_at: true,
  last_login: true,
});
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof usersTable.$inferSelect;

export const plantingRecordsTable = pgTable("planting_records", {
  record_id: serial("record_id").primaryKey(),
  farmer_id: integer("farmer_id")
    .references(() => usersTable.farmer_id, { onDelete: "cascade" })
    .notNull(),
  crop_type: varchar("crop_type", { length: 100 }).notNull(),
  planting_date: date("planting_date").notNull(),
  field_location: varchar("field_location", { length: 100 }),
  notes: text("notes"),
  created_at: timestamp("created_at").defaultNow().notNull(),
  updated_at: timestamp("updated_at").defaultNow(),
});

export const insertPlantingSchema = createInsertSchema(plantingRecordsTable).omit({
  record_id: true,
  farmer_id: true,
  created_at: true,
  updated_at: true,
});
export type InsertPlanting = z.infer<typeof insertPlantingSchema>;
export type PlantingRecord = typeof plantingRecordsTable.$inferSelect;

export const fertilizerRecordsTable = pgTable("fertilizer_records", {
  record_id: serial("record_id").primaryKey(),
  farmer_id: integer("farmer_id")
    .references(() => usersTable.farmer_id, { onDelete: "cascade" })
    .notNull(),
  fertilizer_type: varchar("fertilizer_type", { length: 100 }).notNull(),
  quantity_kg: decimal("quantity_kg", { precision: 10, scale: 2 }).notNull(),
  application_date: date("application_date").notNull(),
  crop_applied_to: varchar("crop_applied_to", { length: 100 }),
  notes: text("notes"),
  created_at: timestamp("created_at").defaultNow().notNull(),
  updated_at: timestamp("updated_at").defaultNow(),
});

export const insertFertilizerSchema = createInsertSchema(fertilizerRecordsTable).omit({
  record_id: true,
  farmer_id: true,
  created_at: true,
  updated_at: true,
});
export type InsertFertilizer = z.infer<typeof insertFertilizerSchema>;
export type FertilizerRecord = typeof fertilizerRecordsTable.$inferSelect;

export const pesticideRecordsTable = pgTable("pesticide_records", {
  record_id: serial("record_id").primaryKey(),
  farmer_id: integer("farmer_id")
    .references(() => usersTable.farmer_id, { onDelete: "cascade" })
    .notNull(),
  pesticide_type: varchar("pesticide_type", { length: 100 }).notNull(),
  application_date: date("application_date").notNull(),
  target_pest: varchar("target_pest", { length: 100 }),
  quantity_used: decimal("quantity_used", { precision: 10, scale: 2 }),
  notes: text("notes"),
  created_at: timestamp("created_at").defaultNow().notNull(),
  updated_at: timestamp("updated_at").defaultNow(),
});

export const insertPesticideSchema = createInsertSchema(pesticideRecordsTable).omit({
  record_id: true,
  farmer_id: true,
  created_at: true,
  updated_at: true,
});
export type InsertPesticide = z.infer<typeof insertPesticideSchema>;
export type PesticideRecord = typeof pesticideRecordsTable.$inferSelect;

export const harvestRecordsTable = pgTable("harvest_records", {
  record_id: serial("record_id").primaryKey(),
  farmer_id: integer("farmer_id")
    .references(() => usersTable.farmer_id, { onDelete: "cascade" })
    .notNull(),
  crop_type: varchar("crop_type", { length: 100 }).notNull(),
  harvest_date: date("harvest_date").notNull(),
  quantity_kg: decimal("quantity_kg", { precision: 10, scale: 2 }).notNull(),
  quality_rating: smallint("quality_rating"),
  notes: text("notes"),
  created_at: timestamp("created_at").defaultNow().notNull(),
  updated_at: timestamp("updated_at").defaultNow(),
});

export const insertHarvestSchema = createInsertSchema(harvestRecordsTable).omit({
  record_id: true,
  farmer_id: true,
  created_at: true,
  updated_at: true,
});
export type InsertHarvest = z.infer<typeof insertHarvestSchema>;
export type HarvestRecord = typeof harvestRecordsTable.$inferSelect;

export const aiQueriesTable = pgTable("ai_queries", {
  query_id: serial("query_id").primaryKey(),
  farmer_id: integer("farmer_id")
    .references(() => usersTable.farmer_id, { onDelete: "cascade" })
    .notNull(),
  question_text: text("question_text").notNull(),
  response_text: text("response_text"),
  queried_at: timestamp("queried_at").defaultNow().notNull(),
});
export type AiQuery = typeof aiQueriesTable.$inferSelect;
