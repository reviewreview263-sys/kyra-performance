import { pgTable, text, jsonb, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const perfDataTable = pgTable("perf_data", {
  personId: text("person_id").notNull(),
  dataType: text("data_type").notNull(),
  data: jsonb("data").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertPerfDataSchema = createInsertSchema(perfDataTable);
export type InsertPerfData = z.infer<typeof insertPerfDataSchema>;
export type PerfData = typeof perfDataTable.$inferSelect;
