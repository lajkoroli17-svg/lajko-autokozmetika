import {
  pgTable, text, integer, boolean, timestamp, jsonb, serial, primaryKey, index, uniqueIndex, date,
} from "drizzle-orm/pg-core";

/** Háromnyelvű szöveg: { hu, de?, en? } – hiányzó fordításnál a magyar jelenik meg. */
export type I18n = { hu: string; de?: string; en?: string };

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull(),
  name: text("name").notNull(),
  phone: text("phone"),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("guest"), // guest | staff | admin
  locale: text("locale").notNull().default("hu"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex("users_email_uq").on(t.email)]);

export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(), // sha256(token)
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const auditLogs = pgTable("audit_logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
  action: text("action").notNull(),
  entity: text("entity").notNull(),
  entityId: text("entity_id"),
  details: jsonb("details"),
  ip: text("ip"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const modules = pgTable("modules", {
  key: text("key").primaryKey(),
  enabled: boolean("enabled").notNull().default(false),
  /** off | on | coming_soon (csak ahol értelmezett, pl. autószerviz) */
  mode: text("mode").notNull().default("off"),
  sort: integer("sort").notNull().default(0),
});

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const contentBlocks = pgTable("content_blocks", {
  key: text("key").primaryKey(),
  value: jsonb("value").$type<I18n>().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const media = pgTable("media", {
  id: serial("id").primaryKey(),
  storageKey: text("storage_key").notNull(),
  mime: text("mime").notNull(),
  size: integer("size").notNull(),
  alt: jsonb("alt").$type<I18n>(),
  isPublic: boolean("is_public").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const partners = pgTable("partners", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: jsonb("description").$type<I18n>(),
  url: text("url"),
  logoId: integer("logo_id").references(() => media.id, { onDelete: "set null" }),
  highlight: boolean("highlight").notNull().default(false),
  sort: integer("sort").notNull().default(0),
  active: boolean("active").notNull().default(true),
});

export const socialLinks = pgTable("social_links", {
  id: serial("id").primaryKey(),
  platform: text("platform").notNull(),
  url: text("url").notNull(),
  sort: integer("sort").notNull().default(0),
});

export const serviceCategories = pgTable("service_categories", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull(),
  name: jsonb("name").$type<I18n>().notNull(),
  description: jsonb("description").$type<I18n>(),
  module: text("module").notNull().default("cosmetics"), // cosmetics | carservice
  sort: integer("sort").notNull().default(0),
  active: boolean("active").notNull().default(true),
}, (t) => [uniqueIndex("service_categories_slug_uq").on(t.slug)]);

export const services = pgTable("services", {
  id: serial("id").primaryKey(),
  categoryId: integer("category_id").notNull().references(() => serviceCategories.id, { onDelete: "restrict" }),
  slug: text("slug").notNull(),
  name: jsonb("name").$type<I18n>().notNull(),
  description: jsonb("description").$type<I18n>(),
  priceType: text("price_type").notNull().default("fixed"), // fixed | per_unit | quote
  price: integer("price"), // Ft
  unit: jsonb("unit").$type<I18n>(), // pl. ülés, szőnyeg, pár
  durationMin: integer("duration_min").notNull().default(60),
  bookable: boolean("bookable").notNull().default(true),
  active: boolean("active").notNull().default(true),
  featured: boolean("featured").notNull().default(false),
  imageId: integer("image_id").references(() => media.id, { onDelete: "set null" }),
  sort: integer("sort").notNull().default(0),
}, (t) => [uniqueIndex("services_slug_uq").on(t.slug)]);

export const serviceRelations = pgTable("service_relations", {
  serviceId: integer("service_id").notNull().references(() => services.id, { onDelete: "cascade" }),
  relatedId: integer("related_id").notNull().references(() => services.id, { onDelete: "cascade" }),
}, (t) => [primaryKey({ columns: [t.serviceId, t.relatedId] })]);

export const businessHours = pgTable("business_hours", {
  weekday: integer("weekday").primaryKey(), // 1 = hétfő … 7 = vasárnap
  open: text("open"), // "08:00"
  close: text("close"),
  closed: boolean("closed").notNull().default(true),
});

export const breaks = pgTable("breaks", {
  id: serial("id").primaryKey(),
  weekday: integer("weekday").notNull(),
  start: text("start").notNull(),
  end: text("end").notNull(),
});

export const closures = pgTable("closures", {
  id: serial("id").primaryKey(),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
  /** ha meg van adva: csak az adott napokon ebben a sávban zárva (pl. 14:00–16:00); ha üres: egész nap */
  startTime: text("start_time"),
  endTime: text("end_time"),
  reason: text("reason"),
});

/** Foglalás. Ütközést a block_range kizáró megszorítás tilt (lásd drizzle/0001_custom.sql). */
export const bookings = pgTable("bookings", {
  id: serial("id").primaryKey(),
  code: text("code").notNull(),
  status: text("status").notNull().default("pending"),
  // pending | confirmed | in_progress | completed | rejected | cancelled | no_show
  startAt: timestamp("start_at", { withTimezone: true }).notNull(),
  endAt: timestamp("end_at", { withTimezone: true }).notNull(),
  estimatedEndAt: timestamp("estimated_end_at", { withTimezone: true }),
  blockEndAt: timestamp("block_end_at", { withTimezone: true }).notNull(),
  customerName: text("customer_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  locale: text("locale").notNull().default("hu"),
  carBrand: text("car_brand").notNull(),
  carModel: text("car_model").notNull(),
  carYear: integer("car_year"),
  plate: text("plate"),
  notes: text("notes"),
  adminNote: text("admin_note"),
  estimateTotal: integer("estimate_total"),
  hasQuoteItems: boolean("has_quote_items").notNull().default(false),
  userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex("bookings_code_uq").on(t.code), index("bookings_start_idx").on(t.startAt)]);

export const bookingItems = pgTable("booking_items", {
  id: serial("id").primaryKey(),
  bookingId: integer("booking_id").notNull().references(() => bookings.id, { onDelete: "cascade" }),
  serviceId: integer("service_id").references(() => services.id, { onDelete: "set null" }),
  name: jsonb("name").$type<I18n>().notNull(),
  quantity: integer("quantity").notNull().default(1),
  unitPrice: integer("unit_price"),
  priceType: text("price_type").notNull(),
  durationMin: integer("duration_min").notNull(),
});

export const bookingEvents = pgTable("booking_events", {
  id: serial("id").primaryKey(),
  bookingId: integer("booking_id").notNull().references(() => bookings.id, { onDelete: "cascade" }),
  fromStatus: text("from_status"),
  toStatus: text("to_status").notNull(),
  note: text("note"),
  userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const notificationLog = pgTable("notification_log", {
  id: serial("id").primaryKey(),
  channel: text("channel").notNull(), // email | sms
  template: text("template").notNull(),
  recipient: text("recipient").notNull(),
  locale: text("locale").notNull(),
  bookingId: integer("booking_id").references(() => bookings.id, { onDelete: "set null" }),
  status: text("status").notNull(), // sent | logged | failed
  error: text("error"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
});

export const pageViews = pgTable("page_views", {
  id: serial("id").primaryKey(),
  path: text("path").notNull(),
  locale: text("locale").notNull(),
  referrer: text("referrer"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("page_views_created_idx").on(t.createdAt)]);
